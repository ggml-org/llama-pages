<!-- The Linux hero's picture: cycles the command tabs until the visitor
     picks one. Plays only while on screen. `marks`
     lists the step numbers shown so far, or null when every line shows. -->
<script lang="ts">
	import { commandWords } from './command-words';
	import LandingMarker from './LandingMarker.svelte';
	import { Tabs } from '@ggml-org/llama-ui';
	import { LANDING_TERMINAL_TABS, type LandingTerminalLine } from '$lib/constants';
	import { SvelteSet } from 'svelte/reactivity';

	const TYPE_MS = 32;
	const WORD_MS = 55;
	const LINE_PAUSE_MS = 450;
	const HOLD_MS = 6000;
	// While a step still waits in another tab, a short pause before going there.
	const NEXT_STEP_MS = 1200;

	const PREFIX: Partial<Record<LandingTerminalLine['kind'], string>> = {
		command: '$ ',
		prompt: '> '
	};

	const typed = (line: LandingTerminalLine) => line.kind === 'command' || line.kind === 'prompt';

	interface Props {
		marks?: number[] | null;
	}

	let { marks = $bindable(null) }: Props = $props();

	// Every step number the tabs show, e.g. 3 only in llama cli's.
	const ALL_MARKS = new Set(
		LANDING_TERMINAL_TABS.flatMap((tab) => tab.lines.flatMap((line) => line.marks ?? []))
	);

	let command = $state(LANDING_TERMINAL_TABS[0].command);

	// 'boot' is the prerendered still, 'tabs' the playback.
	let phase = $state<'boot' | 'tabs'>('boot');
	const lines = $derived(
		(LANDING_TERMINAL_TABS.find((t) => t.command === command) ?? LANDING_TERMINAL_TABS[0]).lines
	);

	// Tabs advance on their own until the visitor picks one.
	let auto = true;

	// Tabs typed out once already; going back to one shows it as it ended.
	const played = new SvelteSet<LandingTerminalLine[]>();

	// Playback state; null shows every line (the still).
	let progress: { active: number; reached: number; shown: number[] } | null = $state(null);
	let root: HTMLElement | undefined = $state();

	function words(line: LandingTerminalLine, i: number) {
		const text = progress ? line.text.slice(0, progress.shown[i]) : line.text;

		return line.kind === 'command' ? commandWords(text) : [{ kind: 'arg' as const, word: text }];
	}

	function wordEnds(text: string) {
		return [...text.matchAll(/\S+\s*/g)].map((m) => m.index + m[0].length);
	}

	$effect(() => {
		const playing = lines;

		progress = null;

		if (!root) {
			return;
		}

		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			phase = 'tabs';

			return;
		}

		if (phase === 'boot') {
			phase = 'tabs';
			marks = [];

			return;
		}

		let cancelled = false;
		let started = false;
		let timer: ReturnType<typeof setTimeout>;

		const wait = (ms: number) =>
			new Promise<void>((done) => {
				timer = setTimeout(() => !cancelled && done(), ms);
			});

		async function play() {
			started = true;

			if (played.has(playing)) {
				await hold();

				return;
			}

			progress = { active: 0, reached: 0, shown: playing.map(() => 0) };

			for (const [i, line] of playing.entries()) {
				// A typed line shows its prompt while it waits to be typed.
				if (typed(line)) {
					progress.active = i;
					progress.reached = i + 1;
				}

				await wait(LINE_PAUSE_MS);
				progress.active = i;
				progress.reached = i + 1;

				const stops =
					line.kind === 'answer'
						? wordEnds(line.text)
						: typed(line)
							? Array.from(line.text, (_, c) => c + 1)
							: [];

				for (const stop of stops) {
					progress.shown[i] = stop;
					await wait(line.kind === 'answer' ? WORD_MS : TYPE_MS);
				}

				progress.shown[i] = line.text.length;
				// A line's step numbers show once it's complete, e.g. a command once entered.
				marks = [...new Set([...(marks ?? []), ...(line.marks ?? [])])];
			}

			played.add(playing);
			await hold();
		}

		async function hold() {
			const stepsLeft = [...ALL_MARKS].some((n) => !marks?.includes(n));

			await wait(auto && stepsLeft ? NEXT_STEP_MS : HOLD_MS);

			if (auto) {
				const next = LANDING_TERMINAL_TABS.findIndex((t) => t.lines === playing) + 1;

				command = LANDING_TERMINAL_TABS[next % LANDING_TERMINAL_TABS.length].command;
			}
		}

		const observer = new IntersectionObserver(([entry]) => {
			if (entry.isIntersecting && !started) {
				void play();
			}
		});

		observer.observe(root);

		return () => {
			cancelled = true;
			clearTimeout(timer);
			observer.disconnect();
		};
	});
</script>

<div
	bind:this={root}
	data-phase={phase}
	class="terminal flex w-116 max-w-full flex-col gap-3 justify-self-center text-left"
>
	<Tabs.Root
		bind:value={command}
		class="terminal-tabs transition-opacity duration-500"
		onValueChange={() => (auto = false)}
	>
		<Tabs.List aria-label="Commands">
			{#each LANDING_TERMINAL_TABS as tab (tab.command)}
				<Tabs.Trigger class="font-mono" value={tab.command}>{tab.command}</Tabs.Trigger>
			{/each}
		</Tabs.List>
	</Tabs.Root>

	<div
		class="overflow-hidden rounded-lg border border-(--site-line) bg-background/80 shadow-lg backdrop-blur-xl"
	>
		<!-- Generic title bar: Linux has many desktops. -->
		<div
			aria-hidden="true"
			class="flex h-9 items-center gap-2 border-b border-(--site-line) px-3 text-xs text-muted-foreground"
		>
			<span class="flex w-12 gap-1.5">
				{#each [0, 1, 2] as dot (dot)}
					<span class="size-2.5 rounded-full bg-foreground/15"></span>
				{/each}
			</span>
			<span class="flex-1 text-center font-medium">Terminal</span>
			<span class="w-12"></span>
		</div>

		<!-- Fixed height that fits the longest tab, so the window doesn't resize. -->
		<div
			class="terminal-lines flex h-52 flex-col gap-1 p-4 font-mono text-xs leading-5 max-sm:h-76"
		>
			{#each lines as line, i (i)}
				{#if !progress || i < progress.reached}
					<div class="flex min-h-5 items-start gap-2">
						<!-- No whitespace between the words, so the text keeps its spaces. -->
						<code
							class="min-w-0 flex-1 wrap-anywhere whitespace-pre-wrap {line.kind === 'note'
								? 'text-muted-foreground'
								: 'text-foreground'}"
							>{#if PREFIX[line.kind]}<span class="text-muted-foreground">{PREFIX[line.kind]}</span
								>{/if}{#each words(line, i) as { kind, word }, n (n)}<span
									class={{
										'text-(--art-cinder)': kind === 'program',
										'text-muted-foreground': kind === 'flag' || kind === 'pipe'
									}}>{word}</span
								>{/each}{#if progress?.active === i && line.kind !== 'note'}<span
									class="inline-block h-[1.15em] w-[0.6em] bg-foreground/70 align-text-bottom"
								></span>{/if}</code
						>
						{#each !progress || progress.shown[i] === line.text.length ? (line.marks ?? []) : [] as n (n)}
							<span class="rounded-full ring-2 ring-background"><LandingMarker {n} /></span>
						{/each}
					</div>
				{/if}
			{/each}
		</div>
	</div>
</div>

<style>
	/* Hide the prerendered still where it will play, so it doesn't flash. */
	@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
		.terminal[data-phase='boot'] :global(.terminal-tabs),
		.terminal[data-phase='boot'] .terminal-lines {
			opacity: 0;
		}
	}
</style>
