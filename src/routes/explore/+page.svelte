<script lang="ts">
	import SpeciesCard from '$lib/components/SpeciesCard.svelte';
	import SettingsDrawer from '$lib/components/SettingsDrawer.svelte';
	import Header from '$lib/components/Header.svelte';
	import { setSpeciesListCallback, type SpeciesEntry } from '$lib/worker/init';
	import { geoEnabled, geoThreshold } from '$lib/stores/settings.svelte';
	import { geoState } from '$lib/stores/geo.svelte';
	import { t } from '$lib/stores/i18n.svelte';
	import { onMount } from 'svelte';

	let settingsOpen = $state(false);
	let speciesList = $state<SpeciesEntry[]>([]);
	let loading = $state(true);

	let filtered = $derived.by(() => {
		if (!geoEnabled.value || !geoState.geolocation) return [];
		return speciesList
			.filter(s => s.geoscore >= geoThreshold.value)
			.sort((a, b) => b.geoscore - a.geoscore);
	});

	onMount(() => {
		setSpeciesListCallback((list) => {
			speciesList = list;
			loading = false;
		});
	});
</script>

<svelte:head>
	<title>Explore Species — BirdNET Live</title>
</svelte:head>

<div class="page-wrapper">
	<Header onsettings={() => settingsOpen = true} />
	<div class="explore-page">
		<div class="explore-header">
			<span class="panel-label">{t('msg_explore_title') || 'Explore Local Species'}</span>
		</div>

		<div class="geo-status-card">
			{#if geoState.geolocation}
				<span class="section-label">{t('status_geo_acquired') || 'Location acquired'}</span>
				<span class="numeric-readout">
					{geoState.geolocation.lat.toFixed(4)}, {geoState.geolocation.lon.toFixed(4)}
					(±{Math.round(geoState.geolocation.accuracy)}m)
				</span>
			{:else if geoEnabled.value}
				<span class="section-label">{t('status_geo_waiting') || 'Awaiting geolocation…'}</span>
			{:else}
				<span class="section-label">{t('status_geo_disabled') || 'Geolocation disabled'}</span>
			{/if}
		</div>

		{#if !geoEnabled.value || !geoState.geolocation}
			<div class="empty-state">
				<span class="section-label">
					{t('msg_explore_geo_disabled') || 'Enable geolocation in Settings to see local species.'}
				</span>
			</div>
		{:else if loading}
			<div class="empty-state">
				<span class="section-label">{t('status_loading') || 'Loading…'}</span>
			</div>
		{:else if filtered.length === 0}
			<div class="empty-state">
				<span class="section-label">
					{t('msg_explore_no_species', Math.round(geoThreshold.value * 100)) || 'No species found.'}
				</span>
			</div>
		{:else}
			<div class="species-grid">
				{#each filtered as species (species.scientificName)}
					<SpeciesCard {species} />
				{/each}
			</div>
		{/if}
	</div>
</div>

<SettingsDrawer bind:open={settingsOpen} onclose={() => settingsOpen = false} mode="explore" />

<style>
	.page-wrapper {
		display: flex;
		flex-direction: column;
		height: 100%;
		overflow: hidden;
	}

	.explore-page {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		padding: var(--gap-lg) var(--gap-xl);
	}

	.explore-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: var(--gap-lg);
	}

	.geo-status-card {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: var(--gap-sm) 10px;
		border: 1px solid var(--color-ink-14);
		margin-bottom: var(--gap-lg);
	}

	.species-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
		gap: 1px;
		background: var(--color-ink-20);
	}

	.empty-state {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: var(--gap-2xl);
		text-align: center;
	}

	@media (max-width: 768px) {
		.explore-page {
			padding: var(--gap-md);
		}

		.species-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
