<script lang="ts">
	import { page } from '$app/state';
	import { t } from '$lib/stores/i18n.svelte';

	interface Props {
		onsettings?: () => void;
	}

	let { onsettings }: Props = $props();

	const navItems = [
		{ href: '/', key: 'nav_live', label: 'Live' },
		{ href: '/explore', key: 'nav_explore', label: 'Explore' },
		{ href: '/about', key: 'nav_about', label: 'About' }
	];
</script>

<header class="header">
	<a href="/" class="brand">
		<span class="brand-primary">BirdNET</span>
		<span class="brand-sep">/</span>
		<span class="brand-secondary">Live</span>
	</a>

	<nav class="nav">
		{#each navItems as item}
			{@const active = page.url.pathname === item.href || (item.href !== '/' && page.url.pathname.startsWith(item.href))}
			<a href={item.href} class="nav-link" class:active>
				{t(item.key) || item.label}
			</a>
		{/each}
	</nav>

	{#if onsettings}
		<button class="settings-btn control-btn" onclick={onsettings}>
			Settings
		</button>
	{:else}
		<div class="header-spacer" aria-hidden="true"></div>
	{/if}
</header>

<style>
	.header {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		padding-top: 12px;
		border-bottom: none;
		background: var(--color-panel-strong);
		flex-shrink: 0;
		user-select: none;
		height: 40px;
	}

	.brand {
		display: flex;
		align-items: baseline;
		gap: 2px;
		text-decoration: none;
		justify-self: start;
	}

	.brand-primary {
		font-size: 15px;
		font-weight: 600;
		letter-spacing: 6px;
		text-transform: uppercase;
		color: var(--color-ink-42);
	}

	.brand-sep {
		font-size: 11px;
		font-weight: 300;
		color: var(--color-ink-20);
		margin: 0 2px;
	}

	.brand-secondary {
		font-size: 15px;
		font-weight: 300;
		letter-spacing: 6px;
		text-transform: uppercase;
		color: var(--color-ink-42);
	}

	.nav {
		display: flex;
		gap: var(--gap-md);
		justify-self: center;
	}

	.nav-link {
		font-size: 10px;
		font-weight: 500;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: var(--color-ink-42);
		text-decoration: none;
		padding: 4px 0;
		border-bottom: 1px solid transparent;
		transition: color 0.12s, border-color 0.12s;
	}

	.nav-link:hover {
		color: var(--color-ink-55);
	}

	.nav-link.active {
		color: var(--color-ink-55);
		border-bottom-color: var(--color-ink-42);
	}

	.settings-btn {
		height: 24px;
		justify-self: end;
	}

	.header-spacer {
		width: 1px;
		height: 1px;
		justify-self: end;
	}

	@media (max-width: 480px) {
		.brand-primary {
			font-size: 10px;
			letter-spacing: 0.22em;
		}
		.brand-secondary, .brand-sep {
			display: none;
		}
	}
</style>
