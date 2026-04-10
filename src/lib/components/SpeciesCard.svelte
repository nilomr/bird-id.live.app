<script lang="ts">
	import type { SpeciesEntry } from '$lib/worker/init';

	interface Props {
		species: SpeciesEntry;
	}

	let { species }: Props = $props();

	let commonName = $derived(species.commonNameI18n || species.commonName);
	let scorePct = $derived((species.geoscore * 100).toFixed(1));
	let imgUrl = $derived(`https://birdnet.cornell.edu/api2/bird/${encodeURIComponent(species.scientificName)}.webp`);
</script>

<div class="species-card fade-in">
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
				<span class="scientific-name">{species.scientificName}</span>
			</div>
			<span class="score-badge">{scorePct}%</span>
		</div>
		<div class="progress-bar">
			<div class="progress-fill" style="width: {scorePct}%"></div>
		</div>
	</div>
</div>

<style>
	.species-card {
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
		gap: var(--gap-xs);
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

	.score-badge {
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

	.progress-bar {
		height: 2px;
		background: var(--color-ink-10);
		margin-top: 2px;
	}

	.progress-fill {
		height: 100%;
		background: var(--color-ink-30);
		transition: width 0.2s;
	}
</style>
