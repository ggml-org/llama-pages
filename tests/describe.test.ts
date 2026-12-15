import { describeMarkdown } from '../src/lib/utils/describe';
import { describe, expect, it } from 'vitest';

describe('describeMarkdown', () => {
	it('takes the first paragraph, skipping comments and headings', () => {
		const md = '<!-- x -->\n\n# Title\n\nFirst **bold** line,\nwith a [link](foo).\n\nSecond.';

		expect(describeMarkdown(md)).toBe('First bold line, with a link.');
	});

	it('skips code fences, html and lists before the paragraph', () => {
		const md = '```sh\nllama serve\n```\n\n<div>x</div>\n\n- item\n\nThe `n_ctx` text.';

		expect(describeMarkdown(md)).toBe('The n_ctx text.');
	});

	it('cuts long text at a word boundary', () => {
		const out = describeMarkdown('word '.repeat(100));

		expect(out!.length).toBeLessThanOrEqual(200);
		expect(out).toMatch(/word…$/);
	});

	it('returns undefined when there is no paragraph', () => {
		expect(describeMarkdown('# Only a heading')).toBeUndefined();
	});
});
