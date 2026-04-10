<script lang="ts">
	import { t } from '$lib/stores/i18n.svelte';
	import Header from '$lib/components/Header.svelte';

	function share() {
		if (navigator.share) {
			navigator.share({
				title: 'BirdNET Live',
				text: t('share_msg_text') || 'Check out this real-time bird ID app!',
				url: window.location.origin
			});
		}
	}
</script>

<svelte:head>
	<title>Share — BirdNET Live</title>
</svelte:head>

<div class="page-wrapper">
	<Header />
	<div class="share-page">
		<span class="panel-label">{t('share_title') || 'Share BirdNET Live'}</span>

		<div class="qr-container">
			<img src="/img/qrcode.png" alt="QR Code for BirdNET Live" class="qr-image" />
		</div>

		<p class="body-text">{t('share_desc') || 'Scan this code to open the app on another device.'}</p>

		<button class="file-btn" onclick={share}>
			{t('share_btn_link') || 'Share Link'}
		</button>
	</div>
</div>

<style>
	.page-wrapper {
		display: flex;
		flex-direction: column;
		height: 100%;
		overflow: hidden;
	}

	.share-page {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: var(--gap-xl);
		gap: var(--gap-lg);
		text-align: center;
		flex: 1;
		min-height: 0;
		overflow-y: auto;
	}

	.qr-container {
		border: 1px solid var(--color-ink-14);
		padding: var(--gap-lg);
	}

	.qr-image {
		max-width: 300px;
		width: 100%;
		height: auto;
	}

	.body-text {
		font-size: 10px;
		font-weight: 400;
		letter-spacing: 0.5px;
		color: var(--color-ink-30);
		text-transform: none;
	}
</style>
