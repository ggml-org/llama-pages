<!-- 7. Developers: the API, and why not bundle your own stack. -->
<script lang="ts">
	import CopyButton from '../misc/CopyButton.svelte';
	import LandingArrowLink from './LandingArrowLink.svelte';
	import LandingBundleFigure from './LandingBundleFigure.svelte';
	import LandingCheckItem from './LandingCheckItem.svelte';
	import LandingSectionHeader from './LandingSectionHeader.svelte';
	import { SyntaxHighlightedCode } from '@ggml-org/llama-ui';
	import { resolve } from '$app/paths';
	import { LANDING_API_CALL } from '$lib/constants';
</script>

<section id="developers" class="scroll-mt-8 py-20">
	<LandingSectionHeader title="Build on Llama">
		Your apps get a local AI API they can all share, and Llama takes care of the engine and the
		models.
	</LandingSectionHeader>

	<!-- Same gap as the comparison below, so the code matches its card width. -->
	<div class="grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-4">
		<div class="flex flex-col gap-4 md:pr-8">
			<h3 class="text-xl font-semibold">OpenAI-compatible API</h3>
			<p class="leading-relaxed">
				If your code works with OpenAI, it works with Llama. Change the base URL and keep everything
				else — no API keys, no usage bills.
			</p>
			<ul class="flex flex-col gap-2 text-sm">
				<LandingCheckItem>OpenAI- and Anthropic-compatible endpoints</LandingCheckItem>
				<LandingCheckItem>Streaming, tool calling, structured output, vision</LandingCheckItem>
				<LandingCheckItem>Already use llama.cpp? Your models show up automatically</LandingCheckItem
				>
				<!-- The app links the `llama` binary onto PATH; no app on Linux. -->
				<LandingCheckItem data-os-only="mac windows other">
					The <code class="inline-code">llama</code> command too:
					<code class="inline-code">llama cli</code>,
					<code class="inline-code">llama serve</code>, and more
				</LandingCheckItem>
				<!-- Mac app only, for now. -->
				<LandingCheckItem data-os-only="mac other">
					Reach it from your other devices over Tailscale
				</LandingCheckItem>
			</ul>
			<div class="flex flex-wrap gap-x-6 gap-y-2">
				<LandingArrowLink href={resolve('/docs/[...page]', { page: 'api' })} small>
					API reference
				</LandingArrowLink>
				<LandingArrowLink href={resolve('/docs/[...page]', { page: 'cli' })} small>
					Command line
				</LandingArrowLink>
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

	<!-- Text above the diagrams so they fit side by side. -->
	<div class="mt-20 flex flex-col gap-8">
		<div class="flex max-w-2xl flex-col gap-4">
			<h3 class="text-xl font-semibold">Nothing to bundle</h3>
			<p class="leading-relaxed">
				Your app talks to Llama over the API, and a one-click link installs the model it needs. No
				engine to ship, no gigabytes in your download — and your users keep one copy of each model
				for all their apps.
			</p>
		</div>

		<LandingBundleFigure />
	</div>
</section>
