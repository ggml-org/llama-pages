<!-- Idle: memory over time, from loading to unloading after 5 minutes.
     Chart units are pixels; lines sit on half-pixels to stay crisp. -->
<div class="relative h-28 whitespace-nowrap">
	<svg
		viewBox="0 0 200 112"
		preserveAspectRatio="none"
		class="absolute inset-0 size-full text-(--fill-info)"
		fill="none"
	>
		<path d="M20 112V8.5H80V112Z" class="fill-(--surface-info)" />
		<path d="M80 112V8.5H140V112Z" class="fill-(--surface-info)" fill-opacity="0.45" />
		<path
			d="M0 111.5H20V8.5H140V111.5H200"
			stroke="currentColor"
			stroke-linejoin="round"
			vector-effect="non-scaling-stroke"
		/>
	</svg>
	<span
		class="absolute inset-y-0 left-[10%] flex w-[30%] items-center justify-center pt-2 font-mono text-[10px] font-medium tracking-[0.06em] uppercase"
		>In use</span
	>
	<span
		class="absolute inset-y-0 left-[40%] flex w-[30%] items-center justify-center pt-2 font-mono text-[10px] font-medium tracking-[0.06em] uppercase"
		>5 min idle</span
	>
	<span
		class="absolute bottom-1.5 left-[70%] w-[30%] text-center font-mono text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase"
		>Unloaded</span
	>
</div>
