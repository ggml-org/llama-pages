<!-- Stored once: three tools pointing at one model file. Drawn with
     positioned borders rather than SVG, so the lines stay 1px. -->
<script lang="ts">
	import LlamaLockup from '../misc/LlamaLockup.svelte';
	import LandingFileRow from './LandingFileRow.svelte';
	import LandingParamsChip from './LandingParamsChip.svelte';
	import { logoFor } from '$lib/assets/logos';
	import {
		LANDING_EXAMPLE_MODEL,
		LANDING_EXAMPLE_MODEL_SIZE,
		LANDING_SHARED_BY
	} from '$lib/constants';

	// Each tool's wire glows this long after the one before.
	const WIRE_STAGGER_MS = 300;
	// The wires' box: its height (h-7), where they turn (h-2.5, on the turn's
	// 1px border), and how far either side of the middle they land.
	const WIRES_HEIGHT = 28;
	const TURN_Y = 9.5;
	const LANDING_OFFSET = 8.5;
	// The chips' gap (gap-1.5), for where each chip's middle is.
	const CHIP_GAP = 6;

	let width = $state(0);

	// The wires as the borders above draw them, in pixels, from each tool
	// down to the model: what the glow runs along.
	const wires = $derived.by(() => {
		const chip = (width - 2 * CHIP_GAP) / 6;
		const mid = width / 2;

		return [
			`M${chip + 0.5} 0V${TURN_Y}H${mid - LANDING_OFFSET}V${WIRES_HEIGHT}`,
			`M${mid + 0.5} 0V${WIRES_HEIGHT}`,
			`M${width - chip - 0.5} 0V${TURN_Y}H${mid + LANDING_OFFSET}V${WIRES_HEIGHT}`
		];
	});
</script>

<div class="flex flex-col items-center">
	<div class="grid w-full grid-cols-3 gap-1.5 text-center">
		{#each LANDING_SHARED_BY as tool (tool.name)}
			<span class="truncate rounded-md site-tile px-1 py-1">
				{#if tool.product}<LlamaLockup product={tool.product} />{:else}{tool.name}{/if}
			</span>
		{/each}
	</div>
	<div aria-hidden="true" bind:clientWidth={width} class="relative h-7 w-full">
		<!-- Left chip; the line starts on the turn's border so the corner joins. -->
		<div
			class="absolute top-0 right-[calc(50%+8px)] left-[calc((100%-12px)/6)] h-2.5 border-b border-l border-border"
		></div>
		<div class="absolute top-[9px] right-[calc(50%+8px)] bottom-0 w-px bg-border"></div>
		<div class="absolute inset-y-0 left-1/2 w-px bg-border"></div>
		<!-- Right chip: mirrors the left. -->
		<div
			class="absolute top-0 right-[calc((100%-12px)/6)] left-[calc(50%+8px)] h-2.5 border-r border-b border-border"
		></div>
		<div class="absolute top-[9px] bottom-0 left-[calc(50%+8px)] w-px bg-border"></div>
		<!-- A glow running along each wire in turn, over the borders. -->
		{#if width}
			<svg
				viewBox="0 0 {width} {WIRES_HEIGHT}"
				class="storage-glow absolute inset-0 hidden size-full overflow-visible text-(--fill-info)"
				fill="none"
			>
				{#each wires as d, i (i)}
					<path
						{d}
						style:--wire-delay="{i * WIRE_STAGGER_MS}ms"
						pathLength="1"
						stroke="currentColor"
						stroke-width="1.5"
					/>
				{/each}
			</svg>
		{/if}
	</div>
	<span class="flex w-full rounded-md site-tile py-1.5 pr-3 pl-2.5">
		<LandingFileRow note="In the Hugging Face cache" size={LANDING_EXAMPLE_MODEL_SIZE}>
			{#snippet icon()}
				<span class="[&_svg]:size-4">
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					{@html logoFor(LANDING_EXAMPLE_MODEL.brand)}
				</span>
			{/snippet}
			{#snippet name()}
				{LANDING_EXAMPLE_MODEL.name}
				<LandingParamsChip params={LANDING_EXAMPLE_MODEL.params} />
			{/snippet}
		</LandingFileRow>
	</span>
</div>

<style>
	/* A short stretch of each wire, lit, sliding from the model up to the
	   tool, then a rest. */
	@media (prefers-reduced-motion: no-preference) {
		.storage-glow {
			display: block;
			filter: drop-shadow(0 0 2px var(--fill-info));
		}

		.storage-glow path {
			stroke-dasharray: 0.3 1.3;
			animation: storage-glow 3s ease-in-out var(--wire-delay) infinite backwards;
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
