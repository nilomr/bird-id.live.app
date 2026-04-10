<script lang="ts">
	import { getAnalyser, getAudioContext } from '$lib/audio/engine';
	import { specMinFreq, specMaxFreq, specMinDb, specMaxDb, specDuration, specAxisTicks } from '$lib/stores/settings.svelte';
	import { audioState } from '$lib/stores/audio.svelte';
	import { spectrogramClock } from '$lib/stores/spectrogram-clock.svelte';

	const SAMPLE_RATE = 48000;

	let canvas: HTMLCanvasElement;
	let ctx: CanvasRenderingContext2D | null = null;
	let animationId: number | null = null;

	// SVG axis overlay
	const AXIS_STRIP_W = 50;
	const AXIS_PAD_TOP = 14;
	const AXIS_PAD_BOTTOM = 14;
	const AXIS_LINE_X = 40;
	const LABEL_X = 34;
	let svgW = $state(0);
	let svgH = $state(0);

	function freqLabel(hz: number): string {
		if (hz === 0) return '0';
		if (hz >= 1000) {
			const k = hz / 1000;
			return k % 1 === 0 ? `${k}k` : `${k.toFixed(1)}k`;
		}
		return `${hz}`;
	}

	let axisTicks = $derived.by(() => {
		if (!svgH) return [];
		const steps = specAxisTicks.value;
		const maxFreq = specMaxFreq.value;
		const usableH = svgH - AXIS_PAD_TOP - AXIS_PAD_BOTTOM;
		return Array.from({ length: steps + 1 }, (_, i) => {
			const ratio = i / steps;
			const freq = maxFreq * ratio;
			const y = svgH - AXIS_PAD_BOTTOM - ratio * usableH;
			return { y, label: freqLabel(freq) };
		});
	});

	// ImageData buffer for direct pixel manipulation
	let imageData: ImageData | null = null;
	let pixels32: Uint32Array | null = null;
	let canvasW = 0;
	let canvasH = 0;

	// Timing: monotonic clock, no AudioContext drift
	let lastFrameTime = 0;
	let pixelsPerSecond = 0;

	// Exported for overlay sync
	export function getScrollPixelsPerSecond(): number {
		return pixelsPerSecond;
	}

	// 256-entry RGBA colormap LUT (cream → charcoal, smoothstep)
	const COLOR_LUT = new Uint32Array(256);
	{
		const CREAM_R = 242, CREAM_G = 237, CREAM_B = 228;
		const CHAR_R = 20, CHAR_G = 20, CHAR_B = 28;
		for (let i = 0; i < 256; i++) {
			const t = i / 255;
			const s = t * t * (3 - 2 * t); // smoothstep
			const r = Math.round(CREAM_R + (CHAR_R - CREAM_R) * s);
			const g = Math.round(CREAM_G + (CHAR_G - CREAM_G) * s);
			const b = Math.round(CREAM_B + (CHAR_B - CREAM_B) * s);
			// Pack as ABGR for little-endian Uint32Array view of ImageData
			COLOR_LUT[i] = (255 << 24) | (b << 16) | (g << 8) | r;
		}
	}

	// Cream background as packed ABGR
	const CREAM_PACKED = COLOR_LUT[0];

	function resize() {
		if (!canvas) return;
		const dpr = window.devicePixelRatio || 1;
		const cssW = canvas.clientWidth || 600;
		const cssH = canvas.clientHeight || 220;
		const w = Math.floor(cssW * dpr);
		const h = Math.floor(cssH * dpr);

		// Preserve existing image data if possible
		const oldImageData = imageData;
		const oldW = canvasW;
		const oldH = canvasH;

		canvas.width = w;
		canvas.height = h;
		canvasW = w;
		canvasH = h;

		ctx = canvas.getContext('2d', { willReadFrequently: false });
		if (!ctx) return;

		// Create fresh ImageData buffer
		imageData = ctx.createImageData(w, h);
		pixels32 = new Uint32Array(imageData.data.buffer);

		// Fill with cream
		pixels32.fill(CREAM_PACKED);

		// Restore old content (scaled if needed)
		if (oldImageData && oldW > 0 && oldH > 0) {
			// Create a temporary canvas to blit old data, then draw scaled
			const tmp = new OffscreenCanvas(oldW, oldH);
			const tmpCtx = tmp.getContext('2d');
			if (tmpCtx) {
				tmpCtx.putImageData(oldImageData, 0, 0);
				ctx.drawImage(tmp, 0, 0, oldW, oldH, 0, 0, w, h);
				// Re-read into our buffer
				imageData = ctx.getImageData(0, 0, w, h);
				pixels32 = new Uint32Array(imageData.data.buffer);
			}
		}

		// Update timing
		pixelsPerSecond = w / specDuration.value;

	}

	// Reusable Float32Array for frequency data (avoid per-frame allocation)
	let freqData: Float32Array | null = null;

	function clearSpectrogramBuffer() {
		if (!ctx || !imageData || !pixels32) return;
		pixels32.fill(CREAM_PACKED);
		ctx.putImageData(imageData, 0, 0);
	}

	function drawFrame() {
		animationId = requestAnimationFrame(drawFrame);
		const analyser = getAnalyser();
		if (!analyser || !ctx || !imageData || !pixels32) return;

		const w = canvasW;
		const h = canvasH;
		if (!w || !h) return;

		// Allocate frequency buffer once
		if (!freqData || freqData.length !== analyser.frequencyBinCount) {
			freqData = new Float32Array(analyser.frequencyBinCount);
		}
		analyser.getFloatFrequencyData(freqData as Float32Array<ArrayBuffer>);

		// Monotonic timing
		const now = performance.now();
		if (lastFrameTime === 0) {
			lastFrameTime = now;
			spectrogramClock.tick(now);
			return;
		}

		const elapsed = (now - lastFrameTime) / 1000; // seconds
		pixelsPerSecond = w / specDuration.value;
		const columnDurationMs = 1000 / pixelsPerSecond;
		let columnsNeeded = Math.floor(elapsed * pixelsPerSecond);
		if (columnsNeeded <= 0) return;

		// Cap to prevent mega-shifts after tab switch / dropped frames.
		// IMPORTANT: advance lastFrameTime only by what was actually drawn —
		// this keeps the visual clock in sync with detection lane positions.
		const columnsDrawn = Math.min(columnsNeeded, 3);
		lastFrameTime += columnsDrawn * columnDurationMs;

		// Publish the visual "now" for detection lanes to read.
		spectrogramClock.tick(lastFrameTime);

		// Frequency bin mapping
		const nyquist = SAMPLE_RATE / 2;
		const bufLen = analyser.frequencyBinCount;
		const minFreq = 0;
		const startBin = Math.max(0, Math.floor((minFreq / nyquist) * bufLen));
		const endBin = Math.min(bufLen - 1, Math.floor((specMaxFreq.value / nyquist) * bufLen));
		const binCount = endBin - startBin + 1;
		const dbMin = specMinDb.value;
		const dbRange = specMaxDb.value - dbMin;
		const invDbRange = dbRange !== 0 ? 1 / dbRange : 0;

		// Shift pixels left using Uint32Array.copyWithin — one op per row
		for (let row = 0; row < h; row++) {
			const rowStart = row * w;
			pixels32.copyWithin(rowStart, rowStart + columnsDrawn, rowStart + w);
		}

		// Write new columns
		for (let c = 0; c < columnsDrawn; c++) {
			const x = w - columnsDrawn + c;

			// Fill column with cream first
			for (let row = 0; row < h; row++) {
				pixels32[row * w + x] = CREAM_PACKED;
			}

			// Write frequency bins
			for (let i = startBin; i <= endBin; i++) {
				let norm = (freqData[i] - dbMin) * invDbRange;
				if (norm < 0) norm = 0;
				else if (norm > 1) norm = 1;
				norm = norm * norm * (3 - 2 * norm); // extra smoothstep for contrast
				const lutIndex = (norm * 255 + 0.5) | 0;

				const relIndex = i - startBin;
				const yBottom = h * (1 - relIndex / binCount);
				const yTop = h * (1 - (relIndex + 1) / binCount);
				const y0 = yTop | 0;
				const y1 = (yBottom + 0.5) | 0;

				const color = COLOR_LUT[lutIndex];
				for (let y = y0; y < y1; y++) {
					pixels32[y * w + x] = color;
				}
			}
		}

		// Single putImageData call per frame
		ctx.putImageData(imageData, 0, 0);
	}

	function startAnimation() {
		if (animationId) return;
		lastFrameTime = 0;
		pixelsPerSecond = canvasW / specDuration.value;
		clearSpectrogramBuffer();
		animationId = requestAnimationFrame(drawFrame);
	}

	function stopAnimation() {
		if (animationId) {
			cancelAnimationFrame(animationId);
			animationId = null;
		}
	}

	$effect(() => {
		if (canvas) {
			resize();
			const handler = () => resize();
			window.addEventListener('resize', handler);
			return () => window.removeEventListener('resize', handler);
		}
	});

	$effect(() => {
		if (audioState.isListening) {
			startAnimation();
		} else {
			stopAnimation();
		}
		return () => stopAnimation();
	});
</script>

<div class="spectrogram-container">
	<canvas bind:this={canvas} class="spectrogram-canvas"></canvas>
	<svg
		class="axis-overlay"
		bind:clientWidth={svgW}
		bind:clientHeight={svgH}
		aria-hidden="true"
	>
		<defs>
			<clipPath id="axis-clip">
				<rect x="0" y="0" width={AXIS_STRIP_W} height={svgH} />
			</clipPath>
		</defs>
		<!-- Solid axis strip background -->
		<rect class="axis-bg" x="0" y="0" width={AXIS_STRIP_W} height={svgH} />
		<!-- Divider between axis strip and spectrogram -->
		<line class="axis-border"
			x1={AXIS_STRIP_W + 0.5} y1="0"
			x2={AXIS_STRIP_W + 0.5} y2={svgH}
		/>
		<!-- Vertical scale rule -->
		<line class="axis-scale"
			x1={AXIS_LINE_X + 0.5} y1={AXIS_PAD_TOP}
			x2={AXIS_LINE_X + 0.5} y2={svgH - AXIS_PAD_BOTTOM}
		/>
		<!-- Tick marks and labels clipped inside the strip -->
		<g clip-path="url(#axis-clip)">
			{#each axisTicks as tick}
				<line class="axis-tick"
					x1={AXIS_LINE_X - 4} y1={tick.y + 0.5}
					x2={AXIS_LINE_X} y2={tick.y + 0.5}
				/>
				<text class="axis-label" x={LABEL_X} y={tick.y}>{tick.label}</text>
			{/each}
		</g>
	</svg>
</div>

<style>
	.spectrogram-container {
		position: relative;
		width: 100%;
		height: 100%;
		min-height: 0;
		background: var(--color-bg);
	}

	.spectrogram-canvas {
		width: 100%;
		height: 100%;
		display: block;
		image-rendering: pixelated;
		cursor: crosshair;
	}

	.axis-overlay {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		overflow: hidden;
	}

	.axis-bg {
		fill: var(--color-bg);
	}

	.axis-border,
	.axis-scale {
		stroke: rgba(42, 42, 50, 0.14);
		stroke-width: 1;
	}

	.axis-tick {
		stroke: rgba(42, 42, 50, 0.20);
		stroke-width: 1;
	}

	.axis-label {
		font-size: 10px;
		font-family: 'JetBrains Mono', monospace;
		font-weight: 400;
		fill: rgba(42, 42, 50, 0.55);
		text-anchor: end;
		dominant-baseline: middle;
	}
</style>
