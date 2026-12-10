<!-- "Mac" for Mac visitors, `other` for everyone else, via `data-os-only`. -->
<script lang="ts">
	let { other }: { other: string } = $props();
</script>

<span data-os-only="mac">Mac</span><span data-os-only="windows linux other">{other}</span>
