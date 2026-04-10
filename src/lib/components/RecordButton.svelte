<script lang="ts">
	import { Play, Square } from 'lucide-svelte';
	import { audioState } from '$lib/stores/audio.svelte';
	import { restartLastFilePlayback, startListening, stopFilePlayback, stopListening } from '$lib/audio/engine';
	import { t } from '$lib/stores/i18n.svelte';

	async function toggle() {
		if (audioState.isListening) {
			if (audioState.sourceMode === 'file') {
				stopFilePlayback();
			} else {
				stopListening();
			}
		} else {
			await audioState.resetSessionSmooth();
			if (audioState.sourceMode === 'file') {
				void restartLastFilePlayback();
			} else {
				void startListening();
			}
		}
	}
</script>

<button
	class="record-btn control-btn"
	class:accent={audioState.isListening}
	disabled={!audioState.workerReady && !audioState.isListening}
	onclick={toggle}
	aria-label={audioState.isListening ? (t('btn_stop') || 'Stop') : (t('btn_start') || 'Start')}
>
	{#if audioState.isListening}
		<Square size={12} strokeWidth={1.8} />
		<span>{t('btn_stop') || 'Stop'}</span>
	{:else}
		<Play size={12} strokeWidth={1.8} />
		<span>{t('btn_start') || 'Start'}</span>
	{/if}
</button>

<style>
	.record-btn {
		min-width: 84px;
	}
</style>
