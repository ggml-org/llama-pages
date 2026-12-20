import type { EntryGenerator, PageLoad } from './$types';
import { error, redirect } from '@sveltejs/kit';
import { catalog, familyBySlug, slugify } from '$lib/catalog';
import { describeMarkdown } from '$lib/utils/describe';

// Slugs of families that were renamed, mapped to their current slug, so old
// links keep working. Slugs come from family names, so a rename moves the
// page. Since the site is static, we prerender each old slug as a page that
// redirects to the new one.
//
// These three moved when "Flash" went from the size name into the family name,
// so a family name is always the model's full name.
const renamed: Record<string, string> = {
	'deepseek-v4': 'deepseek-v4-flash',
	'glm-4-7': 'glm-4-7-flash',
	'glm-5-3': 'glm-5-3-flash'
};

// Nothing links to the old slugs or to legacy families any more, so the
// prerender crawl wouldn't find them -- list them explicitly.
export const entries: EntryGenerator = () =>
	[...Object.keys(renamed), ...catalog.filter((f) => f.legacy).map((f) => slugify(f.name))].map(
		(slug) => ({ slug })
	);

// Resolve the slug to a family, 404ing on an unknown slug. Runs at build time
// for each linked slug, since the whole site is prerendered.
export const load: PageLoad = ({ params }) => {
	const target = renamed[params.slug];

	if (target) {
		redirect(308, `/models/${target}`);
	}

	const family = familyBySlug(params.slug);

	if (!family) {
		error(404, 'Family not found');
	}

	return {
		family,
		// share preview, read by SeoMetadata in the root layout
		seo: {
			description: describeMarkdown(family.description),
			image: `/og/models/${params.slug}.png`,
			title: `${family.name} · Llama`
		}
	};
};
