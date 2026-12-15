import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

type Item = { description?: string; local?: string; sections?: Item[] };

const flat = (items: Item[]): Item[] =>
	items.flatMap((item) => [...(item.local ? [item] : []), ...flat(item.sections ?? [])]);
const pages = flat(parse(readFileSync('src/docs/_toctree.yml', 'utf8')));

// every docs page needs its own share preview, see the comment in _toctree.yml
describe('_toctree.yml descriptions', () => {
	it.each(pages.map((p) => [p.local!, p.description]))('%s has one', (_local, description) => {
		expect(description?.trim()).toBeTruthy();
		expect(description!.length).toBeLessThanOrEqual(90);
	});
});
