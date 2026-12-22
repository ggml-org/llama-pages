import { highlightCode, loadHighlightLanguages } from '@ggml-org/llama-ui/code';
import adapter from '@sveltejs/adapter-static';
import { mdsvex } from 'mdsvex';
import { relative, sep } from 'node:path';
import rehypeSlug from 'rehype-slug';

// The languages the docs' code fences use (`sh` and `yml` are aliases of
// `bash` and `yaml`), loaded before any page is highlighted. Fences in any
// other language render as plain text.
await loadHighlightLanguages(['bash', 'json', 'python', 'yaml']);

/**
 * Highlights a docs code block with Llama UI's highlightCode, Llama Chat's
 * highlight.js, at build time; Llama UI's code.css colours it.
 *
 * Same output as mdsvex's highlighter: the code goes inside `{@html `...`}`,
 * so Svelte treats it as a string instead of compiling every token span. In
 * that JS template literal, `{`, `}` and `` ` `` would break out of it and a
 * backslash is an escape (a shell line continuation -- `\` + newline --
 * would vanish), so all four become HTML entities. The HTML's only such
 * characters come from the code itself, so escaping all of them is safe.
 *
 * @param {string} code
 * @param {string | undefined} lang
 */
function highlight(code, lang) {
	const html = highlightCode(code, lang ?? '', false);
	const escaped = html.replace(/[{}`\\]/g, (c) => `&#${c.charCodeAt(0)};`);

	return `<pre class="language-${lang}">{@html \`<code class="language-${lang}">${escaped}</code>\`}</pre>`;
}

/** @type {import('@sveltejs/kit').Config} */
const config = {
	compilerOptions: {
		// defaults to rune mode for the project, except for `node_modules`. Can be removed in svelte 6.
		runes: ({ filename }) => {
			const relativePath = relative(import.meta.dirname, filename);
			const pathSegments = relativePath.toLowerCase().split(sep);
			const isExternalLibrary = pathSegments.includes('node_modules');

			return isExternalLibrary ? undefined : true;
		}
	},
	extensions: ['.svelte', '.svx', '.md'],
	kit: {
		adapter: adapter(),
		output: {
			bundleStrategy: 'single'
		},
		prerender: {
			entries: ['*']
		}
	},
	preprocess: [
		mdsvex({
			extensions: ['.svx', '.md'],
			highlight: { highlighter: highlight },
			rehypePlugins: [rehypeSlug]
		})
	]
};

export default config;
