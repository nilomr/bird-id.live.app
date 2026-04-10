<script lang="ts">
	import { decodeFile } from '$lib/audio/file-decoder';
	import { startFilePlayback } from '$lib/audio/engine';
	import { audioState } from '$lib/stores/audio.svelte';

	let inputEl: HTMLInputElement;
	let loading = $state(false);

	export function open() {
		inputEl?.click();
	}

	async function handleFile(file: File) {
		if (loading) return;
		loading = true;
		audioState.setStatus('status_decoding_file');

		try {
			const { pcm } = await decodeFile(file);
			await audioState.resetSessionSmooth();
			await startFilePlayback(pcm, file.name);
		} catch (e) {
			console.error('File decode error', e);
			audioState.setStatus('status_file_error');
		} finally {
			loading = false;
			// Reset input so the same file can be loaded again
			if (inputEl) inputEl.value = '';
		}
	}

	function handleInputChange(e: Event) {
		const files = (e.target as HTMLInputElement).files;
		if (files && files[0]) handleFile(files[0]);
	}
</script>

<input
	bind:this={inputEl}
	type="file"
	accept="audio/*"
	class="hidden-input"
	onchange={handleInputChange}
/>

<style>
	.hidden-input {
		position: absolute;
		width: 0;
		height: 0;
		opacity: 0;
		pointer-events: none;
	}
</style>
