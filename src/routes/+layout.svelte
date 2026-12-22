<script lang="ts">
	import '../app.css';
	import { dev } from '$app/environment';
	import { onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { DevOsSwitcher, SeoMetadata, SiteHeader } from '$lib/components/app';
	import { LANDING_HERO_UNVEIL } from '$lib/constants';
	import * as deviceStore from '$lib/stores/device/index.svelte';
	import { ModeWatcher } from 'mode-watcher';
	import { onMount } from 'svelte';

	let { children } = $props();

	const NAVIGATED_ATTRIBUTE = 'data-navigated';

	// Auxiliary pages are dead ends people are redirected to, not places to
	// navigate from, so they render without the site chrome. If this list ever
	// grows past a couple of entries, move the header into a (site) route group
	// instead.
	const CHROMELESS_ROUTES = ['/subscribed'];

	// Trailing slash stripped because whether one is present depends on the
	// host, not on us -- Mailcoach redirects to the bare /subscribed, but a
	// host that normalises to /subscribed/ would otherwise show the header.
	const showHeader = $derived(
		!CHROMELESS_ROUTES.includes(page.url.pathname.replace(/\/$/, '') || '/')
	);

	// The site's section a path is in, by its first segment: home, models, docs.
	const sectionOf = (url: URL | undefined) => url?.pathname.split('/')[1];

	// Client-side navigation skips the entrance animations and cross-fades
	// the pages instead (app.css), where the browser can -- only between
	// sections, so moving around the docs or the models stays instant.
	onNavigate((navigation) => {
		document.documentElement.toggleAttribute(NAVIGATED_ATTRIBUTE, true);

		if (
			!document.startViewTransition ||
			matchMedia('(prefers-reduced-motion: reduce)').matches ||
			sectionOf(navigation.from?.url) === sectionOf(navigation.to?.url)
		) {
			return;
		}

		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});

	const isHome = $derived(page.url.pathname === '/');

	onMount(() => {
		try {
			deviceStore.init();
		} catch (e) {
			console.error('[device] init failed:', e);
		}
	});
</script>

{#if showHeader}
	<!-- Named, so navigation's cross-fade leaves it in place. -->
	<div
		style:--unveil-step={LANDING_HERO_UNVEIL.page}
		class="site-header-bar unveil-fade [view-transition-name:site-header]"
	>
		<SiteHeader />
	</div>
{/if}

<SeoMetadata />

<ModeWatcher />

<!-- Every page fades in with the header; the homepage times its own parts. -->
<div style:--unveil-step={LANDING_HERO_UNVEIL.page} class={{ 'unveil-fade': !isHome }}>
	{@render children()}
</div>

{#if dev}
	<DevOsSwitcher />
{/if}
