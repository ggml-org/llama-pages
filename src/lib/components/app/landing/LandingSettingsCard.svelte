<!-- A model's settings as Llama picks them for your computer: each with the
     value it chose, among the choices where there are some, or switched on.
     The picks and switches glow softly, one setting after another. -->
<script lang="ts">
	import LandingMacOr from './LandingMacOr.svelte';
	import LandingModelName from './LandingModelName.svelte';
	import { LANDING_EXAMPLE_MODEL, LANDING_TUNED } from '$lib/constants';
</script>

<div class="site-card flex flex-col gap-4 rounded-2xl p-5 shadow-xl">
	<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1">
		<LandingModelName
			brand={LANDING_EXAMPLE_MODEL.brand}
			class="text-sm font-medium"
			name={LANDING_EXAMPLE_MODEL.name}
			params={LANDING_EXAMPLE_MODEL.params}
		/>
		<!-- Llama Sans glyph U+E001, the icon's form for running text. -->
		<span class="text-xs text-muted-foreground">
			Chosen by <span class="whitespace-nowrap">&#xE001; Llama,</span>
			for your <LandingMacOr other="computer" />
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

<style>
	/* Each setting's glow comes a beat after the one before. */
	@media (prefers-reduced-motion: no-preference) {
		.tuned-glow {
			animation: tuned-glow 3.2s ease-in-out calc(var(--row) * 400ms) infinite;
		}
	}

	@keyframes tuned-glow {
		50% {
			box-shadow: 0 0 8px 1px color-mix(in oklab, var(--fill-info) 55%, transparent);
		}
	}
</style>
