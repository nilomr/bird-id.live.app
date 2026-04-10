/**
 * Audio engine state — reactive globals shared across components.
 */

export interface Detection {
	index: number;
	confidence: number;
	commonName: string;
	commonNameI18n?: string;
	scientificName: string;
	geoscore?: number;
}

/**
 * A detection span represents a continuous period where a species was detected.
 * Consecutive detections of the same species merge into a single span.
 */
export interface DetectionSpan {
	id: number;
	species: string;
	commonName: string;
	commonNameI18n?: string;
	startTime: number;       // performance.now() — for canvas sync
	endTime: number;         // performance.now() — extends as detection continues
	peakConfidence: number;
	lastConfidence: number;
	geoscore?: number;
	wallClockStart: number;  // Date.now() — for timeline display
	colorIndex: number;      // assigned color slot
}

const MAX_SPANS = 150;
// Merge detections of the same species only when truly consecutive.
// Default inference interval is 500ms; 900ms bridges one missed cycle
// but won't join detections across real silences.
const MERGE_WINDOW_MS = 1200;
let nextSpanId = 1;

// Color assignment: track which species maps to which color index
const speciesColorMap = new Map<string, number>();
let nextColorIndex = 0;

function getColorIndex(species: string): number {
	let idx = speciesColorMap.get(species);
	if (idx === undefined) {
		idx = nextColorIndex++;
		speciesColorMap.set(species, idx);
	}
	return idx;
}

let isListening = $state(false);
let workerReady = $state(false);
let latestDetections = $state<Detection[]>([]);
let lastInferenceMs = $state<number | null>(null);
let statusKey = $state('status_init');
let statusArgs = $state<(string | number)[]>([]);
let detectionSpans = $state<DetectionSpan[]>([]);
let sourceMode = $state<'live' | 'file'>('live');
let fileState = $state<{ name: string; duration: number; position: number; playing: boolean } | null>(null);
let fileLoop = $state(false);
let visualResetting = $state(false);
let visualResetToken = $state(0);
let activeResetPromise: Promise<void> | null = null;

function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

export const audioState = {
	get isListening() { return isListening; },
	set isListening(v: boolean) { isListening = v; },

	get workerReady() { return workerReady; },
	set workerReady(v: boolean) { workerReady = v; },

	get latestDetections() { return latestDetections; },
	set latestDetections(v: Detection[]) { latestDetections = v; },

	get lastInferenceMs() { return lastInferenceMs; },
	set lastInferenceMs(v: number | null) { lastInferenceMs = v; },

	get statusKey() { return statusKey; },
	get statusArgs() { return statusArgs; },

	setStatus(key: string, ...args: (string | number)[]) {
		statusKey = key;
		statusArgs = args;
	},

	get detectionSpans() { return detectionSpans; },
	set detectionSpans(v: DetectionSpan[]) { detectionSpans = v; },

	get sourceMode() { return sourceMode; },
	set sourceMode(v: 'live' | 'file') { sourceMode = v; },

	get fileState() { return fileState; },
	set fileState(v: { name: string; duration: number; position: number; playing: boolean } | null) { fileState = v; },

	get fileLoop() { return fileLoop; },
	set fileLoop(v: boolean) { fileLoop = v; },

	get visualResetting() { return visualResetting; },
	get visualResetToken() { return visualResetToken; },

	/**
	 * Push a detection, merging with recent span of same species if within MERGE_WINDOW_MS.
	 */
	pushDetection(d: {
		species: string;
		commonName: string;
		commonNameI18n?: string;
		confidence: number;
		geoscore?: number;
		eventTimeMs?: number;
		eventWallTimeMs?: number;
	}) {
		const now = d.eventTimeMs ?? performance.now();
		const wallNow = d.eventWallTimeMs ?? Date.now();

		// Try to merge with the most recent span of same species
		const existingIdx = detectionSpans.findIndex(
			s => s.species === d.species && now >= s.endTime && (now - s.endTime) < MERGE_WINDOW_MS
		);

		if (existingIdx !== -1) {
			// Extend existing span
			const existing = detectionSpans[existingIdx];
			const updated: DetectionSpan = {
				...existing,
				endTime: now,
				lastConfidence: d.confidence,
				peakConfidence: Math.max(existing.peakConfidence, d.confidence)
			};
			detectionSpans = [
				updated,
				...detectionSpans.slice(0, existingIdx),
				...detectionSpans.slice(existingIdx + 1)
			].slice(0, MAX_SPANS);
		} else {
			// Create new span
			const span: DetectionSpan = {
				id: nextSpanId++,
				species: d.species,
				commonName: d.commonName,
				commonNameI18n: d.commonNameI18n,
				startTime: now,
				endTime: now,
				peakConfidence: d.confidence,
				lastConfidence: d.confidence,
				geoscore: d.geoscore,
				wallClockStart: wallNow,
				colorIndex: getColorIndex(d.species)
			};
			detectionSpans = [span, ...detectionSpans].slice(0, MAX_SPANS);
		}
	},

	clearHistory() {
		detectionSpans = [];
		latestDetections = [];
		lastInferenceMs = null;
		speciesColorMap.clear();
		nextColorIndex = 0;
	},

	async resetSessionSmooth(fadeOutMs = 180, holdMs = 70) {
		if (activeResetPromise) {
			await activeResetPromise;
			return;
		}

		activeResetPromise = (async () => {
			visualResetting = true;
			await sleep(fadeOutMs);
			this.clearHistory();
			visualResetToken += 1;
			await sleep(holdMs);
			visualResetting = false;
		})();

		try {
			await activeResetPromise;
		} finally {
			activeResetPromise = null;
		}
	}
};
