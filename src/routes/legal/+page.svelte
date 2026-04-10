<script lang="ts">
	import Header from '$lib/components/Header.svelte';
</script>

<svelte:head>
	<title>Legal Notice — BirdNET Live</title>
</svelte:head>

<div class="page-wrapper">
	<Header />
	<div class="legal-page">
	<header class="page-header">
		<h1 class="page-title">Privacy & Legal Notice</h1>
	</header>

	<section class="content-section">
		<h2 class="section-heading">Privacy Notice</h2>

		<h3 class="sub-heading">Controller</h3>
		<p class="body-text">Responsible for this website including corresponding subpages/subdomains is:</p>
		<address class="body-text">
			Chemnitz University of Technology<br />
			represented by the Rector<br /><br />
			Prof. Dr. Gerd Strohmeier<br />
			Straße der Nationen 62<br />
			09111 Chemnitz, Germany<br />
			Email: <a href="mailto:rektor@tu-chemnitz.de">rektor@tu-chemnitz.de</a><br />
			Phone: +49 371 531-10000<br />
			Web: <a href="https://www.tu-chemnitz.de/" rel="noopener">https://www.tu-chemnitz.de/</a>
		</address>

		<h3 class="sub-heading">Data Protection Officer</h3>
		<address class="body-text">
			Ines Maria Tacke<br />
			Thüringer Weg 7<br />
			09126 Chemnitz<br />
			Email: <a href="mailto:datenschutzbeauftragter@tu-chemnitz.de">datenschutzbeauftragter@tu-chemnitz.de</a><br />
			Phone: +49 371 531-12030
		</address>

		<h3 class="sub-heading">Visiting the website</h3>
		<p class="body-text">
			When visiting this website, the following data is automatically collected and stored for a maximum of 15 days:
			IP address, User-Agent string, Referrer URL, Date and time.
		</p>
		<p class="body-text">
			These data have a personal reference due to the combination of time and IP address, but are necessary to identify
			potential disruptors and thus ensure trouble-free operation.
		</p>

		<h3 class="sub-heading">Information, blocking, and deletion</h3>
		<p class="body-text">
			Upon written or text-form request, we will inform you at any time about which personal data we have stored about you.
			You also have the right to request the correction, blocking, or deletion of this data.
		</p>
	</section>

	<div class="divider"></div>

	<section class="content-section">
		<h2 class="section-heading">Legal Notice (Impressum)</h2>

		<h3 class="sub-heading">Chair Media Informatics</h3>
		<address class="body-text">
			Chemnitz University of Technology<br />
			Straße der Nationen 62<br />
			09111 Chemnitz<br />
			Phone: +49 371 531-25780<br />
			Email: <a href="mailto:mi@informatik.tu-chemnitz.de">mi@informatik.tu-chemnitz.de</a>
		</address>

		<h3 class="sub-heading">Technical implementation (§ 18 Abs. 2 MStV)</h3>
		<address class="body-text">
			Dr. Stefan Kahl<br />
			Chair Media Informatics<br />
			Chemnitz University of Technology<br />
			Straße der Nationen 62, 09111 Chemnitz<br />
			Email: <a href="mailto:stefan.kahl@informatik.tu-chemnitz.de">stefan.kahl@informatik.tu-chemnitz.de</a>
		</address>

		<h3 class="sub-heading">VAT Identification Number</h3>
		<p class="body-text">VAT ID No. DE 140857609</p>
	</section>
	</div>
</div>

<style>
	.page-wrapper {
		display: flex;
		flex-direction: column;
		height: 100%;
		overflow: hidden;
	}

	.legal-page {
		padding: var(--gap-xl);
		max-width: 700px;
		flex: 1;
		min-height: 0;
		overflow-y: auto;
	}

	.page-header {
		margin-bottom: var(--gap-xl);
	}

	.page-title {
		font-size: 15px;
		font-weight: 600;
		letter-spacing: 6px;
		text-transform: uppercase;
		color: var(--color-ink-55);
	}

	.content-section {
		margin-bottom: var(--gap-lg);
	}

	.section-heading {
		font-size: 10px;
		font-weight: 500;
		letter-spacing: 2.5px;
		text-transform: uppercase;
		color: var(--color-ink-42);
		margin-bottom: var(--gap-md);
	}

	.sub-heading {
		font-size: 10px;
		font-weight: 500;
		letter-spacing: 2px;
		text-transform: uppercase;
		color: var(--color-ink-42);
		margin-top: var(--gap-md);
		margin-bottom: var(--gap-sm);
	}

	.body-text {
		font-size: 10px;
		font-weight: 400;
		letter-spacing: 0.5px;
		color: var(--color-ink-30);
		line-height: 1.7;
		text-transform: none;
		margin-bottom: var(--gap-sm);
		font-style: normal;
	}

	address {
		font-style: normal;
	}

	.divider {
		height: 1px;
		background: var(--color-ink-10);
		margin: var(--gap-xl) 0;
	}

	@media (max-width: 768px) {
		.legal-page {
			padding: var(--gap-md);
		}
	}
</style>
