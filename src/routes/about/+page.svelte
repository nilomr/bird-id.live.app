<script lang="ts">
	import { t } from '$lib/stores/i18n.svelte';
	import Header from '$lib/components/Header.svelte';
</script>

<svelte:head>
	<title>About — BirdNET Live</title>
</svelte:head>

<div class="page-wrapper">
	<div class="about-page">
	<Header />
	<header class="page-header">
		<h1 class="page-title">{t('about_title') || 'About BirdNET Live'}</h1>
		<p class="page-subtitle">{t('about_subtitle') || 'Real-time bird sound identification running entirely in your web browser.'}</p>
	</header>

	<div class="content-grid">
		<div class="main-content">
			<section class="content-section">
				<h2 class="section-heading">{t('about_demo_title') || 'What is this demo?'}</h2>
				<p class="body-text">{@html t('about_demo_p1') || 'BirdNET Live is an experimental PWA that runs ML models in the browser using TensorFlow.js.'}</p>
				<p class="body-text">{@html t('about_demo_p2') || 'No audio data is sent to a server.'}</p>
			</section>

			<section class="content-section">
				<h2 class="section-heading">{t('about_birdnet_title') || 'What is BirdNET?'}</h2>
				<p class="body-text">{@html t('about_birdnet_p1') || 'BirdNET is a research platform by Cornell Lab of Ornithology and Chemnitz University of Technology.'}</p>
				<p class="body-text">{@html t('about_birdnet_p2') || 'It identifies more than 6,000 bird species worldwide.'}</p>
				<a href="https://birdnet.cornell.edu/" target="_blank" rel="noopener" class="file-btn" style="margin-top: var(--gap-sm);">
					{t('about_btn_official') || 'Visit Official BirdNET Website'}
				</a>
			</section>

			<section class="content-section">
				<h2 class="section-heading">{t('about_how_title') || 'How the Detection Works'}</h2>
				<div class="steps">
					{#each [
						{ num: '01', title: t('about_step1_title') || 'Audio Capture', desc: t('about_step1_desc') || '' },
						{ num: '02', title: t('about_step2_title') || 'Spectrogram Generation', desc: t('about_step2_desc') || '' },
						{ num: '03', title: t('about_step3_title') || 'Neural Network Inference', desc: t('about_step3_desc') || '' },
						{ num: '04', title: t('about_step4_title') || 'Post-Processing', desc: t('about_step4_desc') || '' }
					] as step}
						<div class="step">
							<span class="step-number">{step.num}</span>
							<div class="step-content">
								<span class="step-title">{step.title}</span>
								<p class="body-text">{@html step.desc}</p>
							</div>
						</div>
					{/each}
				</div>
			</section>

			<section class="content-section">
				<h2 class="section-heading">{t('about_contact_title') || 'Contact'}</h2>
				<p class="body-text">{t('about_contact_desc') || 'Questions about BirdNET research, tools, or collaborations:'}</p>
				<p class="body-text"><a href="mailto:ccb-birdnet@cornell.edu">ccb-birdnet@cornell.edu</a></p>
			</section>

			<section class="content-section">
				<a href="/legal" class="body-text">{t('about_privacy_link') || 'Privacy Policy & Legal Notice'}</a>
			</section>
		</div>

		<aside class="sidebar">
			<div class="sidebar-card">
				<span class="panel-label">{t('about_github_title') || 'BirdNET Live on GitHub'}</span>
				<p class="body-text">{t('about_github_desc') || 'Source code available on GitHub.'}</p>
				<a href="https://github.com/birdnet-team/real-time-pwa" target="_blank" rel="noopener" class="file-btn">
					{t('about_btn_repo') || 'View Repository'}
				</a>
			</div>
		</aside>
	</div>
	</div>
</div>

<style>
	.page-wrapper {
		display: flex;
		flex-direction: column;
		height: 100%;
		overflow: hidden;
	}

	.about-page {
		padding: 0 clamp(12px, 8vw, 10em) 28px;
		flex: 1;
		min-height: 0;
		overflow-y: auto;
	}

	.page-header {
		margin: var(--gap-2xl) 0 var(--gap-2xl);
		padding-bottom: var(--gap-xl);
		border-bottom: 1px solid var(--color-ink-08);
	}

	.page-title {
		font-size: 15px;
		font-weight: 600;
		letter-spacing: 6px;
		text-transform: uppercase;
		color: var(--color-ink-55);
		margin-bottom: var(--gap-sm);
	}

	.page-subtitle {
		font-size: 10px;
		font-weight: 400;
		letter-spacing: 1.5px;
		color: var(--color-ink-30);
		max-width: 52ch;
	}

	.content-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 220px;
		gap: clamp(28px, 4vw, 56px);
	}

	.main-content {
		min-width: 0;
	}

	.content-section {
		padding: var(--gap-xl) 0;
	}

	.content-section:first-child {
		padding-top: 0;
	}

	.section-heading {
		font-size: 10px;
		font-weight: 500;
		letter-spacing: 2.5px;
		text-transform: uppercase;
		color: var(--color-ink-42);
		margin-bottom: var(--gap-md);
	}

	.body-text {
		font-size: 10px;
		font-weight: 400;
		letter-spacing: 0.5px;
		color: var(--color-ink-42);
		line-height: 1.8;
		text-transform: none;
		margin-bottom: var(--gap-sm);
	}

	:global(.body-text strong) {
		font-weight: 500;
		color: var(--color-ink-55);
	}

.steps {
		display: flex;
		flex-direction: column;
		gap: var(--gap-lg);
	}

	.step {
		display: flex;
		gap: var(--gap-md);
	}

	.step-number {
		font-size: 10px;
		font-weight: 300;
		letter-spacing: 1px;
		color: var(--color-ink-20);
		flex-shrink: 0;
		width: 20px;
		padding-top: 1px;
	}

	.step-title {
		font-size: 10px;
		font-weight: 500;
		letter-spacing: 2px;
		text-transform: uppercase;
		color: var(--color-ink-55);
		display: block;
		margin-bottom: 4px;
	}

	.sidebar {
		padding-top: 0;
	}

	.sidebar-card {
		border: 1px solid var(--color-ink-14);
		padding: var(--gap-lg);
		position: sticky;
		top: 0;
	}

	.sidebar-card .panel-label {
		display: block;
		margin-bottom: var(--gap-md);
	}

	@media (max-width: 768px) {
		.content-grid {
			grid-template-columns: 1fr;
		}

		.sidebar {
			padding-top: 0;
		}
	}
</style>
