const DESCRIPTION_MAX = 200;

/**
 * Share-preview description from markdown (a model family's description):
 * the first paragraph as plain text, cut at a word boundary. Skips headings,
 * HTML, code fences, lists and tables.
 */
export function describeMarkdown(markdown: string): string | undefined {
	const paragraph: string[] = [];

	let inFence = false;

	for (const line of markdown.replace(/<!--[\s\S]*?-->/g, '').split('\n')) {
		const trimmed = line.trim();

		if (trimmed.startsWith('```')) {
			inFence = !inFence;

			continue;
		}

		if (inFence) {
			continue;
		}

		if (!trimmed) {
			if (paragraph.length) {
				break;
			}

			continue;
		}

		if (/^(#|<|\||[-*+] |\d+\. |>|!\[)/.test(trimmed)) {
			if (paragraph.length) {
				break;
			}

			continue;
		}

		paragraph.push(trimmed);
	}

	const text = paragraph
		.join(' ')
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
		// single `_` is left alone, it shows up in identifiers (n_ctx, LLAMA_ARG_*)
		.replace(/(\*\*|__|\*|`)/g, '')
		.replace(/\s+/g, ' ')
		.trim();

	if (!text) {
		return undefined;
	}

	if (text.length <= DESCRIPTION_MAX) {
		return text;
	}

	const cut = text.slice(0, DESCRIPTION_MAX - 1);

	return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:.]+$/, '')}…`;
}
