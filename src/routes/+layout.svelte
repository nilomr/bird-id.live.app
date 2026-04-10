<script lang="ts">
	import '../app.css';
	import { loadTranslations } from '$lib/stores/i18n.svelte';
	import { initWorker, sendAreaScores } from '$lib/worker/init';
	import { geoEnabled } from '$lib/stores/settings.svelte';
	import { startGeoWatch } from '$lib/stores/geo.svelte';
	import { audioState } from '$lib/stores/audio.svelte';
	import { onMount } from 'svelte';
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();

	onMount(() => {
		const savedLang = localStorage.getItem('bn_ui_lang');
		const browserLang = navigator.language.split('-')[0];
		const initialLang = savedLang || (['de', 'fr', 'it', 'es', 'pt', 'nl', 'ru'].includes(browserLang) ? browserLang : 'en');
		loadTranslations(initialLang);

		initWorker();

		if (geoEnabled.value) {
			audioState.setStatus('status_geo_requesting');
			startGeoWatch(
				() => { sendAreaScores(); },
				() => { audioState.setStatus('status_geo_failed'); }
			);
		}

		const handleVisibility = () => {
			if (document.visibilityState === 'hidden' && audioState.isListening) {
				import('$lib/audio/engine').then(({ stopListening }) => stopListening());
			}
		};
		document.addEventListener('visibilitychange', handleVisibility);

		return () => {
			document.removeEventListener('visibilitychange', handleVisibility);
		};
	});
</script>

<div class="app-shell">
	{@render children()}
</div>

<style>
	.app-shell {
		display: flex;
		flex-direction: column;
		height: 100%;
		overflow: hidden;
	}
</style>
