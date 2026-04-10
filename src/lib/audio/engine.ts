/**
 * Audio engine — microphone capture, file playback, audio graph, inference loop.
 */

import { audioState } from '$lib/stores/audio.svelte';
import { sensitivity, inputGain, rumbleFilterFreq, inferenceInterval } from '$lib/stores/settings.svelte';
import { geoState } from '$lib/stores/geo.svelte';
import { getWorker } from '$lib/worker/init';

const SAMPLE_RATE = 48000;
const WINDOW_SECONDS = 3;
const WINDOW_SAMPLES = SAMPLE_RATE * WINDOW_SECONDS;

let audioContext: AudioContext | null = null;
let workletNode: AudioWorkletNode | null = null;
let workletSinkNode: GainNode | null = null;
let gainNode: GainNode | null = null;
let highPassFilterNode: BiquadFilterNode | null = null;
let analyserNode: AnalyserNode | null = null;
let circularBuffer: Float32Array | null = null;
let circularWriteIndex = 0;
let currentStream: MediaStream | null = null;
let wakeLock: WakeLockSentinel | null = null;
let lastInferenceStart = 0;

// File playback state
let fileSourceNode: AudioBufferSourceNode | null = null;
let fileAudioBuffer: AudioBuffer | null = null;
let fileStartTime = 0;
let filePositionUpdateId: number | null = null;
let lastFilePcm: Float32Array | null = null;
let lastFileName = '';

export function getAnalyser(): AnalyserNode | null {
	return analyserNode;
}

export function getAudioContext(): AudioContext | null {
	return audioContext;
}

/* =========================================================================
   Shared audio graph setup
   ========================================================================== */

async function ensureAudioContext(): Promise<AudioContext> {
	if (!audioContext) {
		audioContext = new AudioContext({ sampleRate: SAMPLE_RATE });
	}
	if (audioContext.state === 'suspended') {
		await audioContext.resume();
	}
	return audioContext;
}

async function createAudioGraph(source: AudioNode, monitorOutput = false): Promise<void> {
	const ctx = audioContext!;

	gainNode = ctx.createGain();
	gainNode.gain.value = inputGain.value;

	highPassFilterNode = ctx.createBiquadFilter();
	highPassFilterNode.type = 'highpass';
	highPassFilterNode.frequency.value = rumbleFilterFreq.value;
	highPassFilterNode.Q.value = 0.707;

	source.connect(gainNode);
	gainNode.connect(highPassFilterNode);

	// Analyser for spectrogram
	analyserNode = ctx.createAnalyser();
	analyserNode.fftSize = 2048;
	analyserNode.smoothingTimeConstant = 0.0;
	highPassFilterNode.connect(analyserNode);
	if (monitorOutput) {
		highPassFilterNode.connect(ctx.destination);
	}

	// Circular buffer for inference
	circularBuffer = new Float32Array(WINDOW_SAMPLES);
	circularWriteIndex = 0;

	if (!ctx.audioWorklet) {
		audioState.setStatus('status_browser_old');
		return;
	}

	try {
		await ctx.audioWorklet.addModule('/js/audio-processor.js');
		workletNode = new AudioWorkletNode(ctx, 'audio-processor');

		workletNode.port.onmessage = (event: MessageEvent) => {
			const input = event.data as Float32Array;
			for (let i = 0; i < input.length; i++) {
				circularBuffer![circularWriteIndex] = input[i];
				circularWriteIndex = (circularWriteIndex + 1) % circularBuffer!.length;
			}
		};

		workletSinkNode = ctx.createGain();
		workletSinkNode.gain.value = 0;
		highPassFilterNode.connect(workletNode);
		workletNode.connect(workletSinkNode);
		workletSinkNode.connect(ctx.destination);
	} catch (err) {
		console.error('Failed to load AudioWorklet', err);
		audioState.setStatus('status_audio_failed');
	}
}

function teardownAudioGraph(): void {
	if (workletNode) {
		workletNode.port.onmessage = null;
		workletNode.disconnect();
		workletNode = null;
	}
	if (workletSinkNode) {
		workletSinkNode.disconnect();
		workletSinkNode = null;
	}
	if (gainNode) {
		gainNode.disconnect();
		gainNode = null;
	}
	if (highPassFilterNode) {
		highPassFilterNode.disconnect();
		highPassFilterNode = null;
	}
	if (analyserNode) {
		try { analyserNode.disconnect(); } catch (_) { /* ignore */ }
		analyserNode = null;
	}
}

/* =========================================================================
   Live microphone mode
   ========================================================================== */

export async function startListening(): Promise<void> {
	const worker = getWorker();
	if (!audioState.workerReady || !worker) {
		audioState.setStatus('status_loading');
		return;
	}

	// Stop file playback if active
	if (fileSourceNode) stopFilePlayback();

	try {
		audioState.isListening = true;
		audioState.sourceMode = 'live';
		audioState.setStatus('status_requesting_mic');
		await requestWakeLock();

		currentStream = await navigator.mediaDevices.getUserMedia({
			audio: {
				channelCount: 1,
				sampleRate: SAMPLE_RATE,
				echoCancellation: false,
				noiseSuppression: false,
				autoGainControl: false
			}
		});

		const ctx = await ensureAudioContext();
		const source = ctx.createMediaStreamSource(currentStream);
		await createAudioGraph(source, false);
		audioState.setStatus('status_listening');
		startInferenceLoop();
	} catch (e) {
		console.error(e);
		audioState.setStatus('status_mic_failed');
		stopListening();
	}
}

export function stopListening(): void {
	audioState.isListening = false;
	releaseWakeLock();
	audioState.setStatus('status_stopped');
	lastInferenceStart = 0;
	audioState.lastInferenceMs = null;

	if (currentStream) {
		currentStream.getTracks().forEach(t => t.stop());
		currentStream = null;
	}

	teardownAudioGraph();

	if (audioContext) {
		audioContext.close();
		audioContext = null;
	}
}

/* =========================================================================
   File playback mode
   ========================================================================== */

export async function startFilePlayback(pcm: Float32Array, fileName: string): Promise<void> {
	const worker = getWorker();
	if (!audioState.workerReady || !worker) {
		audioState.setStatus('status_loading');
		return;
	}

	// Stop mic if active
	if (audioState.isListening) stopListening();

	try {
		audioState.sourceMode = 'file';
		audioState.setStatus('status_loading_file');

		const ctx = await ensureAudioContext();

		// Create AudioBuffer from PCM
		fileAudioBuffer = ctx.createBuffer(1, pcm.length, SAMPLE_RATE);
		fileAudioBuffer.getChannelData(0).set(pcm);

		const duration = pcm.length / SAMPLE_RATE;
		audioState.fileState = { name: fileName, duration, position: 0, playing: true };
		lastFilePcm = pcm;
		lastFileName = fileName;

		// Create source and graph
		fileSourceNode = ctx.createBufferSource();
		fileSourceNode.buffer = fileAudioBuffer;
		await createAudioGraph(fileSourceNode, true);

		fileSourceNode.onended = () => {
			if (audioState.fileLoop && lastFilePcm) {
				// Tear down current graph cleanly before restarting
				teardownAudioGraph();
				if (audioContext) { audioContext.close(); audioContext = null; }
				startFilePlayback(lastFilePcm, lastFileName);
				return;
			}
			if (audioState.fileState) {
				audioState.fileState = { ...audioState.fileState, playing: false, position: audioState.fileState.duration };
			}
			audioState.isListening = false;
			audioState.setStatus('status_file_done');
			stopPositionUpdates();
		};

		audioState.isListening = true;
		fileStartTime = ctx.currentTime;
		fileSourceNode.start(0);
		audioState.setStatus('status_file_playing');
		startInferenceLoop();
		startPositionUpdates();
	} catch (e) {
		console.error(e);
		audioState.setStatus('status_file_error');
	}
}

export async function restartLastFilePlayback(): Promise<void> {
	if (!lastFilePcm) return;
	await startFilePlayback(lastFilePcm, lastFileName || 'Audio file');
}

export function stopFilePlayback(): void {
	if (fileSourceNode) {
		try { fileSourceNode.stop(); } catch (_) { /* ignore */ }
		fileSourceNode.disconnect();
		fileSourceNode = null;
	}
	fileAudioBuffer = null;
	stopPositionUpdates();

	audioState.isListening = false;
	if (audioState.fileState) {
		audioState.fileState = { ...audioState.fileState, playing: false };
	}

	teardownAudioGraph();

	if (audioContext) {
		audioContext.close();
		audioContext = null;
	}

	audioState.setStatus('status_stopped');
}

function startPositionUpdates(): void {
	const update = () => {
		if (audioContext && audioState.fileState?.playing) {
			const pos = audioContext.currentTime - fileStartTime;
			audioState.fileState = { ...audioState.fileState, position: Math.min(pos, audioState.fileState.duration) };
			filePositionUpdateId = requestAnimationFrame(update);
		}
	};
	filePositionUpdateId = requestAnimationFrame(update);
}

function stopPositionUpdates(): void {
	if (filePositionUpdateId) {
		cancelAnimationFrame(filePositionUpdateId);
		filePositionUpdateId = null;
	}
}

/* =========================================================================
   Inference loop (shared)
   ========================================================================== */

function startInferenceLoop(): void {
	const tick = () => {
		const worker = getWorker();
		if (!audioState.isListening || !audioState.workerReady || !circularBuffer || !worker) return;

		const windowed = getCurrentWindow();
		if (windowed) {
			const geoCtx = geoState.geolocation
				? { latitude: geoState.geolocation.lat, longitude: geoState.geolocation.lon }
				: {};

			lastInferenceStart = performance.now();
			worker.postMessage(
				{
					message: 'predict',
					pcmAudio: windowed,
					overlapSec: 1.5,
					sensitivity: sensitivity.value,
					...geoCtx
				},
				[windowed.buffer]
			);
		}

		if (audioState.isListening) setTimeout(tick, inferenceInterval.value);
	};
	tick();
}

function getCurrentWindow(): Float32Array | null {
	if (!circularBuffer) return null;
	const result = new Float32Array(WINDOW_SAMPLES);
	let idx = circularWriteIndex;
	for (let i = 0; i < WINDOW_SAMPLES; i++) {
		result[i] = Math.max(-1, Math.min(1, circularBuffer[idx]));
		idx = (idx + 1) % circularBuffer.length;
	}
	return result;
}

/* =========================================================================
   Utilities
   ========================================================================== */

async function requestWakeLock(): Promise<void> {
	if (!('wakeLock' in navigator)) return;
	try {
		wakeLock = await navigator.wakeLock.request('screen');
		wakeLock.addEventListener('release', () => { wakeLock = null; });
	} catch (e) {
		console.warn('Wake Lock request failed:', e);
	}
}

function releaseWakeLock(): void {
	if (wakeLock) {
		wakeLock.release().catch(() => { /* ignore */ });
		wakeLock = null;
	}
}

/** Update gain node live when settings change. */
export function applyGain(value: number): void {
	if (gainNode) gainNode.gain.value = value;
}

/** Update high-pass filter live when settings change. */
export function applyRumbleFilter(freq: number): void {
	if (highPassFilterNode) highPassFilterNode.frequency.value = freq;
}
