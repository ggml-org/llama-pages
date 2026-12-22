<script lang="ts" module>
	// The apps the hero's picture can show.
	const HeroApp = { MAC: 'mac', WINDOWS: 'windows' } as const;

	type HeroApp = (typeof HeroApp)[keyof typeof HeroApp];
</script>

<script lang="ts">
	import Logo from '../misc/Logo.svelte';
	import MacStatusIcon from '../misc/MacStatusIcon.svelte';
	import LandingHeroTerminal from './LandingHeroTerminal.svelte';
	import {
		MacMenu,
		type MacMenuPart,
		type MacMenuRow,
		ToggleGroup,
		WindowsTray,
		type WindowsTrayEntry,
		type WindowsTrayModel,
		type WindowsTrayPart
	} from '@ggml-org/llama-ui';
	import { BatteryCharging, ChevronUp, Volume2, Wifi } from '@lucide/svelte';
	import appleIcon from '$lib/assets/apple-icon.svg?raw';
	import { logoFor } from '$lib/assets/logos';
	import windowsIcon from '$lib/assets/windows-icon.svg?raw';
	import {
		LANDING_HERO_MARKS,
		LANDING_HERO_UNVEIL,
		LANDING_MENU_INSTALLED,
		LANDING_MENU_RECOMMENDED,
		LANDING_TRAY_MORE,
		type LandingCatalogModel,
		type LandingMenuModel
	} from '$lib/constants';
	import type { Snippet } from 'svelte';

	// A callout's text, marker and part pulse all start on this step.
	const calloutStep = (n: number) =>
		step(LANDING_HERO_UNVEIL.callouts + (n - 1) * LANDING_HERO_UNVEIL.calloutGap);

	// The app shown to "other" visitors: moves "other" between the Mac and
	// Windows parts' `data-os-only`.
	let shown = $state<HeroApp>(HeroApp.MAC);
	const macOnly = $derived(shown === HeroApp.MAC ? 'mac other' : 'mac');
	const windowsOnly = $derived(shown === HeroApp.WINDOWS ? 'windows other' : 'windows');

	// After a switch, show the picture at once instead of replaying the opening.
	let switched = $state(false);
	const step = (n: number) => (switched ? 0 : n);

	// Linux's step numbers shown in the terminal so far; null shows every step.
	let terminalMarks = $state<number[] | null>(null);
	const waiting = (n: number) => (terminalMarks && !terminalMarks.includes(n) ? '' : undefined);

	// Llama's item: muted unless a model is loaded.
	const anyLoaded = LANDING_MENU_INSTALLED.some((m) => m.loaded);
	function show(app: string) {
		// Pressing the selected item again yields no value; ignore it.
		if (app !== HeroApp.MAC && app !== HeroApp.WINDOWS) {
			return;
		}

		shown = app;
		switched = true;
	}

	function menuRow(m: LandingMenuModel): MacMenuRow {
		return {
			active: m.loaded,
			audio: m.audio,
			logo: logoFor(m.brand),
			name: m.name,
			params: m.params,
			quant: m.quant,
			subtitle: m.ctx ? `${m.size}  ∣  ${m.ctx} ctx` : m.size,
			tags: m.tags,
			vision: m.vision
		};
	}

	const trayModel = (m: LandingMenuModel): WindowsTrayModel => ({
		name: m.name,
		size: m.size,
		tags: [m.params, m.quant, ...(m.tags ?? [])],
		vision: m.vision
	});

	// The tray puts these logos on a white plate, as the app does.
	const TRAY_PLATES: Record<string, WindowsTrayEntry['plate']> = {
		'Liquid AI': 'round',
		Meta: 'square'
	};

	const trayEntry = (m: LandingCatalogModel): WindowsTrayEntry => ({
		about: m.about ?? '',
		logo: logoFor(m.brand),
		name: m.name,
		plate: TRAY_PLATES[m.brand],
		sizes: m.params
	});
</script>

<!-- Markers undo the picture's zoom so they match the callouts' size. -->
{#snippet heroMark(part: MacMenuPart | WindowsTrayPart)}
	{@const mark = LANDING_HERO_MARKS[part]}
	{#if mark}
		<span
			style:--unveil-step={calloutStep(mark.n)}
			class="step-marker unveil-fade ring-2 ring-background [zoom:calc(1/var(--hero-zoom,1))] {mark.side ===
			'left'
				? '-translate-x-1'
				: 'translate-x-1'}">{mark.n}</span
		>
	{/if}
{/snippet}

<!-- A callout: its number and its words. -->
{#snippet callout(n: number, words: Snippet)}
	<li data-waiting={waiting(n)} style:--unveil-step={calloutStep(n)} class="unveil-fade">
		<div class="flex gap-3">
			<span class="step-marker">{n}</span>
			{@render words()}
		</div>
	</li>
{/snippet}

<!-- A callout's words for the visitors `os` names: a title over a muted line. -->
{#snippet text(os: string, title: string, body: string | Snippet)}
	<span data-os-only={os}>
		<span class="block text-base leading-6 font-semibold">{title}</span>
		<span class="mt-1 block text-base leading-relaxed text-foreground/70"
			>{#if typeof body === 'string'}{body}{:else}{@render body()}{/if}</span
		>
	</span>
{/snippet}

<!-- "Mac" for Mac visitors, "computer" for everyone else. -->
{#snippet macOr()}<span data-os-only="mac">Mac</span><span data-os-only="windows linux other"
		>computer</span
	>{/snippet}

<!-- 2. Hero shot: the Mac menu, the Windows tray flyout or, on Linux, a
     terminal, with numbered callouts. -->
<section class="pb-24">
	<!-- Linux's terminal is wider than the menus, so its two columns start at lg.
	     One height for every OS: the Mac and Windows pictures, the tallest, get less padding.
	     Linux's wider padding on the left puts its steps where the menus' sit. -->
	<div
		style:--unveil-step={LANDING_HERO_UNVEIL.rest}
		data-switched={switched || undefined}
		class="hero-panel @container relative grid unveil-fade grid-cols-1 gap-6 overflow-hidden rounded-2xl bg-(image:--gradient-day-sky) p-6 md:min-h-136 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-x-10 md:p-12 in-data-[os=mac]:md:py-7 in-data-[os=windows]:md:py-7 in-data-[os=linux]:md:max-lg:grid-cols-1 in-data-[os=linux]:xl:pl-34 dark:bg-(image:--gradient-night-sky)"
	>
		<!-- App switcher for visitors offered both apps. -->
		<div data-os-only="other" class="app-switcher order-first flex justify-center md:col-span-2">
			<ToggleGroup.Root aria-label="App shown" type="single" bind:value={() => shown, show}>
				<ToggleGroup.Item class="gap-2 px-3" value={HeroApp.MAC}>
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					<span class="mb-0.5 [&>svg]:size-3.5">{@html appleIcon}</span>
					Mac
				</ToggleGroup.Item>
				<ToggleGroup.Item class="gap-2 px-3" value={HeroApp.WINDOWS}>
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					<span class="[&>svg]:size-3.5">{@html windowsIcon}</span>
					Windows
				</ToggleGroup.Item>
			</ToggleGroup.Root>
		</div>
		<!-- macOS menu bar; the menu hangs from Llama's item, its first. As
			     wide as the menu below lg; from lg, every item with one gap, so
			     the bar runs on past the menu. Logo sizes itself from
			     --logo-height. -->
		<div
			data-os-only={macOnly}
			aria-hidden="true"
			class="mac-picture flex w-75 flex-col gap-2.5 justify-self-center [zoom:var(--hero-zoom,1)] max-sm:[--hero-zoom:0.92] md:self-start lg:w-max"
		>
			<div
				style:--unveil-step={step(LANDING_HERO_UNVEIL.rest)}
				class="menu-strip flex unveil-fade items-center justify-between text-xs font-medium text-foreground/85 lg:justify-start lg:gap-4.5"
			>
				<!-- Llama's item; its highlight arrives with the menu. -->
				<span class="relative isolate flex h-[22px] items-center px-3">
					<span
						style:--unveil-step={step(LANDING_HERO_UNVEIL.menu)}
						class="menu-highlight absolute inset-0 -z-10 unveil-fade rounded-full bg-white/20"
					></span>
					<!-- Half strength with no model loaded, as the app draws it. -->
					<span class={['flex', !anyLoaded && 'opacity-50']}><Logo --logo-height="0.84rem" /></span>
				</span>

				<!-- Bluetooth and Focus only where the bar has room. -->
				<MacStatusIcon name="bluetooth" class="max-lg:hidden @max-2xl:hidden" />
				<MacStatusIcon name="wifi" />
				<!-- Focus, off. -->
				<MacStatusIcon name="moon" class="opacity-40 max-lg:hidden @max-2xl:hidden" />
				<MacStatusIcon name="sound" />
				<MacStatusIcon name="battery" />
				<MacStatusIcon name="spotlight" />
				<MacStatusIcon name="controlCenter" />

				<!-- The date only where there's room for it. -->
				<span>Wed <span class="max-sm:hidden">Sep 23&nbsp;</span>10:24</span>
			</div>

			<!-- Animate the menu itself: fading a wrapper breaks its backdrop blur. -->
			<div
				style:--unveil-step={step(LANDING_HERO_UNVEIL.menu)}
				class="mac-menu w-75 [--unveil-transform:var(--unveil-open)] *:origin-top-left *:unveil"
			>
				<MacMenu
					annotate={heroMark}
					installed={LANDING_MENU_INSTALLED.map(menuRow)}
					recommended={LANDING_MENU_RECOMMENDED.map(menuRow)}
				/>
			</div>
		</div>
		<!-- Windows flyout over the tray. 417px, as measured off the app;
		     zoomed to match the Mac menu's 300px (0.66 on phones). -->
		<div
			data-os-only={windowsOnly}
			aria-hidden="true"
			class="flex w-[417px] flex-col gap-3 justify-self-center [--hero-zoom:0.72] [zoom:var(--hero-zoom)] max-sm:[--hero-zoom:0.66]"
		>
			<div
				style:--unveil-step={step(LANDING_HERO_UNVEIL.menu)}
				class="windows-tray [--unveil-transform:var(--unveil-open)] *:origin-bottom-right *:unveil"
			>
				<WindowsTray
					annotate={heroMark}
					catalog={[...LANDING_MENU_RECOMMENDED, ...LANDING_TRAY_MORE].map(trayEntry)}
					installed={LANDING_MENU_INSTALLED.map(trayModel)}
				/>
			</div>

			<!-- The tray; the mask fades it in so it reads as part of a taskbar. -->
			<div
				style:--unveil-step={step(LANDING_HERO_UNVEIL.rest)}
				class="flex h-12 unveil-fade items-center justify-end rounded-r-lg border border-l-0 border-white/10 bg-black/60 mask-[linear-gradient(to_right,transparent,black_45%)] px-1 font-['Segoe_UI_Variable_Text','Segoe_UI',system-ui,sans-serif] text-xs text-white/85 backdrop-blur-xl"
			>
				<span class="flex items-center gap-1">
					<ChevronUp class="mx-1 size-4" />
					<span class="relative isolate flex h-9 items-center px-2">
						<span
							style:--unveil-step={step(LANDING_HERO_UNVEIL.menu)}
							class="absolute inset-0 -z-10 unveil-fade rounded-md bg-white/10"
						></span>
						<Logo --logo-height="0.75rem" />
					</span>
					<span class="flex h-9 items-center gap-2.5 rounded-md px-2">
						<Wifi class="size-4" />
						<Volume2 class="size-4" />
						<BatteryCharging class="size-4" />
					</span>
					<span class="flex flex-col items-end px-1 leading-4">
						<span>10:24 AM</span>
						<span>9/23/2026</span>
					</span>
				</span>
			</div>
		</div>

		<div
			data-os-only="linux"
			style:--unveil-step={step(LANDING_HERO_UNVEIL.menu)}
			class="contents *:unveil"
		>
			<LandingHeroTerminal bind:marks={terminalMarks} />
		</div>

		<!-- The callouts, numbered to match the markers. -->
		<ol
			class="callouts flex max-w-md flex-col gap-8 md:order-first md:justify-self-center in-data-[os=linux]:md:max-lg:order-none"
		>
			{#snippet chatMac()}Chat with any model in your browser. Like ChatGPT, but on your
				{@render macOr()}.{/snippet}
			{#snippet words1()}
				{@render text(macOnly, 'Open chat', chatMac)}
				{@render text(
					windowsOnly,
					'Chat with your models',
					'Run one and chat, or press Alt + Space in any app. Like ChatGPT, but on your PC.'
				)}
				{@render text(
					'linux',
					'A local API',
					'One command runs the server. It speaks the OpenAI API, so coding agents, editors, and scripts just work.'
				)}
			{/snippet}
			{@render callout(1, words1)}
			{#snippet words2()}
				{@render text(
					'linux',
					'Chat in your browser',
					'The server comes with a full chat UI. Like ChatGPT, but on your computer.'
				)}
				{@render text(
					macOnly,
					'A local API',
					'Your apps connect here. It speaks the OpenAI API, so coding agents, editors, and scripts just work.'
				)}
				{@render text(
					windowsOnly,
					'A local API',
					'Llama runs the server for you. It speaks the OpenAI API, so coding agents, editors, and scripts just work.'
				)}
			{/snippet}
			{@render callout(2, words2)}
			{#snippet fitsMac()}Models that fit your {@render macOr()}, one click to install. Llama picks
				the settings.{/snippet}
			{#snippet words3()}
				{@render text(macOnly, 'Recommended for your Mac', fitsMac)}
				{@render text(
					windowsOnly,
					'Good models to start with',
					'Picks from llama.app’s catalog, one click to install. Or search all of Hugging Face.'
				)}
				{@render text(
					'linux',
					'Or chat in your terminal',
					'The other command starts a chat right where you typed it.'
				)}
			{/snippet}
			{@render callout(3, words3)}
		</ol>
	</div>
</section>

<style>
	/* Taller than the tray's own 560px, so the picture is as tall as the Mac
	   menu's (485px at the 0.72 zoom); the catalog shows more models. */
	.windows-tray :global(.flyout:not(.only-card)) {
		height: 614px;
	}

	/* On Linux, a step shows once its number appears in the terminal. */
	li > :global(*) {
		transition: opacity 500ms;
	}

	:global([data-os='linux']) li[data-waiting] > :global(*) {
		opacity: 0;
	}
</style>
