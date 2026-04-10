/**
 * Temporal Pooling: Log-Mean-Exp over logits.
 * Smooths predictions over time to reduce noise.
 */

import type { Detection } from '$lib/stores/audio.svelte';

export function computeTemporalPooledDetections(sets: Detection[][]): Detection[] {
	if (!sets || !sets.length) return [];
	if (sets.length === 1) return sets[0];

	const eps = 1e-8;
	const byIndex = new Map<number, { samples: number[]; ref: Detection }>();

	for (const set of sets) {
		for (const det of set) {
			const idx = det.index;
			if (!byIndex.has(idx)) {
				byIndex.set(idx, { samples: [], ref: det });
			}
			byIndex.get(idx)!.samples.push(det.confidence);
		}
	}

	const pooled: Detection[] = [];
	for (const [, entry] of byIndex.entries()) {
		const samples = entry.samples;
		const logits = samples.map(c => {
			const clipped = Math.min(1 - eps, Math.max(eps, c));
			return Math.log(clipped / (1 - clipped));
		});

		const maxLogit = Math.max(...logits);
		const sumExp = logits.reduce((acc, l) => acc + Math.exp(l - maxLogit), 0);
		const lme = maxLogit + Math.log(sumExp / logits.length);
		const pooledConf = 1 / (1 + Math.exp(-lme));

		pooled.push({
			...entry.ref,
			confidence: pooledConf
		});
	}

	pooled.sort((a, b) => b.confidence - a.confidence);
	return pooled;
}
