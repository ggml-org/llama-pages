<script lang="ts">
	import LandingCommand from './LandingCommand.svelte';
	import LandingDownloadButtons from './LandingDownloadButtons.svelte';
	import { LANDING_BREW_COMMAND, LANDING_CLI_INSTALL } from '$lib/constants';
</script>

<!-- 8. Closing CTA: the app first, the command line after. The page has no
     footer, so `pb-60` is the page's end. -->
<section class="flex flex-col items-center gap-10 pt-24 pb-60 text-center">
	<div class="flex flex-col gap-4">
		<h2 class="text-4xl leading-tight font-semibold tracking-tight">Local AI starts here</h2>
		<p class="text-lg leading-relaxed text-pretty">Free, open source, and yours to keep.</p>
	</div>

	<!-- A div rather than a <p>, since the command chip is one. -->
	<div data-os-only="mac windows other" class="flex flex-col items-center gap-3">
		<div class="flex flex-col items-center gap-3 sm:flex-row">
			<LandingDownloadButtons />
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
