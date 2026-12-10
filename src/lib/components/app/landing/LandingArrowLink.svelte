<!-- An underlined link with an arrow. -->
<script lang="ts">
	import { ArrowRight } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	interface Props {
		href: string;
		small?: boolean;
		class?: string;
		children: Snippet;
	}

	let { children, class: className = '', href, small = false }: Props = $props();
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- callers pass a resolve()d href -->
<a
	{href}
	class="inline-flex items-center gap-1.5 font-medium underline {small
		? 'text-sm'
		: ''} {className}"
>
	{@render children()}
	<ArrowRight class={small ? 'size-3.5' : 'size-4'} />
</a>
