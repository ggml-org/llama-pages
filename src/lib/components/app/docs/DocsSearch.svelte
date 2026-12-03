<script lang="ts">
	import { SearchDialog } from '@ggml-org/llama-ui';
	import { CornerDownLeft, FileText, Hash } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { searchState } from '$lib/docs/search.svelte';
	import MiniSearch from 'minisearch';

	interface Section {
		id: number;
		local: string;
		title: string;
		heading: string;
		anchor: string;
		text: string;
	}

	interface Result {
		id: string;
		page: string;
		hash: string;
		title: string;
		heading: string;
		fragment: { text: string; match: boolean }[];
	}

	let input = $state<HTMLInputElement | null>(null);
	let query = $state('');
	let active = $state(0);

	let mini: MiniSearch<Section> | null = null;
	const sections: Record<number, Section> = {};

	async function ensureIndex() {
		if (mini) {
			return;
		}

		const res = await fetch('/docs/search-index.json');
		const docs: Section[] = await res.json();

		for (const doc of docs) {
			sections[doc.id] = doc;
		}
		mini = new MiniSearch<Section>({ fields: ['title', 'heading', 'text'] });
		mini.addAll(docs);
		// Re-run the current query once the index is ready.
		query = query.trim();
	}

	function escapeRegExp(term: string): string {
		return term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	}

	/** A short window of `text` around the first matched term, split for <mark>. */
	function fragmentParts(text: string, terms: string[]): { text: string; match: boolean }[] {
		if (terms.length === 0 || !text) {
			return [{ match: false, text: text.slice(0, 140) }];
		}

		const re = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
		const first = text.search(re);
		const start = first === -1 ? 0 : Math.max(0, first - 40);
		const window = (start > 0 ? '…' : '') + text.slice(start, start + 160);

		return window.split(re).map((part, i) => ({ match: i % 2 === 1, text: part }));
	}

	const results: Result[] = $derived.by(() => {
		const q = query.trim();

		if (!mini || !q) {
			return [];
		}

		return mini
			.search(q, { boost: { heading: 2, title: 3 }, fuzzy: 0.2, prefix: true })
			.slice(0, 10)
			.map((hit) => {
				const section = sections[hit.id as number];

				return {
					fragment: fragmentParts(section.text, hit.terms),
					hash: section.anchor ? `#${section.anchor}` : '',
					heading: section.heading,
					id: `docs-search-result-${hit.id}`,
					page: section.local,
					title: section.title
				};
			});
	});

	$effect(() => {
		void results;
		active = 0;
	});

	// Each opening starts from an empty query; the index loads on the first.
	$effect(() => {
		if (searchState.open) {
			query = '';
			ensureIndex();
		}
	});

	function onWindowKeydown(event: KeyboardEvent) {
		if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
			event.preventDefault();
			searchState.open = !searchState.open;
		}
	}

	function onInputKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();

			if (results.length === 0) {
				return;
			}

			const delta = event.key === 'ArrowDown' ? 1 : -1;

			active = (active + delta + results.length) % results.length;
			// Keyboard-only: pointer hover also sets `active` and must not scroll.
			document.getElementById(results[active].id)?.scrollIntoView({ block: 'nearest' });
		} else if (event.key === 'Enter' && results[active]) {
			event.preventDefault();
			open(results[active]);
		}
	}

	function open(result: Result) {
		searchState.open = false;
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- resolve() can't express the #anchor fragment
		goto(resolve('/docs/[...page]', { page: result.page }) + result.hash);
	}
</script>

<svelte:window onkeydown={onWindowKeydown} />

<SearchDialog
	bind:inputRef={input}
	bind:open={searchState.open}
	bind:query
	activeDescendant={results[active]?.id}
	emptyMessage={query.trim() ? 'No results found' : 'Search pages and sections'}
	expanded={results.length > 0}
	inputLabel="Search docs"
	isEmpty={results.length === 0}
	listboxId="docs-search-results"
	onKeydown={onInputKeydown}
	placeholder="Search docs"
	title="Search docs"
>
	{#each results as result, i (result.id)}
		{@const Icon = result.heading ? Hash : FileText}
		<!-- resolve() can't express the #anchor fragment: -->
		<!-- eslint-disable svelte/no-navigation-without-resolve -->
		<a
			id={result.id}
			role="option"
			aria-selected={i === active}
			href={resolve('/docs/[...page]', { page: result.page }) + result.hash}
			onclick={() => (searchState.open = false)}
			onpointerenter={() => (active = i)}
			class="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-body-sm transition-colors max-md:rounded-xl max-md:py-3 max-md:text-body {i ===
			active
				? 'bg-accent text-accent-foreground'
				: ''}"
		>
			<Icon class="size-icon-md shrink-0 text-muted-foreground" />

			<span class="flex min-w-0 flex-1 flex-col">
				<span class="truncate">{result.heading || result.title}</span>

				<span class="truncate text-caption text-muted-foreground">
					{#each result.fragment as part, j (j)}
						{#if part.match}
							<mark class="bg-transparent font-medium text-(--art-cinder)">{part.text}</mark>
						{:else}
							{part.text}
						{/if}
					{/each}
				</span>
			</span>

			{#if result.heading}
				<span class="max-w-2/5 shrink-0 truncate text-caption text-muted-foreground">
					{result.title}
				</span>
			{/if}

			<CornerDownLeft
				class="size-icon-sm shrink-0 text-muted-foreground max-md:hidden {i === active
					? 'opacity-100'
					: 'opacity-0'}"
			/>
		</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	{/each}
</SearchDialog>
