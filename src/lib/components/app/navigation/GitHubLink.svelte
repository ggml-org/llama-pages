<script lang="ts">
	import { Badge, Button } from '@ggml-org/llama-ui';
	import { Star } from '@lucide/svelte';

	// `os` is passed through as `data-os-only` (see app.css), for the
	// header's per-OS links.
	let { href, os, stars }: { href: string; stars: number | null | undefined; os?: string } =
		$props();

	// Counts under 100 are hidden: a tiny number reads as "nobody uses this"
	// rather than "this is new" (the Windows app's repo had 33 when this was
	// written), and no badge is neutral. The badge appears on its own once
	// the repo passes the threshold.
	const MIN_STARS_SHOWN = 100;

	const formatted = $derived(
		typeof stars === 'number' && stars >= MIN_STARS_SHOWN
			? new Intl.NumberFormat('en', { maximumFractionDigits: 1, notation: 'compact' }).format(stars)
			: null
	);
</script>

<!-- External GitHub URLs; resolve() is for the app's own routes.
     Negative margins cancel the button's padding. -->
<!-- eslint-disable svelte/no-navigation-without-resolve -->
<Button
	{href}
	data-os-only={os}
	target="_blank"
	rel="noopener"
	class="-mx-2 -my-1 gap-2 px-2 text-[15px] font-normal text-foreground"
	size="sm"
	variant="ghost"
>
	<!-- No underline, like the other non-current nav links: in the header, a
	     solid underline marks the current section. -->
	<span>GitHub</span>

	{#if formatted}
		<Badge class="tabular-nums" variant="secondary">
			<Star aria-hidden="true" class="fill-current" />
			{formatted}
		</Badge>
	{/if}
</Button>
