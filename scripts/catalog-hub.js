// Writes each catalog repo's Hub capabilities, base model and context length to src/lib/catalog-hub.json.
// The file is committed; a repo the Hub can't answer for keeps its last answer.
import { readGgufMetadata } from './lib/gguf-metadata.js';
import {
	baseModelOf,
	capabilitiesOf,
	GGUF_KEY_HAS_AUDIO_ENCODER,
	GGUF_KEY_HAS_VISION_ENCODER,
	mmprojPathOf
} from './lib/model-capabilities.js';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CATALOG = path.join(ROOT, 'src/lib/catalog.json');
const OUT = path.join(ROOT, 'src/lib/catalog-hub.json');
const API = 'https://huggingface.co/api/models';
const EXPAND = ['pipeline_tag', 'gguf', 'siblings', 'cardData'];
// GGUF metadata comes before the tensors (HF_MMPROJ_HEADER_BYTES in tools/ui)
const MMPROJ_HEADER_BYTES = 65_536;
// unauthenticated Hub reads are rate limited
const CONCURRENCY = 6;
/** @type {import('../src/lib/catalog').Catalog} */
const catalog = JSON.parse(fs.readFileSync(CATALOG, 'utf8'));
const repos = [
	...new Set(
		catalog.flatMap((family) => family.sizes.flatMap((size) => size.builds.map((b) => b.repo)))
	)
].sort();
/** @type {{ readAt?: string, repos: Record<string, unknown> }} */
const previous = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { repos: {} };

/**
 * @param {string} repo
 */
async function read(repo) {
	const query = EXPAND.map((key) => `expand[]=${key}`).join('&');
	const response = await fetch(`${API}/${repo}?${query}`);

	if (!response.ok) {
		throw new Error(`HTTP ${response.status}`);
	}

	const model = await response.json();
	const mmproj = mmprojPathOf(model);

	return {
		baseModel: baseModelOf(model),
		contextLength: model.gguf?.context_length ?? null,
		...capabilitiesOf(model, mmproj ? await readMmprojEncoders(repo, mmproj) : null)
	};
}

/**
 * The encoders an mmproj carries, from a ranged read of its header.
 * @param {string} repo
 * @param {string} file
 */
async function readMmprojEncoders(repo, file) {
	const response = await fetch(`https://huggingface.co/${repo}/resolve/main/${file}`, {
		headers: { Range: `bytes=0-${MMPROJ_HEADER_BYTES - 1}` }
	});

	if (!response.ok) {
		throw new Error(`${file}: HTTP ${response.status}`);
	}

	const metadata = readGgufMetadata(await response.arrayBuffer());

	return {
		audio: metadata.get(GGUF_KEY_HAS_AUDIO_ENCODER) === true,
		vision: metadata.get(GGUF_KEY_HAS_VISION_ENCODER) === true
	};
}

/** @type {Record<string, unknown>} */
const result = {};
const failed = [];

let next = 0;

await Promise.all(
	Array.from({ length: CONCURRENCY }, async () => {
		while (next < repos.length) {
			const repo = repos[next++];

			try {
				result[repo] = await read(repo);
			} catch (error) {
				failed.push(`${repo} (${error instanceof Error ? error.message : error})`);

				if (previous.repos[repo]) {
					result[repo] = previous.repos[repo];
				}
			}
		}
	})
);

// stable order keeps refresh diffs small
const sorted = Object.fromEntries(
	repos.filter((repo) => repo in result).map((repo) => [repo, result[repo]])
);
const readCount = repos.length - failed.length;

fs.writeFileSync(
	OUT,
	JSON.stringify(
		{ readAt: readCount ? new Date().toISOString() : previous.readAt, repos: sorted },
		null,
		'\t'
	) + '\n'
);

console.log(`[catalog-hub] read ${readCount} of ${repos.length} repos from the Hugging Face Hub`);

if (failed.length) {
	console.warn(`[catalog-hub] kept the last answer for ${failed.length}: ${failed.join(', ')}`);
}
