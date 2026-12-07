import type { EntryGenerator, PageLoad } from './$types';
import { error, redirect } from '@sveltejs/kit';
import { flattenToc, getPageLoader, listAllEntries, toctree } from '$lib/docs/content';

export const entries: EntryGenerator = () => listAllEntries();

export const load: PageLoad = async ({ params }) => {
	// The index lives at an explicit /docs/introduction URL so that relative links
	// between markdown pages resolve correctly.
	if (!params.page) {
		redirect(307, '/docs/introduction');
	}

	const local = params.page;
	const loader = getPageLoader(local);

	if (!loader) {
		error(404, `Docs page "${local}" not found`);
	}

	const mod = await loader();
	const flat = flattenToc(toctree);
	const index = flat.findIndex((entry) => entry.local === local);
	const title = flat[index]?.title ?? local;
	const description = flat[index]?.description;

	return {
		component: mod.default,
		description,
		local,
		next: index !== -1 && index < flat.length - 1 ? flat[index + 1] : undefined,
		prev: index > 0 ? flat[index - 1] : undefined,
		// share preview, read by SeoMetadata in the root layout
		seo: { description, image: `/og/docs/${local}.png`, title: `${title} · Llama docs` },
		title,
		toctree
	};
};
