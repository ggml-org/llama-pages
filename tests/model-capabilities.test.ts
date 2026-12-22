import {
	baseModelOf,
	capabilitiesOf,
	detectThinkingSupport,
	detectToolUseSupport,
	mmprojPathOf
} from '../scripts/lib/model-capabilities.js';
import {
	bitDepthOf,
	capabilitiesFor,
	capabilitiesForSize,
	contextLengthFor,
	familyBySlug,
	hubFor,
	idPartsFor,
	makerOrgFor,
	paramsFor,
	quantRowsFor,
	sizeRangeFor
} from '../src/lib/catalog';
import { describe, expect, test } from 'vitest';

describe('capability detection, as Llama Chat does it', () => {
	test('reads reasoning from thinking kwargs, conditionals or tag pairs', () => {
		expect(detectThinkingSupport('{% if enable_thinking %}<think>{% endif %}')).toBe(true);
		expect(detectThinkingSupport('{{- reasoning_effort }}')).toBe(true);
		expect(detectThinkingSupport('<think>…</think>')).toBe(true);
		// a lone opening tag, or "thought" in prose, is not enough
		expect(detectThinkingSupport('<think> and a chain of thought')).toBe(false);
		expect(detectThinkingSupport('')).toBe(false);
	});

	test('reads tool use from the tools variable or tool-call tokens', () => {
		expect(detectToolUseSupport('{% if tools %}{{ tools | tojson }}{% endif %}')).toBe(true);
		expect(detectToolUseSupport('<|tool_call|>')).toBe(true);
		expect(detectToolUseSupport('{{ messages }}')).toBe(false);
	});

	test('reads vision from the pipeline tag or an mmproj file', () => {
		expect(capabilitiesOf({ pipeline_tag: 'image-text-to-text' }).vision).toBe(true);
		expect(
			capabilitiesOf({ pipeline_tag: 'any-to-any', siblings: [{ rfilename: 'mmproj-F16.gguf' }] })
				.vision
		).toBe(true);
		expect(capabilitiesOf({ pipeline_tag: 'text-generation' }).vision).toBe(false);
		expect(capabilitiesOf({ pipeline_tag: 'automatic-speech-recognition' }).audio).toBe(true);
	});

	test('reads audio from the pipeline tag or an audio encoder in the mmproj', () => {
		const omni = { pipeline_tag: 'any-to-any', siblings: [{ rfilename: 'mmproj-F16.gguf' }] };

		expect(mmprojPathOf(omni)).toBe('mmproj-F16.gguf');
		expect(mmprojPathOf({ siblings: [{ rfilename: 'model-Q4_K_M.gguf' }] })).toBeNull();
		expect(capabilitiesOf(omni, { audio: true }).audio).toBe(true);
		expect(capabilitiesOf(omni, { audio: false }).audio).toBe(false);
		expect(capabilitiesOf(omni).audio).toBe(false);
	});

	test('takes the first base model a card names', () => {
		expect(baseModelOf({ cardData: { base_model: ['google/gemma-4-E4B-it'] } })).toBe(
			'google/gemma-4-E4B-it'
		);
		expect(baseModelOf({ cardData: { base_model: 'openai/gpt-oss-20b' } })).toBe(
			'openai/gpt-oss-20b'
		);
		expect(baseModelOf({})).toBeNull();
	});
});

describe('the catalog with what the Hub says', () => {
	test('has an answer for every build', () => {
		const repos = ['gpt-oss', 'gemma-4', 'qwen-3-8'].flatMap(
			(slug) => familyBySlug(slug)?.sizes.flatMap((s) => s.builds.map((b) => b.repo)) ?? []
		);

		expect(repos.length).toBeGreaterThan(0);
		expect(repos.every((repo) => hubFor(repo) !== undefined)).toBe(true);
	});

	test('unions capabilities across sizes, and names the maker', () => {
		const gemma = familyBySlug('gemma-4')!;
		const any = (key: keyof ReturnType<typeof capabilitiesFor>) =>
			gemma.sizes.some((size) => capabilitiesForSize(size)[key]);

		expect(capabilitiesFor(gemma).vision).toBe(any('vision'));
		expect(capabilitiesFor(gemma).tools).toBe(any('tools'));
		expect(makerOrgFor(gemma)).toBe('google');
		expect(contextLengthFor(gemma.sizes[0])).toBeGreaterThan(0);
	});

	test('sums up sizes for the card: bare parameter counts and the download range', () => {
		const ministral = familyBySlug('ministral-3')!;
		const range = sizeRangeFor(ministral)!;

		// One entry per size: a variant line is its own family now, so the
		// Reasoning sizes are no longer shared with the plain ones -- and the
		// variant's word ("Flash") left the family's name, not the size's params.
		expect(ministral.sizes.map(paramsFor)).toEqual(['3B', '8B', '14B']);
		expect(paramsFor(familyBySlug('glm-4-7-flash')!.sizes[0])).toBe('30B-A3B');
		expect(paramsFor(familyBySlug('gemma-4')!.sizes[3])).toBe('26B-A4B');
		expect(range.min).toBeGreaterThan(0);
		expect(range.max).toBeGreaterThanOrEqual(range.min);
	});

	test('groups a size’s builds into bit-depth rows, highest first', () => {
		expect(
			['Q8_0', 'Q4_K_M', 'MXFP4', 'mxfp4', 'IQ4_NL', 'Q2_K_S', 'F16', 'odd'].map(bitDepthOf)
		).toEqual([8, 4, 4, 4, 4, 2, 16, 99]);

		const rows = quantRowsFor({
			builds: [
				{ quant: 'Q4_K_M', repo: 'a' },
				{ quant: 'Q8_0', repo: 'a' },
				{ quant: 'Q4_0', repo: 'b' }
			],
			name: 'Test 1B',
			params: '1B'
		});

		expect(rows.map((row) => [row.bitDepth, row.builds.map((b) => b.quant)])).toEqual([
			[8, ['Q8_0']],
			[4, ['Q4_K_M', 'Q4_0']]
		]);
	});
});

describe('idPartsFor and paramsFor', () => {
	// `name` is the catalog's deprecated full label; `params` is what a size
	// must carry.
	const size = (name: string, params: string) => ({ builds: [], name, params });

	test('splits the parameter count off the name, as a badge', () => {
		expect(idPartsFor(size('Gemma 4 E4B', 'E4B'))).toEqual({
			name: 'Gemma 4',
			params: 'E4B',
			tags: []
		});
		expect(idPartsFor(size('Gemma 4 26B-A4B', '26B-A4B'))).toEqual({
			name: 'Gemma 4',
			params: '26B-A4B',
			tags: []
		});
	});

	test('turns what follows the count into a tag', () => {
		expect(idPartsFor(size('Ministral 3 3B Reasoning', '3B Reasoning'))).toEqual({
			name: 'Ministral 3',
			params: '3B',
			tags: ['Reasoning']
		});
	});

	test('keeps a name that doesn’t carry its count', () => {
		expect(idPartsFor(size('GLM 5.3 Flash', '320B-A18B'))).toEqual({
			name: 'GLM 5.3 Flash',
			params: '320B-A18B',
			tags: []
		});
		expect(idPartsFor(size('Laya', '421M'))).toEqual({ name: 'Laya', params: '421M', tags: [] });
		expect(idPartsFor(size('GLM 4.7 Flash', 'Flash'))).toEqual({ name: 'GLM 4.7 Flash', tags: [] });
	});

	test('keeps params that carry no count', () => {
		expect(paramsFor(size('GLM 4.7 Flash', 'Flash'))).toBe('Flash');
	});

	test('still reads a size that ships no deprecated name', () => {
		// The label falls back to the params, so nothing is shown empty.
		expect(idPartsFor({ builds: [], params: 'E4B' })).toEqual({
			name: 'E4B',
			params: 'E4B',
			tags: []
		});
		expect(idPartsFor({ builds: [], params: 'Flash' })).toEqual({
			name: 'Flash',
			tags: []
		});
	});
});
