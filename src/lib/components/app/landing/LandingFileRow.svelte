<!-- A file: icon, name and size, with a description under it. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** The name; a snippet when it holds more than text (a params chip). */
		name: string | Snippet;
		size: string;
		note: string;
		icon: Snippet;
	}

	let { icon, name, note, size }: Props = $props();
</script>

<span class="flex w-full items-center gap-3">
	{@render icon()}
	<span class="min-w-0 flex-1">
		<span class="flex items-baseline justify-between gap-3 text-sm">
			<span class="flex items-center gap-1.5 font-medium">
				{#if typeof name === 'string'}{name}{:else}{@render name()}{/if}
			</span>
			<span class="font-mono">{size}</span>
		</span>
		<span class="block text-muted-foreground">{note}</span>
	</span>
</span>
