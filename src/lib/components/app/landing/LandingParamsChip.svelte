<!-- The parameter-count chip, styled like the app's. -->
<script lang="ts">
	let { params }: { params: string } = $props();
</script>

<span
	class="rounded-[5px] border border-foreground/10 bg-foreground/4 px-1.5 text-[11px] leading-4 font-normal text-muted-foreground"
	>{params}</span
>
