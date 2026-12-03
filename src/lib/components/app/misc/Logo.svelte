<script lang="ts">
	import { Logo as LogoMark } from '@ggml-org/llama-ui';

	interface Props {
		showName?: boolean;
	}

	let { showName }: Props = $props();
</script>

<span class="logo flex items-center">
	<LogoMark class="shrink-0" style="--size: var(--logo-height, 1.375rem)" />

	{#if showName}
		<span class="font-mono font-medium">llama<span class="text-(--art-cinder)">.cpp</span></span>
	{/if}
</span>

<style>
	.logo {
		gap: var(--logo-gap, 0.75rem);

		span {
			font-size: var(--logo-font-size, 1rem);
		}
	}
</style>
