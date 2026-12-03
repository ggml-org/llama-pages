<script lang="ts">
	import Self from './DocsSectionNav.svelte';
	import { resolve } from '$app/paths';
	import type { TocItem } from '$lib/docs/types';

	interface Props {
		item: TocItem;
		active: string;
	}

	let { active, item }: Props = $props();

	const isActive = $derived(item.local === active);
</script>

<!-- A group is a plain label over its pages, always open: with a handful of
     pages, collapsing groups only hides where things are. Labels are small
     and muted (secondary nav, per llama-design). Page links are Llama Chat's
     sidebar rows in full-strength text: a fill under the pointer or focus,
     there at once and with no gap between rows, so it passes straight from
     one to the next; the current page on the selected row's surface, in the
     same weight so its title wraps no sooner. -->
{#if item.sections}
	<div class="flex flex-col">
		<p class="px-2 pb-1 text-[13px] text-muted-foreground">{item.title}</p>
		{#each item.sections as section (section.title)}
			<Self item={section} {active} />
		{/each}
	</div>
{:else if item.local}
	<a
		href={resolve('/docs/[...page]', { page: item.local })}
		aria-current={isActive ? 'page' : undefined}
		class="rounded-lg px-2 py-1.5 text-sm text-foreground outline-none hover:bg-foreground/10 focus-visible:bg-foreground/10 {isActive
			? 'selected-row-surface'
			: ''}"
	>
		{item.title}
		{#if item.new}
			<span class="ml-1 text-xs font-medium text-(--art-cinder)">New</span>
		{/if}
	</a>
{/if}
