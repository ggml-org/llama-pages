<!-- 4. Nothing to set up. Same gap as the grid above, so the card lines up
     with the cards there. -->
<script lang="ts">
	import LandingEmphasis from './LandingEmphasis.svelte';
	import LandingMacOr from './LandingMacOr.svelte';
	import LandingSectionHeader from './LandingSectionHeader.svelte';
	import LandingSettingsCard from './LandingSettingsCard.svelte';
</script>

<section class="grid grid-cols-1 items-center gap-10 py-20 md:grid-cols-2 md:gap-4">
	<LandingSectionHeader class="md:pr-8" kicker="Set up for you">
		{#snippet title()}<LandingEmphasis strong="Nothing" rest="to set up" />{/snippet}
		Running AI locally used to mean reading forum threads about settings. Llama checks your
		<LandingMacOr other="computer" /> and sets up each model to run well on it, based on how llama.cpp
		actually works. You only pick which model to talk to.
		{#snippet aside()}
			Know what you're doing? Every llama.cpp setting is still there, in one plain-text file.
		{/snippet}
	</LandingSectionHeader>

	<LandingSettingsCard />
</section>
