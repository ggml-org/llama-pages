<!-- A numbered marker linking the hero's menu to its callouts. -->
<script lang="ts">
	let { n }: { n: number } = $props();
</script>

<span
	class="flex size-6 shrink-0 items-center justify-center rounded-full bg-foreground text-[13px] font-semibold text-background"
	>{n}</span
>
