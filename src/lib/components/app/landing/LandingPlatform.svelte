<!-- 3. Like OpenAI: a chat for you and an API for your apps. -->
<script lang="ts">
	import LandingMacOr from './LandingMacOr.svelte';
	import LandingModelName from './LandingModelName.svelte';
	import LandingSectionHeader from './LandingSectionHeader.svelte';
	import LandingUseCard from './LandingUseCard.svelte';
	import LandingWire from './LandingWire.svelte';
	import { Tooltip } from '@ggml-org/llama-ui';
	import { FileText } from '@lucide/svelte';
	import { LANDING_CLIENTS, LANDING_MENU_INSTALLED } from '$lib/constants';

	// The API's wire glows this long after the chat's.
	const WIRE_STAGGER_MS = 600;
</script>

<section class="py-20">
	<LandingSectionHeader>
		{#snippet title()}Like OpenAI, but on your <LandingMacOr other="computer" />{/snippet}
		OpenAI has ChatGPT to chat with and an API to build on. Llama gives you both, running on your own
		computer, with models you choose.
	</LandingSectionHeader>

	<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
		<LandingUseCard kicker="For you" like="like ChatGPT" title="Chat">
			<div aria-hidden="true" class="flex flex-1 flex-col gap-3 rounded-lg site-tile p-4 text-sm">
				<div class="ml-auto flex max-w-[85%] flex-col items-end gap-1.5">
					<span
						class="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground"
					>
						<FileText class="size-3" /> lease-agreement.pdf
					</span>
					<p class="rounded-2xl bg-muted px-3 py-2">Summarize this and flag anything unusual.</p>
				</div>
				<p class="leading-relaxed text-foreground/85">
					It's a standard 12-month lease. Two things stand out: it renews automatically unless you
					give 90 days' notice, and…
				</p>
			</div>
			{#snippet footnote()}Click “Open chat” in the menu. Nothing to set up.{/snippet}
		</LandingUseCard>

		<LandingUseCard kicker="For your apps" like="like the OpenAI API" title="API">
			<div class="flex flex-1 flex-col gap-2 text-sm">
				{#each LANDING_CLIENTS as c (c.label)}
					<div class="flex items-center gap-3 rounded-lg site-tile px-4 py-3">
						<c.icon class="size-4 text-muted-foreground" />
						<span class="flex-1">{c.label}</span>
						{#if c.apps}
							<!-- Marks only, so each names its app in a tooltip. -->
							<Tooltip.Provider>
								<span class="flex flex-wrap items-center justify-end gap-4">
									{#each c.apps as app (app.name)}
										<Tooltip.Root>
											<Tooltip.Trigger>
												{#snippet child({ props })}
													<!-- External URLs, so there's no route to resolve. -->
													<!-- eslint-disable svelte/no-navigation-without-resolve -->
													<a
														{...props}
														href={app.href}
														target="_blank"
														rel="noopener"
														aria-label="{app.name} with llama.cpp"
														class="rounded-sm transition-opacity duration-150 hover:opacity-70"
													>
														<img
															src={app.mark}
															alt=""
															class={['h-4 w-auto', app.markDark && 'dark:hidden']}
														/>
														{#if app.markDark}
															<img src={app.markDark} alt="" class="hidden h-4 w-auto dark:block" />
														{/if}
													</a>
													<!-- eslint-enable svelte/no-navigation-without-resolve -->
												{/snippet}
											</Tooltip.Trigger>

											<Tooltip.Content>
												<p>{app.name}</p>
											</Tooltip.Content>
										</Tooltip.Root>
									{/each}
								</span>
							</Tooltip.Provider>
						{:else}
							<span class="text-xs text-muted-foreground">{c.example}</span>
						{/if}
					</div>
				{/each}
			</div>
			{#snippet footnote()}
				Point any app that works with OpenAI at
				<code class="font-mono text-foreground">localhost:9931/v1</code>
			{/snippet}
		</LandingUseCard>
	</div>

	<!-- Shared models under both cards; no connectors once the cards stack. -->
	<div aria-hidden="true" class="hidden grid-cols-2 gap-4 md:grid">
		<LandingWire />
		<LandingWire delay={WIRE_STAGGER_MS} />
	</div>
	<div
		class="site-card mt-4 flex flex-col gap-4 rounded-xl px-6 py-4 md:mt-0 md:flex-row md:items-center md:justify-between"
	>
		<h3 class="font-semibold">
			Your models <span class="font-normal text-muted-foreground"
				>· download once, use everywhere</span
			>
		</h3>
		<!-- Same models as the menu mock above. -->
		<div class="flex flex-wrap gap-2 text-sm">
			{#each LANDING_MENU_INSTALLED as m (m.name + m.params)}
				<LandingModelName
					brand={m.brand}
					class="rounded-md site-tile py-1 pr-3 pl-1"
					name={m.name}
					params={m.params}
				/>
			{/each}
		</div>
	</div>
</section>
