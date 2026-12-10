<!-- One download per OS; unknown systems get both. Windows comes from the
     Microsoft Store. -->
<script lang="ts">
	import MicrosoftStoreBadge from '../content/MicrosoftStoreBadge.svelte';
	import { Button } from '@ggml-org/llama-ui';
	import { resolve } from '$app/paths';
	import appleIcon from '$lib/assets/apple-icon.svg?raw';
	import { LANDING_CTA_CLASS } from '$lib/constants';
</script>

<Button
	data-os-only="mac other"
	href={resolve('/download/[os]', { os: 'mac' })}
	size="lg"
	class={LANDING_CTA_CLASS}
>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	<span class="mb-0.5">{@html appleIcon}</span>
	Download for Mac
</Button>
<MicrosoftStoreBadge os="windows other" />
