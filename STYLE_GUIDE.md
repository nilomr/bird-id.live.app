# Sonomaps — Style Guide & Tech Stack Notes

A reference for replicating the visual design and aesthetic of this app in new projects.

---

## Aesthetic

**Precision instrument on parchment.** The entire visual language reads as ink on paper — a cream background with monochrome charcoal marks at controlled opacities. There is one accent color (muted red) reserved exclusively for active/danger states. Everything else is a single ink tone at different transparencies. No gradients in the UI shell. No shadows. No rounded corners except on interactive controls.

The feel is scientific notation and fine technical drawing — think instrument panels, analogue gauges, and oscilloscope displays.

---

## Technology Stack

| Layer | Choice |
|---|---|
| Framework | SvelteKit 2 (Svelte 5, `runes: true`) |
| Build | Vite 7 + `@sveltejs/vite-plugin-svelte` |
| Language | TypeScript 5 (`strict`, `moduleResolution: bundler`) |
| 3D / WebGL | Three.js 0.183, `OrthographicCamera`, `OrbitControls` |
| Canvas 2D | Native browser API (oscilloscope, spectrogram, pitch gauge) |
| Adapter | `@sveltejs/adapter-auto` |
| Package manager | pnpm |
| SSR | Disabled (`export const ssr = false`) — fully client-side |

---

## Color Palette

All UI color derives from exactly two base values. Never introduce new hue values into the shell — opacity alone creates the full tonal range.

### Base values

| Name | Hex | RGB |
|---|---|---|
| `ink` | `#2a2a32` | `rgb(42, 42, 50)` |
| `cream` | `#f2ede4` | `rgb(242, 237, 228)` |
| `charcoal` (dark terminal) | `#14141c` | `rgb(20, 20, 28)` |
| `accent` | — | `rgb(160, 50, 50)` |

### Opacity scale for `ink`

These are the specific stops in use. Do not invent new opacity breakpoints — pick the nearest existing one.

| Alpha | Usage |
|---|---|
| `0.04–0.06` | Hover fills, subtle panel backgrounds |
| `0.08–0.10` | Grid lines, horizontal rules, center lines |
| `0.12–0.14` | Panel borders, input borders, dividers |
| `0.18–0.22` | Grid separators, axis lines, oscilloscope line |
| `0.28–0.35` | Panel labels, axis readouts, FPS overlay |
| `0.38–0.45` | Stroke outlines, trail markers, parameter labels |
| `0.48–0.55` | Toggle active state, primary interactive controls |

```css
/* Canonical CSS custom properties to set at :root or a layout wrapper */
--color-bg:        #f2ede4;
--color-ink:       rgba(42, 42, 50, 1);
--color-ink-05:    rgba(42, 42, 50, 0.05);
--color-ink-10:    rgba(42, 42, 50, 0.10);
--color-ink-14:    rgba(42, 42, 50, 0.14);
--color-ink-20:    rgba(42, 42, 50, 0.20);
--color-ink-30:    rgba(42, 42, 50, 0.30);
--color-ink-42:    rgba(42, 42, 50, 0.42);
--color-ink-55:    rgba(42, 42, 50, 0.55);
--color-accent:    rgba(160, 50, 50, 0.9);
--color-accent-bg: rgba(160, 50, 50, 0.06);
```

### GLSL shader palette (data visualization only)
The 3D particle system shifts between a warm brown and a cool ink-blue based on spectral data. This is intentionally kept out of the shell.

```glsl
vec3 palette(float t) {
    vec3 warm = vec3(0.17, 0.12, 0.09);  // ink-brown
    vec3 cool = vec3(0.06, 0.10, 0.20);  // ink-blue
    return mix(warm, cool, smoothstep(0.0, 1.0, t));
}
```

---

## Typography

Single typeface: **JetBrains Mono**. Load weights 300, 400, 500, 600 only. Fallback chain: `'SF Mono', 'Cascadia Code', 'Consolas', monospace`.

```html
<!-- Google Fonts import -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;600&display=swap" rel="stylesheet">
```

```css
body {
    font-family: 'JetBrains Mono', 'SF Mono', 'Cascadia Code', 'Consolas', monospace;
    -webkit-font-smoothing: antialiased;
}
```

### Type scale

All sizes are small and deliberate. Letter-spacing is the primary hierarchy tool — not size or weight.

| Role | Size | Weight | Letter-spacing | Notes |
|---|---|---|---|---|
| Brand / title (primary) | 15px | 600 | 6px | Uppercase |
| Brand / title (secondary) | 15px | 300 | 6px | Uppercase |
| Section label | 9px | 500 | 2.5px | Uppercase |
| Panel label | 10px | 500 | 2.5px | Uppercase |
| Panel sub-label | 9–10px | 500 | 2px | Uppercase |
| Status badge | 9px | 500 | 2px | Uppercase |
| Parameter label | 10px | 500 | 2px | Uppercase |
| Numeric readout | 10px | 400 | 1px | Tabular nums |
| Toggle button | 10px | 500 | 2px | Uppercase |
| Large numeric (gauge) | 24px | 300 | — | E.g. Hz value |
| Note name | 12px | 500 | — | |
| Axis overlay | 10px | 400 | 1.5px | |
| Design credit | 9px | 600/800 | 0.35px / 1.2px | |

**Mobile sizes** scale down by approximately 2px for screen-edge text.

```css
/* Recommended base text reset */
* {
    font-family: inherit;
    font-size: 10px;
    font-weight: 400;
    letter-spacing: 0;
    text-transform: uppercase;
    color: var(--color-ink-42);
    -webkit-font-smoothing: antialiased;
}
```

---

## Layout

### Desktop grid

The main surface is a CSS Grid where the **gap itself is the separator color**. There are no explicit border or divider elements between panels — the grid gap at 1px on a `rgb(42,42,50,0.18)` background creates every dividing line.

```css
main {
    display: grid;
    grid-template-columns: 1fr 1fr 0.55fr;
    grid-template-rows: 1fr auto;
    grid-template-areas:
        "mel traj radar"
        "ctrl ctrl ctrl";
    gap: 1px;
    background: rgba(42, 42, 50, 0.18);  /* gap color = separator */
    height: 100vh;
    overflow: hidden;
}

/* Panels sit on the cream background, erasing the gap inset */
.panel {
    background: var(--color-bg);
}
```

### Controls bar

```css
.controls-bar {
    display: flex;
    align-items: flex-end;
    gap: 18px;
    padding: 28px 28px 32px;
    --control-height: 28px;
}
```

### Spacing rhythm

| Token | Value | Usage |
|---|---|---|
| `--gap-xs` | 4px | Icon gaps, tight inline spacing |
| `--gap-sm` | 8px | Component internal gaps |
| `--gap-md` | 14px | Group gaps |
| `--gap-lg` | 18px | Control bar item spacing |
| `--gap-xl` | 28px | Panel padding |
| `--gap-2xl` | 32px | Panel bottom padding |

### Mobile layout

At ≤768px the grid collapses to a vertical flex column. Panels become cards in a horizontal swipe carousel.

```css
@media (max-width: 768px) {
    main {
        display: flex;
        flex-direction: column;
    }
    .cards-viewport {
        overflow: hidden;
        position: relative;
    }
    .cards-track {
        display: flex;
        flex-direction: row;
        margin-left: 14px;  /* peek effect */
        transition: transform 0.35s cubic-bezier(0.22, 0.68, 0.35, 1);
    }
    .card {
        width: calc(100vw - 28px);
        flex-shrink: 0;
    }
    .mobile-header {
        border-bottom: 1px solid rgba(42, 42, 50, 0.12);
        padding: 18px 14px 14px;
        font-size: 12px;
        letter-spacing: 5px;
    }
}
```

**Breakpoints**: 1200px (condense side panel), 960px (hide secondary info), 768px (mobile stack).

---

## Component Patterns

### Panel anatomy

Every panel has a consistent internal structure:

```
[section-label]          ← 9px, 2.5px tracking, ink-30
[canvas / main content]  ← flex: 1, fills remaining space
[sub-panel]              ← fixed % height (e.g. 10%, min 28px)
                           border-top: 1px solid ink-14
```

### Label

```css
.label {
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 2.5px;
    text-transform: uppercase;
    color: rgba(42, 42, 50, 0.30);
    padding: 8px 10px 6px;
    user-select: none;
}
```

### Status badge

```css
.status-badge {
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 2px;
    text-transform: uppercase;
    border: 1px solid rgba(42, 42, 50, 0.22);
    border-radius: 2px;
    padding: 3px 7px;
    color: rgba(42, 42, 50, 0.40);
    transition: color 0.2s, border-color 0.2s;
}
.status-badge.active {
    color: rgba(160, 50, 50, 0.9);
    border-color: rgba(160, 50, 50, 0.30);
}
```

### Toggle button group

```css
.toggle-group {
    display: flex;
    border: 1px solid rgba(42, 42, 50, 0.14);
    border-radius: 3px;
    overflow: hidden;
}
.toggle-btn {
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 2px;
    text-transform: uppercase;
    color: rgba(42, 42, 50, 0.35);
    background: transparent;
    border: none;
    padding: 0 10px;
    height: var(--control-height, 28px);
    cursor: pointer;
    transition: all 0.12s;
}
.toggle-btn.active {
    color: rgba(42, 42, 50, 0.55);
    background: rgba(42, 42, 50, 0.06);
}
```

### Custom range slider ("wheel")

```css
.slider-wheel {
    appearance: none;
    height: 20px;
    background: transparent;
    position: relative;
}
.slider-wheel::before {
    content: '';
    position: absolute;
    inset: 0;
    background: repeating-linear-gradient(
        to right,
        rgba(42, 42, 50, 0.22) 1px,
        transparent 1px,
        transparent 8px
    );
}
.slider-wheel::after {
    content: '';
    position: absolute;
    top: 50%; left: 0; right: 0;
    height: 1px;
    background: rgba(42, 42, 50, 0.10);
}
.slider-wheel::-webkit-slider-thumb {
    appearance: none;
    width: 2px;
    height: 20px;
    background: rgba(42, 42, 50, 0.55);
    border-radius: 1px;
    cursor: ew-resize;
}
```

### File / action button

```css
.file-btn {
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 2px;
    text-transform: uppercase;
    color: rgba(42, 42, 50, 0.42);
    background: transparent;
    border: 1px solid rgba(42, 42, 50, 0.14);
    border-radius: 3px;
    padding: 0 12px;
    height: var(--control-height, 28px);
    cursor: pointer;
    transition: border-color 0.12s;
}
.file-btn:hover {
    border-color: rgba(42, 42, 50, 0.30);
}
```

### Play / stop button

The primary action button uses `border-radius: 50%` and switches between play and stop states using the accent color.

```css
.play-btn {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    border: 1px solid rgba(42, 42, 50, 0.14);
    background: transparent;
    color: rgba(42, 42, 50, 0.45);
    cursor: pointer;
    transition: all 0.15s;
}
.play-btn.active {
    background: rgba(160, 50, 50, 0.06);
    border-color: rgba(160, 50, 50, 0.22);
    color: rgba(160, 50, 50, 0.80);
}
```

### `<select>` element

```css
select {
    appearance: none;
    font-family: inherit;
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 2px;
    text-transform: uppercase;
    color: rgba(42, 42, 50, 0.48);
    background: transparent;
    border: 1px solid rgba(42, 42, 50, 0.14);
    border-radius: 3px;
    padding: 0 24px 0 10px;
    height: var(--control-height, 28px);
    cursor: pointer;
    transition: border-color 0.12s;
}
select:focus { outline: none; border-color: rgba(42, 42, 50, 0.30); }
```

---

## Transitions & Animations

Keep animations short and functional. No decorative motion.

| Context | Value |
|---|---|
| Button / toggle state | `all 0.12s` or `all 0.15s` |
| Border-color on hover | `border-color 0.12s` |
| Status color change | `color 0.2s, border-color 0.2s` |
| Mobile card swipe | `transform 0.35s cubic-bezier(0.22, 0.68, 0.35, 1)` |
| Per-frame lerp (camera) | `α = 0.05` |
| Per-frame lerp (radar vertices) | `α = 0.18` |
| Per-frame lerp (network fade-in) | `exp(-dtMs / 140)` |

---

## Canvas / WebGL Rendering Conventions

- **Clear color**: always `#f2ede4` (cream) — matches the CSS background.
- **Guide/axes lines**: `0xd0ccc4` or `0xc8c3ba`, opacity 0.35–0.45 — secondary, never distracting.
- **Camera type**: `OrthographicCamera` for data displays (consistent scale regardless of zoom level).
- **Camera auto-follow**: ring buffer of recent positions, lerp α = 0.05.
- **Oscilloscope**: phosphor-persistence fade (`FADE = 0.35`); 3-pass line render (glow lw=5 → line lw=1.8 → bright lw=0.7) to create analogue CRT feel without color.
- **Spectrogram colormap**: cream → charcoal with smoothstep ramp `s = t²(3-2t)`.

---

## Do / Don't

| Do | Don't |
|---|---|
| Use opacity to create hierarchy | Introduce new hue values into the shell |
| Use letter-spacing for label prominence | Use font size as the primary hierarchy tool |
| Use the 1px gap trick for dividers | Add explicit `<hr>` or border-box dividers |
| Reserve accent color for state changes only | Use accent color decoratively |
| Keep controls at a fixed height (`--control-height`) | Let button heights vary between controls |
| Use `uppercase` + wide tracking for all labels | Mix case or reduce tracking on labels |
| Keep canvas/renderer clear color = CSS background | Let the canvas flicker on a different background |
| Use `OrthographicCamera` for data charts | Use `PerspectiveCamera` for flat 2D layouts |
| Animate at CSS duration ≤ 200ms | Use long easing transitions in the UI shell |
