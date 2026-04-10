<script lang="ts">
	interface Props {
		label: string;
		value: number;
		min: number;
		max: number;
		step: number;
		format?: (v: number) => string;
		onchange?: (v: number) => void;
		hint?: string;
	}

	let { label, value = $bindable(), min, max, step, format = (v) => String(v), onchange, hint }: Props = $props();

	function handleInput(e: Event) {
		const target = e.target as HTMLInputElement;
		value = parseFloat(target.value);
		onchange?.(value);
	}
</script>

<div class="range-slider">
	<div class="range-header">
		<span class="parameter-label">{label}</span>
		<span class="numeric-readout">{format(value)}</span>
	</div>
	<input
		type="range"
		{min}
		{max}
		{step}
		{value}
		oninput={handleInput}
	/>
	{#if hint}
		<p class="hint">{hint}</p>
	{/if}
</div>

<style>
	.range-slider {
		display: flex;
		flex-direction: column;
		gap: var(--gap-xs);
	}

	.range-header {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}

	.hint {
		font-size: 9px;
		line-height: 1.5;
		color: var(--color-ink-30);
		opacity: 0;
		max-height: 0;
		overflow: hidden;
		transition: opacity 0.2s ease, max-height 0.2s ease;
		pointer-events: none;
	}

	.range-slider:hover .hint {
		opacity: 1;
		max-height: 80px;
	}
</style>
