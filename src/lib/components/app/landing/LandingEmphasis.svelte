<!-- A heading's words: `strong` bold in the foreground, the rest muted. -->
<script lang="ts">
	let { rest, strong }: { rest: string; strong: string } = $props();
</script>

<span class="font-bold">{strong}</span>
<span class="font-normal text-muted-foreground">{rest}</span>
