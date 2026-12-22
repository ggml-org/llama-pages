<!-- A command to copy: a subtle chip, so it reads as something for a
     terminal. It wraps at spaces on narrow screens rather than scrolling:
     a clipped command hides its end (`| sh`), and the copy button is
     there for copying it right. `min-h-10` is a minimum rather than a
     height, so a wrapped command still grows. `compact` is for a command
     that's an aside in small print (Homebrew, under the download
     buttons): the same chip, only tighter, so it doesn't read as a
     second option beside the buttons. -->
<script lang="ts" module>
	type CommandWordKind = 'arg' | 'flag' | 'pipe' | 'program' | 'space';

	// Splits a one-line shell command into words for the command blocks'
	// highlighting: the program names (the first word, and the first after a
	// pipe), the flags, and the pipes. Not Prism: its bash grammar only knows
	// common programs, so it colors `curl` and `sh` but not `brew`, `llama` or
	// `irm`, and it colors `install` in `brew install` as if it were the
	// program. Our commands are simple enough that splitting on spaces is
	// exact. The spaces are kept as their own words so the text stays intact.
	export function commandWords(text: string): { kind: CommandWordKind; word: string }[] {
		let expectProgram = true;

		return text.split(/( +)/).map((word) => {
			let kind: CommandWordKind = 'arg';

			if (word.trim() === '') {
				kind = 'space';
			} else if (word === '|') {
				kind = 'pipe';
			} else if (expectProgram) {
				kind = 'program';
			} else if (word.startsWith('-')) {
				kind = 'flag';
			}

			if (kind !== 'space') {
				expectProgram = kind === 'pipe';
			}

			return { kind, word };
		});
	}
</script>

<script lang="ts">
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
	<!-- Programs in cinder, flags and pipes muted, so the parts you'd
	     change or read -- the package, the URL, the model -- stay in the
	     plain foreground. No whitespace between the
	     spans, so the copied selection matches the text. -->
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
