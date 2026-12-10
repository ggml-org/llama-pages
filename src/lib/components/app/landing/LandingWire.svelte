<!-- A wire with an arrowhead, a glow running down it. -->
<script lang="ts">
	interface Props {
		/** When the glow first runs, to stagger wires side by side. */
		delay?: number;
	}

	let { delay = 0 }: Props = $props();
</script>

<span
	aria-hidden="true"
	style:--wire-delay="{delay}ms"
	class="relative mx-auto block h-4 w-px wire-glow bg-foreground/25 after:absolute after:-bottom-px after:-left-[3px] after:border-x-[3.5px] after:border-t-[5px] after:border-x-transparent after:border-t-foreground/25"
></span>
