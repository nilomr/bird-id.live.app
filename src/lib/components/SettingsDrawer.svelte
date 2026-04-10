<script lang="ts">
	import RangeSlider from './RangeSlider.svelte';
	import { t } from '$lib/stores/i18n.svelte';
	import { applyGain, applyRumbleFilter } from '$lib/audio/engine';
	import { reloadLabels, clearInferenceHistory } from '$lib/worker/init';
	import { loadTranslations } from '$lib/stores/i18n.svelte';
	import {
		threshold, sensitivity, inferenceInterval, inputGain, rumbleFilterFreq,
		geoEnabled, geoThreshold,
		detectionLaneCount,
		specMinFreq, specMaxFreq, specMinDb, specMaxDb, specDuration, specAxisTicks,
		labelLang, uiLang, SUPPORTED_LABEL_LANGS, LANG_LABELS, resetSettingsToDefaults
	} from '$lib/stores/settings.svelte';

	interface Props {
		open: boolean;
		onclose: () => void;
		mode?: 'live' | 'explore';
	}

	let { open = $bindable(), onclose, mode = 'live' }: Props = $props();

	let drawerEl: HTMLElement;

	function handleOverlayClick() {
		onclose();
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') onclose();
	}

	function handleGeoToggle(e: Event) {
		geoEnabled.value = (e.target as HTMLInputElement).checked;
	}

	function handleUiLangChange(e: Event) {
		const lang = (e.target as HTMLSelectElement).value;
		uiLang.value = lang;
		loadTranslations(lang);
	}

	function handleLabelLangChange(e: Event) {
		const lang = (e.target as HTMLSelectElement).value;
		labelLang.value = lang;
		clearInferenceHistory();
		reloadLabels(lang);
	}

	function handleResetDefaults() {
		resetSettingsToDefaults();
		applyGain(inputGain.value);
		applyRumbleFilter(rumbleFilterFreq.value);
		clearInferenceHistory();
		reloadLabels(labelLang.value);
		loadTranslations(uiLang.value);
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<div class="overlay" onclick={handleOverlayClick}></div>
{/if}

<aside class="drawer" class:open bind:this={drawerEl} aria-hidden={!open}>
	<div class="drawer-header">
		<span class="panel-label">{t('settings_title') || 'Settings'}</span>
		<button class="close-btn" onclick={onclose} aria-label="Close">
			<svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" stroke-width="1.5">
				<line x1="1" y1="1" x2="11" y2="11" />
				<line x1="11" y1="1" x2="1" y2="11" />
			</svg>
		</button>
	</div>

	<div class="drawer-body">
		<!-- Geolocation -->
		<section class="settings-section">
			<span class="section-label">{mode === 'explore' ? (t('sec_geomodel') || 'Geomodel') : (t('sec_detection') || 'Detection & Model')}</span>

			<div class="hintable">
				<div class="geo-toggle-row">
					<label class="switch">
						<input type="checkbox" checked={geoEnabled.value} onchange={handleGeoToggle} />
						<span class="switch-track"></span>
						<span class="parameter-label">{t('lbl_use_geo') || 'Use geolocation'}</span>
					</label>
				</div>
				<p class="inline-hint">Filters species based on your current location.</p>
			</div>

			{#if mode === 'explore'}
				<RangeSlider
					label={t('lbl_occurrence_threshold') || 'Occurrence Threshold'}
					bind:value={geoThreshold.value}
					min={0.01}
					max={0.25}
					step={0.01}
					format={(v) => `${Math.round(v * 100)}%`}
				/>
			{/if}
		</section>

		<!-- Language -->
		<section class="settings-section">
			<div class="hintable select-group">
				<label class="parameter-label" for="uiLangSelect">{t('lbl_ui_lang') || 'App Language'}</label>
				<select id="uiLangSelect" value={uiLang.value} onchange={handleUiLangChange}>
					<option value="en">English</option>
					<option value="de">Deutsch</option>
					<option value="fr">Français</option>
					<option value="it">Italiano</option>
					<option value="es">Español</option>
					<option value="pt">Português</option>
					<option value="nl">Nederlands</option>
					<option value="ru">Русский</option>
				</select>
				<p class="inline-hint">Language used for all UI text and labels.</p>
			</div>

			<div class="hintable select-group">
				<label class="parameter-label" for="labelLangSelect">{t('lbl_label_lang') || 'Label Language'}</label>
				<select id="labelLangSelect" value={labelLang.value} onchange={handleLabelLangChange}>
					{#each SUPPORTED_LABEL_LANGS as code}
						<option value={code}>{LANG_LABELS[code] || code}</option>
					{/each}
				</select>
				<p class="inline-hint">Language used for species common names in detections.</p>
			</div>
		</section>

		{#if mode === 'live'}
			<!-- Detection Controls -->
			<section class="settings-section">
				<RangeSlider
					label={t('lbl_threshold') || 'Threshold'}
					bind:value={threshold.value}
					min={0.05}
					max={0.95}
					step={0.05}
					format={(v) => `${Math.round(v * 100)}%`}
					hint="Minimum confidence score required to show a detection."
				/>

				<RangeSlider
					label={t('lbl_lane_count') || 'Detection Lanes'}
					bind:value={detectionLaneCount.value}
					min={1}
					max={10}
					step={1}
					format={(v) => `${v}`}
					hint="Number of species lanes shown in the detection display."
				/>

				<RangeSlider
					label={t('lbl_sensitivity') || 'Sensitivity'}
					bind:value={sensitivity.value}
					min={0.5}
					max={1.5}
					step={0.1}
					format={(v) => v.toFixed(1)}
					hint="Higher sensitivity detects more birds but may increase false positives."
				/>

				<RangeSlider
					label={t('lbl_inference_interval') || 'Inference Interval'}
					bind:value={inferenceInterval.value}
					min={100}
					max={3000}
					step={100}
					format={(v) => `${Math.round(v)} ms`}
					hint="How often the model analyzes audio. Lower values are more responsive but use more battery."
				/>

				<RangeSlider
					label={t('lbl_mic_gain') || 'Mic Gain'}
					bind:value={inputGain.value}
					min={0.5}
					max={10.0}
					step={0.5}
					format={(v) => `${v.toFixed(1)}×`}
					onchange={(v) => applyGain(v)}
					hint="Digital volume boost. Use if your microphone is too quiet."
				/>

				<RangeSlider
					label={t('lbl_rumble_filter') || 'Noise Filter (High-Pass)'}
					bind:value={rumbleFilterFreq.value}
					min={0}
					max={1000}
					step={50}
					format={(v) => `${Math.round(v)} Hz`}
					onchange={(v) => applyRumbleFilter(v)}
					hint="Removes wind and traffic noise below this frequency."
				/>
			</section>

			<!-- Spectrogram Controls -->
			<section class="settings-section">
				<span class="section-label">{t('sec_spectrogram') || 'Spectrogram'}</span>

				<RangeSlider
					label={t('lbl_duration') || 'Duration'}
					bind:value={specDuration.value}
					min={5}
					max={60}
					step={5}
					format={(v) => `${v} s`}
					hint="Length of the spectrogram history shown on screen."
				/>

				<span class="section-label" style="margin-top: 8px">{t('lbl_freq_range') || 'Frequency Range (Hz)'}</span>

				<RangeSlider
					label={t('lbl_min') || 'Min'}
					bind:value={specMinFreq.value}
					min={0}
					max={2000}
					step={100}
					format={(v) => `${Math.round(v)} Hz`}
					hint="Visible frequency range. Most bird calls are between 1 kHz and 10 kHz."
				/>

				<RangeSlider
					label={t('lbl_max') || 'Max'}
					bind:value={specMaxFreq.value}
					min={4000}
					max={15000}
					step={1000}
					format={(v) => `${Math.round(v)} Hz`}
				/>

				<RangeSlider
					label={t('lbl_grid_lines') || 'Grid Lines'}
					bind:value={specAxisTicks.value}
					min={2}
					max={10}
					step={1}
					format={(v) => `${v}`}
					hint="Number of frequency grid lines drawn on the spectrogram."
				/>

				<span class="section-label" style="margin-top: 8px">{t('lbl_amp_range') || 'Amplitude Range (dB)'}</span>

				<RangeSlider
					label={t('lbl_min_floor') || 'Min (Floor)'}
					bind:value={specMinDb.value}
					min={-180}
					max={-50}
					step={5}
					format={(v) => `${v} dB`}
					hint="Visible loudness range. Adjust to increase contrast."
				/>

				<RangeSlider
					label={t('lbl_max_ceiling') || 'Max (Ceiling)'}
					bind:value={specMaxDb.value}
					min={-80}
					max={0}
					step={5}
					format={(v) => `${v} dB`}
				/>
			</section>
		{/if}

		<button class="file-btn reset-btn" onclick={handleResetDefaults}>
			{t('btn_reset_defaults') || 'Reset to defaults'}
		</button>

		<button class="file-btn close-bottom-btn" onclick={onclose}>
			{t('btn_close') || 'Close'}
		</button>
	</div>
</aside>

<style>
	.overlay {
		position: fixed;
		inset: 0;
		background: rgba(42, 42, 50, 0.15);
		z-index: 200;
		animation: fadeIn 0.15s;
	}

	.drawer {
		position: fixed;
		top: 0;
		right: 0;
		height: 100vh;
		width: min(100%, 340px);
		background: var(--color-bg);
		border-left: 1px solid var(--color-ink-14);
		transform: translateX(100%);
		transition: transform 0.25s cubic-bezier(0.22, 0.68, 0.35, 1);
		z-index: 300;
		display: flex;
		flex-direction: column;
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	.drawer.open {
		transform: translateX(0);
	}

	.drawer-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: var(--gap-lg) var(--gap-xl);
		border-bottom: 1px solid var(--color-ink-14);
		flex-shrink: 0;
	}

	.close-btn {
		width: 28px;
		height: 28px;
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--color-ink-30);
		cursor: pointer;
		border: none;
		background: none;
		transition: color 0.12s;
	}

	.close-btn:hover {
		color: var(--color-ink-55);
	}

	.drawer-body {
		padding: var(--gap-lg) var(--gap-xl) var(--gap-2xl);
		display: flex;
		flex-direction: column;
		gap: var(--gap-lg);
	}

	.settings-section {
		display: flex;
		flex-direction: column;
		gap: var(--gap-md);
		padding-bottom: var(--gap-lg);
		border-bottom: 1px solid var(--color-ink-10);
	}

	.settings-section:last-of-type {
		border-bottom: none;
	}

	.geo-toggle-row {
		padding: var(--gap-sm) 0;
	}

	.select-group {
		display: flex;
		flex-direction: column;
		gap: var(--gap-xs);
	}

	/* Hover-reveal hints for toggle/select rows */
	.hintable {
		display: flex;
		flex-direction: column;
		gap: var(--gap-xs);
	}

	.inline-hint {
		font-size: 9px;
		line-height: 1.5;
		color: var(--color-ink-30);
		opacity: 0;
		max-height: 0;
		overflow: hidden;
		transition: opacity 0.2s ease, max-height 0.2s ease;
		pointer-events: none;
	}

	.hintable:hover .inline-hint {
		opacity: 1;
		max-height: 80px;
	}

	.close-bottom-btn {
		width: 100%;
		margin-top: var(--gap-sm);
	}

	.reset-btn {
		width: 100%;
	}
</style>
