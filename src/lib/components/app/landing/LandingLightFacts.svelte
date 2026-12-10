<!-- What keeps Llama light, a card each: the app's size, models stored once,
     and nothing loaded when idle. The 5-minute unload is the app's default
     (`UserSettings.sleepIdleTime`); keep in sync. -->
<script lang="ts">
	import LandingFeatureCard from './LandingFeatureCard.svelte';
	import LandingIdleFigure from './LandingIdleFigure.svelte';
	import LandingSizeFigure from './LandingSizeFigure.svelte';
	import LandingStorageFigure from './LandingStorageFigure.svelte';
	import { LANDING_APP_SIZE } from '$lib/constants';

	interface Props {
		class?: string;
	}

	let { class: className = '' }: Props = $props();
</script>

<div class={className}>
	<LandingFeatureCard
		body="A native Mac app, and just a {LANDING_APP_SIZE.download} download — smaller than a photo."
		title="{LANDING_APP_SIZE.installed} app"
	>
		{#snippet art()}<LandingSizeFigure />{/snippet}
	</LandingFeatureCard>
	<LandingFeatureCard
		body="Kept in the Hugging Face cache, shared with llama.cpp and other tools."
		framed
		title="Each model stored once"
	>
		{#snippet art()}<LandingStorageFigure />{/snippet}
	</LandingFeatureCard>
	<LandingFeatureCard
		body="Models load when something asks for one and unload after 5 minutes idle."
		framed
		title="Nothing loaded when idle"
	>
		{#snippet art()}<LandingIdleFigure />{/snippet}
	</LandingFeatureCard>
</div>
