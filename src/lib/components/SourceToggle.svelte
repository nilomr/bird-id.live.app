<script lang="ts">
	import { Mic, FolderOpen } from 'lucide-svelte';
	import { stopFilePlayback, stopListening } from '$lib/audio/engine';
	import { audioState } from '$lib/stores/audio.svelte';
	import { t } from '$lib/stores/i18n.svelte';

	interface Props {
		onfileselect?: () => void;
	}

	let { onfileselect }: Props = $props();

	async function setMode(mode: 'live' | 'file') {
		if (audioState.sourceMode === mode) return;

		if (audioState.sourceMode === 'live' && audioState.isListening) {
			stopListening();
		}
		if (audioState.sourceMode === 'file' && audioState.fileState?.playing) {
			stopFilePlayback();
		}

		await audioState.resetSessionSmooth();
		audioState.sourceMode = mode;
		if (mode === 'file') {
			onfileselect?.();
		}
	}
</script>

<div class="toggle-group">
	<button
		class="toggle-btn"
		class:active={audioState.sourceMode === 'live'}
		onclick={() => setMode('live')}
	>
		<span class="toggle-inner">
			<Mic size={12} strokeWidth={1.8} />
			<span>{t('mode_live') || 'Live'}</span>
		</span>
	</button>
	<button
		class="toggle-btn"
		class:active={audioState.sourceMode === 'file'}
		onclick={() => setMode('file')}
	>
		<span class="toggle-inner">
			<FolderOpen size={12} strokeWidth={1.8} />
			<span>{t('mode_file') || 'File'}</span>
		</span>
	</button>
</div>

<style>
	.toggle-inner {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		line-height: 1;
		height: 100%;
	}
</style>
