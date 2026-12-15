import type { PageLoad } from './$types';

// share preview, read by SeoMetadata in the root layout
export const load: PageLoad = () => ({
	seo: {
		description: 'Curated open models you can run locally with llama.cpp.',
		image: '/og/models.png',
		title: 'Models · Llama'
	}
});
