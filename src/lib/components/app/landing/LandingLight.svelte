<!-- 5. Lightweight. Mac and "other" only. -->
<script lang="ts">
	import LandingEmphasis from './LandingEmphasis.svelte';
	import LandingLightFacts from './LandingLightFacts.svelte';
	import LandingSectionHeader from './LandingSectionHeader.svelte';
</script>

<section data-os-only="mac other" class="py-20">
	<LandingSectionHeader kicker="Lightweight">
		{#snippet title()}<LandingEmphasis
				strong="Light enough"
				rest="to forget it's there"
			/>{/snippet}
		Local AI has a reputation for eating disk space and memory. Llama keeps both to a minimum.
	</LandingSectionHeader>
	<!-- Three across only from lg; narrower cards truncate the drawings. -->
	<LandingLightFacts class="grid grid-cols-1 gap-6 lg:grid-cols-3" />
</section>
