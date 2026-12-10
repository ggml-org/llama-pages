<!-- A section's h2 and intro. h2s set their own leading, since the global
     `leading-7` would cramp them when they wrap. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Small print over the title. */
		kicker?: string;
		title: string | Snippet;
		/** The intro under the title. */
		children?: Snippet;
		/** Small muted print under the intro. */
		aside?: Snippet;
		class?: string;
	}

	let { aside, children, class: className = 'mb-10 max-w-2xl', kicker, title }: Props = $props();
</script>

<div class="flex flex-col gap-4 {className}">
	{#if kicker}<p class="figure-kicker">{kicker}</p>{/if}
	<h2 class="text-3xl leading-tight font-semibold tracking-tight">
		{#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
	</h2>
	{#if children}
		<p class="text-lg leading-relaxed text-pretty">{@render children()}</p>
	{/if}
	{#if aside}
		<p class="text-sm leading-relaxed text-muted-foreground">{@render aside()}</p>
	{/if}
</div>
