/**
 * Shared visual clock for the spectrogram.
 * The Spectrogram writes this every frame with the time represented by its
 * rightmost rendered pixel. DetectionLanes reads it to stay in perfect sync.
 */

let _now = $state(performance.now());

export const spectrogramClock = {
	get now() { return _now; },
	tick(v: number) { _now = v; }
};
