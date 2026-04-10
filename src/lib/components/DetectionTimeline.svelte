<script lang="ts">
	import { audioState } from '$lib/stores/audio.svelte';
	import { t } from '$lib/stores/i18n.svelte';

	const LANE_COLORS = [
		'rgba(160, 50, 50, 0.85)',
		'rgba(50, 90, 140, 0.85)',
		'rgba(100, 120, 50, 0.85)',
		'rgba(140, 80, 120, 0.85)',
		'rgba(50, 120, 110, 0.85)',
		'rgba(160, 110, 40, 0.85)',
		'rgba(90, 70, 130, 0.85)',
		'rgba(60, 110, 70, 0.85)',
	];

	let listEl: HTMLDivElement;

	function formatTime(ts: number): string {
		const d = new Date(ts);
		return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
	}

	$effect(() => {
		const len = audioState.detectionSpans.length;
		if (len && listEl) {
			listEl.scrollTop = 0;
		}
	});
</script>

<div class="timeline" bind:this={listEl}>
	{#if audioState.detectionSpans.length === 0}
		<div class="empty">
			<span class="section-label">{t('msg_no_detections_yet') || 'No detections yet'}</span>
		</div>
	{:else}
		{#each audioState.detectionSpans as span (span.id)}
			{@const color = LANE_COLORS[span.colorIndex % LANE_COLORS.length]}
			<div class="row" class:is-latest={span === audioState.detectionSpans[0]}>
				<span class="confidence" style:color={color}>{(span.peakConfidence * 100).toFixed(0)}%</span>
				<div class="names">
					<span class="common">{span.commonNameI18n || span.commonName}</span>
					<span class="scientific">{span.species}</span>
				</div>
				<span class="time">{formatTime(span.wallClockStart)}</span>
			</div>
		{/each}
	{/if}
</div>

<style>
	.timeline {
		overflow-y: auto;
		flex: 1;
		min-height: 0;
		background: var(--color-bg);
		scrollbar-gutter: stable;
	}

	.empty {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: var(--gap-xl);
	}

	.row {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 6px 12px;
		border-bottom: 1px solid var(--color-ink-05);
		color: var(--color-ink-42);
		line-height: 1.3;
	}

	.row.is-latest {
		color: var(--color-ink-72);
	}

	.confidence {
		font-size: 10px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		letter-spacing: 0.5px;
		flex-shrink: 0;
		min-width: 32px;
		text-align: right;
	}

	.names {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 1px;
	}

	.common {
		font-size: 10px;
		font-weight: 500;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.scientific {
		font-size: 9px;
		font-weight: 400;
		font-style: italic;
		letter-spacing: 0.04em;
		text-transform: none;
		color: var(--color-ink-30);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.time {
		font-size: 9px;
		font-variant-numeric: tabular-nums;
		letter-spacing: 0.5px;
		color: var(--color-ink-20);
		flex-shrink: 0;
	}
</style>
