// Generates the share images (og:image) before vite runs (chained into
// `npm run dev`/`build`, like prepare-docs.js): one 2400x1260 card per docs
// page and per model family, plus /models, into static/og/. The homepage
// keeps its hand-made static/og-image.png.
//
// Satori lays the card out as SVG and resvg rasterizes it, so no browser is
// needed. Inter is bundled since CI has no Apple system font.
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';
import satori from 'satori';
import { parse } from 'yaml';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT_DIR = path.join(ROOT, 'static/og');
const FONT_DIR = path.join(ROOT, 'node_modules/@fontsource/inter/files');
const WIDTH = 1200;
const HEIGHT = 630;
const PAD_X = 72 * 2;
const PAD_Y = 60 + 64;
const fonts = [500, 600, 700].map((weight) => ({
	data: fs.readFileSync(path.join(FONT_DIR, `inter-latin-${weight}-normal.woff`)),
	name: 'Inter',
	style: /** @type {const} */ ('normal'),
	weight: /** @type {500 | 600 | 700} */ (weight)
}));
const logo = `data:image/svg+xml;base64,${fs
	.readFileSync(path.join(ROOT, 'src/lib/assets/brand/icon-light.svg'))
	.toString('base64')}`;

/**
 * Line-break hints for satori: no break at a hyphen ("OpenAI-compatible") and
 * none inside a parenthetical ("(RAM + disk)"). Plain characters, not nowrap
 * spans, since satori neither wraps before a span nor clamps text with one.
 * A word joiner (U+2060) after the hyphen, because Inter has no non-breaking
 * hyphen (U+2011).
 * @param {string} text
 */
function noBreak(text) {
	return text
		.replace(/(\S)-(?=\S)/g, '$1-\u2060')
		.replace(/\([^)]*\)/g, (group) => group.replace(/ /g, '\u00a0'));
}

/**
 * URL-safe id for a family name, same as slugify() in src/lib/catalog.ts.
 * @param {string} name
 */
function slugify(name) {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}

/** Markdown inline syntax -> plain text (catalog descriptions use **bold**). */
/** @param {string} text */
function plain(text) {
	return text
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/(\*\*|__|\*|`)/g, '')
		.trim();
}

/**
 * @param {string} type
 * @param {Record<string, unknown>} style
 * @param {unknown} [children]
 */
const el = (type, style, children) => ({ props: { children, style }, type });

/**
 * @param {{ section: string; label?: string; title: string; description?: string }} card
 */
function cardTree({ description, label, section, title }) {
	return el(
		'div',
		{
			background: 'linear-gradient(135deg, #e3eefa 0%, #d3e5f6 55%, #cfe2f5 100%)',
			color: '#111111',
			display: 'flex',
			flexDirection: 'column',
			fontFamily: 'Inter',
			// satori sizes boxes as content-box: the padding is on top of these
			height: HEIGHT - PAD_Y,
			padding: '60px 72px 64px',
			width: WIDTH - PAD_X
		},
		[
			el(
				'div',
				{ alignItems: 'center', display: 'flex', justifyContent: 'space-between', width: '100%' },
				[
					el('div', { alignItems: 'center', display: 'flex', fontSize: 40, fontWeight: 600 }, [
						{
							props: { height: 50, src: logo, style: { marginRight: 16 }, width: 50 },
							type: 'img'
						},
						el('span', { letterSpacing: '-0.01em' }, 'Llama'),
						el('span', { color: '#5b6b7d', fontWeight: 500, marginLeft: 14 }, `· ${section}`)
					]),
					label ? el('div', { color: '#0284c7', fontSize: 34, fontWeight: 600 }, label) : null
				]
			),
			el(
				'div',
				{
					display: 'flex',
					flex: 1,
					flexDirection: 'column',
					justifyContent: 'center',
					width: '100%'
				},
				[
					el(
						'div',
						{
							display: 'block',
							fontSize: title.length <= 14 ? 124 : 100,
							fontWeight: 700,
							letterSpacing: '-0.035em',
							lineClamp: 2,
							lineHeight: 1.04,
							textWrap: 'balance'
						},
						noBreak(title)
					),
					description
						? el(
								'div',
								{
									color: '#3f4b59',
									display: 'block',
									fontSize: 44,
									fontWeight: 500,
									lineClamp: 2,
									lineHeight: 1.25,
									marginTop: 32,
									textWrap: 'balance'
								},
								noBreak(description)
							)
						: null
				]
			)
		]
	);
}

/**
 * @param {string} file path under static/og, without extension
 * @param {Parameters<typeof cardTree>[0]} card
 */
async function render(file, card) {
	const svg = await satori(/** @type {any} */ (cardTree(card)), {
		fonts,
		height: HEIGHT,
		width: WIDTH
	});
	const png = new Resvg(svg, { fitTo: { mode: 'width', value: WIDTH * 2 } }).render().asPng();
	const dest = path.join(OUT_DIR, `${file}.png`);

	fs.mkdirSync(path.dirname(dest), { recursive: true });
	fs.writeFileSync(dest, png);
}

/** @typedef {{ title: string; local?: string; description?: string; sections?: TocItem[] }} TocItem */

/** @type {(Parameters<typeof cardTree>[0] & { file: string })[]} */
const cards = [];
/** @type {TocItem[]} */
const toctree = parse(fs.readFileSync(path.join(ROOT, 'src/docs/_toctree.yml'), 'utf8'));

for (const group of toctree) {
	for (const page of group.sections ?? []) {
		if (page.local) {
			cards.push({
				description: page.description,
				file: `docs/${page.local}`,
				// "Conceptual guides (advanced)" -> "Conceptual guides"
				label: group.title.replace(/\s*\(.*\)$/, ''),
				section: 'Docs',
				title: page.title
			});
		}
	}
}

/** @type {{ name: string; brand: string; description: string }[]} */
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/lib/catalog.json'), 'utf8'));

cards.push({
	description: 'Curated open models you can run locally with llama.cpp.',
	file: 'models',
	section: 'Models',
	title: 'Models'
});

for (const family of catalog) {
	cards.push({
		description: plain(family.description),
		file: `models/${slugify(family.name)}`,
		label: family.brand,
		section: 'Models',
		title: family.name
	});
}

fs.rmSync(OUT_DIR, { force: true, recursive: true });

const start = Date.now();

await Promise.all(cards.map(({ file, ...card }) => render(file, card)));
console.log(`[og-images] ${cards.length} share images in ${Date.now() - start} ms`);
