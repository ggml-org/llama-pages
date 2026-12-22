import { loadHighlightLanguages } from '@ggml-org/llama-ui/code';

// The API snippet's language, loaded before the page renders, so it's highlighted in the prerendered HTML.
export async function load() {
	await loadHighlightLanguages(['bash']);
}
