<!-- A fact: its drawing on a card, and its words under it. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		body: string;
		/** The fact's drawing; hidden from screen readers, as the text says it. */
		art: Snippet;
		/** Sets the drawing on a tile of its own, inside the card. */
		framed?: boolean;
	}

	let { art, body, framed = false, title }: Props = $props();
</script>

<div class="flex flex-col gap-5">
	<div
		aria-hidden="true"
		class={[
			'site-card flex h-60 items-center justify-center rounded-xl text-xs',
			framed ? 'p-4' : 'p-6'
		]}
	>
		{#if framed}
			<span class="w-full rounded-lg site-tile p-3">{@render art()}</span>
		{:else}
			{@render art()}
		{/if}
	</div>
	<div class="px-1">
		<h3 class="font-semibold">{title}</h3>
		<p class="mt-1 leading-relaxed text-foreground/70">{body}</p>
	</div>
</div>
