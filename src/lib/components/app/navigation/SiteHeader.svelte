<script lang="ts">
	import { Button, Tooltip, TooltipSide } from '@ggml-org/llama-ui';
	import { Monitor, Moon, Sun } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { GitHubLink, LlamaConnection, Logo } from '$lib/components/app';
	import { LLAMA_CPP_REPO_URL, MACOS_REPO_URL, WINDOWS_REPO_URL } from '$lib/constants';
	import { setMode, userPrefersMode } from 'mode-watcher';

	// Keyed by repo URL (see +layout.server.ts).
	const stars = $derived(page.data.stars as Record<string, number | null> | undefined);

	// Whether we're anywhere in the Models section (the catalog index or a family
	// detail page), which highlights the permanent "Models" nav link.
	const onModels = $derived(
		page.url.pathname === '/models' || page.url.pathname.startsWith('/models/')
	);

	// Whether we're anywhere in the Docs section, which highlights the permanent
	// "Docs" nav link.
	const onDocs = $derived(page.url.pathname === '/docs' || page.url.pathname.startsWith('/docs/'));

	// The GitHub link goes to the source of what the page offers. The docs
	// describe llama.cpp, so there it's llama.cpp's repo. Elsewhere it's the
	// repo of the app offered to the visitor's OS: the Mac app's for Mac and
	// everyone else (phones, crawlers), the Windows app's for Windows. Linux
	// has no app and is offered the command-line install, which is llama.cpp.
	// Switched with `data-os-only` (see app.css), so the prerendered page never
	// flashes the wrong link.
	const APP_REPOS = [
		{ os: 'mac other', url: MACOS_REPO_URL },
		{ os: 'windows', url: WINDOWS_REPO_URL },
		{ os: 'linux', url: LLAMA_CPP_REPO_URL }
	];

	// Ghost Buttons, the current section on the accent; negative margins keep
	// the header's height.
	function navLinkClass(active: boolean) {
		return `-mx-2 -my-1 px-2 text-[15px] font-normal text-foreground${active ? ' bg-accent text-accent-foreground' : ''}`;
	}

	const NEXT_MODE = { dark: 'system', light: 'dark', system: 'light' } as const;
	const MODE_ICON = { dark: Moon, light: Sun, system: Monitor } as const;
	const MODE_LABEL = { dark: 'Dark', light: 'Light', system: 'System' } as const;

	function cycleMode() {
		setMode(NEXT_MODE[userPrefersMode.current]);
	}
</script>

<header class="mx-auto flex w-full max-w-6xl items-center justify-between p-6 md:px-12">
	<!-- Left: the logo (home) plus permanent site nav. A vertical hairline after
	     the logo separates brand from nav, so the link doesn't read as part of
	     the wordmark. "Models" always links to the catalog and is highlighted while
	     you're anywhere in the section; the page itself names where you are
	     (each page leads with its own h1). Gaps widen from md up; phones keep
	     the tighter gap so both sides still fit on one row. -->
	<nav class="flex items-center gap-4 text-[15px] md:gap-6">
		<a href={resolve('/')}>
			<Logo --logo-height="1.5rem" />
		</a>

		<span aria-hidden="true" class="h-5 w-px bg-border"></span>

		<Button
			aria-current={onModels ? 'page' : undefined}
			class={navLinkClass(onModels)}
			href={resolve('/models')}
			size="sm"
			variant="ghost"
		>
			Models
		</Button>

		<Button
			aria-current={onDocs ? 'page' : undefined}
			class={navLinkClass(onDocs)}
			href={resolve('/docs')}
			size="sm"
			variant="ghost"
		>
			Docs
		</Button>
	</nav>

	<div class="flex items-center gap-4 md:gap-6">
		<!-- First on the right, before the repo links: it's about the visitor's
		     own app, the one thing here that changes with them. -->
		<LlamaConnection />

		{#if onDocs}
			<GitHubLink href={LLAMA_CPP_REPO_URL} stars={stars?.[LLAMA_CPP_REPO_URL]} />
		{:else}
			{#each APP_REPOS as r (r.url)}
				<GitHubLink href={r.url} stars={stars?.[r.url]} os={r.os} />
			{/each}
		{/if}

		<!-- A ghost Button, not ActionIcon, whose hover stays transparent. -->
		<Tooltip.Provider>
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						{@const ModeIcon = MODE_ICON[userPrefersMode.current]}
						<Button
							{...props}
							aria-label="Theme: {MODE_LABEL[userPrefersMode.current]}"
							class="-mx-2 -my-1 w-(--height-control-sm) px-0! text-foreground"
							onclick={cycleMode}
							size="sm"
							variant="ghost"
						>
							<ModeIcon class="size-4" />
						</Button>
					{/snippet}
				</Tooltip.Trigger>

				<Tooltip.Content side={TooltipSide.BOTTOM}>
					<p>{MODE_LABEL[userPrefersMode.current]}</p>
				</Tooltip.Content>
			</Tooltip.Root>
		</Tooltip.Provider>
	</div>
</header>
