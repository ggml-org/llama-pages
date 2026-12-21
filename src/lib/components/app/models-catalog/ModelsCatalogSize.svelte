<script lang="ts">
	// One size of a family: its id and capabilities, then its quants by bit depth.
	import ModelsCatalogLocalBadge from './ModelsCatalogLocalBadge.svelte';
	import {
		Button,
		ModelId,
		ModelOrgAvatar,
		ModelQuantOptions,
		ModelQuantRow
	} from '@ggml-org/llama-ui';
	import { ArrowUpRight, Download, MessageCircle } from '@lucide/svelte';
	import huggingFaceLogo from '$lib/assets/huggingface-logo.svg';
	import {
		type Build,
		capabilitiesForSize,
		cliCommand,
		contextLengthFor,
		deeplink,
		displaySize,
		idPartsFor,
		minMemForBuild,
		quantRowsFor,
		type Size
	} from '$lib/catalog';
	import CopyButton from '$lib/components/app/misc/CopyButton.svelte';
	import { matchesBuild, modelChatUrl, modelsForSize } from '$lib/models/local-models';
	import { deviceInfo } from '$lib/stores/device/index.svelte';
	import { llamaModels } from '$lib/stores/llama-models';

	let {
		oninstall,
		org,
		showQuantized = false,
		size
	}: {
		size: Size;
		// The maker's org, for the avatar
		org: string;
		showQuantized?: boolean;
		oninstall: (b: Build, s: Size) => void;
	} = $props();

	// Smaller quants are fallbacks: shown on request or when already local.
	const shown = $derived(
		showQuantized ? size.builds : size.builds.filter((build, i) => i === 0 || localFor(build))
	);

	const capabilities = $derived(capabilitiesForSize(size));
	const contextLength = $derived(contextLengthFor(size));
	const id = $derived(idPartsFor(size));
	// Only a real range, or ModelId shows "5.5–5.5 GB".
	const sizeRange = $derived.by(() => {
		const bytes = size.builds.map((b) => b.sizeBytes ?? 0).filter(Boolean);
		const [min, max] = [Math.min(...bytes), Math.max(...bytes)];

		return bytes.length > 1 && min !== max ? { max, min } : null;
	});
	const localModels = $derived(modelsForSize(size, $llamaModels.models));

	// A local model without a quant counts as the repo's first build, Llama's default.
	function localFor(build: Build) {
		return (
			localModels.find((model) => matchesBuild(model, build)) ??
			localModels.find(
				(model) =>
					!model.quant &&
					model.repo === build.repo.toLowerCase() &&
					size.builds.find((b) => b.repo === build.repo) === build
			)
		);
	}

	function install(build: Build) {
		// a no-op without the app; the dialog's download covers that case
		if (deviceInfo.isMac) {
			location.href = deeplink(build);
		}

		oninstall(build, size);
	}

	function rowMem(builds: Build[]): number | null {
		const tiers = builds.map(minMemForBuild).filter((n): n is number => n !== null);

		return tiers.length ? Math.min(...tiers) : null;
	}
</script>

<section class="flex flex-col gap-3">
	<div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
		<div class="flex min-w-0 flex-col gap-1.5">
			<h2 class="flex min-w-0 items-center gap-2 text-body leading-snug">
				<ModelOrgAvatar {org} size="size-5" />
				<ModelId
					contextLength={contextLength ?? undefined}
					modalities={{
						audio: capabilities.audio,
						video: capabilities.video,
						vision: capabilities.vision
					}}
					name={id.name}
					params={id.params}
					{sizeRange}
					supportsThinking={capabilities.reasoning}
					supportsToolUse={capabilities.tools}
					tags={id.tags}
					wrap
				/>
			</h2>
		</div>

		<div class="flex items-center gap-2">
			<Button
				href="https://huggingface.co/{size.builds[0].repo}"
				rel="noopener noreferrer"
				size="sm"
				target="_blank"
				variant="ghost"
			>
				<img alt="" class="size-4" src={huggingFaceLogo} />
				Hugging Face
				<ArrowUpRight />
			</Button>
			{#if localModels.length}
				<Button
					href={modelChatUrl($llamaModels.base, localModels[0])}
					rel="noopener noreferrer external"
					size="sm"
					target="_blank"
				>
					<MessageCircle />
					Chat with model
				</Button>
			{/if}
		</div>
	</div>

	<ModelQuantOptions>
		{#each quantRowsFor({ ...size, builds: shown }) as row (row.bitDepth)}
			<ModelQuantRow bitDepth={row.bitDepth} memGb={rowMem(row.builds)}>
				{#each row.builds as build (build.repo + build.quant)}
					{@const label = build.quant?.toUpperCase() ?? 'GGUF'}
					{@const local = localFor(build)}
					<span class="inline-flex items-center gap-3">
						{#if local}
							<ModelsCatalogLocalBadge loaded={local.loaded} />
						{/if}
						<span class="flex items-baseline gap-2 tabular-nums">
							<span class="font-mono text-xs font-medium">{label}</span>
							<span class="text-xs text-muted-foreground">{displaySize(build.sizeBytes)}</span>
						</span>
						<Button aria-label="Install {label}" onclick={() => install(build)} size="sm">
							<Download />
							Install
						</Button>
					</span>
				{/each}

				{#snippet command()}
					<div
						class="flex items-center gap-2 rounded-xl bg-(--surface-code) py-1 pr-1 pl-3 font-mono text-xs text-(--fg-code)"
					>
						<code class="min-w-0 flex-1 overflow-x-auto py-1.5 whitespace-nowrap"
							>{cliCommand(row.builds[0])}</code
						>
						<CopyButton
							class="shrink-0 rounded-lg p-1.5 text-muted-foreground hover:text-foreground"
							iconClass="size-3.5"
							text={cliCommand(row.builds[0])}
							what="command"
						/>
					</div>
				{/snippet}
			</ModelQuantRow>
		{/each}
	</ModelQuantOptions>
</section>
