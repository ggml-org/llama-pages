<!-- A selling point after a muted check. -->
<script lang="ts">
	import { Check } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import type { HTMLLiAttributes } from 'svelte/elements';

	let { children, ...rest }: HTMLLiAttributes & { children: Snippet } = $props();
</script>

<li class="flex gap-2" {...rest}>
	<Check class="mt-0.5 size-4 shrink-0 text-muted-foreground" />
	<span>{@render children()}</span>
</li>
