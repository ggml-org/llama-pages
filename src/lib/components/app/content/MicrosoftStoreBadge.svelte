<script module lang="ts">
	// The badge is a web component from Microsoft's CDN. Its script is added
	// here rather than in app.html so pages without the badge don't fetch it;
	// the module-level flag keeps the homepage's two badges (hero and closing
	// CTA) to one script.
	let badgeScriptAdded = false;

	function loadBadge() {
		if (badgeScriptAdded) {
			return;
		}

		badgeScriptAdded = true;

		const script = document.createElement('script');

		script.type = 'module';
		script.src = 'https://get.microsoft.com/badge/ms-store-badge.bundled.js';
		document.head.appendChild(script);
	}
</script>

<script lang="ts">
	// The Windows app's download button: Microsoft's own Store badge
	// (github.com/microsoft/app-store-badge), so the install goes through the
	// Store rather than a direct .msixbundle download.
	import { mode } from 'mode-watcher';
	import { onMount } from 'svelte';

	// The OSes to show the badge on, as its `data-os-only` (see app.css).
	let { os }: { os: string } = $props();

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

	// Only Windows visitors get the badge's script (and the two iframes it
	// adds): it's what makes the badge download the installer, which only
	// Windows can run. Everyone else who sees the badge (phones, unrecognized
	// systems) gets the HTML-only one below, which opens the Store listing.
	// `data-os` is set before the first paint (see app.html).
	onMount(() => {
		if (document.documentElement.dataset.os !== 'windows') {
			return;
		}

		loadBadge();
	});

	// Plausible can't count the upgraded badge on its own: its image lives in
	// the badge's shadow root, isn't a link, and the download is started by
	// the badge's script -- so neither the outbound-link nor the file-download
	// goal ever sees it. Clicks still bubble out of the shadow root, so the
	// host element reports them as a custom event (a goal of the same name in
	// Plausible's site settings makes it show up in the dashboard).
	function trackClick() {
		(window as { plausible?: (event: string) => void }).plausible?.('Windows Download');
	}
</script>

<!-- window-mode="direct" downloads the Store's small installer (an .exe)
     on Windows, and opens the web listing elsewhere; productname is part
     of the installer's filename. No hover animation: the badge sits beside the
     site's own buttons, which don't move. -->
<ms-store-badge
	data-os-only={os}
	productid="9PPPSM6Q21Q6"
	productname="Llama App"
	cid="llama.app.install"
	window-mode="direct"
	{theme}
	animation="off"
	size="large"
	onclick={trackClick}
>
	<!-- Until the badge's script upgrades the element (or if it can't load),
	     this is the HTML-only badge: a plain link and image, so the Windows
	     CTA still works without JavaScript. The shadow root hides it once
	     the component is defined. -->
	<a href={STORE_URL} target="_blank" rel="noreferrer">
		<!-- The HTML-only badge's images (see the badge's README): the dark
		     badge for the light theme, the light one for the dark theme. Both
		     are in the markup and CSS shows the one for the site's theme, so
		     the right one shows from the first paint -- a src picked in script
		     would keep the server render's (theme-less) choice, since
		     hydration doesn't update src. Lazy, so only the shown one is
		     fetched, and on Mac and Linux, where the badge is hidden, neither. -->
		<img
			class="badge-dark"
			src="https://get.microsoft.com/images/en-us%20dark.svg"
			alt="Get Llama App from the Microsoft Store"
			loading="lazy"
		/>
		<img
			class="badge-light"
			src="https://get.microsoft.com/images/en-us%20light.svg"
			alt="Get Llama App from the Microsoft Store"
			loading="lazy"
		/>
	</a>
</ms-store-badge>

<style>
	/* The badge is 48px tall to match the site's size="lg" buttons (h-12)
	   beside it; its large image is 104px by default. The width is the
	   English artwork's 161×44, so it's known before the image loads
	   (localized badges are wider: German is 183×44).

	   The artwork draws a faint outline around its fill (about 1.1px at
	   this size), with tighter corners than the buttons -- rounded like
	   them, it showed as a grey edge. So the image is drawn 50px tall and
	   pulled 2px up and left inside a 46px box with the buttons' corners,
	   which cuts the outline off: what shows is the fill alone, the same
	   46px with 9px corners as a solid button's visible fill (its
	   rounded-lg corners sit outside a transparent 1px border). The box,
	   not a clip-path on the image, does the cutting because the browser
	   snaps a box's edges to whole pixels, like the buttons' -- a clip-path
	   edge at a fractional position blurs into a grey line. */
	ms-store-badge,
	ms-store-badge img {
		--store-badge-width: calc(50px * 161 / 44);
	}

	ms-store-badge {
		display: inline-block;
		min-width: calc(var(--store-badge-width) - 4px);
		height: 46px;
		background: var(--action-primary);
		margin: 1px 0;
		overflow: hidden;
		border-radius: calc(var(--radius) - 1px);
		vertical-align: top;
	}

	ms-store-badge::part(img),
	ms-store-badge img {
		height: 50px;
		width: auto;
		/* Tailwind's base styles cap images at their container's width, which
		   would squeeze the fallback image into the 4px narrower box and leave
		   the outline showing on the right. */
		max-width: none;
		margin: -2px;
		border-radius: 0;
	}

	ms-store-badge img {
		width: var(--store-badge-width);
		overflow: hidden;
	}

	/* Which fallback image shows (see the markup): the dark badge, or the
	   light one on the site's dark theme. */
	.badge-dark,
	:global(.dark) .badge-light {
		display: block;
	}

	.badge-light,
	:global(.dark) .badge-dark {
		display: none;
	}
</style>
