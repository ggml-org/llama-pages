<!-- A hero callout's words for the visitors `os` names (`data-os-only`): a
     title over a muted line. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children, os, title }: { children: Snippet; os: string; title: string } = $props();
</script>

<span data-os-only={os}>
	<span class="block text-base leading-6 font-semibold">{title}</span>
	<span class="mt-1 block text-base leading-relaxed text-foreground/70">{@render children()}</span>
</span>
