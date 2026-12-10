<!-- A model's logo, name and params chip. -->
<script lang="ts">
	import LandingParamsChip from './LandingParamsChip.svelte';
	import { logoFor } from '$lib/assets/logos';

	interface Props {
		brand: string;
		name: string;
		params: string;
		class?: string;
	}

	let { brand, class: className = '', name, params }: Props = $props();
</script>

<span class="flex items-center gap-2 {className}">
	<span
		aria-hidden="true"
		class="flex size-6 shrink-0 items-center justify-center rounded-full bg-foreground/6 [&_svg]:size-3.5"
	>
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html logoFor(brand)}
	</span>
	{name}
	<LandingParamsChip {params} />
</span>
