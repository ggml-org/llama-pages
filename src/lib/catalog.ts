// Single source of truth. Imported here for the prerendered website, and served
// verbatim at /v1/catalog.json (see src/routes/v1/catalog.json/+server.ts) for
// the apps to fetch.
import data from './catalog.json';
import hub from './catalog-hub.json';

// Vocabulary (shared with the apps):
//   family — the named release line, e.g. "Gemma 4". Holds the shared metadata.
//            A variant line is its own family ("GLM 5.3 Flash", "Ministral 3
//            Reasoning"), so a family name is always the model's full name.
//   size   — a parameter tier within a family, e.g. Gemma 4's "E4B".
//   build  — a downloadable quant of a size, e.g. that E4B at Q4.
// "brand" (e.g. "Gemma") and "publisher" (e.g. "Google") are attributes of a
// family, not levels of their own. The data nests these strictly:
// family → size → build.

// A downloadable quant of a size: the same weights at a given quantization.
// Each build points at its own repo, since quants sometimes live in different
// orgs (e.g. Q4 under mistralai, Q8 mirrored under ggml-org).
export type Build = {
	quant?: string;
	// Human size label, e.g. "5.0 GB". Kept for compatibility: shipped app
	// versions decode `size` as a string from the published catalog.
	size?: string;
	// Download size in bytes, as reported by the Hugging Face tree API
	// (the sum of the build's GGUF files for split models).
	sizeBytes?: number;
	// Bytes of the build that load into memory, when that's less than
	// `sizeBytes` -- some models have tensors llama.cpp reads from disk on
	// demand instead of keeping resident (e.g. Qwen 3.8 Flash Next's
	// per-layer token embeddings, ~29 GB in every quant; see `--lazy-mode`).
	// The download size minus those tensors, from the GGUF tensor table.
	// Absent means the whole download loads.
	memBytes?: number;
	repo: string;
	// The oldest llama.cpp build that can run this build, as a tag (e.g.
	// "b12650") -- set when a model needs engine support newer than what
	// shipped apps may run (a new architecture, tokenizer, or quant type).
	// The Mac app (0.49.0+) hides the build from its recommendations while
	// its engine is older, so a model can be listed as soon as it's
	// published. Absent means any engine.
	minEngine?: string;
};

export type Size = {
	// Deprecated: the size's label, always `family.name + " " + params`. Kept
	// only for shipped Windows app versions, which display it; consumers build
	// the label from the family name and `params` instead (see `sizeLabel`).
	// Remove once those versions are gone.
	name?: string;
	// The parameter count and nothing else, e.g. "E4B", "30B-A3B" -- variants
	// ("Flash", "Reasoning") belong in the family name, not here.
	params: string;
	vision?: boolean;
	// Whether this size takes audio input (speech, sounds) -- its projector has an
	// audio encoder (`clip.has_audio_encoder`). Separate from `vision`: a projector
	// can encode images, audio, or both. Absent means false.
	audio?: boolean;
	// Memory cap (in GB) for featuring, like Family.maxMemGb but for one size:
	// consumers should not suggest this size on machines with more RAM than
	// this (e.g. the small Gemma 4 E-series on 32 GB+ Macs). Absent means the
	// family's cap (if any) applies.
	maxMemGb?: number;
	// Whether this size is the suggested starting point for newcomers: small
	// enough to run on any supported machine, and a good first taste of local
	// models. The apps badge it and list it first among their suggestions, so
	// someone new doesn't have to choose. Meant for one size at a time; the
	// website doesn't render it. Absent means false.
	goodFirstModel?: boolean;
	builds: Build[];
};

export type Family = {
	name: string;
	// Brand behind the family (e.g. "Gemma"), used for the logo.
	brand: string;
	// One-line summary, shown on the catalog cards where space is tight.
	description: string;
	// Longer prose about the family, paragraphs separated by a blank line
	// ("\n\n"). Kept in the published catalog for consumers, but the website
	// no longer renders it -- the header's one-line summary covers the page.
	details?: string;
	// Approximate release month as "YYYY-MM". Not meant to be precise.
	released: string;
	// Weights license, as a short display string (e.g. "Apache 2.0", "MIT",
	// "Gemma license"). Families whose sizes ship under different licenses
	// list both (e.g. "Apache 2.0 / Modified MIT").
	license: string;
	// Whether the license forbids commercial use (e.g. CC BY-NC). An explicit
	// flag rather than parsed from `license`, which is free-form display text.
	// The website tags these on the models list, where people choose -- the
	// license string alone ("CC BY-NC 4.0") doesn't read as a restriction to
	// most visitors. Absent means false.
	nonCommercial?: boolean;
	// Whether this family is featured. Exposed in the published catalog API for
	// consumers to highlight (the app suggests these), and shown as starting
	// points at the top of the website's models page. The homepage grid keeps
	// its own handpicked list, so the two move independently. Absent means false.
	featured?: boolean;
	// Memory cap (in GB) for featuring: consumers should not suggest this family
	// on machines with more RAM than this. Marks a family as a low-memory pick
	// (e.g. a small family for 8 GB Macs). Absent means no cap.
	maxMemGb?: number;
	// Whether this is a decision model: it answers typed questions with a
	// probability per option through llama.cpp's `/v1/systemone` endpoint,
	// rather than chatting. The website lists these in their own section and
	// says how to use them; the apps detect the kind from the GGUF itself, so
	// they don't depend on this flag. Absent means false (a chat model).
	decision?: boolean;
	// Whether this is an embedding model: it turns input (text, and for some
	// models images or audio) into vectors through `/v1/embeddings`, for
	// search and retrieval, rather than chatting. Listed and explained like
	// decision models, and likewise not read by the apps. Absent means false.
	embedding?: boolean;
	// Whether a newer family has taken this one's place. Kept in the published
	// catalog, and its page stays up for old links, but the website leaves it
	// out of its lists. Absent means false.
	legacy?: boolean;
	sizes: Size[];
};

// The catalog is just the list of families — no top-level wrapper. Anything a
// single consumer needs around it (e.g. the website's page title) lives in that
// consumer, not in the shared data.
export type Catalog = Family[];

export const catalog = data as Catalog;

// The catalog in display order: newest first. The website always lists
// families this way, so we sort once here; `catalog` itself keeps the
// authored order, since it's served verbatim as the API.
export const families: Family[] = [...catalog].sort((a, b) => b.released.localeCompare(a.released));

// Hub data per repo, from scripts/catalog-hub.js. Website-only, not in the published catalog.
type Capabilities = {
	vision: boolean;
	audio: boolean;
	video: boolean;
	reasoning: boolean;
	tools: boolean;
};

type HubRepo = Capabilities & {
	baseModel: string | null;
	contextLength: number | null;
};

const hubRepos: Record<string, HubRepo> = hub.repos;
const NO_CAPABILITIES: Capabilities = {
	audio: false,
	reasoning: false,
	tools: false,
	video: false,
	vision: false
};

export function hubFor(repo: string): HubRepo | undefined {
	return hubRepos[repo];
}

// Everything any of the given repos can do.
function unionOf(repos: string[]): Capabilities {
	const known = repos.map(hubFor).filter((r): r is HubRepo => r !== undefined);
	const keys = Object.keys(NO_CAPABILITIES) as (keyof Capabilities)[];

	return Object.fromEntries(keys.map((key) => [key, known.some((r) => r[key])])) as Capabilities;
}

export function capabilitiesForSize(size: Size): Capabilities {
	return unionOf(size.builds.map((b) => b.repo));
}

export function capabilitiesFor(family: Family): Capabilities {
	return unionOf(family.sizes.flatMap((s) => s.builds.map((b) => b.repo)));
}

// The maker's org, from the first build's base model, e.g. "google" for Gemma 4.
export function makerOrgFor(family: Family): string | null {
	for (const build of family.sizes.flatMap((s) => s.builds)) {
		const base = hubFor(build.repo)?.baseModel;

		if (base?.includes('/')) {
			return base.split('/')[0];
		}
	}

	return null;
}

export function contextLengthFor(size: Size): number | null {
	const lengths = size.builds
		.map((b) => hubFor(b.repo)?.contextLength)
		.filter((n): n is number => typeof n === 'number');

	return lengths.length ? Math.max(...lengths) : null;
}

// Smallest and largest download across a family's builds, in bytes.
export function sizeRangeFor(f: Family): { max: number; min: number } | null {
	const bytes = f.sizes.flatMap((s) => s.builds.map((b) => b.sizeBytes ?? 0)).filter(Boolean);

	return bytes.length ? { max: Math.max(...bytes), min: Math.min(...bytes) } : null;
}

// A size's id split into name, parameter count and tags, like Llama Chat's ModelId.
export function idPartsFor(size: Size): { name: string; params?: string; tags: string[] } {
	// The deprecated `name` is still the only place a variant suffix lives.
	const label = size.name ?? size.params;
	const params = size.params?.match(/^E?[\d.]+[BM](?:-A[\d.]+B)?/)?.[0];

	if (!params) {
		return { name: label, tags: [] };
	}

	const rest = size.params!.slice(params.length).trim();
	const name = label.replace(size.params!, '').replace(/\s+/g, ' ').trim();

	return {
		name: name || label,
		params,
		tags: rest && label.includes(size.params!) ? [rest] : []
	};
}

// A size's parameter count alone, e.g. "3B" for "3B Reasoning".
export function paramsFor(size: Size): string {
	return size.params?.match(/^E?[\d.]+[BM](?:-A[\d.]+B)?/)?.[0] ?? size.params;
}

// Bit depth of a quant, as Llama Chat's Discover groups them; 99 means unknown.
export function bitDepthOf(quant = ''): number {
	if (/^b?f16$/i.test(quant)) {
		return 16;
	}

	const match = quant.match(/(?:^|_)(?:i?q|mxfp)(\d)/i);

	return match ? Number(match[1]) : 99;
}

// A size's builds grouped by bit depth, highest precision first.
export function quantRowsFor(size: Size): { bitDepth: number; builds: Build[] }[] {
	const rows = new Map<number, Build[]>();

	for (const build of size.builds) {
		const depth = bitDepthOf(build.quant);

		rows.set(depth, [...(rows.get(depth) ?? []), build]);
	}

	return [...rows].sort(([a], [b]) => b - a).map(([bitDepth, builds]) => ({ bitDepth, builds }));
}

// URL-safe id for a family name, e.g. "Qwen 3.6" → "qwen-3-6". Lossy but stable,
// and unique across the catalog since family names are.
export function slugify(family: string): string {
	return family
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}

// A size's full label, e.g. "Gemma 4 E4B": the family name plus the size.
export function sizeLabel(family: Family, size: Size): string {
	return `${family.name} ${size.params}`;
}

// The family for a given slug, or undefined if no family matches.
export function familyBySlug(slug: string): Family | undefined {
	return catalog.find((f) => slugify(f.name) === slug);
}

// Human-friendly release date for a family, e.g. "Mar 2026".
// Returns '' if the date is missing or unparseable.
export function releasedFor(f: Family): string {
	const r = f.released;

	if (!r) {
		return '';
	}

	const [y, m] = r.split('-').map(Number);

	if (!y || !m) {
		return '';
	}

	const month = [
		'Jan',
		'Feb',
		'Mar',
		'Apr',
		'May',
		'Jun',
		'Jul',
		'Aug',
		'Sep',
		'Oct',
		'Nov',
		'Dec'
	][m - 1];

	return `${month} ${y}`;
}

// Format a download size (bytes) for display. A single unit (GB, decimal,
// matching what Hugging Face and Finder show) keeps the column comparable
// at a glance, so sub-GB sizes render as fractions (e.g. "0.24 GB").
export function displaySize(size: number | undefined): string {
	if (!size) {
		return '—';
	}

	const gb = size / 1e9;

	// Two decimals under 10 GB so small models still differ visibly;
	// one decimal above, where the extra digit is noise.
	return `${gb.toFixed(gb < 10 ? 2 : 1)} GB`;
}

// Memory tiers Macs ship with (GB), used to express minimum memory as a
// real configuration ("16 GB+") rather than a raw computed number. The tiers
// past 512 don't exist yet -- they extrapolate Apple's step pattern so that
// builds too big for any current Mac still show an honest requirement
// instead of silently omitting the line.
const MAC_MEM_TIERS = [8, 16, 24, 32, 48, 64, 96, 128, 192, 256, 512, 768, 1024];

// The smallest Mac memory tier (GB) that can run a build of the given download
// size, or null if the size is unknown or nothing fits even the largest tier.
// Mirrors the app's compatibility check (Model+Compatibility.swift):
// budget = RAM × 0.75 − 2 GB overhead, and a build fits when
// fileSize × 1.05 ≤ budget — so the website and the app never disagree.
// Sized from `memBytes` when the build has one, since tensors left on disk
// don't count against memory. The app doesn't read `memBytes` yet -- its
// pre-download estimate uses the file size, and once a model is installed
// it measures resident memory instead.
export function minMemForBuild(b: Build): number | null {
	const bytes = b.memBytes ?? b.sizeBytes;

	if (!bytes) {
		return null;
	}

	const weightMb = (bytes / 1_048_576) * 1.05;

	for (const tier of MAC_MEM_TIERS) {
		const budgetMb = tier * 1024 * 0.75 - 2048;

		if (weightMb <= budgetMb) {
			return tier;
		}
	}

	return null;
}

// The family's entry bar: the smallest tier that runs *any* of its builds
// (i.e. the smallest quant of the smallest size). A floor, not a guarantee
// for the whole family — the models list renders it as "N GB+ memory" on each
// row, and the homepage picks as "N GB of memory or more".
export function minMemGB(f: Family): number | null {
	const tiers = f.sizes
		.flatMap((s) => s.builds)
		.map(minMemForBuild)
		.filter((n): n is number => n !== null);

	return tiers.length ? Math.min(...tiers) : null;
}

// URL scheme the install deeplinks target. Production points at the shipping
// app (`llama://`); switch to `llama-dev` when testing against a dev build.
const INSTALL_SCHEME = 'llama';

// Build the deeplink that Llama's `LlamabarnURL.parse` accepts.
// Shape (RFC 017): llama://install?repo={org}/{repo}[&quant={QUANT}]
export function deeplink(b: Build): string {
	const params = new URLSearchParams({ repo: b.repo });

	if (b.quant) {
		params.set('quant', b.quant);
	}

	return `${INSTALL_SCHEME}://install?${params.toString()}`;
}

// CLI equivalent of the install deeplink. llama.cpp resolves `-hf` specs of
// the form {org}/{repo}[:{QUANT}] against Hugging Face.
export function cliCommand(b: Build): string {
	return `llama serve -hf ${b.repo}${b.quant ? `:${b.quant}` : ''}`;
}
