<!-- A command to copy. Wraps rather than scrolls, so the end (`| sh`) stays
     visible. -->
<script lang="ts">
	import { commandWords } from './command-words';
	import { ActionIcon, Tooltip } from '@ggml-org/llama-ui';
	import { Check, Copy } from '@lucide/svelte';
	import { COPY_FEEDBACK_MS } from '$lib/constants';

	let { compact = false, text }: { compact?: boolean; text: string } = $props();

	let copied = $state(false);

	function copy() {
		navigator.clipboard.writeText(text);
		copied = true;
		setTimeout(() => (copied = false), COPY_FEEDBACK_MS);
	}
</script>

<div
	class="flex min-w-0 items-center gap-1.5 rounded-md bg-(--surface-code) text-[13px] {compact
		? 'py-0.5 pr-1 pl-2'
		: 'min-h-10 py-1 pr-2 pl-3'}"
>
	<!-- No whitespace between the spans, so the copied text matches. -->
	<code class="min-w-0 flex-1 font-mono wrap-break-word text-(--fg-code)"
		>{#each commandWords(text) as { kind, word }, i (i)}<span
				class={{
					'text-(--art-cinder)': kind === 'program',
					'text-muted-foreground': kind === 'flag' || kind === 'pipe'
				}}>{word}</span
			>{/each}</code
	>
	<Tooltip.Provider>
		<ActionIcon
			ariaLabel={copied ? 'Copied command' : 'Copy command'}
			class="shrink-0 text-muted-foreground"
			icon={copied ? Check : Copy}
			iconSize="size-3.5"
			onclick={copy}
			tooltip={copied ? 'Copied' : 'Copy'}
		/>
	</Tooltip.Provider>
</div>
