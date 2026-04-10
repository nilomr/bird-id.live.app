<script lang="ts">
	import { FolderOpen, Mic, Repeat2 } from 'lucide-svelte';
	import Spectrogram from '$lib/components/Spectrogram.svelte';
	import DetectionLanes from '$lib/components/DetectionLanes.svelte';
	import DetectionTimeline from '$lib/components/DetectionTimeline.svelte';
	import CumulativeChart from '$lib/components/CumulativeChart.svelte';
	import SessionActivity from '$lib/components/SessionActivity.svelte';
	import Header from '$lib/components/Header.svelte';
	import StatusBadge from '$lib/components/StatusBadge.svelte';
	import RecordButton from '$lib/components/RecordButton.svelte';
	import SourceToggle from '$lib/components/SourceToggle.svelte';
	import SettingsDrawer from '$lib/components/SettingsDrawer.svelte';
	import FileLoader from '$lib/components/FileLoader.svelte';
	import { startListening, stopFilePlayback, stopListening } from '$lib/audio/engine';
	import { audioState } from '$lib/stores/audio.svelte';

	let settingsOpen = $state(false);
	let fileLoaderEl: FileLoader;
	let showIdleState = $derived(
		!audioState.isListening && !audioState.fileState && audioState.detectionSpans.length === 0
	);

	function handleFileSelect() {
		fileLoaderEl?.open();
	}

	async function handleLoadFile() {
		if (audioState.sourceMode === 'live' && audioState.isListening) {
			stopListening();
		}
		if (audioState.sourceMode === 'file' && audioState.fileState?.playing) {
			stopFilePlayback();
		}
		await audioState.resetSessionSmooth();
		audioState.sourceMode = 'file';
		handleFileSelect();
	}

	async function handleStartLive() {
		if (audioState.sourceMode === 'file' && audioState.fileState?.playing) {
			stopFilePlayback();
		}
		if (audioState.sourceMode === 'live' && audioState.isListening) {
			stopListening();
		}
		await audioState.resetSessionSmooth();
		audioState.sourceMode = 'live';
		await startListening();
	}
</script>

<svelte:head>
	<title>BirdNET Live</title>
</svelte:head>

<div class="instrument-panel">
	<Header onsettings={() => settingsOpen = true} />

	<div class="lanes-section panel-shell resettable" class:is-idle={showIdleState} class:is-resetting={audioState.visualResetting}>
		<div class="section-heading">
			<span class="section-label">Species lanes</span>
			<span class="section-meta">
				{showIdleState ? 'Awaiting audio input' : `${audioState.detectionSpans.length} tracked spans`}
			</span>
		</div>
		{#key audioState.visualResetToken}
			<DetectionLanes />
		{/key}
	</div>

	<div class="spectrogram-section panel-shell" class:is-idle={showIdleState}>
		<div class="section-heading">
			<span class="section-label">Spectrogram</span>
			<span class="section-meta">Rolling 3 second frequency window</span>
		</div>
		<div class="spectrogram-body">
			<Spectrogram />
			{#if showIdleState}
				<div class="spectrogram-empty">
					<span class="empty-chip">Frequency energy will draw here once capture starts</span>
				</div>
			{/if}
		</div>
	</div>

	<div class="controls-bar">
		<div class="controls-primary">
			<SourceToggle onfileselect={handleFileSelect} />
			{#if audioState.sourceMode === 'file'}
				<button
					class="control-btn"
					class:active={audioState.fileLoop}
					title={audioState.fileLoop ? 'Loop on' : 'Loop off'}
					onclick={() => (audioState.fileLoop = !audioState.fileLoop)}
					aria-label="Toggle file loop"
				>
					<Repeat2 size={12} strokeWidth={1.8} />
					<span class="control-btn-label">Loop</span>
				</button>
			{/if}
			<RecordButton />
		</div>
		<StatusBadge />
	</div>

	<div class="timeline-section panel-shell resettable" class:is-idle={showIdleState} class:is-resetting={audioState.visualResetting}>
		{#if showIdleState}
			<div class="empty-state">
				<div class="empty-copy">
					<span class="empty-eyebrow">Ready when you are</span>
					<h1>Start live capture or load a recording to populate the lanes.</h1>
					<p>
						The live view stays quiet until BirdNET receives audio. Choose a microphone input for real-time detections,
						or inspect an existing recording from file mode.
					</p>
					<div class="empty-actions">
						<button class="control-btn accent" disabled={!audioState.workerReady} onclick={handleStartLive}>
							<Mic size={12} strokeWidth={1.8} />
							<span class="control-btn-label">{audioState.workerReady ? 'Start' : 'Loading model...'}</span>
						</button>
						<button class="control-btn" onclick={handleLoadFile}>
							<FolderOpen size={12} strokeWidth={1.8} />
							<span class="control-btn-label">Open file</span>
						</button>
					</div>
				</div>
				<div class="empty-notes">
					<div class="empty-note">
						<span class="empty-note-label">Input</span>
						<span>Live microphone or uploaded audio</span>
					</div>
					<div class="empty-note">
						<span class="empty-note-label">Output</span>
						<span>Species lanes, spectrogram, and detection history</span>
					</div>
				</div>
			</div>
		{:else}
			{#key audioState.visualResetToken}
				<div class="timeline-split">
				<div class="timeline-left">
					<div class="section-heading">
						<span class="section-label">Detections</span>
					</div>
					<DetectionTimeline />
				</div>
				<div class="timeline-right">
					<div class="chart-panel">
						<div class="section-heading">
							<span class="section-label">Cumulative</span>
						</div>
						<div class="chart-body">
							<CumulativeChart />
						</div>
					</div>
					<div class="chart-panel">
						<div class="section-heading">
							<span class="section-label">Session</span>
						</div>
						<div class="chart-body">
							<SessionActivity />
						</div>
					</div>
				</div>
				</div>
			{/key}
		{/if}
	</div>
</div>

<FileLoader bind:this={fileLoaderEl} />
<SettingsDrawer bind:open={settingsOpen} onclose={() => settingsOpen = false} mode="live" />

<style>
	.instrument-panel {
		display: flex;
		flex-direction: column;
		height: 100%;
		overflow: hidden;
		padding: 0 clamp(12px, 8vw, 10em) 28px;
		gap: 12px;
		background: var(--color-bg);
	}

	.panel-shell {
		border: 1px solid var(--color-panel-border);
		background: var(--color-panel);
	}

	.resettable {
		transition: opacity 170ms ease, transform 170ms ease;
	}

	.resettable.is-resetting {
		opacity: 0;
		transform: translateY(3px);
	}

	.section-heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 8px 10px 6px;
		border-bottom: 1px solid var(--color-ink-08);
	}

	.section-meta {
		font-size: 9px;
		letter-spacing: 1.5px;
		color: var(--color-ink-30);
		white-space: nowrap;
		text-transform: uppercase;
	}

	.lanes-section {
		flex-shrink: 0;
		overflow: hidden;
	}

	.spectrogram-section {
		height: clamp(180px, 26vh, 360px);
		min-height: 160px;
		flex-shrink: 0;
		padding: 0;
		position: relative;
		overflow: hidden;
		display: flex;
		flex-direction: column;
	}

	.spectrogram-body {
		position: relative;
		flex: 1;
		min-height: 0;
	}

	.spectrogram-empty {
		position: absolute;
		inset: 8px 10px 8px;
		display: flex;
		align-items: flex-end;
		justify-content: flex-end;
		pointer-events: none;
	}

	.empty-chip {
		color: var(--color-ink-30);
		font-size: 9px;
		letter-spacing: 1.5px;
		text-transform: uppercase;
		background: var(--color-bg);
		padding-left: 8px;
	}

	.controls-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 18px;
		padding-bottom: 8px;
		flex-shrink: 0;
	}

	.controls-primary {
		display: flex;
		align-items: center;
		gap: 10px;
		min-width: 0;
		flex-wrap: wrap;
	}

	.timeline-section {
		flex: 1;
		min-height: 0;
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}

	.empty-state {
		flex: 1;
		display: grid;
		grid-template-columns: minmax(0, 1.8fr) minmax(220px, 1fr);
		align-items: start;
		gap: 20px;
		padding: 24px 24px 28px;
		background: transparent;
	}

	.empty-copy {
		display: flex;
		flex-direction: column;
		gap: 10px;
		max-width: 440px;
	}

	.empty-eyebrow {
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		color: var(--color-accent);
	}

	h1 {
		font-size: 15px;
		line-height: 1.4;
		letter-spacing: 0;
		font-weight: 500;
		text-transform: none;
		color: var(--color-ink-72);
	}

	p {
		font-size: 10px;
		line-height: 1.7;
		color: var(--color-ink-55);
		max-width: 56ch;
		text-transform: none;
	}

	.empty-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		justify-content: flex-start;
	}

	.empty-notes {
		display: grid;
		gap: 10px;
	}

	.empty-note {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 12px 14px;
		background: transparent;
		border: 1px solid var(--color-ink-10);
	}

	.empty-note-label {
		font-size: 9px;
		font-weight: 600;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--color-ink-42);
	}

	.timeline-split {
		display: grid;
		grid-template-columns: 1fr 2fr;
		flex: 1;
		min-height: 0;
		overflow: hidden;
	}

	.timeline-left {
		display: flex;
		flex-direction: column;
		min-height: 0;
		overflow: hidden;
		border-right: 1px solid var(--color-ink-08);
	}

	.timeline-right {
		display: grid;
		grid-template-rows: 1fr 1fr;
		min-height: 0;
		overflow: hidden;
	}

	.chart-panel {
		display: flex;
		flex-direction: column;
		min-height: 0;
		overflow: hidden;
	}

	.chart-panel + .chart-panel {
		border-top: 1px solid var(--color-ink-08);
	}

	.chart-body {
		flex: 1;
		min-height: 0;
		padding: 4px;
		overflow: hidden;
	}

	@media (max-width: 480px) {
		.instrument-panel {
			padding-bottom: 12px;
			gap: 8px;
		}

		.section-heading {
			padding: 10px 12px 8px;
		}

		.spectrogram-section {
			height: clamp(150px, 24vh, 260px);
			min-height: 140px;
		}

		.controls-bar {
			flex-wrap: wrap;
			align-items: center;
		}

		.controls-primary {
			width: 100%;
			flex-wrap: wrap;
		}

		.empty-state {
			grid-template-columns: 1fr;
			align-items: start;
			padding: 18px;
		}

		.timeline-split {
			grid-template-columns: 1fr;
			grid-template-rows: auto 1fr;
		}

		.timeline-left {
			border-right: none;
			border-bottom: 1px solid var(--color-ink-08);
			max-height: 180px;
		}

		.timeline-right {
			grid-template-rows: 1fr 1fr;
		}

		p {
			font-size: 11px;
		}
	}
</style>
