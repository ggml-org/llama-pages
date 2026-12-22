<script lang="ts">
	import { Button, Input, Popover } from '@ggml-org/llama-ui';
	import { resolve } from '$app/paths';
	import { llamaServerLabel, parseLlamaServerInput, saveLlamaServerUrl } from '$lib/docs/llama-app';
	import {
		connectLlama,
		disconnectLlama,
		LLAMA_CONNECTION_SHOW_EVENT,
		llamaModels,
		watchLlamaModels
	} from '$lib/stores/llama-models';
	import { onMount } from 'svelte';

	// The header is on every page, so mounting the watcher here keeps the
	// inventory (and the marks it drives in the catalog) current site-wide.
	onMount(watchLlamaModels);

	// Other parts of the site open this popover rather than asking about the
	// server themselves (see showLlamaConnection).
	onMount(() => {
		window.addEventListener(LLAMA_CONNECTION_SHOW_EVENT, onShow);

		return () => window.removeEventListener(LLAMA_CONNECTION_SHOW_EVENT, onShow);
	});

	const base = $derived($llamaModels.base);
	const status = $derived($llamaModels.status);
	// Why the last check failed, as far as the browser can tell.
	const problem = $derived($llamaModels.problem);
	// The address in full (`localhost:9931`), set in mono like other literals.
	const address = $derived(hostOf(base));

	// The dot's color carries the state, so screen readers get it in words.
	const STATUS_TEXT = {
		checking: ', connecting',
		off: '',
		ready: ', connected',
		unknown: ', can’t reach'
	} as const;

	let container = $state<HTMLDivElement | null>(null);
	let open = $state(false);
	let serverInput = $state('');
	let inputError = $state('');

	function hostOf(url: string): string {
		try {
			return new URL(url).host;
		} catch {
			return url;
		}
	}

	// Each opening resets the form to the current port.
	function onOpenChange(next: boolean) {
		if (next) {
			inputError = '';
			// Entered as just the port, the way the app's Settings show it.
			serverInput = llamaServerLabel(base).slice(1);
		}
	}

	function close() {
		open = false;
	}

	function onShow(event: Event) {
		// Hidden on this device (no offsetParent), so the caller falls back.
		if (!container?.offsetParent) {
			return;
		}

		event.preventDefault();
		open = true;
		onOpenChange(true);

		// Focusing also scrolls the header into view.
		container.querySelector('button')?.focus();
	}

	function connect() {
		// The popover stays open, so the visitor sees "Connecting…" while the
		// browser's prompt is up, then the result.
		void connectLlama();
	}

	function disconnect() {
		disconnectLlama();
		close();
	}

	function saveServer(event: SubmitEvent) {
		event.preventDefault();
		const next = parseLlamaServerInput(serverInput);

		if (!next) {
			inputError = 'Enter a valid port (1–65535).';

			return;
		}

		// Saving announces the change, and the watcher re-checks the new
		// address; the popover stays open to show how that went.
		saveLlamaServerUrl(next);
	}
</script>

{#snippet dot()}
	<span
		aria-hidden="true"
		class="size-2 shrink-0 rounded-full {status === 'off'
			? 'border-[1.5px] border-muted-foreground'
			: status === 'checking'
				? 'animate-pulse bg-muted-foreground'
				: status === 'ready'
					? 'status-lamp orb-success'
					: 'status-lamp orb-warning'}"
	></span>
{/snippet}

{#snippet serverForm()}
	<form onsubmit={saveServer} class="mt-3">
		<label for="llama-connection-server" class="block text-caption text-muted-foreground"
			>Port</label
		>
		<div class="mt-1.5 flex gap-2">
			<Input
				id="llama-connection-server"
				bind:value={serverInput}
				oninput={() => (inputError = '')}
				type="text"
				placeholder="9931"
				aria-invalid={!!inputError}
				aria-describedby={inputError ? 'llama-connection-server-error' : undefined}
				class="h-control-sm flex-1 px-2.5 font-mono md:text-body-sm"
			/>
			<Button size="sm" type="submit" variant="secondary">Save</Button>
		</div>
		{#if inputError}
			<p id="llama-connection-server-error" role="alert" class="mt-1.5 text-caption text-fg-danger">
				{inputError}
			</p>
		{/if}
	</form>
{/snippet}

<!-- The site's one connection to the visitor's Llama app, in the header the
     way a "Connect wallet" button sits on sites that talk to a wallet: off
     by default, one place to connect, check and disconnect, and every page
     just reads the result (the catalog marks downloaded models). Nothing
     contacts the server until "Connect" is clicked, so Chrome's Local
     Network Access prompt follows that click instead of greeting visitors.
     A button with a status lamp, so it reads as a control with a state; the
     popover does the explaining.
     Hidden on phones and on Linux, which can't run the app; on Windows, the
     app's server answers on the same port. Hidden in Safari too: it blocks
     an https page's requests to http://localhost outright, with no prompt
     to allow them, so connecting could only ever fail there. -->
<!-- -my-1, like the header's other buttons. -->
<div
	bind:this={container}
	data-os-only="mac windows"
	data-hidden-in-safari
	class="-my-1 hidden sm:block"
>
	<Popover.Root bind:open {onOpenChange}>
		<Popover.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					class={status === 'off' ? 'text-muted-foreground' : ''}
					size="sm"
					variant={status === 'off' ? 'ghost' : 'tertiary'}
				>
					<!-- The dot follows the name, like the star count after "GitHub" next
		     to it and the status dot in the app's own menu. Hollow while not
		     connected, so the button keeps one shape in every state and only the
		     dot changes as it connects. -->
					<span
						>{status === 'off' ? 'Connect Llama' : 'Llama'}<span class="sr-only"
							>{STATUS_TEXT[status]}</span
						></span
					>
					{@render dot()}
				</Button>
			{/snippet}
		</Popover.Trigger>

		<Popover.Content align="end" class="w-80 rounded-lg text-left" sideOffset={8}>
			<div aria-live="polite">
				{#if status === 'off'}
					<p class="text-label font-semibold">Connect Llama</p>
					<p class="mt-1.5 text-body-sm text-foreground/80">
						See which models you’ve already downloaded, and start a chat with any of them from this
						site.
					</p>
					<p class="mt-2 text-caption text-muted-foreground">
						Llama needs to be running on this computer. Your browser will ask you to allow the
						connection.
					</p>
				{:else}
					<!-- The state in words, with the button's dot trailing it -- a
					     touch of color that leaves the address lined up under the
					     title. -->
					<p class="flex items-center gap-2 text-label font-semibold">
						{#if status === 'checking'}
							Connecting to Llama…
						{:else if status === 'ready'}
							Connected to Llama
						{:else}
							Can’t reach Llama
						{/if}
						{@render dot()}
					</p>
					<p class="mt-1 font-mono text-caption text-muted-foreground">{address}</p>
					<p class="mt-2.5 text-body-sm text-foreground/80">
						{#if status === 'checking'}
							If your browser asks, allow the connection.
						{:else if status === 'ready'}
							Models you’ve downloaded are marked in the catalog.
						{:else if problem === 'blocked'}
							<!-- One line rather than per-browser steps: setting the
							     permission to Block is rare, and every browser has the
							     site's permissions one click from the address bar. -->
							Your browser is blocking this site from reaching apps on this computer. Allow it in this
							site’s settings, then come back to this tab.
						{:else if problem === 'rejected'}
							Something answers at this address, but it doesn’t let this site in.
							<!-- The likely cause when it's the Llama app: Agent mode restricts
							     the server's CORS to localhost, which keeps other sites from
							     calling its shell and file tools -- this one included. -->
							If it’s Llama, turn off Agent mode in Settings → Chat.
						{:else}
							{#if problem === 'not-running'}
								Nothing answers at this address.
							{/if}
							Make sure the app is running. If you changed its port in Settings, enter the new one here.
						{/if}
					</p>
				{/if}
			</div>

			<!-- The port form shows up only when a check fails, which is when a
			     changed port (or a stopped app) matters -- including a port changed
			     in the app after connecting, which fails the next check. While
			     connected, there's nothing to change, and when the browser blocks
			     the site, no port would help. -->
			{#if status === 'unknown' && problem !== 'blocked'}
				{@render serverForm()}
				{#if problem === 'rejected'}
					<p class="mt-2.5 text-caption text-muted-foreground">
						If it’s your own llama-server, its <code class="font-mono">--cors-origins</code> has to
						allow {location.origin}.
					</p>
				{:else if !problem}
					<p class="mt-2.5 text-caption text-muted-foreground">
						Blocked your browser’s prompt? Allow it in this site’s settings.
					</p>
				{/if}
			{/if}

			<!-- One action, as a button at the bottom: a popover about the
			     connection, not a menu of items. Connect is the primary button;
			     Disconnect is secondary, like the form's Save. The "Get Llama"
			     link rides along wherever the app may simply be missing. -->
			<div class="mt-3.5 flex items-center gap-3">
				{#if status === 'off'}
					<Button onclick={connect} size="sm">Connect</Button>
				{:else}
					<Button onclick={disconnect} size="sm" variant="secondary">Disconnect</Button>
				{/if}
				{#if status === 'off' || (status === 'unknown' && (!problem || problem === 'not-running'))}
					<span class="text-body-sm text-muted-foreground">
						Don’t have it? <a href={resolve('/')} onclick={close} class="underline">Get Llama</a>
					</span>
				{/if}
			</div>
		</Popover.Content>
	</Popover.Root>
</div>
