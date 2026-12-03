<script lang="ts">
	import { Button, ButtonGroup, buttonVariants, cn, DropdownMenu } from '@ggml-org/llama-ui';
	import { Check, ChevronDown, Copy, FileText } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { Logo } from '$lib/components/app';
	import { LLAMA_PROMPT_MAX_CHARS } from '$lib/constants';
	import { llamaServerLabel } from '$lib/docs/llama-app';
	import { llamaModels, showLlamaConnection } from '$lib/stores/llama-models';

	interface Props {
		local: string;
	}

	let { local }: Props = $props();

	// A prerendered static asset (see scripts/prepare-docs.js), not a route.
	const mdPath = $derived(`/docs/${local}.md` as Pathname);

	let open = $state(false);
	let copied = $state(false);
	let markdown = $state('');

	// The header's connection (see LlamaConnection), rather than a check of
	// its own: one place to connect, and the same state everywhere.
	const llamaBase = $derived($llamaModels.base);
	const llamaStatus = $derived($llamaModels.status);

	const LLAMA_STATUS_TITLE = {
		checking: 'Connecting to Llama…',
		off: 'Not connected to Llama',
		ready: 'Connected to Llama',
		unknown: 'Can’t reach Llama'
	} as const;

	const llamaHref = $derived.by(() => {
		const prompt = `Answer questions about this documentation page:\n\n${markdown}`;

		return `${llamaBase}/?q=${encodeURIComponent(prompt)}`;
	});

	async function fetchMarkdown(): Promise<string> {
		const res = await fetch(mdPath);

		return res.text();
	}

	async function copyMarkdown() {
		await navigator.clipboard.writeText(await fetchMarkdown());
		copied = true;
		setTimeout(() => (copied = false), 2000);
		open = false;
	}

	// The prompt for Open in Llama, read when the menu opens.
	async function loadMarkdown(isOpen: boolean) {
		if (isOpen) {
			markdown = (await fetchMarkdown()).slice(0, LLAMA_PROMPT_MAX_CHARS);
		}
	}

	/**
	 * Until the server is confirmed, opens the header's popover instead,
	 * where the visitor connects, fixes the port, or sees why it fails; once
	 * connected, they click this again. Not opening Llama on its own after
	 * connecting keeps the popover simple, and costs one click, once: the
	 * connection is remembered. Where the header doesn't show the popover
	 * (phones, Linux, Safari), the link opens anyway: whether a server
	 * answers is advisory only (see $lib/docs/llama-app).
	 */
	function openInLlama(event: MouseEvent) {
		open = false;

		if (llamaStatus !== 'ready' && showLlamaConnection()) {
			event.preventDefault();
			// This click would otherwise reach the header's click-outside
			// handler, closing the popover it just opened.
			event.stopPropagation();
		}
	}
</script>

<!-- A split button, like Llama Chat's tool permission card. -->
<DropdownMenu.Root bind:open onOpenChange={loadMarkdown}>
	<ButtonGroup.Root>
		<Button onclick={copyMarkdown} size="sm" variant="outline">
			{#if copied}
				<Check class="text-fg-success" />
			{:else}
				<Copy />
			{/if}
			Copy page
		</Button>

		<ButtonGroup.Separator />

		<DropdownMenu.Trigger
			aria-label="More page actions"
			class={cn(
				buttonVariants({ size: 'sm', variant: 'outline' }),
				'inline-flex cursor-pointer items-center !px-2'
			)}
		>
			<ChevronDown class="size-icon-sm" />
		</DropdownMenu.Trigger>
	</ButtonGroup.Root>

	<DropdownMenu.Content align="end" class="w-60">
		<DropdownMenu.Item onclick={copyMarkdown}>
			<Copy />
			Copy page as Markdown
		</DropdownMenu.Item>

		<DropdownMenu.Item>
			{#snippet child({ props })}
				<a {...props} href={resolve(mdPath)} target="_blank" rel="noopener">
					<FileText />
					View as Markdown
				</a>
			{/snippet}
		</DropdownMenu.Item>

		<DropdownMenu.Item>
			{#snippet child({ props })}
				<a
					{...props}
					href={llamaHref}
					target="_blank"
					rel="noopener external"
					onclick={openInLlama}
				>
					<span class="flex size-icon-md shrink-0 items-center justify-center">
						<Logo --logo-height="0.875rem" --logo-gap="0" />
					</span>
					Open in Llama
					<span class="ml-auto truncate text-caption text-muted-foreground">
						{llamaServerLabel(llamaBase)}
					</span>
					<!-- The header pill's dot, so both read the same: hollow until
					     connected, green once it is, orange when it can't reach. -->
					<span
						class="size-1.5 shrink-0 rounded-full {llamaStatus === 'off'
							? 'border border-muted-foreground'
							: llamaStatus === 'checking'
								? 'animate-pulse bg-muted-foreground'
								: llamaStatus === 'ready'
									? 'bg-green-500'
									: 'bg-orange-400'}"
						title={`${LLAMA_STATUS_TITLE[llamaStatus]} at ${llamaBase}`}
					></span>
				</a>
			{/snippet}
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>
