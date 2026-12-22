<script lang="ts">
	import { ModelFamilyCard, summarizeSizes, Tooltip } from '@ggml-org/llama-ui';
	import { ArrowUpRight } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import {
		capabilitiesFor,
		families,
		makerOrgFor,
		minMemGB,
		paramsFor,
		releasedFor,
		sizeRangeFor,
		slugify
	} from '$lib/catalog';
	import { ModelsCatalogLocalBadge } from '$lib/components/app';
	import { modelsForSize } from '$lib/models/local-models';
	import { llamaModels } from '$lib/stores/llama-models';

	// Decision and embedding models get their own sections below the main
	// list: they don't chat, so mixed into a newest-first list of chat models
	// (where, being recent, they'd lead) they'd read as ordinary picks.
	// Legacy families are left out of every list.
	const listed = families.filter((f) => !f.legacy);
	const chatFamilies = listed.filter((f) => !f.decision && !f.embedding);
	const decisionFamilies = listed.filter((f) => f.decision);
	const embeddingFamilies = listed.filter((f) => f.embedding);

	// Starting points, from the catalog's `featured` flag -- the same families
	// the app suggests, so the web and the app recommend the same models. The
	// list below holds the rest, so each family appears once -- on a page this
	// short, a repeat sits on the same screen as the original and reads as a bug.
	const featuredFamilies = chatFamilies.filter((f) => f.featured);
	const otherFamilies = chatFamilies.filter((f) => !f.featured);
</script>

<svelte:head>
	<title>Models — llama.app</title>
	<meta name="description" content="Curated open models you can run locally with llama.cpp." />
</svelte:head>

<Tooltip.Provider>
	<main
		class="mx-auto flex w-full max-w-6xl flex-col gap-16 px-6 pt-12 pb-24 md:gap-20 md:px-12 md:pt-20"
	>
		<header class="flex max-w-2xl flex-col gap-4">
			<div class="flex flex-col gap-1">
				<h1
					class="text-[2rem] leading-tight font-semibold tracking-[-0.02em] text-balance md:text-[2.5rem]"
				>
					Models
				</h1>
				<p class="text-caption text-muted-foreground tabular-nums">
					Updated {releasedFor(families[0])}
				</p>
			</div>
			<p class="text-lg text-pretty text-muted-foreground">
				A curated selection of open models, every one ready to run in Llama.
			</p>
		</header>

		<!-- Starting points first: the newest model isn't necessarily a good first one. -->
		{@render section('Good places to start', featuredFamilies)}
		{@render section('More models', otherFamilies)}

		<!-- Decision and embedding models are API-only, so each gets an explainer. -->
		{#if decisionFamilies.length > 0}
			{@render section(
				'Decision models',
				decisionFamilies,
				'Models that take a document and typed questions, and return a probability for each option: route a ticket, moderate content, pick an agent’s next step. They don’t chat; apps call them through the API.',
				'https://huggingface.co/blog/ggml-org/decision-models-in-llamacpp'
			)}
		{/if}

		{#if embeddingFamilies.length > 0}
			{@render section(
				'Embedding models',
				embeddingFamilies,
				'Models that turn text, and for some images and audio, into vectors for search, retrieval and clustering. They don’t chat; apps call them through the API.',
				'https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md#post-v1embeddings-openai-compatible-embeddings-api'
			)}
		{/if}

		<!-- Closing escape hatch: the catalog is curated, not exhaustive, so after
		     the list ends we point at the full GGUF ecosystem for anything we
		     don't carry. On a Mac it also says how to install one: Llama is
		     listed under "Use this model" on a model's page (as `llama-app` in
		     huggingface.js's local-apps.ts, which opens the app's
		     `llama://install` deep link). Mac only: the HF entry is macOS-only,
		     and the Windows app doesn't handle the deep link yet. -->
		<p
			class="-mt-6 max-w-2xl border-t border-border pt-6 text-body-sm text-muted-foreground md:-mt-8"
		>
			Find thousands more GGUF models on
			<!-- whitespace-nowrap so the link never breaks across lines ("Hugging /
			     Face ↗" reads badly and strands the arrow). -->
			{@render external('https://huggingface.co/models?library=gguf', 'Hugging Face')}<span
				data-os-only="mac">, then choose Llama under “Use this model” on a model’s page</span
			>.
		</p>
	</main>
</Tooltip.Provider>

{#snippet section(title: string, list: typeof families, lead?: string, howTo?: string)}
	<section class="flex flex-col gap-5">
		<div class="flex flex-col gap-1.5">
			<h2 class="text-heading tracking-[-0.015em]">{title}</h2>
			{#if lead}
				<p class="max-w-2xl text-body-sm text-pretty text-muted-foreground">
					{lead}
					{#if howTo}
						{@render external(howTo, 'How to use')}
					{/if}
				</p>
			{/if}
		</div>
		{@render familyList(list)}
	</section>
{/snippet}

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

{#snippet familyList(list: typeof families)}
	<!-- MODEL_CARD_GRID_CLASS in Llama Chat -->
	<div class="grid grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] gap-3 md:gap-4">
		{#each list as f (f.name)}
			{@const capabilities = capabilitiesFor(f)}
			{@const localModels = f.sizes.flatMap((size) => modelsForSize(size, $llamaModels.models))}
			{#snippet localStatus()}
				<ModelsCatalogLocalBadge loaded={localModels.some((model) => model.loaded)} />
			{/snippet}
			<ModelFamilyCard
				href={resolve(`/models/${slugify(f.name)}`)}
				memGb={minMemGB(f)}
				modalities={{
					audio: capabilities.audio,
					video: capabilities.video,
					vision: capabilities.vision
				}}
				name={f.name}
				nonCommercial={f.nonCommercial}
				org={makerOrgFor(f) ?? 'ggml-org'}
				released={releasedFor(f)}
				sizeRange={sizeRangeFor(f)}
				sizes={summarizeSizes(f.sizes.map(paramsFor))}
				status={localModels.length ? localStatus : undefined}
				supportsThinking={capabilities.reasoning}
				supportsToolUse={capabilities.tools}
			>
				{#each f.description.split(/(\*\*[^*]+\*\*)/g) as part, i (i)}
					{#if part.startsWith('**') && part.endsWith('**')}
						<strong class="font-semibold">{part.slice(2, -2)}</strong>
					{:else}
						{part}
					{/if}
				{/each}
			</ModelFamilyCard>
		{/each}
	</div>
{/snippet}
