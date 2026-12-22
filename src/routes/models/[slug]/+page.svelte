<script lang="ts">
	import type { PageData } from './$types';
	import {
		Button,
		ModelCapabilityIcons,
		ModelMetadataItem,
		ModelOrgAvatar,
		summarizeSizes,
		Switch,
		Tooltip
	} from '@ggml-org/llama-ui';
	import { ArrowLeft, ArrowUpRight } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import {
		type Build,
		capabilitiesFor,
		contextLengthFor,
		makerOrgFor,
		minMemGB,
		paramsFor,
		releasedFor,
		sizeLabel
	} from '$lib/catalog';
	import { ModelsCatalogInstallDialog, ModelsCatalogSize } from '$lib/components/app';

	let { data }: { data: PageData } = $props();
	const family = $derived(data.family);
	const capabilities = $derived(capabilitiesFor(family));
	const org = $derived(makerOrgFor(family));
	const mem = $derived(minMemGB(family));
	const context = $derived(
		Math.max(0, ...family.sizes.map((s) => contextLengthFor(s) ?? 0)) || null
	);

	// The build (plus its size's label, for the title) the install dialog is
	// showing; null when closed. Same modal on every platform -- it varies its
	// own copy by platform, see InstallDialog.
	let run = $state<{ build: Build; label: string } | null>(null);

	// Whether to also show each size's smaller quantized builds. Off by default:
	// every size offers its canonical (highest-precision) build, and lower
	// quants are opt-in -- mirroring the app, where they're strictly fallbacks.
	let showQuantized = $state(false);
	const hasQuantized = $derived(family.sizes.some((s) => s.builds.length > 1));
</script>

<svelte:head>
	<title>{family.name} — llama.app</title>
	<meta name="description" content={family.description} />
</svelte:head>

<Tooltip.Provider>
	<main class="mx-auto flex w-full max-w-6xl flex-col gap-14 px-6 pt-8 pb-24 md:gap-16 md:px-12">
		<header class="flex flex-col gap-6">
			<!-- pulled left so its arrow lines up with the avatar -->
			<Button
				class="-ml-2.5 w-fit text-muted-foreground"
				href={resolve('/models')}
				size="sm"
				variant="ghost"
			>
				<ArrowLeft aria-hidden="true" />
				Models
			</Button>

			<div class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1">
				<!-- a touch taller than the name's capitals, to look the same height -->
				<ModelOrgAvatar org={org ?? 'ggml-org'} size="size-8 md:size-9" />
				<h1
					class="flex flex-wrap items-center gap-x-3 gap-y-1 text-heading leading-tight tracking-[-0.015em] md:text-[1.75rem]"
				>
					{family.name}
					<ModelCapabilityIcons
						gapClass="gap-2"
						iconSize="size-4"
						modalities={{
							audio: capabilities.audio,
							video: capabilities.video,
							vision: capabilities.vision
						}}
						supportsThinking={capabilities.reasoning}
						supportsToolUse={capabilities.tools}
					/>
				</h1>
				<p class="col-span-2 text-body-sm text-muted-foreground tabular-nums">
					{#if org}by {org} ·{/if}
					Released {releasedFor(family)}
				</p>
			</div>

			<div class="flex max-w-2xl flex-col gap-3">
				<p class="text-body text-pretty text-muted-foreground">
					{#each family.description.split(/(\*\*[^*]+\*\*)/g) as part, i (i)}
						{#if part.startsWith('**') && part.endsWith('**')}
							<strong class="font-semibold text-foreground">{part.slice(2, -2)}</strong>
						{:else}
							{part}
						{/if}
					{/each}
				</p>
				<!-- Decision and embedding models don't chat, and nothing else on the page says so --
				     without this, installing one and finding no way to talk to it reads
				     as a broken install. Names what it is and where to learn the API. -->
				{#if family.decision}
					<p class="text-body-sm text-muted-foreground">
						A decision model: it doesn’t chat. Apps call it through the API to score the options of
						typed questions.
						{@render external(
							'https://huggingface.co/blog/ggml-org/decision-models-in-llamacpp',
							'How to use'
						)}
					</p>
				{:else if family.embedding}
					<p class="text-body-sm text-muted-foreground">
						An embedding model: it doesn’t chat. Apps call it through the API to turn input into
						vectors for search and retrieval.
						{@render external(
							'https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md#post-v1embeddings-openai-compatible-embeddings-api',
							'How to use'
						)}
					</p>
				{/if}
			</div>

			<div class="flex flex-wrap items-center gap-1.5">
				<ModelMetadataItem label="Parameters" value={summarizeSizes(family.sizes.map(paramsFor))} />
				{#if context}
					<ModelMetadataItem label="Context" value={context.toLocaleString('en-US')} />
				{/if}
				{#if mem}
					<ModelMetadataItem label="Memory" value="{mem} GB+" />
				{/if}
				<ModelMetadataItem
					label="License"
					value={family.nonCommercial ? `${family.license}, non-commercial` : family.license}
				/>
			</div>
		</header>

		<div class="flex flex-col gap-10">
			<!-- The one place the site explains quantization. -->
			{#if hasQuantized}
				<label
					class="-mb-4 flex cursor-pointer items-center justify-between gap-4 self-stretch select-none sm:self-end"
				>
					<span class="flex flex-col sm:text-right">
						<span class="text-body-sm">Show smaller quantizations</span>
						<span id="quantized-hint" class="text-caption text-muted-foreground">
							Less memory, at a small cost in quality
						</span>
					</span>
					<Switch bind:checked={showQuantized} aria-describedby="quantized-hint" />
				</label>
			{/if}
			{#each family.sizes as size (size.params)}
				<ModelsCatalogSize
					org={org ?? 'ggml-org'}
					{showQuantized}
					{size}
					oninstall={(build, chosen) => (run = { build, label: sizeLabel(family, chosen) })}
				/>
			{/each}
		</div>
	</main>
</Tooltip.Provider>

{#snippet external(href: string, label: string)}
	<!-- only ever an outside URL, which resolve() is not for -->
	<!-- eslint-disable svelte/no-navigation-without-resolve -->
	<a
		{href}
		target="_blank"
		rel="noopener"
		class="inline-flex items-center gap-0.5 font-medium whitespace-nowrap text-foreground underline decoration-border underline-offset-3 hover:decoration-foreground"
		>{label}<ArrowUpRight class="size-3.5" aria-hidden="true" /></a
	>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
{/snippet}

<ModelsCatalogInstallDialog bind:run />
