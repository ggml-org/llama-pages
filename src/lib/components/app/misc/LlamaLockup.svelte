<!-- A typed lockup from llama-brand: U+E002 (the icon with its gap) straight
     before the name, in Bold. llama.cpp is in Llama Mono at 90%, so the icons match. -->
<script lang="ts" module>
	export type LlamaProduct = 'llama' | 'llama.cpp';
</script>

<script lang="ts">
	interface Props {
		product: LlamaProduct;
	}

	let { product }: Props = $props();
</script>

<span class={['font-bold whitespace-nowrap', product === 'llama.cpp' && 'font-mono text-[0.9em]']}
	><span aria-hidden="true">&#xE002;</span>{#if product === 'llama'}Llama{:else}llama<span
			class="text-(--art-cinder)">.cpp</span
		>{/if}</span
>
