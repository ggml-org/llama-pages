<!-- Llama's menu bar icon, as the app draws it: muted with no model loaded,
     and a badge (a download, or its check) cut into its lower right corner. -->
<script lang="ts">
	import Logo from '../misc/Logo.svelte';

	interface Props {
		badge?: 'download' | 'done' | null;
		muted?: boolean;
	}

	let { badge = null, muted = false }: Props = $props();

	const BADGE_PATHS = { done: 'M4.5 8.3 7 10.8l4.5-5', download: 'M8 4v7M5 8.5 8 11.5l3-3' };
</script>

<span
	data-muted={muted || undefined}
	data-badge={badge ?? undefined}
	class="llama-glyph relative flex"
>
	<span class="llama-logo flex"><Logo --logo-height="0.84rem" /></span>
	{#if badge}
		<svg viewBox="0 0 16 16" class="llama-badge absolute">
			<mask id="llama-badge-{badge}">
				<circle cx="8" cy="8" r="8" fill="#fff" />
				<path
					d={BADGE_PATHS[badge]}
					fill="none"
					stroke="#000"
					stroke-linecap="round"
					stroke-linejoin="round"
					stroke-width="1.9"
				/>
			</mask>
			<circle cx="8" cy="8" r="8" fill="currentColor" mask="url(#llama-badge-{badge})" />
		</svg>
	{/if}
</span>

<style>
	/* Half strength with no model loaded; the icon is cut away in a ring
	   around the badge. */
	.llama-glyph {
		--badge: 0.56rem;
		--badge-gap: 1.5px;
		--badge-right: -0.22rem;
		--badge-bottom: -0.16rem;
	}

	.llama-glyph[data-muted] {
		opacity: 0.5;
	}

	.llama-badge {
		right: var(--badge-right);
		bottom: var(--badge-bottom);
		width: var(--badge);
		height: var(--badge);
	}

	.llama-glyph[data-badge] .llama-logo {
		mask: radial-gradient(
			circle at calc(100% + var(--badge-right) * -1 - var(--badge) / 2)
				calc(100% + var(--badge-bottom) * -1 - var(--badge) / 2),
			transparent calc(var(--badge) / 2 + var(--badge-gap)),
			#000 calc(var(--badge) / 2 + var(--badge-gap) + 0.5px)
		);
	}
</style>
