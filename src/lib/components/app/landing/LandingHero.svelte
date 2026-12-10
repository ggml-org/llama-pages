<script lang="ts">
	import IntroVideoButton from '../content/IntroVideoButton.svelte';
	import LandingCommand from './LandingCommand.svelte';
	import LandingDownloadButtons from './LandingDownloadButtons.svelte';
	import { Badge, Button } from '@ggml-org/llama-ui';
	import { ArrowUpRight } from '@lucide/svelte';
	import {
		LANDING_CTA_CLASS,
		LANDING_HERO_UNVEIL,
		LANDING_SH_INSTALL,
		LLAMA_CPP_REPO_URL,
		MACOS_REPO_URL,
		WINDOWS_REPO_URL
	} from '$lib/constants';

	// The repo behind what each OS is offered, like the header's GitHub link.
	const sourceRepos = [
		{ os: 'mac other', url: MACOS_REPO_URL },
		{ os: 'windows', url: WINDOWS_REPO_URL },
		{ os: 'linux', url: LLAMA_CPP_REPO_URL }
	];
</script>

<!-- 1. Hero. Arrival order is in LANDING_HERO_UNVEIL. -->
<section class="flex flex-col items-center gap-7 pt-10 pb-12 text-center md:pt-12">
	<!-- The fade is on a wrapper: hydration rebuilds the badge (a
	     <svelte:element>), which would restart it, after it ended in Firefox. -->
	<div style:--unveil-step={LANDING_HERO_UNVEIL.page} class="unveil-fade">
		<Badge variant="secondary" class="rounded-full px-3 py-1">
			By the
			<a
				href="https://github.com/ggml-org/llama.cpp"
				target="_blank"
				rel="noopener"
				class="underline">llama.cpp</a
			> team and Hugging Face
		</Badge>
	</div>

	<!-- 2.5rem on phones: at 48px the headline wraps to three lines. -->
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

	<!-- No Linux app: the CLI install below replaces this row there. -->
	<div
		data-os-only="mac windows other"
		style:--unveil-step={LANDING_HERO_UNVEIL.rest}
		class="flex unveil-fade flex-col items-center gap-3 sm:flex-row"
	>
		<LandingDownloadButtons />

		<!-- The video shows the Mac app, so Windows gets the repo link instead. -->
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

	<!-- Linux's stand-in for the download buttons, in a row as tall as theirs
	     (LANDING_CTA_CLASS), so the hero is the same height on every OS. -->
	<div
		data-os-only="linux"
		style:--unveil-step={LANDING_HERO_UNVEIL.rest}
		class="flex min-h-12 w-fit max-w-full unveil-fade items-center text-left"
	>
		<LandingCommand text={LANDING_SH_INSTALL} />
	</div>

	<!-- The size is the Mac app's; Windows 11 is here since the Store badge can't say it. -->
	<p
		style:--unveil-step={LANDING_HERO_UNVEIL.rest}
		class="-mt-3 unveil-fade text-sm text-muted-foreground"
	>
		<span data-os-only="mac">1 MB download ·</span>
		<span data-os-only="windows">Windows 11 ·</span>
		Free ·
		<!-- eslint-disable svelte/no-navigation-without-resolve -- external GitHub URLs -->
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
