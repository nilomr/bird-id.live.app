<script lang="ts">
	import { audioState, type DetectionSpan } from '$lib/stores/audio.svelte';

	/**
	 * Cumulative detection count per species, drawn as step-lines over time.
	 * Each species gets its own colored line; stroke opacity reflects avg confidence.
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

	const MARGIN = { top: 6, right: 8, bottom: 18, left: 28 };
	const CONFIDENCE_FLOOR = 0.5;
	const CONFIDENCE_SPAN = 0.5;

	let containerEl: HTMLDivElement;
	let width = $state(0);
	let height = $state(0);
	let nowWallClock = $state(Date.now());
	let nowPerfClock = $state(performance.now());

	$effect(() => {
		if (!containerEl) return;
		const ro = new ResizeObserver((entries) => {
			const r = entries[0]?.contentRect;
			if (r) { width = r.width; height = r.height; }
		});
		ro.observe(containerEl);
		return () => ro.disconnect();
	});

	$effect(() => {
		if (!audioState.isListening) return;
		let raf = 0;
		const tick = () => {
			if (!audioState.isListening) return;
			nowWallClock = Date.now();
			nowPerfClock = performance.now();
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});

	function confidenceVisibility(confidence: number): number {
		const normalized = Math.min(1, Math.max(0, (confidence - CONFIDENCE_FLOOR) / CONFIDENCE_SPAN));
		return 0.16 + Math.pow(normalized, 1.15) * 0.84;
	}

	// Derived: aggregate cumulative data from spans
	interface CumulativePoint {
		wallTime: number;
		perfTime: number;
		count: number;
	}
	interface SpeciesLine {
		species: string;
		commonName: string;
		colorIndex: number;
		avgConfidence: number;
		points: CumulativePoint[];
	}

	let lines = $derived.by((): SpeciesLine[] => {
		const spans = audioState.detectionSpans;
		if (spans.length === 0) return [];

		// Group spans by species
		const groups = new Map<string, DetectionSpan[]>();
		for (const s of spans) {
			const arr = groups.get(s.species) ?? [];
			arr.push(s);
			groups.set(s.species, arr);
		}

		const result: SpeciesLine[] = [];
		for (const [species, speciesSpans] of groups) {
			// Sort by wall clock time ascending
			const sorted = [...speciesSpans].sort((a, b) => a.wallClockStart - b.wallClockStart);
			const points: CumulativePoint[] = [];
			let cumulative = 0;
			let totalConf = 0;
			for (const s of sorted) {
				cumulative++;
				totalConf += s.peakConfidence;
				points.push({ wallTime: s.wallClockStart, perfTime: s.startTime, count: cumulative });
			}
			result.push({
				species,
				commonName: sorted[0].commonNameI18n || sorted[0].commonName,
				colorIndex: sorted[0].colorIndex,
				avgConfidence: totalConf / sorted.length,
				points,
			});
		}
		// Sort by total count descending for layering
		result.sort((a, b) => b.points.length - a.points.length);
		return result;
	});

	function pointTime(point: CumulativePoint): number {
		return audioState.sourceMode === 'file' ? point.perfTime : point.wallTime;
	}

	// Time and count domain
	let domain = $derived.by(() => {
		if (lines.length === 0) return { tMin: 0, tMax: 1, cMax: 1 };
		let tMin = Infinity, tMax = -Infinity, cMax = 0;
		const useRelative = audioState.sourceMode === 'file';
		for (const line of lines) {
			for (const p of line.points) {
				const pt = pointTime(p);
				if (pt < tMin) tMin = pt;
				if (pt > tMax) tMax = pt;
			}
			const last = line.points[line.points.length - 1];
			if (last && last.count > cMax) cMax = last.count;
		}
		tMax = Math.max(tMax, useRelative ? nowPerfClock : nowWallClock);
		// Add small padding to time range
		const tRange = tMax - tMin;
		if (tRange < 1000) { tMax = tMin + 1000; }
		return { tMin, tMax, cMax: Math.max(1, cMax) };
	});

	// Chart area
	let plotW = $derived(Math.max(0, width - MARGIN.left - MARGIN.right));
	let plotH = $derived(Math.max(0, height - MARGIN.top - MARGIN.bottom));

	function scaleX(t: number): number {
		const range = Math.max(1, domain.tMax - domain.tMin);
		return MARGIN.left + ((t - domain.tMin) / range) * plotW;
	}

	function scaleY(c: number): number {
		return MARGIN.top + plotH - (c / domain.cMax) * plotH;
	}

	// Build step-line path (horizontal then vertical)
	function buildPath(points: CumulativePoint[]): string {
		if (points.length === 0) return '';
		let d = `M${scaleX(pointTime(points[0])).toFixed(1)},${scaleY(points[0].count).toFixed(1)}`;
		for (let i = 1; i < points.length; i++) {
			const x = scaleX(pointTime(points[i])).toFixed(1);
			const yPrev = scaleY(points[i - 1].count).toFixed(1);
			const y = scaleY(points[i].count).toFixed(1);
			// Step: horizontal to new x, then vertical to new y
			d += `H${x}V${y}`;
		}
		// Extend to current time
		d += `H${scaleX(domain.tMax).toFixed(1)}`;
		return d;
	}

	// Y axis ticks — integer only, max 5 ticks
	let yTicks = $derived.by(() => {
		const max = domain.cMax;
		if (max <= 0) return [0];
		const step = Math.max(1, Math.ceil(max / 5));
		const ticks: number[] = [];
		for (let v = 0; v <= max; v += step) ticks.push(v);
		if (ticks[ticks.length - 1] !== max) ticks.push(max);
		return ticks;
	});

	// X axis time labels — up to 4 evenly spaced
	let xTicks = $derived.by(() => {
		const { tMin, tMax } = domain;
		const range = tMax - tMin;
		if (range < 100) return [tMin];
		const count = Math.min(4, Math.max(2, Math.floor(plotW / 80)));
		const step = range / count;
		const ticks: number[] = [];
		for (let i = 0; i <= count; i++) {
			ticks.push(tMin + step * i);
		}
		return ticks;
	});

	function formatTickTime(ts: number): string {
		if (audioState.sourceMode === 'file') {
			const elapsed = Math.max(0, Math.floor((ts - domain.tMin) / 1000));
			const m = Math.floor(elapsed / 60);
			const s = elapsed % 60;
			return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
		}
		const d = new Date(ts);
		return d.toLocaleTimeString([], {
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit',
			hour12: false
		});
	}
</script>

<div class="chart-container" bind:this={containerEl}>
	{#if width > 0 && height > 0}
		<svg {width} {height}>
			<!-- Grid lines -->
			{#each yTicks as tick}
				{@const y = scaleY(tick)}
				<line
					x1={MARGIN.left}
					y1={y}
					x2={MARGIN.left + plotW}
					y2={y}
					stroke="var(--color-ink-08)"
					stroke-width="1"
				/>
				<text
					x={MARGIN.left - 4}
					y={y}
					text-anchor="end"
					dominant-baseline="middle"
					class="axis-label"
				>{tick}</text>
			{/each}

			<!-- X axis labels -->
			{#each xTicks as tick}
				{@const x = scaleX(tick)}
				<text
					x={x}
					y={MARGIN.top + plotH + 13}
					text-anchor="middle"
					class="axis-label"
				>{formatTickTime(tick)}</text>
			{/each}

			<!-- Baseline -->
			<line
				x1={MARGIN.left}
				y1={MARGIN.top + plotH}
				x2={MARGIN.left + plotW}
				y2={MARGIN.top + plotH}
				stroke="var(--color-ink-14)"
				stroke-width="1"
			/>

			<!-- Species lines -->
			{#each lines as line (line.species)}
				{@const color = COLORS[line.colorIndex % COLORS.length]}
				{@const path = buildPath(line.points)}
				{@const opacity = confidenceVisibility(line.avgConfidence)}
				{#if path}
					<path
						d={path}
						fill="none"
						stroke={color}
						stroke-width="1.5"
						stroke-opacity={opacity}
						stroke-linecap="square"
						class="step-line"
					/>
					<!-- End dot -->
					{@const lastPt = line.points[line.points.length - 1]}
					{#if lastPt}
						<circle
							cx={MARGIN.left + plotW}
							cy={scaleY(lastPt.count)}
							r="2.5"
							fill={color}
							fill-opacity={opacity}
						/>
					{/if}
				{/if}
			{/each}
		</svg>
	{/if}
</div>

<style>
	.chart-container {
		width: 100%;
		height: 100%;
		position: relative;
		overflow: hidden;
	}

	svg {
		display: block;
	}

	.axis-label {
		font-size: 8px;
		font-family: inherit;
		fill: var(--color-ink-30);
		letter-spacing: 0.5px;
	}

	.step-line {
		transition: d 0.08s linear;
	}
</style>
