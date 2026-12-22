<!-- Marks a model already in the visitor's Llama as loaded or downloaded. -->
<script lang="ts">
	import { Badge } from '@ggml-org/llama-ui';
	import { localModelLabel } from '$lib/models/local-models';

	let { loaded = false, quants }: { loaded?: boolean; quants?: string } = $props();
</script>

<Badge
	class="font-normal"
	title="{localModelLabel(loaded)}{quants ? `: ${quants}` : ''}"
	variant={loaded ? 'success' : 'secondary'}
>
	{loaded ? 'Loaded' : 'Downloaded'}
</Badge>
