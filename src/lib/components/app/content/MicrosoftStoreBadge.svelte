<script module lang="ts">
	// The badge is a web component from Microsoft's CDN. Its script is loaded
	// here rather than in app.html so pages without the badge don't fetch it;
	// this module-level promise keeps the homepage's two badges (hero and
	// closing CTA) to one script.
	const BADGE_SCRIPT = 'https://get.microsoft.com/badge/ms-store-badge.bundled.js';

	let badgeScript: Promise<void> | undefined;

	function loadBadge() {
		badgeScript ??= new Promise((resolve, reject) => {
			const script = document.createElement('script');

			script.type = 'module';
			script.src = BADGE_SCRIPT;
			script.onload = () => resolve();
			script.onerror = () => reject(new Error(`Could not load ${BADGE_SCRIPT}`));
			document.head.appendChild(script);
		});

		return badgeScript;
	}
</script>

<script lang="ts">
	// The Windows app's download button: Microsoft's own Store badge
	// (github.com/microsoft/app-store-badge), so the install goes through the
	// Store rather than a direct .msixbundle download.
	import { mode } from 'mode-watcher';
	import { onMount } from 'svelte';

	const STORE_URL =
		'https://apps.microsoft.com/detail/9PPPSM6Q21Q6?mode=direct&cid=llama.app.install&referrer=appbadge&source=llama.app';

	// The badge's `theme` names the badge's own colors, not the page's:
	// "dark" is the dark badge for light pages, "light" the light badge for
	// dark pages. `mode` is the site's resolved theme (ModeWatcher's class),
	// so the badge follows the site's toggle rather than the OS setting that
	// the badge's own "auto" would read. "auto" covers the server render,
	// before ModeWatcher resolves the mode.
	const theme = $derived(
		mode.current === 'dark' ? 'light' : mode.current === 'light' ? 'dark' : 'auto'
	);

	// The HTML-only badge's image (see the badge's README), matching the
	// theme above. It's the same file the web component loads, so the
	// fallback costs no extra request once the badge upgrades.
	const fallbackImage = $derived(
		theme === 'light'
			? 'https://get.microsoft.com/images/en-us%20light.svg'
			: 'https://get.microsoft.com/images/en-us%20dark.svg'
	);

	onMount(() => {
		loadBadge().catch((error) => console.error('[ms-store-badge]', error));
	});
</script>

<!-- window-mode="direct" downloads the portable installer on Windows (and
     opens the web listing elsewhere); productname is part of the direct
     installer's filename. No hover animation: the badge sits beside the
     site's own buttons, which don't move. -->
<ms-store-badge
	productid="9PPPSM6Q21Q6"
	productname="Llama App"
	cid="llama.app.install"
	window-mode="direct"
	{theme}
	animation="off"
	size="large"
>
	<!-- Until the badge's script upgrades the element (or if it can't load),
	     this is the HTML-only badge: a plain link and image, so the Windows
	     CTA still works without JavaScript. The shadow root hides it once
	     the component is defined. -->
	<a href={STORE_URL} target="_blank" rel="noreferrer">
		<img src={fallbackImage} alt="Get Llama App from the Microsoft Store" />
	</a>
</ms-store-badge>

<style>
	/* The badge's large image is 104px tall by default; 56px matches the
	   site's size="xl" buttons (h-14). The width follows the artwork, since
	   localized badges are wider than English's 161×44 (German is 183×44);
	   the fallback image reserves that space before the script loads. */
	ms-store-badge {
		display: inline-block;
		height: 56px;
	}

	ms-store-badge::part(img) {
		height: 56px;
	}

	ms-store-badge a,
	ms-store-badge img {
		display: block;
		height: 56px;
		width: auto;
	}
</style>
