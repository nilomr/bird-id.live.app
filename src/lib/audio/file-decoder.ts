/**
 * Audio file decoding — decode to 48kHz mono Float32Array.
 */

const TARGET_SAMPLE_RATE = 48000;

export interface DecodedAudio {
	pcm: Float32Array;
	duration: number;
}

export async function decodeFile(file: File): Promise<DecodedAudio> {
	const arrayBuffer = await file.arrayBuffer();

	// Use OfflineAudioContext at target sample rate for automatic resampling
	const tempCtx = new AudioContext();
	const audioBuffer = await tempCtx.decodeAudioData(arrayBuffer);
	await tempCtx.close();

	const duration = audioBuffer.duration;
	const numSamples = Math.ceil(duration * TARGET_SAMPLE_RATE);

	// Resample to target rate using OfflineAudioContext
	const offline = new OfflineAudioContext(1, numSamples, TARGET_SAMPLE_RATE);
	const source = offline.createBufferSource();
	source.buffer = audioBuffer;
	source.connect(offline.destination);
	source.start(0);

	const rendered = await offline.startRendering();
	const pcm = rendered.getChannelData(0);

	return { pcm, duration };
}
