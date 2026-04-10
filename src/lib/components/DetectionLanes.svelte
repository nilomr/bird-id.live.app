<script lang="ts">
	import { fly, fade } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { untrack } from 'svelte';
	import { audioState, type DetectionSpan } from '$lib/stores/audio.svelte';
	import { specDuration, detectionLaneCount } from '$lib/stores/settings.svelte';
	import { spectrogramClock } from '$lib/stores/spectrogram-clock.svelte';

	const PALETTE = [
		{ bar: 'rgba(160, 50, 50, 0.55)',  label: 'rgba(160, 50, 50, 0.90)'  },
		{ bar: 'rgba(50, 90, 140, 0.52)',   label: 'rgba(50, 90, 140, 0.90)'  },
		{ bar: 'rgba(60, 110, 70, 0.50)',   label: 'rgba(60, 110, 70, 0.90)'  },
		{ bar: 'rgba(140, 80, 120, 0.50)',  label: 'rgba(140, 80, 120, 0.90)' },
		{ bar: 'rgba(50, 120, 110, 0.50)',  label: 'rgba(50, 120, 110, 0.90)' },
		{ bar: 'rgba(160, 110, 40, 0.50)',  label: 'rgba(160, 110, 40, 0.90)' },
		{ bar: 'rgba(90, 70, 130, 0.50)',   label: 'rgba(90, 70, 130, 0.90)'  },
		{ bar: 'rgba(100, 120, 50, 0.50)',  label: 'rgba(100, 120, 50, 0.90)' },
	];

	const MIN_BAR_PX = 4;
	const REORDER_SETTLE_MS = 1100;
	const REORDER_MIN_GAIN_MS = 350;
	const REORDER_MIN_CONF_GAIN = 0.06;
	const REORDER_WINDOW_MS = 10000;
	const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ·—:';

	interface SlotData {
		species: string;
		colorIndex: number;
		label: string;
		confidence: number;
	}

	let containerEl: HTMLDivElement;
	let cssWidth = $state(0);
	let rafId: number | null = null;
	let numLanes = $derived(detectionLaneCount.value);
	let slots = $state<(SlotData | null)[]>([]);
	let committedSpeciesOrder: string[] = [];
	let pendingSpeciesOrder: string[] | null = null;
	let pendingSinceMs = 0;

	function arraysEqual(a: string[], b: string[]): boolean {
		if (a.length !== b.length) return false;
		for (let i = 0; i < a.length; i++) {
			if (a[i] !== b[i]) return false;
		}
		return true;
	}

	function isMeaningfulReorder(
		current: string[],
		candidate: string[],
		speciesMap: Map<string, DetectionSpan>
	): boolean {
		const n = Math.max(current.length, candidate.length);
		for (let i = 0; i < n; i++) {
			const prevSpecies = current[i];
			const nextSpecies = candidate[i];
			if (prevSpecies === nextSpecies) continue;

			// New entrant or species leaving a slot is always meaningful.
			if (!prevSpecies || !nextSpecies) return true;

			const prev = speciesMap.get(prevSpecies);
			const next = speciesMap.get(nextSpecies);
			if (!prev || !next) return true;

			const recencyGain = next.endTime - prev.endTime;
			const confidenceGain = next.peakConfidence - prev.peakConfidence;
			if (recencyGain >= REORDER_MIN_GAIN_MS || confidenceGain >= REORDER_MIN_CONF_GAIN) {
				return true;
			}
		}
		return false;
	}

	function confidenceVisibility(confidence: number): number {
		const normalized = Math.min(1, Math.max(0, (confidence - 0.5) / 0.5));
		return 0.16 + Math.pow(normalized, 1.15) * 0.84;
	}

	// Rebuild slots when spans change — sorted by most recently active species first
	$effect(() => {
		const spans = audioState.detectionSpans;
		const n = numLanes;
		const visualNow = untrack(() => spectrogramClock.now);
		const cutoff = visualNow - REORDER_WINDOW_MS;

		// Aggregate species activity in the recent reorder window.
		const speciesMap = new Map<string, DetectionSpan>();
		const recentCounts = new Map<string, number>();
		for (const s of spans) {
			if (s.endTime >= cutoff) {
				recentCounts.set(s.species, (recentCounts.get(s.species) ?? 0) + 1);
				const prev = speciesMap.get(s.species);
				if (!prev || s.endTime > prev.endTime) speciesMap.set(s.species, s);
			}
		}

		const sorted = [...speciesMap.values()]
			.sort((a, b) => {
				const countDelta = (recentCounts.get(b.species) ?? 0) - (recentCounts.get(a.species) ?? 0);
				if (countDelta !== 0) return countDelta;
				if (b.endTime !== a.endTime) return b.endTime - a.endTime;
				return b.peakConfidence - a.peakConfidence;
			})
			.slice(0, n);
		const candidateOrder = sorted.map((s) => s.species);

		const currentOrder = committedSpeciesOrder.slice(0, n);
		if (currentOrder.length === 0) {
			committedSpeciesOrder = [...candidateOrder];
			pendingSpeciesOrder = null;
			pendingSinceMs = 0;
		} else if (arraysEqual(candidateOrder, currentOrder)) {
			pendingSpeciesOrder = null;
			pendingSinceMs = 0;
		} else if (!pendingSpeciesOrder || !arraysEqual(candidateOrder, pendingSpeciesOrder)) {
			pendingSpeciesOrder = [...candidateOrder];
			pendingSinceMs = visualNow;
		} else if (
			visualNow - pendingSinceMs >= REORDER_SETTLE_MS &&
			isMeaningfulReorder(currentOrder, candidateOrder, speciesMap)
		) {
			committedSpeciesOrder = [...candidateOrder];
			pendingSpeciesOrder = null;
			pendingSinceMs = 0;
		}

		const order = committedSpeciesOrder.slice(0, n);

		slots = Array.from({ length: n }, (_, i) => {
			const s = speciesMap.get(order[i] ?? '');
			if (!s) return null;
			return {
				species: s.species,
				colorIndex: s.colorIndex,
				label: (s.commonNameI18n || s.commonName).toUpperCase(),
				confidence: s.peakConfidence,
			};
		});
	});

	// Spans per slot for rendering bar elements.
	// Reads detectionSpans reactively; spectrogramClock.now is untracked
	// so this doesn't recompute every animation frame.
	let spansPerSlot = $derived.by(() => {
		const durationMs = specDuration.value * 1000;
		const cutoff = untrack(() => spectrogramClock.now) - durationMs * 2;
		return slots.map((slot) => {
			if (!slot) return [] as DetectionSpan[];
			return audioState.detectionSpans.filter(
				(s) => s.species === slot.species && s.endTime >= cutoff
			);
		});
	});

	// Bar DOM element registry + per-span smooth endTime tracking
	const barElements = new Map<number, HTMLDivElement>();
	const spanSmoothedEnd = new Map<number, number>();

	function barAction(node: HTMLDivElement, spanId: number) {
		barElements.set(spanId, node);
		return {
			destroy() {
				barElements.delete(spanId);
				spanSmoothedEnd.delete(spanId);
			}
		};
	}

	// Matrix scramble action: drives placeholder label text directly via DOM.
	function scrambleAction(node: HTMLSpanElement, idx: number) {
		const target = `SPECIES ${idx + 1}`;
		let raf: number;
		let lockedCount = 0;
		let lastLockTime = 0;
		let lastTickTime = 0;
		let holdStart = 0;
		const TICK_MS = 55;
		const LOCK_MS = 95;
		const HOLD_MS = 2600;

		function randomizeFrom(locked: number): string {
			const head = target.slice(0, locked);
			const tail = [...target.slice(locked)].map((c) =>
				c === ' ' ? ' ' : SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)]
			).join('');
			return head + tail;
		}

		function tick(now: number) {
			raf = requestAnimationFrame(tick);
			if (now - lastTickTime < TICK_MS) return;
			lastTickTime = now;

			if (lockedCount >= target.length) {
				if (holdStart === 0) holdStart = now;
				if (now - holdStart >= HOLD_MS) {
					lockedCount = 0;
					holdStart = 0;
					lastLockTime = now;
				}
				node.textContent = target;
				return;
			}

			if (now - lastLockTime >= LOCK_MS) {
				lastLockTime = now;
				lockedCount++;
			}
			node.textContent = randomizeFrom(lockedCount);
		}

		raf = requestAnimationFrame(tick);
		return { destroy() { cancelAnimationFrame(raf); } };
	}

	// rAF: update bar positions + smooth right-edge growth per frame.
	function drawFrame() {
		rafId = requestAnimationFrame(drawFrame);
		if (!cssWidth) return;

		const visualNow = spectrogramClock.now;
		const durationMs = specDuration.value * 1000;
		const cutoff = visualNow - durationMs;
		const w = cssWidth;

		for (const [spanId, el] of barElements) {
			const span = audioState.detectionSpans.find((s) => s.id === spanId);
			if (!span) continue;

			// Lerp the rendered endTime toward the real endTime at ~10% per frame
			// so new detections extend the bar smoothly instead of in a discrete jump.
			let smoothEnd = spanSmoothedEnd.get(spanId);
			if (smoothEnd === undefined) {
				smoothEnd = span.endTime;
			} else if (span.endTime > smoothEnd) {
				smoothEnd += (span.endTime - smoothEnd) * 0.10;
				if (span.endTime - smoothEnd < 1) smoothEnd = span.endTime;
			} else {
				smoothEnd = span.endTime;
			}
			spanSmoothedEnd.set(spanId, smoothEnd);

			const x1 = ((span.startTime - cutoff) / durationMs) * w;
			const x2 = ((smoothEnd - cutoff) / durationMs) * w;
			const barRight = Math.min(w, Math.max(0, x2));
			const barLeft  = Math.min(w, Math.max(0, x1));
			const barW = Math.max(MIN_BAR_PX, barRight - barLeft);
			const bx = barRight - barW;

			if (x2 <= 0 || x1 >= w) {
				el.style.visibility = 'hidden';
			} else {
				el.style.visibility = 'visible';
				el.style.left = `${bx}px`;
				el.style.width = `${barW}px`;
				el.style.opacity = String(confidenceVisibility(span.peakConfidence));
			}
		}
	}

	$effect(() => {
		rafId = requestAnimationFrame(drawFrame);
		return () => { if (rafId) cancelAnimationFrame(rafId); };
	});

	$effect(() => {
		if (!containerEl) return;
		const ro = new ResizeObserver((entries) => {
			cssWidth = entries[0]?.contentRect.width ?? 0;
		});
		ro.observe(containerEl);
		return () => ro.disconnect();
	});
</script>

<!--
  Lane positions are fixed (keyed by index i).
  When the species assigned to a lane changes, {#key} triggers smooth
  in/out transitions on the label content only — the lane track stays put.
-->
<div class="lanes" bind:this={containerEl}>
	{#each slots as slot, i (i)}
		{@const color = slot ? PALETTE[slot.colorIndex % PALETTE.length] : null}
		<div class="lane">
			<!-- Bars: always mounted for this index; rAF drives their geometry -->
			<div class="bar-track">
				{#if slot}
					{#each spansPerSlot[i] ?? [] as span (span.id)}
						<div
							class="bar"
							style:background={color!.bar}
							use:barAction={span.id}
						></div>
					{/each}
				{/if}
			</div>

			<!-- Label overlay: transitions on species change via {#key} -->
			<div class="label-layer">
				{#key slot?.species ?? i}
					{#if slot}
						<span
							class="species-label"
							style:color={color!.label}
							style:opacity={confidenceVisibility(slot.confidence)}
							in:fly={{ x: -10, duration: 220, easing: cubicOut }}
							out:fly={{ x: 10, duration: 160, easing: cubicOut }}
						>{slot.label}</span>
						<span
							class="conf-label"
							style:color={color!.label}
							style:opacity={confidenceVisibility(slot.confidence)}
							in:fade={{ duration: 220 }}
							out:fade={{ duration: 160 }}
						>{(slot.confidence * 100).toFixed(0)}%</span>
					{:else}
						<span
							class="placeholder-label"
							use:scrambleAction={i}
							in:fade={{ duration: 400 }}
							out:fade={{ duration: 200 }}
						></span>
					{/if}
				{/key}
			</div>
		</div>
	{/each}
</div>

<style>
	.lanes {
		width: 100%;
		display: flex;
		flex-direction: column;
	}

	.lane {
		position: relative;
		height: 34px;
		min-height: 34px;
		max-height: 34px;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		background: transparent;
		border-bottom: 1px solid var(--color-ink-10);
		overflow: hidden;
	}

	.lane:last-child {
		border-bottom: none;
	}

	.bar-track {
		position: absolute;
		inset: 7px 0;
		pointer-events: none;
	}

	.bar {
		position: absolute;
		top: 0;
		height: 100%;
		border-radius: 2px;
		visibility: hidden; /* rAF controls visibility, position, width */
	}

	/* Label layer sits on top of bars, full lane width */
	.label-layer {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 0 14px;
		overflow: hidden;
		pointer-events: none;
		z-index: 1;
	}

	.species-label {
		font-size: 10px;
		font-weight: 500;
		letter-spacing: 0.14em;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		flex: 1;
		min-width: 0;
	}

	.conf-label {
		font-size: 9px;
		font-variant-numeric: tabular-nums;
		flex-shrink: 0;
		opacity: 0.85;
		letter-spacing: 0.08em;
	}

	.placeholder-label {
		font-size: 10px;
		font-weight: 400;
		letter-spacing: 0.14em;
		color: var(--color-ink-20);
		white-space: nowrap;
		width: 100%;
	}
</style>
