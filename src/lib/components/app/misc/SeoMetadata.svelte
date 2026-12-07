<script lang="ts">
	import { page } from '$app/state';
	import iconDark from '$lib/assets/brand/icon-dark.svg?url';
	import iconLight from '$lib/assets/brand/icon-light.svg?url';
	import {
		OG_IMAGE_ALT,
		OG_IMAGE_PATH,
		SITE_DESCRIPTION,
		SITE_TITLE,
		SITE_URL
	} from '$lib/constants';

	// A page can override the share preview with `seo` in its load data (the
	// docs pages do); anything it leaves out falls back to the homepage's.
	const title = $derived(page.data.seo?.title ?? SITE_TITLE);
	const description = $derived(page.data.seo?.description ?? SITE_DESCRIPTION);
	// generated share card (scripts/og-images.js), its text is the page title
	const image = $derived(SITE_URL + (page.data.seo?.image ?? OG_IMAGE_PATH));
	const imageAlt = $derived(page.data.seo?.image ? title : OG_IMAGE_ALT);
	// trailing slash dropped so the homepage stays https://llama.app
	const url = $derived(SITE_URL + page.url.pathname.replace(/\/$/, ''));

	function updateFavicon() {
		const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
		const link = document.querySelector("link[rel='icon']") as HTMLLinkElement | null;

		if (link) {
			link.href = dark ? iconDark : iconLight;
		}
	}

	$effect(() => {
		const mql = window.matchMedia('(prefers-color-scheme: dark)');

		function handleChange() {
			updateFavicon();
		}

		mql.addEventListener('change', handleChange);
		updateFavicon();

		return () => {
			mql.removeEventListener('change', handleChange);
		};
	});
</script>

<svelte:head>
	<link rel="icon" href={iconLight} />

	<!-- No `<title>` or description here: each page sets its own (see
	     site.constants.ts). -->
	<meta property="og:type" content="website" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={url} />
	<!-- Absolute: Open Graph requires it, and some scrapers (X's) don't
	     resolve a relative path, so the preview would show no image. -->
	<meta property="og:image" content={image} />
	<meta property="og:image:alt" content={imageAlt} />

	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={image} />
</svelte:head>
