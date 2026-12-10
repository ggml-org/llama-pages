<!-- Without Llama and with it: each app with its own engine and model, or
     all on one shared layer. -->
<script lang="ts">
	import {
		LANDING_DIAGRAM_APPS,
		LANDING_EXAMPLE_MODEL_GB,
		LANDING_EXAMPLE_MODEL_SIZE
	} from '$lib/constants';
</script>

{#snippet layerRows()}
	<span class="py-3">Engine</span>
	<!-- Wraps the size under the name on phones rather than overflowing. -->
	<span class="flex flex-wrap justify-between gap-x-2 py-3">
		Model <span class="font-mono whitespace-nowrap">{LANDING_EXAMPLE_MODEL_SIZE}</span>
	</span>
{/snippet}

{#snippet app(name: string)}
	<span class="flex h-12 items-center justify-center rounded-md site-tile text-center font-medium"
		>{name}</span
	>
{/snippet}

<div class="grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
	<figure class="site-card rounded-xl p-6">
		<figcaption class="mb-4 flex justify-between gap-3 figure-kicker">
			Without Llama
			<span>{3 * LANDING_EXAMPLE_MODEL_GB} GB on disk</span>
		</figcaption>
		<div class="grid grid-cols-3 gap-2">
			{#each LANDING_DIAGRAM_APPS as a (a)}
				<div class="flex flex-col gap-2">
					{@render app(a)}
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
					{@render app(a)}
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
