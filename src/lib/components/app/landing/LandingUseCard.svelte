<!-- One way to use Llama: kicker, title, picture and small print. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Who it's for. */
		kicker: string;
		title: string;
		/** Muted text after the title. */
		like: string;
		/** The small print under the picture. */
		footnote: Snippet;
		children: Snippet;
	}

	let { children, footnote, kicker, like, title }: Props = $props();
</script>

<div class="site-card flex flex-col gap-5 rounded-xl p-6">
	<div>
		<p class="figure-kicker">{kicker}</p>
		<h3 class="mt-1 text-xl font-semibold">
			{title} <span class="font-normal text-muted-foreground">· {like}</span>
		</h3>
	</div>
	{@render children()}
	<p class="text-sm text-muted-foreground">{@render footnote()}</p>
</div>
