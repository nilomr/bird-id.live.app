<script lang="ts">
	import { audioState } from '$lib/stores/audio.svelte';
	import { t } from '$lib/stores/i18n.svelte';

	let statusText = $derived(t(audioState.statusKey, ...audioState.statusArgs) || audioState.statusKey);

	let statusVariant = $derived.by(() => {
		if (audioState.isListening) return 'active';
		const key = audioState.statusKey;
		if (key.includes('failed') || key.includes('error') || key.includes('old')) return 'error';
		if (key.includes('loading') || key.includes('requesting') || key.includes('reloading') || key.includes('waiting') || key.includes('geo')) return 'loading';
		return '';
	});
</script>

<span
	class="status-badge"
	class:active={statusVariant === 'active'}
	class:error={statusVariant === 'error'}
	class:loading={statusVariant === 'loading'}
>
	{statusText}
</span>
