<script lang="ts">
	import { audioState, type DetectionSpan } from '$lib/stores/audio.svelte';

	/**
	 * Session activity panel: live metrics + species breakdown bars.
	 * Minimal horizontal bars show relative detection count per species,
	 * colored by species palette with confidence-weighted opacity.
	 */

	const COLORS = [
		'rgb(160, 50, 50)',
		'rgb(50, 90, 140)',
		'rgb(100, 120, 50)',
		'rgb(140, 80, 120)',
		'rgb(50, 120, 110)',
		'rgb(160, 110, 40)',
		'rgb(90, 70, 130)',
		'rgb(60, 110, 70)',
	];

	interface SpeciesStats {
		species: string;
		commonName: string;
		colorIndex: number;
		count: number;
		avgConfidence: number;
		fraction: number; // 0–1 relative to max
	}

	function confidenceVisibility(confidence: number): number {
		const normalized = Math.min(1, Math.max(0, (confidence - 0.5) / 0.5));
		return 0.16 + Math.pow(normalized, 1.15) * 0.84;
	}

	let stats = $derived.by((): SpeciesStats[] => {
		const spans = audioState.detectionSpans;
		if (spans.length === 0) return [];

		const groups = new Map<string, DetectionSpan[]>();
		for (const s of spans) {
			const arr = groups.get(s.species) ?? [];
			arr.push(s);
			groups.set(s.species, arr);
		}

		const rows: SpeciesStats[] = [];
		let maxCount = 0;
		for (const [species, speciesSpans] of groups) {
			const count = speciesSpans.length;
			if (count > maxCount) maxCount = count;
			let totalConf = 0;
			for (const s of speciesSpans) totalConf += s.peakConfidence;
			rows.push({
				species,
				commonName: (speciesSpans[0].commonNameI18n || speciesSpans[0].commonName),
				colorIndex: speciesSpans[0].colorIndex,
				count,
				avgConfidence: totalConf / count,
				fraction: 0,
			});
		}

		// Normalize fractions
		for (const r of rows) r.fraction = maxCount > 0 ? r.count / maxCount : 0;

		// Sort descending by count
		rows.sort((a, b) => b.count - a.count);
		return rows;
	});

	// Summary metrics
	let totalSpecies = $derived(stats.length);
	let totalDetections = $derived(audioState.detectionSpans.length);

	let sessionDuration = $derived.by(() => {
		const spans = audioState.detectionSpans;
		if (spans.length === 0) return '—';
		const earliest = Math.min(...spans.map(s => s.wallClockStart));
		const latest = Math.max(...spans.map(s => s.wallClockStart));
		const diffS = Math.floor((latest - earliest) / 1000);
		if (diffS < 60) return `${diffS}s`;
		const m = Math.floor(diffS / 60);
		const s = diffS % 60;
		return `${m}m ${s.toString().padStart(2, '0')}s`;
	});

	let detectionRate = $derived.by(() => {
		const spans = audioState.detectionSpans;
		if (spans.length < 2) return '—';
		const earliest = Math.min(...spans.map(s => s.wallClockStart));
		const latest = Math.max(...spans.map(s => s.wallClockStart));
		const minutes = (latest - earliest) / 60000;
		if (minutes < 0.1) return '—';
		return (spans.length / minutes).toFixed(1);
	});
</script>

<div class="activity">
	<div class="metrics">
		<div class="metric">
			<span class="metric-value">{totalSpecies}</span>
			<span class="metric-label">Species</span>
		</div>
		<div class="metric">
			<span class="metric-value">{totalDetections}</span>
			<span class="metric-label">Detections</span>
		</div>
		<div class="metric">
			<span class="metric-value">{detectionRate}</span>
			<span class="metric-label">Det / min</span>
		</div>
		<div class="metric">
			<span class="metric-value">{sessionDuration}</span>
			<span class="metric-label">Span</span>
		</div>
	</div>

	{#if stats.length > 0}
		<div class="bars">
			{#each stats as row (row.species)}
				{@const color = COLORS[row.colorIndex % COLORS.length]}
				{@const opacity = confidenceVisibility(row.avgConfidence)}
				<div class="bar-row">
					<span class="bar-label">{row.commonName}</span>
					<div class="bar-track">
						<div
							class="bar-fill"
							style:width="{row.fraction * 100}%"
							style:background={color}
							style:opacity={opacity}
						></div>
					</div>
					<span class="bar-count">{row.count}</span>
				</div>
			{/each}
		</div>
	{/if}
</div>

<style>
	.activity {
		display: flex;
		flex-direction: column;
		gap: 10px;
		height: 100%;
		overflow: hidden;
	}

	.metrics {
		display: flex;
		gap: 0;
		flex-shrink: 0;
	}

	.metric {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: 4px 0;
	}

	.metric + .metric {
		border-left: 1px solid var(--color-ink-08);
	}

	.metric-value {
		font-size: 13px;
		font-weight: 500;
		letter-spacing: 0.04em;
		color: var(--color-ink-62);
		font-variant-numeric: tabular-nums;
		line-height: 1;
	}

	.metric-label {
		font-size: 8px;
		font-weight: 500;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: var(--color-ink-30);
		line-height: 1;
	}

	.bars {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: 3px;
		scrollbar-gutter: stable;
	}

	.bar-row {
		display: grid;
		grid-template-columns: minmax(84px, clamp(116px, 22vw, 280px)) minmax(0, 1fr) auto;
		align-items: center;
		gap: 6px;
		padding: 0 2px;
		flex-shrink: 0;
	}

	.bar-label {
		font-size: 8px;
		font-weight: 500;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--color-ink-42);
		min-width: 0;
		overflow: hidden;
		text-overflow: clip;
		white-space: nowrap;
		flex-shrink: 1;
	}

	.bar-track {
		flex: 1;
		height: 10px;
		background: var(--color-ink-05);
		position: relative;
		overflow: hidden;
	}

	.bar-fill {
		height: 100%;
		transition: width 0.4s cubic-bezier(0.22, 0.68, 0.35, 1);
		min-width: 2px;
	}

	.bar-count {
		font-size: 8px;
		font-variant-numeric: tabular-nums;
		letter-spacing: 0.5px;
		color: var(--color-ink-30);
		min-width: 16px;
		text-align: right;
		flex-shrink: 0;
	}
</style>
