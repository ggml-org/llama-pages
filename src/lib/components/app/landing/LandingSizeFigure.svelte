<!-- The app's size: its download turning into the app, as Finder shows
     them. -->
<script lang="ts">
	import { ArrowRight, Package } from '@lucide/svelte';
	import macAppIcon from '$lib/assets/brand/app-icon-mac.png';
	import { LANDING_APP_SIZE } from '$lib/constants';
</script>

{#snippet file(name: string, size: string, icon: import('svelte').Snippet)}
	<span class="flex w-24 flex-col items-center gap-2.5 text-center">
		{@render icon()}
		<span class="flex flex-col gap-0.5">
			<span class="font-medium">{name}</span>
			<span class="font-mono text-muted-foreground">{size}</span>
		</span>
	</span>
{/snippet}

{#snippet dmg()}
	<span class="flex size-20 items-center justify-center">
		<span class="flex size-15 items-center justify-center rounded-2xl site-tile shadow-md">
			<Package class="size-7 text-muted-foreground" />
		</span>
	</span>
{/snippet}

{#snippet app()}
	<img src={macAppIcon} alt="" class="size-20 drop-shadow-lg" />
{/snippet}

<div class="flex items-center justify-center gap-3">
	{@render file('Llama.dmg', LANDING_APP_SIZE.download, dmg)}
	<ArrowRight class="size-arrow mb-10 size-4 text-muted-foreground" />
	{@render file('Llama.app', LANDING_APP_SIZE.installed, app)}
</div>

<style>
	/* The download turning into the app: the arrow nudges on now and then. */
	@media (prefers-reduced-motion: no-preference) {
		:global(.size-arrow) {
			animation: size-nudge 2.4s ease-in-out infinite;
		}
	}

	@keyframes size-nudge {
		30% {
			translate: 3px;
		}

		60%,
		to {
			translate: 0;
		}
	}
</style>
