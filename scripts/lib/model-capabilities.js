// Model capabilities from Hub metadata, copied from Llama Chat's Discover detectors in llama.cpp's tools/ui.
// Change them there first.

/** tools/ui's HF_MODALITY_PIPELINE_TAGS. */
const MODALITY_PIPELINE_TAGS = {
	audio: [
		'audio-classification',
		'audio-to-audio',
		'automatic-speech-recognition',
		'text-to-speech',
		'voice-activity-detection'
	],
	video: ['text-to-video', 'image-to-video', 'video-to-video'],
	vision: ['image-text-to-text', 'image-to-text', 'text-to-image', 'image-to-video']
};
/** Filename token of an mmproj sibling. */
const MMPROJ_FILENAME_TOKEN = 'mmproj';
const THINKING_KWARG_VARS = ['enable_thinking', 'reasoning_effort', 'thinking_budget'];
/**
 * Paired thinking tags. The self-closing entry is the adjacent pair Kimi-K2 and Gemma 4 emit.
 * @type {Array<[string, string | null]>}
 */
const THINKING_TAG_PATTERNS = [
	['<think>', '</think>'],
	['<|channel>thought', '<|channel|>'],
	['<|think|>', '</|think|>'],
	['<seed:think|>', '</seed:think|>'],
	['<think></think>', null]
];
const JINJA_THINKING_CONDITIONALS = [
	/\{%-?\s*if\s+\(?\s*\w*enable[\s_]+\w*(thinking|think|reasoning)/i,
	/\{%-?\s*if\s+\w*(thinking|reasoning)\s*(is not|==|!=)/i,
	/\{%-?\s*if\s+not\s+\w*enable/i,
	/\{%-?\s*if\s+ns\.enable_thinking/i
];
/** Tool-call tokens, matched case-insensitively. */
const TOOL_CALL_TOKENS = [
	'tool_call',
	'tool_calls',
	'function_call',
	'tool_use',
	'<tool',
	'<|tool'
];
const JINJA_TOOLS_VAR = /\{\{[^{}]*\btools\b[^{}]*\}\}|\{%[^{}]*\btools\b[^{}]*%\}/i;

/**
 * Whether a chat template supports reasoning control.
 * @param {string} t
 * @returns {boolean}
 */
export function detectThinkingSupport(t) {
	if (!t) {
		return false;
	}

	for (const kwarg of THINKING_KWARG_VARS) {
		const regex = new RegExp(
			`(\\{\\{[^{}]*\\b${kwarg}\\b[^{}]*\\}\\}|\\{%[^{}]*\\b${kwarg}\\b[^{}]*%\\})`,
			'i'
		);

		if (regex.test(t)) {
			return true;
		}
	}

	for (const p of JINJA_THINKING_CONDITIONALS) {
		if (p.test(t)) {
			return true;
		}
	}

	for (const [s, e] of THINKING_TAG_PATTERNS) {
		if (t.includes(s) && (!e || t.includes(e))) {
			return true;
		}
	}

	return false;
}

/**
 * Whether a chat template supports tool calling.
 * @param {string} t
 * @returns {boolean}
 */
export function detectToolUseSupport(t) {
	if (!t) {
		return false;
	}

	if (JINJA_TOOLS_VAR.test(t)) {
		return true;
	}

	const template = t.toLowerCase();

	return TOOL_CALL_TOKENS.some((token) => template.includes(token));
}

/**
 * @typedef {object} HubModel
 * @property {string} [pipeline_tag]
 * @property {{ rfilename: string }[]} [siblings]
 * @property {{ chat_template?: string, context_length?: number }} [gguf]
 * @property {{ base_model?: string | string[] }} [cardData]
 */

/**
 * @typedef {object} ModelCapabilities
 * @property {boolean} vision
 * @property {boolean} audio
 * @property {boolean} video
 * @property {boolean} reasoning
 * @property {boolean} tools
 */

/** The GGUF keys a multimodal projector sets for its encoders (tools/mtmd/clip-impl.h). */
export const GGUF_KEY_HAS_AUDIO_ENCODER = 'clip.has_audio_encoder';
export const GGUF_KEY_HAS_VISION_ENCODER = 'clip.has_vision_encoder';

/**
 * The repo's mmproj file: the first sibling with the token, as Discover picks it.
 * @param {HubModel} model
 * @returns {string | null}
 */
export function mmprojPathOf(model) {
	return (
		(model.siblings ?? []).find((sibling) =>
			sibling.rfilename.toLowerCase().includes(MMPROJ_FILENAME_TOKEN)
		)?.rfilename ?? null
	);
}

/**
 * A repo's capabilities from its Hub metadata and, when read, its mmproj's encoders.
 * @param {HubModel} model
 * @param {{ audio: boolean } | null} [mmprojEncoders]
 * @returns {ModelCapabilities}
 */
export function capabilitiesOf(model, mmprojEncoders = null) {
	const tag = model.pipeline_tag ?? '';
	const template = model.gguf?.chat_template ?? '';
	const hasMmproj = mmprojPathOf(model) !== null;

	return {
		audio: MODALITY_PIPELINE_TAGS.audio.includes(tag) || Boolean(mmprojEncoders?.audio),
		reasoning: detectThinkingSupport(template),
		tools: detectToolUseSupport(template),
		video: MODALITY_PIPELINE_TAGS.video.includes(tag),
		vision: MODALITY_PIPELINE_TAGS.vision.includes(tag) || hasMmproj
	};
}

/**
 * The model a GGUF repo quantizes, from its card's `base_model`.
 * @param {HubModel} model
 * @returns {string | null}
 */
export function baseModelOf(model) {
	const base = model.cardData?.base_model;

	return (Array.isArray(base) ? base[0] : base) ?? null;
}
