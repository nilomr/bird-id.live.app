<script lang="ts">
	import type { Detection } from '$lib/stores/audio.svelte';
	import { t } from '$lib/stores/i18n.svelte';
	import { geoEnabled } from '$lib/stores/settings.svelte';
	import { geoState } from '$lib/stores/geo.svelte';

	interface Props {
		detection: Detection;
	}

	let { detection }: Props = $props();

	let commonName = $derived(detection.commonNameI18n || detection.commonName || `Class ${detection.index}`);
	let confPct = $derived((detection.confidence * 100).toFixed(1));
	let imgUrl = $derived(`https://birdnet.cornell.edu/api2/bird/${encodeURIComponent(detection.scientificName)}.webp`);
	let geoInfo = $derived(
		geoEnabled.value && geoState.geolocation && typeof detection.geoscore === 'number'
			? t('lbl_geo_score', (detection.geoscore * 100).toFixed(1))
			: ''
	);
</script>

<div class="detection-card fade-in">
	<div class="card-image">
		<img
			src={imgUrl}
			alt={commonName}
			loading="lazy"
			onerror={(e) => { (e.target as HTMLImageElement).src = '/img/dummy.webp'; }}
		/>
	</div>
	<div class="card-body">
		<div class="card-header-row">
			<div class="card-names">
				<span class="common-name" title={commonName}>{commonName}</span>
				{#if detection.scientificName}
					<span class="scientific-name">{detection.scientificName}</span>
				{/if}
			</div>
			<span class="confidence-badge">{confPct}%</span>
		</div>
		{#if geoInfo}
			<div class="geo-info">{geoInfo}</div>
		{/if}
	</div>
</div>

<style>
	.detection-card {
		display: flex;
		border: 1px solid var(--color-ink-14);
		background: var(--color-bg);
		overflow: hidden;
	}

	.card-image {
		width: 72px;
		flex-shrink: 0;
		background: var(--color-ink-05);
	}

	.card-image img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.card-body {
		flex: 1;
		min-width: 0;
		padding: var(--gap-sm) 10px;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.card-header-row {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: var(--gap-sm);
	}

	.card-names {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 1px;
	}

	.common-name {
		font-size: 10px;
		font-weight: 500;
		letter-spacing: 1.5px;
		text-transform: uppercase;
		color: var(--color-ink-55);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.scientific-name {
		font-size: 9px;
		font-weight: 400;
		letter-spacing: 0.5px;
		color: var(--color-ink-30);
		font-style: italic;
		text-transform: none;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.confidence-badge {
		font-size: 9px;
		font-weight: 500;
		letter-spacing: 1px;
		color: var(--color-ink-42);
		border: 1px solid var(--color-ink-14);
		border-radius: 2px;
		padding: 2px 6px;
		flex-shrink: 0;
		font-variant-numeric: tabular-nums;
	}

	.geo-info {
		font-size: 9px;
		font-weight: 400;
		letter-spacing: 1px;
		color: var(--color-ink-30);
		border-top: 1px solid var(--color-ink-10);
		padding-top: 3px;
		margin-top: 2px;
	}
</style>
