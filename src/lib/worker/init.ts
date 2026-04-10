/**
 * Worker initialization & message handling.
 * Creates the BirdNET Web Worker and dispatches messages to reactive stores.
 */

import { audioState, type Detection } from '$lib/stores/audio.svelte';
import { geoState } from '$lib/stores/geo.svelte';
import { labelLang, threshold, geoEnabled } from '$lib/stores/settings.svelte';

const TEMPORAL_POOL_WINDOW = 5;

let worker: Worker | null = null;
let recentInferenceSets: Detection[][] = [];
let lastSpeciesList: SpeciesEntry[] | null = null;
let onSpeciesListUpdate: ((list: SpeciesEntry[]) => void) | null = null;

export interface SpeciesEntry {
	commonName: string;
	commonNameI18n?: string;
	scientificName: string;
	geoscore: number;
	index: number;
}

export function setSpeciesListCallback(cb: (list: SpeciesEntry[]) => void): void {
	onSpeciesListUpdate = cb;
	if (lastSpeciesList) cb(lastSpeciesList);
}

export function getWorker(): Worker | null {
	return worker;
}

export function initWorker(langOverride?: string): void {
	if (worker) {
		try { worker.terminate(); } catch (_) { /* ignore */ }
		worker = null;
		audioState.workerReady = false;
	}

	const tfPath = '/js/tfjs-4.14.0.min.js';
	const root = '/models';
	const lang = langOverride || labelLang.value || 'en_us';
	const params = new URLSearchParams({ tf: tfPath, root, lang });

	audioState.setStatus('status_loading_percent', 0);

	worker = new Worker(`/js/birdnet-worker.js?${params.toString()}`);

	worker.onmessage = (event: MessageEvent) => {
		const data = event.data || {};
		switch (data.message) {
			case 'load_model':
			case 'warmup':
			case 'load_geomodel':
			case 'load_labels':
				if (typeof data.progress === 'number') {
					audioState.setStatus('status_loading_percent', data.progress);
				}
				break;

			case 'labels_loaded':
				audioState.setStatus('status_ready');
				requestSpeciesList();
				break;

			case 'loaded':
				audioState.workerReady = true;
				audioState.setStatus('status_ready');
				if (geoState.geolocation) sendAreaScores();
				requestSpeciesList();
				break;

			case 'pooled':
				if (Array.isArray(data.pooled)) {
					recentInferenceSets.push(data.pooled);
					if (recentInferenceSets.length > TEMPORAL_POOL_WINDOW) {
						recentInferenceSets.shift();
					}
				}
				// Import temporal pool lazily to avoid circular deps
				import('$lib/audio/temporal-pool').then(({ computeTemporalPooledDetections }) => {
					const pooled = computeTemporalPooledDetections(recentInferenceSets);
					audioState.latestDetections = pooled;
				});
				break;

			case 'segments':
				if (Array.isArray(data.segments)) {
					handleSegments(data.segments);
				}
				break;

			case 'area-scores':
				requestSpeciesList();
				break;

			case 'species_list':
				lastSpeciesList = data.list;
				if (onSpeciesListUpdate) onSpeciesListUpdate(data.list);
				break;
		}
	};

	worker.onerror = (err) => {
		console.error('Worker error', err);
		audioState.setStatus('status_worker_error');
	};
}

interface SegmentPred {
	index: number;
	confidence: number;
	scientificName: string;
	commonName: string;
	commonNameI18n?: string;
	geoscore?: number;
}

interface Segment {
	start: number;
	end: number;
	preds: SegmentPred[];
}

function handleSegments(segments: Segment[]): void {
	const th = threshold.value;
	const useGeo = geoEnabled.value;
	const windowNowPerf = performance.now();
	const windowNowWall = Date.now();
	const windowDurationSec = segments.reduce((max, s) => Math.max(max, s.end), 3);

	// Collect best detection per species across all segments in this batch
	const bestBySpecies = new Map<string, { pred: SegmentPred; seg: Segment }>();

	for (const seg of segments) {
		for (const p of seg.preds) {
			if (p.confidence < th) continue;
			if (useGeo && (p.geoscore == null || p.geoscore < 0.03)) continue;

			const existing = bestBySpecies.get(p.scientificName)?.pred;
			if (!existing || p.confidence > existing.confidence) {
				bestBySpecies.set(p.scientificName, { pred: p, seg });
			}
		}
	}

	// Push top detections (sorted by confidence, max 3)
	const sorted = Array.from(bestBySpecies.values())
		.sort((a, b) => b.pred.confidence - a.pred.confidence)
		.slice(0, 3);

	for (const { pred: p, seg } of sorted) {
		// Map segment-local time to the visual timeline:
		// segment end aligns to "now", so segment center is shifted left.
		const segCenterSec = (seg.start + seg.end) / 2;
		const delayMs = Math.max(0, (windowDurationSec - segCenterSec) * 1000);
		const eventTimeMs = windowNowPerf - delayMs;
		const eventWallTimeMs = windowNowWall - delayMs;

		audioState.pushDetection({
			species: p.scientificName,
			commonName: p.commonName,
			commonNameI18n: p.commonNameI18n,
			confidence: p.confidence,
			geoscore: p.geoscore,
			eventTimeMs,
			eventWallTimeMs
		});
	}
}

export function requestSpeciesList(): void {
	if (worker) {
		worker.postMessage({ message: 'get_species_list' });
	}
}

export function sendAreaScores(): void {
	if (!worker || !geoState.geolocation) return;
	const now = new Date();
	const startYear = new Date(now.getFullYear(), 0, 1);
	const week = Math.min(
		52,
		Math.max(1, Math.floor((now.getTime() - startYear.getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1)
	);
	const hour = now.getHours();
	worker.postMessage({
		message: 'area-scores',
		latitude: geoState.geolocation.lat,
		longitude: geoState.geolocation.lon,
		week,
		hour
	});
}

export function reloadLabels(lang: string): void {
	if (worker && audioState.workerReady) {
		audioState.setStatus('status_reloading_model');
		worker.postMessage({ message: 'load_labels', lang });
	} else {
		initWorker(lang);
	}
}

export function clearInferenceHistory(): void {
	recentInferenceSets = [];
	audioState.latestDetections = [];
	audioState.clearHistory();
}
