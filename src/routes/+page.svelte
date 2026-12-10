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
	// version, and a terminal for Linux; the other pictures and most of the facts are the Mac app's,
	// since that's the reference design the Windows app is following; for
	// other visitors the copy says "your computer" rather
	// than "your Mac". The switching is done with `data-os-only` (see
	// app.css) rather than in Svelte, so the prerendered page never flashes
	// the wrong OS's button before hydration.
	//
	// Each section is its own component (components/app/landing), built from
	// the shared parts beside them; their content is in
	// constants/landing.constants.ts. Storybook shows both (`npm run
	// storybook`).
	import {
		LandingBuild,
		LandingGetStarted,
		LandingHero,
		LandingHeroShot,
		LandingLight,
		LandingModels,
		LandingPlatform,
		LandingSetup
	} from '$lib/components/app';
	import { LANDING_HERO_UNVEIL, SITE_DESCRIPTION, SITE_TITLE } from '$lib/constants';
</script>

<svelte:head>
	<title>{SITE_TITLE}</title>
	<meta name="description" content={SITE_DESCRIPTION} />
</svelte:head>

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
       one step up from it; lines
       inside them are `--site-line`. On the page itself, a borderless
       `bg-foreground/6` tint. The exceptions are the model parts the mockups
       share: the params chip
       (LandingParamsChip), and the menu's `bg-foreground/6` logo circles, reused
       as-is wherever a model logo has one.
     - Shapes: the design system's radii, cards `rounded-xl p-6`,
       panels inside them `rounded-lg`, chips and tiles
       `rounded-md` (`rounded-md` for the smallest); no pills.
     - Spacing: sections `py-20`, a section's header `mb-10` above its
       content, an h2 or h3 `gap-4` above its text, cards `gap-4` apart.
     - Figures follow the design system's (Storybook › Philosophy):
       Mono kicker labels (`figure-kicker`: 11px, uppercase, tracked), wires with
       arrowheads (LandingWire), no pills. They stay in the neutral grays,
       with two accents only where they say something: cinder for the
       programs in the command chips, and the design system's info blue
       (`--fill-info` on its info surface and line) on what Llama itself
       does: the bundle diagram's Llama strip, the "Auto" choices and the
       idle chart. Other blues are the app's own UI, inside the mockups,
       and the hero's sky. -->
<main class="mx-auto w-full max-w-6xl px-6 md:px-12">
	<LandingHero />
	<LandingHeroShot />
	<!-- Everything below the hero waits for it to finish arriving (`unveil`,
	     app.css), as the header does (root layout). -->
	<div style:--unveil-step={LANDING_HERO_UNVEIL.page} class="unveil-fade">
		<LandingPlatform />
		<LandingSetup />
		<LandingLight />
		<LandingModels />
		<LandingBuild />
		<LandingGetStarted />
	</div>
</main>
