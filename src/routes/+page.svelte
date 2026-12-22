<script lang="ts">
	// The homepage.
	//
	// Who it's for: mostly developers, but developers who are new to local
	// AI. The 10M-users goal means most visitors are *not* local-model
	// enthusiasts, and being a developer doesn't change that -- they know
	// what an API is, not what quantization or context size to pick. So the
	// page assumes technical comfort but no local-AI knowledge, and it
	// frames Llama as a platform from the very top -- chat is shown as one
	// app among several that use the same local model, never as the product
	// itself.
	//
	// Section order follows the questions a visitor asks, in order:
	//   1. What is this?            -- hero text: a tiny menu bar app, two uses
	//   2. What does it look like?  -- the real menu, with numbered callouts
	//   3. How is it a platform?    -- "Like OpenAI": chat for you, API for apps
	//   4. Is it hard?              -- "Nothing to set up": what Llama tunes
	//   5. Is it heavy?             -- 4 MB, models stored once, unloads when idle
	//   6. Will it run on my Mac?   -- models by memory tier
	//   7. Can I build on it?       -- the API, and why not bundle your own
	//   8. How do I get it?         -- the app, or the engine on its own
	//
	// The page adapts to the visitor's OS: Mac visitors get the Mac app,
	// Windows visitors the Windows app, Linux visitors the CLI, and everyone
	// else (phones, crawlers) both apps. The hero shot has a Mac and a Windows
	// version, and a terminal for Linux; the other pictures and most of the
	// facts are the Mac app's, since that's the reference design the Windows
	// app is following; for other visitors the copy says "your computer"
	// rather than "your Mac". The switching is done with `data-os-only` (see
	// app.css) rather than in Svelte, so the prerendered page never flashes
	// the wrong OS's button before hydration.
	//
	// The page is written out here, with snippets for what repeats; only the
	// hero's picture and the shared chrome are components
	// (components/app/landing). The content is in
	// constants/landing.constants.ts.
	import {
		Badge,
		Button,
		ModelFamilyCard,
		summarizeSizes,
		SyntaxHighlightedCode,
		Tooltip
	} from '@ggml-org/llama-ui';
	import { ArrowRight, ArrowUpRight, Check, FileText, Package } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import appleIcon from '$lib/assets/apple-icon.svg?raw';
	import macAppIcon from '$lib/assets/brand/app-icon-mac.png';
	import { logoFor } from '$lib/assets/logos';
	import { families, makerOrgFor, minMemGB, paramsFor, slugify } from '$lib/catalog';
	import {
		CopyButton,
		IntroVideoButton,
		LandingCommand,
		LandingHeroShot,
		LandingSection,
		LlamaLockup,
		MicrosoftStoreBadge
	} from '$lib/components/app';
	import {
		LANDING_API_CALL,
		LANDING_APP_SIZE,
		LANDING_BREW_COMMAND,
		LANDING_CLI_INSTALL,
		LANDING_CLIENTS,
		LANDING_CTA_CLASS,
		LANDING_DIAGRAM_APPS,
		LANDING_EXAMPLE_MODEL,
		LANDING_EXAMPLE_MODEL_GB,
		LANDING_EXAMPLE_MODEL_SIZE,
		LANDING_HERO_UNVEIL,
		LANDING_MENU_INSTALLED,
		LANDING_PICKS,
		LANDING_SH_INSTALL,
		LANDING_SHARED_BY,
		LANDING_TUNED,
		LLAMA_CPP_REPO_URL,
		MACOS_REPO_URL,
		SITE_DESCRIPTION,
		SITE_TITLE,
		WINDOWS_REPO_URL
	} from '$lib/constants';
	import type { Snippet } from 'svelte';

	// -- "Open source" link -------------------------------------------------------
	//
	// The repo behind what each OS is offered (see the hero's reassurances).
	// Switched with `data-os-only` (see app.css), so the prerendered page never
	// flashes the wrong link.
	const sourceRepos = [
		{ os: 'mac other', url: MACOS_REPO_URL },
		{ os: 'windows', url: WINDOWS_REPO_URL },
		{ os: 'linux', url: LLAMA_CPP_REPO_URL }
	];

	// "Like OpenAI": the API's wire glows this long after the chat's.
	const PLATFORM_WIRE_STAGGER_MS = 600;

	// Models by memory, from the catalog, so they can't drift from what the
	// app decides.
	const picks = LANDING_PICKS.flatMap((p) => {
		const f = families.find((f) => f.name === p.family);

		return f ? [{ ...p, f }] : [];
	});

	// Stored once: each tool's wire glows this long after the one before.
	const STORAGE_WIRE_STAGGER_MS = 300;
	// The wires' box: its height (h-7), where they turn (h-2.5, on the turn's
	// 1px border), and how far either side of the middle they land.
	const WIRES_HEIGHT = 28;
	const TURN_Y = 9.5;
	const LANDING_OFFSET = 8.5;
	// The chips' gap (gap-1.5), for where each chip's middle is.
	const CHIP_GAP = 6;

	let wiresWidth = $state(0);

	// The wires as the borders draw them, in pixels, from each tool down to
	// the model: what the glow runs along.
	const wires = $derived.by(() => {
		const chip = (wiresWidth - 2 * CHIP_GAP) / 6;
		const mid = wiresWidth / 2;

		return [
			`M${chip + 0.5} 0V${TURN_Y}H${mid - LANDING_OFFSET}V${WIRES_HEIGHT}`,
			`M${mid + 0.5} 0V${WIRES_HEIGHT}`,
			`M${wiresWidth - chip - 0.5} 0V${TURN_Y}H${mid + LANDING_OFFSET}V${WIRES_HEIGHT}`
		];
	});
</script>

<svelte:head>
	<title>{SITE_TITLE}</title>
	<meta name="description" content={SITE_DESCRIPTION} />
</svelte:head>

<!-- "Mac" for Mac visitors and `other` for everyone else, for copy that
     addresses the visitor's computer ("your Mac" / "your computer"). -->
{#snippet macOr(other: string)}<span data-os-only="mac">Mac</span><span
		data-os-only="windows linux other">{other}</span
	>{/snippet}

<!-- A heading's words: the first bold, the rest muted. -->
{#snippet emphasis(strong: string, rest: string)}
	<span class="font-bold">{strong}</span>
	<span class="font-normal text-muted-foreground">{rest}</span>
{/snippet}

<!-- The parameter-count chip next to a model's name, styled like the
     app's: a tinted, bordered capsule. Used wherever the page shows a
     model with its size, so the same model looks the same everywhere.
     Normal weight even next to a medium-weight name, as in the app.
     The app's faint tint and edge too, rather than the page's chip
     colors: with `border-border` it read heavier than the app's. -->
{#snippet paramsChip(params: string)}
	<span
		class="rounded-[5px] border border-foreground/10 bg-foreground/4 px-1.5 text-[11px] leading-4 font-normal text-muted-foreground"
		>{params}</span
	>
{/snippet}

<!-- A model's logo, name and params chip. -->
{#snippet modelName(m: { brand: string; name: string; params: string }, className: string)}
	<span class="flex items-center gap-2 {className}">
		<span
			aria-hidden="true"
			class="flex size-6 shrink-0 items-center justify-center rounded-full bg-foreground/6 [&_svg]:size-3.5"
		>
			<!-- eslint-disable-next-line svelte/no-at-html-tags -->
			{@html logoFor(m.brand)}
		</span>
		{m.name}
		{@render paramsChip(m.params)}
	</span>
{/snippet}

<!-- The download buttons, one per app, each shown on its own OS. Phones
     and unrecognized systems get both, so visitors learn what there is
     for their computer. Linux has no app yet and gets the CLI instead
     (see the hero). The Mac button opens its download page, which starts
     the download and shows the setup steps (see routes/download); the
     Windows app comes from the Microsoft Store, whose badge downloads the
     Store's small installer (an .exe) on Windows and opens the listing
     elsewhere. The badge can't say Windows 11, so the reassurances line
     below does. -->
{#snippet downloadButtons()}
	<Button
		data-os-only="mac other"
		href={resolve('/download/[os]', { os: 'mac' })}
		size="lg"
		class={LANDING_CTA_CLASS}
	>
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		<span class="mb-0.5">{@html appleIcon}</span>
		Download for Mac
	</Button>
	<MicrosoftStoreBadge os="windows other" />
{/snippet}

<!-- A wire with an arrowhead, a glow running down it. -->
{#snippet wire(delay: number)}
	<span
		aria-hidden="true"
		style:--wire-delay="{delay}ms"
		class="relative mx-auto block h-4 w-px wire-glow bg-foreground/25 after:absolute after:-bottom-px after:-left-[3px] after:border-x-[3.5px] after:border-t-[5px] after:border-x-transparent after:border-t-foreground/25"
	></span>
{/snippet}

<!-- One way to use Llama: kicker, title, picture and small print. -->
{#snippet useCard(kicker: string, title: string, like: string, picture: Snippet, footnote: Snippet)}
	<div class="site-card flex flex-col gap-5 rounded-xl p-6">
		<div>
			<p class="figure-kicker">{kicker}</p>
			<h3 class="mt-1 text-xl font-semibold">
				{title} <span class="font-normal text-muted-foreground">· {like}</span>
			</h3>
		</div>
		{@render picture()}
		<p class="text-sm text-muted-foreground">{@render footnote()}</p>
	</div>
{/snippet}

<!-- A fact: its drawing on a card, hidden from screen readers as the text
     says it, and its words under it. `framed` sets the drawing on a tile. -->
{#snippet fact(title: string, body: string, art: Snippet, framed: boolean)}
	<div class="flex flex-col gap-5">
		<div
			aria-hidden="true"
			class={[
				'site-card flex h-60 items-center justify-center rounded-xl text-xs',
				framed ? 'p-4' : 'p-6'
			]}
		>
			{#if framed}
				<span class="w-full rounded-lg site-tile p-3">{@render art()}</span>
			{:else}
				{@render art()}
			{/if}
		</div>
		<div class="px-1">
			<h3 class="font-semibold">{title}</h3>
			<p class="mt-1 leading-relaxed text-foreground/70">{body}</p>
		</div>
	</div>
{/snippet}

<!-- A selling point after a muted check; `os` limits it (`data-os-only`). -->
{#snippet checkItem(body: Snippet, os?: string)}
	<li data-os-only={os} class="flex gap-2">
		<Check class="mt-0.5 size-4 shrink-0 text-muted-foreground" />
		<span>{@render body()}</span>
	</li>
{/snippet}

<!-- An underlined link with an arrow. -->
{#snippet arrowLink(href: string, label: string)}
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- callers pass a resolve()d href -->
	<a {href} class="inline-flex items-center gap-1.5 text-sm font-medium underline">
		{label}
		<ArrowRight class="size-3.5" />
	</a>
{/snippet}

<!-- Two text colors only. Content -- headings and the paragraphs under them --
     uses the default foreground, softened to `text-foreground/70` for the
     short bodies under a callout's or card's title (never gray: they're
     still content). `text-muted-foreground` is for asides: small print,
     captions, labels, and the UI inside mockups. Section intros are
     `text-lg`, and h2s set their own leading, since the global `leading-7`
     heading rule (app.css) would otherwise cramp them when they wrap.

     The rest of the page's primitives, so new parts can reuse them:
     - Type: `text-xs`, `text-sm`, `text-base`, `text-lg`/`text-xl` for
       intros, `text-3xl` for h2s. 15px is for controls (buttons, the
       header's nav); 11px and 13px only in the app mockups, the params
       chip, and code (the terminal, command chips). Titles are
       `font-semibold`.
     - Boxes: `site-card` (app.css), Llama UI's card surface with a
       stronger edge and the model cards' quieter fill, so every card on
       the page shares one base, and `site-tile` for the parts inside one,
       one step up from it; lines inside them are `--site-line`. On the
       page itself, a borderless `bg-foreground/6` tint. The exceptions are
       the model parts the mockups share: the params chip, and the menu's
       `bg-foreground/6` logo circles, reused as-is wherever a model logo
       has one.
     - Shapes: the design system's radii, cards `rounded-xl p-6`, panels
       inside them `rounded-lg`, chips and tiles `rounded-md`; no pills.
     - Spacing: sections `py-20`, a section's header `mb-10` above its
       content, an h2 or h3 `gap-4` above its text, cards `gap-4` apart.
     - Figures follow the design system's (Llama UI's Storybook ›
       Philosophy): mono kicker labels (`figure-kicker`: 11px, uppercase,
       tracked), wires with arrowheads, no pills. They stay in the neutral
       grays, with two accents only where they say something: cinder for
       the programs in the command chips, and the design system's info
       blue (`--fill-info` on its info surface and line) on what Llama
       itself does: the bundle diagram's Llama strip, the "Auto" choices
       and the idle chart. Other blues are the app's own UI, inside the
       mockups, and the hero's sky. -->
<main class="mx-auto w-full max-w-6xl px-6 md:px-12">
	<!-- 1. Hero. The headline stays emotional and short; the subline does
	     the explaining: what it physically is (a tiny menu bar app), what it
	     does (runs models), and the two ways to use it (chat, other apps).
	     The OpenAI comparison is left to section 3, where there's room to
	     explain it -- in one line it confuses anyone who knows OpenAI only
	     as ChatGPT.

	     The subline names the app the visitor can get: the Mac one on a Mac,
	     the Windows one on Windows, and both elsewhere. The Windows app isn't
	     tiny (it's a .NET app, tens of MB), so its line doesn't say so.
	     Linux, which has no app, gets a line of its own. Arrival order is in
	     LANDING_HERO_UNVEIL. -->
	<section class="flex flex-col items-center gap-7 pt-10 pb-12 text-center md:pt-12">
		<!-- Who makes it, not what it's built on: any local AI app can say
		     "built on llama.cpp", only Llama can say it's by the llama.cpp
		     team. Hugging Face stays, since newcomers are more likely to know
		     it than llama.cpp. "And Hugging Face", not "at": "the llama.cpp
		     team at Hugging Face" can read as Hugging Face's own team that
		     works on llama.cpp, apart from the main one. "And" names both as
		     makers, without the longer "now part of Hugging Face".
		     "Team", not "the makers of": the app didn't start with
		     llama.cpp's authors, but that team builds and maintains it now.
		     "llama.cpp" links to its repo, so the proof (the project itself,
		     its stars) is one click from the claim. Only that word is the link:
		     the whole badge would promise a page about the team. It's
		     llama.cpp's lockup, the icon glyph and its mono name, as in the
		     light section, underlined on hover. -->
		<!-- The fade is on a wrapper: hydration rebuilds the badge (a
		     <svelte:element>), which would restart it, after it ended in Firefox. -->
		<div style:--unveil-step={LANDING_HERO_UNVEIL.page} class="unveil-fade">
			<Badge variant="secondary" class="rounded-full px-3 py-1">
				By the
				<a
					href="https://github.com/ggml-org/llama.cpp"
					target="_blank"
					rel="noopener"
					class="hover:underline"><LlamaLockup product="llama.cpp" /></a
				> team and Hugging Face
			</Badge>
		</div>

		<!-- 2.5rem on phones rather than text-5xl: at 48px "On your computer."
		     wraps, and the headline runs to three lines. -->
		<h1
			class="text-[2.5rem] leading-[1.02] font-semibold tracking-[-0.04em] text-balance sm:text-6xl md:text-7xl"
		>
			<span style:--unveil-step={LANDING_HERO_UNVEIL.headline} class="block unveil-fade"
				>Your AI.</span
			>
			<span style:--unveil-step={LANDING_HERO_UNVEIL.headline} class="block unveil-fade"
				>On your computer.</span
			>
		</h1>

		<p
			style:--unveil-step={LANDING_HERO_UNVEIL.rest}
			class="max-w-3xl unveil-fade text-lg leading-relaxed text-balance md:text-xl"
		>
			<span data-os-only="mac">
				Llama is a tiny menu bar app that runs the latest open models on your Mac.
			</span>
			<span data-os-only="windows">
				Llama is a system tray app that runs the latest open models on your PC.
			</span>
			<span data-os-only="other">
				Llama is an app for Mac and Windows that runs the latest open models on your computer.
			</span>
			<span data-os-only="linux">Llama runs the latest open models on your computer.</span>
			Chat with them, or use them in your other apps.
		</p>

		<!-- Hidden on Linux: there's no app to download or view the source of,
		     so the CLI install below stands in for the whole row. -->
		<div
			data-os-only="mac windows other"
			style:--unveil-step={LANDING_HERO_UNVEIL.rest}
			class="flex unveil-fade flex-col items-center gap-3 sm:flex-row"
		>
			{@render downloadButtons()}

			<!-- The second button is the intro video: it shows what the app is
			     and how it works in under a minute, which the text and pictures
			     can only describe. It replaced "View on GitHub" -- the repo is
			     still a click away in the header, with its star count, and
			     "Open source" right below links to it. The video shows the Mac app, so
			     Windows keeps the GitHub button (the Windows app's repo) until
			     there's a Windows video: its app doesn't have everything the
			     video shows yet. Linux gets neither: there's no Linux app. -->
			<IntroVideoButton os="mac other" />
			<Button
				data-os-only="windows"
				href={WINDOWS_REPO_URL}
				target="_blank"
				rel="noopener"
				size="lg"
				class={LANDING_CTA_CLASS}
				variant="outline"
			>
				View on GitHub
				<ArrowUpRight class="size-4" />
			</Button>
		</div>

		<!-- Linux's stand-in for the download buttons: the CLI, which is the
		     honest next step rather than a dead end until there's an app. The
		     same command chip as the closing section's, so the one command
		     looks the same both times a Linux visitor sees it. In a row as tall
		     as the buttons (LANDING_CTA_CLASS), so the hero is the same height on
		     every OS. -->
		<div
			data-os-only="linux"
			style:--unveil-step={LANDING_HERO_UNVEIL.rest}
			class="flex min-h-12 w-fit max-w-full unveil-fade items-center text-left"
		>
			<LandingCommand text={LANDING_SH_INSTALL} />
		</div>

		<!-- The reassurances sit right under the buttons, where the "should I
		     click this?" doubts arise: size, cost, source, and privacy. Size leads
		     because it annotates the Download button directly above it. The
		     rest used to end the subline as a sentence; as a list they scan
		     faster and leave the subline to say what Llama is. "Nothing to
		     set up" isn't here: it's a promise rather than a checkable fact,
		     and section 4 makes it properly. Privacy is put as "Works
		     offline" rather than "Private": a bare "Private" next to "open
		     source" reads as a private repo or beta, and "offline" is a fact
		     that implies privacy without claiming it. (Downloading models
		     still needs the internet; chat and the API don't.) The size is
		     the Mac app's, so it's left out elsewhere. Windows 11 is named
		     here because the Store badge can't carry it (the app doesn't
		     install on Windows 10).
		     "Open source" links to the source of what the visitor is offered,
		     like the header's GitHub link: the Mac app's repo for Mac and
		     everyone else, the Windows app's for Windows, and llama.cpp for
		     Linux, which is offered the command-line install. It's the
		     natural place to look for the repo, right under Download. Marked
		     by an underline, like "llama.cpp" in the badge above, so it reads
		     as a link without standing out from the list. -->
		<p
			style:--unveil-step={LANDING_HERO_UNVEIL.rest}
			class="-mt-3 unveil-fade text-sm text-muted-foreground"
		>
			<span data-os-only="mac">1 MB download ·</span>
			<span data-os-only="windows">Windows 11 ·</span>
			Free ·
			<!-- External GitHub URLs; resolve() is for the site's own routes. -->
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			{#each sourceRepos as r (r.url)}<a
					data-os-only={r.os}
					href={r.url}
					target="_blank"
					rel="noopener"
					class="underline">Open source</a
				>{/each}
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
			· Works offline
		</p>
	</section>

	<!-- 2. Hero shot. -->
	<LandingHeroShot />

	<!-- Everything below the hero waits for it to finish arriving (`unveil`,
	     app.css), as the header does (root layout). -->
	<div style:--unveil-step={LANDING_HERO_UNVEIL.page} class="unveil-fade">
		<!-- 3. The mental model, spelled out. Everyone knows OpenAI has an app
		     for people (ChatGPT) and an API for apps; Llama has the same two
		     halves, on your computer. This is the section that answers "how is
		     a menu bar app a platform?". -->
		<LandingSection>
			{#snippet title()}Like OpenAI, but on your {@render macOr('computer')}{/snippet}
			{#snippet intro()}
				OpenAI has ChatGPT to chat with and an API to build on. Llama gives you both, running on
				your own computer, with models you choose.
			{/snippet}

			<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
				<!-- For you: the chat. A private document, because that's where
				     "it stays on your computer" obviously matters. -->
				{#snippet chat()}
					<div
						aria-hidden="true"
						class="flex flex-1 flex-col gap-3 rounded-lg site-tile p-4 text-sm"
					>
						<div class="ml-auto flex max-w-[85%] flex-col items-end gap-1.5">
							<span
								class="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground"
							>
								<FileText class="size-3" /> lease-agreement.pdf
							</span>
							<p class="rounded-2xl bg-muted px-3 py-2">
								Summarize this and flag anything unusual.
							</p>
						</div>
						<p class="leading-relaxed text-foreground/85">
							It's a standard 12-month lease. Two things stand out: it renews automatically unless
							you give 90 days' notice, and…
						</p>
					</div>
				{/snippet}
				{#snippet chatFootnote()}Click “Open chat” in the menu. Nothing to set up.{/snippet}

				{#snippet clients()}
					<div class="flex flex-1 flex-col gap-2 text-sm">
						{#each LANDING_CLIENTS as c (c.label)}
							<div class="flex items-center gap-3 rounded-lg site-tile px-4 py-3">
								<c.icon class="size-4 text-muted-foreground" />
								<span class="flex-1">{c.label}</span>
								{#if c.apps}
									<!-- Marks only, so each names its app in a tooltip. -->
									<Tooltip.Provider>
										<span class="flex flex-wrap items-center justify-end gap-4">
											{#each c.apps as app (app.name)}
												<Tooltip.Root>
													<Tooltip.Trigger>
														{#snippet child({ props })}
															<!-- External URLs, so there's no route to resolve. -->
															<!-- eslint-disable svelte/no-navigation-without-resolve -->
															<a
																{...props}
																href={app.href}
																target="_blank"
																rel="noopener"
																aria-label="{app.name} with llama.cpp"
																class="rounded-sm transition-opacity duration-150 hover:opacity-70"
															>
																<img
																	src={app.mark}
																	alt=""
																	class={['h-4 w-auto', app.markDark && 'dark:hidden']}
																/>
																{#if app.markDark}
																	<img
																		src={app.markDark}
																		alt=""
																		class="hidden h-4 w-auto dark:block"
																	/>
																{/if}
															</a>
															<!-- eslint-enable svelte/no-navigation-without-resolve -->
														{/snippet}
													</Tooltip.Trigger>

													<Tooltip.Content>
														<p>{app.name}</p>
													</Tooltip.Content>
												</Tooltip.Root>
											{/each}
										</span>
									</Tooltip.Provider>
								{:else}
									<span class="text-xs text-muted-foreground">{c.example}</span>
								{/if}
							</div>
						{/each}
					</div>
				{/snippet}
				{#snippet clientsFootnote()}
					Point any app that works with OpenAI at
					<code class="font-mono text-foreground">localhost:9931/v1</code>
				{/snippet}

				{@render useCard('For you', 'Chat', 'like ChatGPT', chat, chatFootnote)}
				{@render useCard('For your apps', 'API', 'like the OpenAI API', clients, clientsFootnote)}
			</div>

			<!-- The shared foundation: one set of models under both halves. The
			     connectors and the full-width block make "same models for both"
			     visible as a stack rather than a footnote. Connectors are hidden
			     on mobile, where the cards stack and there's no "both" to join. -->
			<div aria-hidden="true" class="hidden grid-cols-2 gap-4 md:grid">
				{@render wire(0)}
				{@render wire(PLATFORM_WIRE_STAGGER_MS)}
			</div>
			<div
				class="site-card mt-4 flex flex-col gap-4 rounded-xl px-6 py-4 md:mt-0 md:flex-row md:items-center md:justify-between"
			>
				<!-- One line, body size: this is the base, not a third feature
				     card, so it shouldn't outweigh the chips beside it. The
				     connectors already say "underneath both", so no eyebrow. -->
				<h3 class="font-semibold">
					Your models <span class="font-normal text-muted-foreground"
						>· download once, use everywhere</span
					>
				</h3>
				<!-- The same models as in the menu mock above, so the page tells
				     one consistent story. -->
				<div class="flex flex-wrap gap-2 text-sm">
					{#each LANDING_MENU_INSTALLED as m (m.name + m.params)}
						{@render modelName(m, 'rounded-md site-tile py-1 pr-3 pl-1')}
					{/each}
				</div>
			</div>
		</LandingSection>

		<!-- 4. Nothing to set up. The core promise, and the thing users say
		     draws them to Llama. The card shows the configuration happening
		     rather than just claiming it: it's drawn as a settings screen for
		     one model with every setting already picked.

		     Same gap as the two-up grid above, so the card is exactly as wide
		     as the cards there and its edge lines up with theirs (a wider gap
		     made it slightly narrower, which read as a mistake). The text
		     column's right padding keeps it clear of the card. -->
		<LandingSection
			class="grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-4"
			headerClass="md:pr-8"
			kicker="Set up for you"
		>
			{#snippet title()}{@render emphasis('Nothing', 'to set up')}{/snippet}
			{#snippet intro()}
				Running AI locally used to mean reading forum threads about settings. Llama checks your
				{@render macOr('computer')} and sets up each model to run well on it, based on how llama.cpp actually
				works. You only pick which model to talk to.
			{/snippet}
			<!-- Reassurance for enthusiasts: simple by default doesn't mean
			     locked down. -->
			{#snippet aside()}
				Know what you're doing? Every llama.cpp setting is still there, in one plain-text file.
			{/snippet}

			<!-- A model's settings as Llama picks them for your computer: each with
			     the value it chose, among the choices where there are some, or
			     switched on. The picks and switches glow softly, one setting after
			     another. -->
			<div class="site-card flex flex-col gap-4 rounded-2xl p-5 shadow-xl">
				<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1">
					<!-- Header: which model, and that the work is done. -->
					{@render modelName(LANDING_EXAMPLE_MODEL, 'text-sm font-medium')}
					<!-- Llama Sans glyph U+E001, the icon's form for running text. -->
					<span class="text-xs text-muted-foreground">
						Chosen by <span class="whitespace-nowrap">&#xE001; Llama,</span>
						for your {@render macOr('computer')}
					</span>
				</div>

				<!-- Two across: the ranges, then the switches stacked beside the last. -->
				<ul class="grid grid-cols-2 gap-2.5">
					{#each LANDING_TUNED as t, i (t.setting)}
						<li
							style:--row={i}
							class={[
								'flex flex-col gap-3 rounded-xl site-tile p-4',
								t.choices && t !== LANDING_TUNED[0] && t !== LANDING_TUNED[1] && 'row-span-2'
							]}
						>
							<span class="flex items-center justify-between gap-2">
								<span class="flex items-center gap-2 text-xs text-muted-foreground">
									<t.icon aria-hidden="true" class="size-3.5 shrink-0" />
									{t.setting}
								</span>
								{#if !t.choices}
									<!-- A switch, on. -->
									<span
										aria-hidden="true"
										class="tuned-glow flex h-4.5 w-8 shrink-0 items-center justify-end rounded-full bg-(--fill-info) p-0.5"
									>
										<span class="size-3.5 rounded-full bg-white shadow-sm"></span>
									</span>
								{/if}
							</span>
							{#if t.choices}
								<span class="font-mono text-lg leading-none font-semibold">{t.value}</span>
								<!-- The choices as a scale, lit up to the one picked. -->
								<span aria-hidden="true" class="flex gap-1">
									{#each t.choices as choice, j (choice)}
										<span class="flex min-w-0 flex-1 flex-col gap-1.5">
											<span
												class={[
													'h-1.5 rounded-full',
													j === t.picked && 'tuned-glow',
													j > (t.picked ?? 0) ? 'bg-foreground/10' : 'bg-(--fill-info)',
													j < (t.picked ?? 0) && 'opacity-35'
												]}
											></span>
											<span
												class={[
													'truncate font-mono text-[10px]',
													j === t.picked ? 'text-(--fill-info)' : 'text-muted-foreground'
												]}>{choice}</span
											>
										</span>
									{/each}
								</span>
							{/if}
							<span class="mt-auto text-xs leading-snug text-muted-foreground">{t.how}</span>
						</li>
					{/each}
				</ul>
			</div>
		</LandingSection>

		<!-- 5. Lightweight. The sharpest contrast with every alternative. The
		     menu itself is already on screen in the hero, so this is just the
		     facts. Two sizes on purpose: 4 MB is the installed app, 1 MB is the
		     (compressed) download the hero quotes. The 5-minute unload is the
		     app's default (`UserSettings.sleepIdleTime`); keep it in sync.

		     Each fact gets a small drawing of itself instead of a big number, so
		     no single fact shouts, and instead of an icon, which says nothing
		     the title doesn't. -->
		<!-- Mac and "other" only: the facts are the Mac app's. The Windows app
		     isn't a 1 MB download and keeps models loaded by default. Linux has
		     no app, and like the hero shot, a section about the Mac app's files
		     (Llama.dmg, Llama.app) would only confuse there. -->
		<LandingSection data-os-only="mac other" kicker="Lightweight">
			{#snippet title()}{@render emphasis('Light enough', "to forget it's there")}{/snippet}
			<!-- The intro names the worry (local AI is heavy) rather than listing
			     the cards, so it doesn't read as the cards' titles said twice. -->
			{#snippet intro()}
				Local AI has a reputation for eating disk space and memory. Llama keeps both to a minimum.
			{/snippet}

			<!-- Three across only from lg: below that, the cards are too narrow
			     for the drawings (the "stored once" chips would truncate). Not "no
			     windows" or "no Dock icon": Settings opens a window and shows a
			     Dock icon while it's open. Model storage is the stronger third
			     point anyway -- models are the heavy part, and other apps keep
			     their own copies. -->
			<div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
				<!-- The app's size: its download turning into the app, as Finder shows them. -->
				{#snippet file(name: string, size: string, icon: Snippet)}
					<span class="flex w-24 flex-col items-center gap-2.5 text-center">
						{@render icon()}
						<span class="flex flex-col gap-0.5">
							<span class="font-medium">{name}</span>
							<span class="font-mono text-muted-foreground">{size}</span>
						</span>
					</span>
				{/snippet}
				{#snippet dmg()}
					<span class="flex size-20 items-center justify-center">
						<span class="flex size-15 items-center justify-center rounded-2xl site-tile shadow-md">
							<Package class="size-7 text-muted-foreground" />
						</span>
					</span>
				{/snippet}
				{#snippet app()}
					<img src={macAppIcon} alt="" class="size-20 drop-shadow-lg" />
				{/snippet}
				{#snippet sizeFigure()}
					<div class="flex items-center justify-center gap-3">
						{@render file('Llama.dmg', LANDING_APP_SIZE.download, dmg)}
						<ArrowRight class="size-arrow mb-10 size-4 text-muted-foreground" />
						{@render file('Llama.app', LANDING_APP_SIZE.installed, app)}
					</div>
				{/snippet}

				<!-- Stored once: three tools pointing at a single model file. The
				     connectors converge: the middle chip drops straight down, and the
				     side chips drop, turn inward, and drop again just short of the
				     middle line -- so all three land together near the file's center,
				     which reads as "one shared file" rather than three separate slots,
				     without any line crossing another (a bus joining all three did
				     cross, where the middle drop ran through it).

				     Drawn with absolutely positioned borders rather than a stretched
				     SVG, so the lines stay 1px and line up with the chips exactly.
				     The chips sit in a 3-column grid with a 6px gap (gap-1.5), so the
				     side chips' centers are (100% - 12px) / 6 in from each edge. The
				     side lines land 8px either side of center; the turn is 10px down.
				     A glow runs along the wires, drawn over them in SVG. -->
				{#snippet storageFigure()}
					<div class="flex flex-col items-center">
						<div class="grid w-full grid-cols-3 gap-1.5 text-center">
							{#each LANDING_SHARED_BY as tool (tool.name)}
								<span class="truncate rounded-md site-tile px-1 py-1">
									{#if tool.product}<LlamaLockup product={tool.product} />{:else}{tool.name}{/if}
								</span>
							{/each}
						</div>
						<div aria-hidden="true" bind:clientWidth={wiresWidth} class="relative h-7 w-full">
							<!-- Left chip: down and right (└), then down (the 1px line
							     starts on the turn's bottom border so the corner joins). -->
							<div
								class="absolute top-0 right-[calc(50%+8px)] left-[calc((100%-12px)/6)] h-2.5 border-b border-l border-border"
							></div>
							<div class="absolute top-[9px] right-[calc(50%+8px)] bottom-0 w-px bg-border"></div>
							<!-- Middle chip: straight down. -->
							<div class="absolute inset-y-0 left-1/2 w-px bg-border"></div>
							<!-- Right chip: the mirror image of the left one. -->
							<div
								class="absolute top-0 right-[calc((100%-12px)/6)] left-[calc(50%+8px)] h-2.5 border-r border-b border-border"
							></div>
							<div class="absolute top-[9px] bottom-0 left-[calc(50%+8px)] w-px bg-border"></div>
							<!-- A glow running along each wire in turn, over the borders. -->
							{#if wiresWidth}
								<svg
									viewBox="0 0 {wiresWidth} {WIRES_HEIGHT}"
									class="storage-glow absolute inset-0 hidden size-full overflow-visible text-(--fill-info)"
									fill="none"
								>
									{#each wires as d, i (i)}
										<path
											{d}
											style:--wire-delay="{i * STORAGE_WIRE_STAGGER_MS}ms"
											pathLength="1"
											stroke="currentColor"
											stroke-width="1.5"
										/>
									{/each}
								</svg>
							{/if}
						</div>
						<!-- Full width, spanning the three tools above: the model
						     and where it lives on the left, its size on disk on the right,
						     on the name's line. Same border and fill as the chips: the
						     layout and connectors already say which one is the file. -->
						<span class="flex w-full items-center gap-3 rounded-md site-tile py-1.5 pr-3 pl-2.5">
							<span class="[&_svg]:size-4">
								<!-- eslint-disable-next-line svelte/no-at-html-tags -->
								{@html logoFor(LANDING_EXAMPLE_MODEL.brand)}
							</span>
							<span class="min-w-0 flex-1">
								<span class="flex items-baseline justify-between gap-3 text-sm">
									<span class="flex items-center gap-1.5 font-medium">
										{LANDING_EXAMPLE_MODEL.name}
										{@render paramsChip(LANDING_EXAMPLE_MODEL.params)}
									</span>
									<span class="font-mono">{LANDING_EXAMPLE_MODEL_SIZE}</span>
								</span>
								<span class="block text-muted-foreground">In the Hugging Face cache</span>
							</span>
						</span>
					</div>
				{/snippet}

				<!-- Idle: memory over time. Nothing, then a request loads the model,
				     it's used, sits idle for 5 minutes, and is unloaded.

				     Each stretch is labeled inside itself rather than on an axis below,
				     so there's nothing to match up. "In use" and "idle" hold the same
				     memory, so they share one solid edge and are told apart by fill
				     alone: idle is paler. Not a dashed edge for idle -- in a chart,
				     dashed reads as projected or not quite real, and the idle memory is
				     as real as the in-use memory. In use, idle, and unloaded are equally
				     wide, after a short unloaded lead-in: width is time, and nothing
				     says any stage is the shorter. Together with the lead-in, the
				     drawing is 40% unloaded, so it doesn't read as mostly loaded under
				     a title that promises nothing loaded.
				     The three stage labels share one weight -- they're peers.
				     "Unloaded" sits down by its line rather than mid-height, since it
				     has no block to sit in.
				     No axis title ("memory used"): the block labels and the card's text
				     already say what's up and what's down. The labels are positioned in
				     % of the width, matching the chart's x coordinates out of 200 (20 =
				     10%, 80 = 40%, 140 = 70%), and the chart is 112 units tall to match
				     its 112px box (h-28), so y units are pixels. The line is 1px, like
				     the page's other drawings, and sits on half-pixels (top 8.5,
				     baseline 111.5) so it covers exactly one pixel row instead of
				     blurring across two. The fills run to the box's bottom edge, under
				     the baseline -- stopping at the line's center left them a
				     half-line short of the baseline beside them. The plateau spans
				     y 8-112, hence pt-2 on the block labels to center them in it, and
				     bottom-1.5 on "Unloaded" (1px baseline + 5px gap). -->
				{#snippet idleFigure()}
					<div class="relative h-28 whitespace-nowrap">
						<svg
							viewBox="0 0 200 112"
							preserveAspectRatio="none"
							class="absolute inset-0 size-full text-(--fill-info)"
							fill="none"
						>
							<path d="M20 112V8.5H80V112Z" class="fill-(--surface-info)" />
							<path d="M80 112V8.5H140V112Z" class="fill-(--surface-info)" fill-opacity="0.45" />
							<path
								d="M0 111.5H20V8.5H140V111.5H200"
								stroke="currentColor"
								stroke-linejoin="round"
								vector-effect="non-scaling-stroke"
							/>
						</svg>
						<span
							class="absolute inset-y-0 left-[10%] flex w-[30%] items-center justify-center pt-2 font-mono text-[10px] font-medium tracking-[0.06em] uppercase"
							>In use</span
						>
						<span
							class="absolute inset-y-0 left-[40%] flex w-[30%] items-center justify-center pt-2 font-mono text-[10px] font-medium tracking-[0.06em] uppercase"
							>5 min idle</span
						>
						<span
							class="absolute bottom-1.5 left-[70%] w-[30%] text-center font-mono text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase"
							>Unloaded</span
						>
					</div>
				{/snippet}

				{@render fact(
					`${LANDING_APP_SIZE.installed} app`,
					`A native Mac app, and just a ${LANDING_APP_SIZE.download} download — smaller than a photo.`,
					sizeFigure,
					false
				)}
				{@render fact(
					'Each model stored once',
					'Kept in the Hugging Face cache, shared with llama.cpp and other tools.',
					storageFigure,
					true
				)}
				{@render fact(
					'Nothing loaded when idle',
					'Models load when something asks for one and unload after 5 minutes idle.',
					idleFigure,
					true
				)}
			</div>
		</LandingSection>

		<!-- 6. Models by memory tier. Answers "will it run on my computer?" --
		     the most common newcomer worry -- with the one number they can check. -->
		<LandingSection>
			{#snippet title()}A great model for every {@render macOr('computer')}{/snippet}
			{#snippet intro()}Llama suggests one that fits when you open it. Here's where to start.{/snippet}

			<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
				{#each picks as p (p.family)}
					<ModelFamilyCard
						class="site-card"
						description={p.note}
						href={resolve(`/models/${slugify(p.f.name)}`)}
						memGb={minMemGB(p.f)}
						name={p.f.name}
						org={makerOrgFor(p.f) ?? 'ggml-org'}
						sizes={summarizeSizes(p.f.sizes.map(paramsFor))}
					/>
				{/each}
			</div>

			<!-- The way onward, placed where the eye lands after the cards. It used
			     to sit small at the header's right, while the line under the cards
			     linked to Hugging Face -- so the most visible next step left the
			     site. The Hugging Face route ("Use this model") now lives at the
			     end of the models page, for people who didn't find what they
			     wanted in the catalog. A ghost button, underlined until hovered or
			     pressed; pulled out by its padding so the words line up with the
			     cards. -->
			<Button
				class="-mx-3 mt-8 gap-1.5 underline hover:no-underline active:no-underline"
				href={resolve('/models')}
				variant="ghost"
			>
				Browse models
				<ArrowRight />
			</Button>
		</LandingSection>

		<!-- 7. Developers. One chapter with a single h2, like every other
		     section, and two equal-weight h3 rows under it (the same h2 → h3
		     pattern as "Like OpenAI, but on your Mac"). Before, these were two
		     sections with mismatched heading sizes and an eyebrow on only the
		     first, so it wasn't clear whether they were peers or parent/child. -->
		<LandingSection id="developers" class="scroll-mt-8">
			{#snippet title()}Build on Llama{/snippet}
			{#snippet intro()}
				Your apps get a local AI API they can all share, and Llama takes care of the engine and the
				models.
			{/snippet}

			<!-- The API. Same gap as the "Nothing to bundle" comparison below,
			     so the code is exactly as wide as the cards there -- see the
			     "Nothing to set up" section. The text column's right padding
			     keeps it clear of the code. -->
			<div class="grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-4">
				<div class="flex flex-col gap-4 md:pr-8">
					<h3 class="text-xl font-semibold">OpenAI-compatible API</h3>
					<p class="leading-relaxed">
						If your code works with OpenAI, it works with Llama. Change the base URL and keep
						everything else — no API keys, no usage bills.
					</p>
					<!-- Selling points, not fine print, so the text keeps the normal
					     color; the smaller size already ranks it below the paragraph.
					     Only the checks are muted, to keep them from competing. -->
					<ul class="flex flex-col gap-2 text-sm">
						{#snippet compatible()}OpenAI- and Anthropic-compatible endpoints{/snippet}
						{#snippet features()}Streaming, tool calling, structured output, vision{/snippet}
						{#snippet existing()}Already use llama.cpp? Your models show up automatically{/snippet}
						{#snippet command()}
							The <code class="inline-code">llama</code> command too:
							<code class="inline-code">llama cli</code>,
							<code class="inline-code">llama serve</code>, and more
						{/snippet}
						{#snippet tailscale()}Reach it from your other devices over Tailscale{/snippet}

						{@render checkItem(compatible)}
						{@render checkItem(features)}
						{@render checkItem(existing)}
						<!-- The app installs the same `llama` binary as the install
						     scripts, linked onto PATH, so the command line comes with it.
						     Said here, among the developer features, so the closing
						     card's "includes the command line" recalls something the page
						     has already shown. Not on Linux: there's no app there, and
						     the command line is all you get. -->
						{@render checkItem(command, 'mac windows other')}
						<!-- Mac app only, for now, so not on Windows, and not on
						     Linux, where there's no app. -->
						{@render checkItem(tailscale, 'mac other')}
					</ul>
					<div class="flex flex-wrap gap-x-6 gap-y-2">
						{@render arrowLink(resolve('/docs/[...page]', { page: 'api' }), 'API reference')}
						{@render arrowLink(resolve('/docs/[...page]', { page: 'cli' }), 'Command line')}
					</div>
				</div>

				<!-- The component's scoped padding outranks a class, hence the `!`. -->
				<div class="relative min-w-0">
					<SyntaxHighlightedCode
						class="[&_code]:p-5! [&_code]:pr-12!"
						code={LANDING_API_CALL}
						language="bash"
						maxHeight="none"
					/>
					<CopyButton
						class="absolute top-2 right-2 rounded-md bg-(--surface-code) p-2 text-muted-foreground hover:text-foreground"
						text={LANDING_API_CALL}
						what="code"
					/>
				</div>
			</div>

			<!-- Why depend on Llama instead of bundling a stack. The platform
			     argument, aimed at the people who'd make the choice.

			     Text above rather than beside the diagrams, so the two diagrams
			     can sit side by side and read as a before/after. Beside the text
			     they'd only get ~290px each, too narrow for the chips. -->
			<div class="mt-20 flex flex-col gap-8">
				<!-- A shared layer. The same 3-column grid on both sides. Without
				     Llama, each app stands on its own engine and model, three times
				     over; with Llama, the apps stand on one slab spanning all three
				     -- a shared foundation, so no connector lines are needed. One 8px
				     gap between all the pieces, across and down, so the drawing reads
				     as a single grid. The slab's Llama label sits beside the rows, not
				     above them, so the two sides come out equally tall. The rule
				     between them is inset 12px top and bottom (my-3), like the rule
				     between the rows is inset 12px either side (px-3), so neither
				     touches the slab's edge. The slab is
				     the one touch of sky, rather than a solid bar that outshouts the
				     page.

				     Each caption carries its side's disk use, so the saving is a
				     number and not just a count of boxes. Set like the caption
				     itself, so it doesn't compete with the drawing. -->
				<!-- Engine and model are peers -- two things the app relies on --
				     so they share one weight and color, split by a rule. -->
				{#snippet layerRows()}
					<span class="py-3">Engine</span>
					<!-- Wraps the size under the name on phones rather than overflowing. -->
					<span class="flex flex-wrap justify-between gap-x-2 py-3">
						Model <span class="font-mono whitespace-nowrap">{LANDING_EXAMPLE_MODEL_SIZE}</span>
					</span>
				{/snippet}
				{#snippet diagramApp(name: string)}
					<span
						class="flex h-12 items-center justify-center rounded-md site-tile text-center font-medium"
						>{name}</span
					>
				{/snippet}

				<div class="flex max-w-2xl flex-col gap-4">
					<h3 class="text-xl font-semibold">Nothing to bundle</h3>
					<p class="leading-relaxed">
						Your app talks to Llama over the API, and a one-click link installs the model it needs.
						No engine to ship, no gigabytes in your download — and your users keep one copy of each
						model for all their apps.
					</p>
				</div>

				<div class="grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
					<figure class="site-card rounded-xl p-6">
						<figcaption class="mb-4 flex justify-between gap-3 figure-kicker">
							Without Llama
							<span>{3 * LANDING_EXAMPLE_MODEL_GB} GB on disk</span>
						</figcaption>
						<div class="grid grid-cols-3 gap-2">
							{#each LANDING_DIAGRAM_APPS as a (a)}
								<div class="flex flex-col gap-2">
									{@render diagramApp(a)}
									<div
										class="flex flex-col divide-y divide-(--site-line) rounded-md border border-(--site-line) bg-foreground/4 px-3"
									>
										{@render layerRows()}
									</div>
								</div>
							{/each}
						</div>
					</figure>
					<figure class="site-card rounded-xl p-6">
						<figcaption class="mb-4 flex justify-between gap-3 figure-kicker">
							With Llama
							<span>{LANDING_EXAMPLE_MODEL_SIZE} on disk</span>
						</figcaption>
						<div class="flex flex-col gap-2">
							<div class="grid grid-cols-3 gap-2">
								{#each LANDING_DIAGRAM_APPS as a (a)}
									{@render diagramApp(a)}
								{/each}
							</div>
							<div class="flex rounded-md border border-line-info-soft bg-surface-info">
								<span
									class="my-3 flex items-center border-r border-line-info-soft px-4 font-medium whitespace-nowrap text-(--fill-info)"
								>
									<!-- Llama Sans glyph (U+E001), as text so it takes the name's color. -->
									&#xE001; Llama
								</span>
								<div class="flex flex-1 flex-col divide-y divide-line-info-soft px-3">
									{@render layerRows()}
								</div>
							</div>
						</div>
					</figure>
				</div>
			</div>
		</LandingSection>

		<!-- 8. Closing CTA: how to get Llama. The page's ending, so it's
		     centered like the hero and mirrors it: heading, the download
		     button, small print. No cards: two cards side by side read as two
		     equal choices, and needed a "Recommended" label to say which one to
		     pick. Here the app is first and biggest, so it's plainly the main
		     way in.

		     The command line follows as a question, "Just want the command
		     line?" -- "just" implies the app already includes it (it installs
		     the same `llama` binary, linked onto PATH, as "Build on Llama"
		     says), so the button needs no caption saying so. That frees the
		     small print under the button for Homebrew, the install Mac users in
		     the terminal would reach for anyway (Mac only: the cask is the Mac
		     app). The command line gets just its install command: running a
		     model is the docs' job. Command blocks are as wide as their command,
		     not a fixed column.

		     Linux has no app, so it gets the command line alone, as a plain
		     instruction rather than a question.

		     The page has no footer, so this section's bottom padding is the
		     page's end. `pb-60` (240px) leaves more room below than the 176px
		     above the heading (the previous section's `py-20` plus this one's
		     `pt-24`): about as much as above still felt like the page stopped
		     short. -->
		<section class="flex flex-col items-center gap-10 pt-24 pb-60 text-center">
			<!-- Heading and subheading grouped with the same gap-4 as every other
			     section's header, so they read as a pair rather than the subheading
			     floating halfway between the heading and what follows. -->
			<div class="flex flex-col gap-4">
				<h2 class="text-4xl leading-tight font-semibold tracking-tight">Local AI starts here</h2>
				<p class="text-lg leading-relaxed text-pretty">Free, open source, and yours to keep.</p>
			</div>

			<!-- The hero's buttons, at the hero's size. Homebrew is small print
			     with the compact command chip rather than a full one, so it reads
			     as an aside to the button rather than a second option beside it.
			     The chip also keeps the lead-in "or" from reading as the
			     command's first word -- as plain text in the same gray, it did. A
			     lowercase "or" with no colon continues the button ("Download for
			     Mac, or ..."); the command itself says Homebrew, so the lead-in
			     doesn't need to. A div rather than a <p>, since the chip is one. -->
			<div data-os-only="mac windows other" class="flex flex-col items-center gap-3">
				<div class="flex flex-col items-center gap-3 sm:flex-row">
					{@render downloadButtons()}
				</div>
				<div
					data-os-only="mac"
					class="flex flex-wrap items-center justify-center gap-2 text-sm text-muted-foreground"
				>
					or
					<LandingCommand compact text={LANDING_BREW_COMMAND} />
				</div>
			</div>

			<div class="mt-6 flex max-w-full flex-col items-center gap-4">
				<p class="leading-relaxed text-pretty text-foreground/70">
					<span data-os-only="mac windows other">Just want the command line?</span><span
						data-os-only="linux">Install the command line:</span
					>
				</p>
				{#each LANDING_CLI_INSTALL as c (c.command)}
					<div data-os-only={c.os} class="w-fit max-w-full text-left">
						<LandingCommand text={c.command} />
					</div>
				{/each}
				<!-- Other Linux install options. -->
				<p data-os-only="linux" class="text-sm text-muted-foreground">
					Or use a
					<a
						href="https://github.com/ggml-org/llama.cpp/blob/master/docs/install.md"
						target="_blank"
						rel="noopener"
						class="font-medium underline">package manager</a
					>, or
					<a
						href="https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md"
						target="_blank"
						rel="noopener"
						class="font-medium underline">build from source</a
					>.
				</p>
			</div>
		</section>
	</div>
</main>

<style>
	@media (prefers-reduced-motion: no-preference) {
		/* Each setting's glow comes a beat after the one before. */
		.tuned-glow {
			animation: tuned-glow 3.2s ease-in-out calc(var(--row) * 400ms) infinite;
		}

		/* The download turning into the app: the arrow nudges on now and then. */
		:global(.size-arrow) {
			animation: size-nudge 2.4s ease-in-out infinite;
		}

		/* A short stretch of each storage wire, lit, sliding from the model up
		   to the tool, then a rest. */
		.storage-glow {
			display: block;
			filter: drop-shadow(0 0 2px var(--fill-info));
		}

		.storage-glow path {
			stroke-dasharray: 0.3 1.3;
			animation: storage-glow 3s ease-in-out var(--wire-delay) infinite backwards;
		}
	}

	@keyframes tuned-glow {
		50% {
			box-shadow: 0 0 8px 1px color-mix(in oklab, var(--fill-info) 55%, transparent);
		}
	}

	@keyframes size-nudge {
		30% {
			translate: 3px;
		}

		60%,
		to {
			translate: 0;
		}
	}

	@keyframes storage-glow {
		from {
			stroke-dashoffset: -1;
		}

		50%,
		to {
			stroke-dashoffset: 0.3;
		}
	}
</style>
