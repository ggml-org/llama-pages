// The homepage's content, kept apart from the section components.
import type { MacMenuPart, WindowsTrayPart } from '@ggml-org/llama-ui';
import {
	Braces,
	Code,
	Gauge,
	Image,
	Layers,
	MessageSquare,
	ScrollText,
	Terminal,
	Zap
} from '@lucide/svelte';
import hermesMark from '$lib/assets/clients/hermes.png';
import hermesMarkDark from '$lib/assets/clients/hermes-dark.png';
import piMark from '$lib/assets/clients/pi.svg';
import vscodeMark from '$lib/assets/clients/vscode.png';
import zedMark from '$lib/assets/clients/zed.svg';
import zedMarkDark from '$lib/assets/clients/zed-dark.svg';
import type { LlamaProduct } from '$lib/components/app/misc/LlamaLockup.svelte';

// -- "Like OpenAI" clients ----------------------------------------------------
// Each mark links to that app's setup docs for llama.cpp. `markDark` swaps in on dark pages.
export type LandingClientApp = { href: string; mark: string; markDark?: string; name: string };

export const LANDING_CLIENTS: {
	apps?: LandingClientApp[];
	example?: string;
	icon: typeof Terminal;
	label: string;
}[] = [
	{
		apps: [
			{ href: 'https://docs.pi.dev/latest/llama-cpp', mark: piMark, name: 'Pi' },
			{
				href: 'https://hermes-agent.nousresearch.com/docs/integrations/providers#llamacpp--llama-server--cpu--metal-inference',
				mark: hermesMark,
				markDark: hermesMarkDark,
				name: 'Hermes'
			}
		],
		icon: Terminal,
		label: 'Coding agents'
	},
	{
		apps: [
			{
				href: 'https://zed.dev/docs/ai/use-a-local-model#llama-cpp',
				mark: zedMark,
				markDark: zedMarkDark,
				name: 'Zed'
			},
			{ href: 'https://github.com/ggml-org/llama.vscode', mark: vscodeMark, name: 'VS Code' }
		],
		icon: Code,
		label: 'Editors'
	},
	{ example: 'OpenAI-compatible', icon: MessageSquare, label: 'Chat apps' },
	{ example: 'Any OpenAI SDK', icon: Braces, label: 'Your own code' }
];

// -- Menu mock ------------------------------------------------------------------
// Rows as Llama for Mac 0.51 shows them, also used by the Windows tray;
// `loaded` models are in memory, `about` is the tray's catalog line.
export type LandingMenuModel = {
	about?: string;
	audio?: boolean;
	brand: string;
	ctx?: string;
	loaded?: boolean;
	name: string;
	params: string;
	quant: string;
	size: string;
	tags?: string[];
	vision?: boolean;
};

export const LANDING_MENU_INSTALLED: LandingMenuModel[] = [
	{
		audio: true,
		brand: 'Liquid AI',
		ctx: '64k',
		loaded: true,
		name: 'LFM 3 Omni',
		params: '2B',
		quant: 'BF16',
		size: '4.4 GB',
		vision: true
	},
	{
		brand: 'Qwen',
		ctx: '256k',
		loaded: true,
		name: 'Qwen 4',
		params: '35B-A3B',
		quant: 'Q8_0',
		size: '60.3 GB',
		tags: ['MTP'],
		vision: true
	},
	{
		brand: 'Inkling',
		name: 'Inkling 2 Mini',
		params: '26B-A3B',
		quant: 'Q8_0',
		size: '27.8 GB',
		vision: true
	}
];

export const LANDING_MENU_RECOMMENDED: LandingMenuModel[] = [
	{
		about: 'Google’s most capable open agentic models for your laptops.',
		brand: 'Gemma',
		name: 'Gemma 4',
		params: '31B',
		quant: 'Q8_0',
		size: '33.4 GB',
		vision: true
	},
	{
		about: 'Alibaba’s multimodal mid-sized models for coding and research.',
		brand: 'Qwen',
		name: 'Qwen 3.8',
		params: '27B',
		quant: 'Q8_0',
		size: '28.6 GB',
		vision: true
	},
	{
		about: 'Meta’s local model for always-on agents, reading images and video.',
		brand: 'Meta',
		name: 'Muse Glimmer 1.5',
		params: '30B',
		quant: 'Q8_0',
		size: '29.6 GB',
		vision: true
	}
];

export type LandingCatalogModel = Pick<LandingMenuModel, 'about' | 'brand' | 'name' | 'params'>;

// More of the catalog for the Windows tray, whose card is taller.
export const LANDING_TRAY_MORE: LandingCatalogModel[] = [
	{
		about: 'Liquid AI’s tiny agent model for assistants, with 256K context.',
		brand: 'Liquid AI',
		name: 'LFM 3',
		params: '1.7B'
	},
	{
		about: 'NVIDIA’s efficient long-context model for local agents.',
		brand: 'NVIDIA',
		name: 'Nemotron 3.5 Lightning',
		params: '30B-A3B'
	}
];

// Callout number and menu edge for each marked part.
export const LANDING_HERO_MARKS: Partial<
	Record<MacMenuPart | WindowsTrayPart, { n: number; side: 'left' | 'right' }>
> = {
	address: { n: 2, side: 'left' },
	browse: { n: 3, side: 'left' },
	chat: { n: 1, side: 'right' },
	installed: { n: 1, side: 'right' },
	recommended: { n: 3, side: 'left' },
	status: { n: 2, side: 'left' }
};

// The hero's call-to-action buttons: 48px, taller than Llama UI's largest
// (size="lg", 40px), to match the Microsoft Store badge.
export const LANDING_CTA_CLASS = 'h-12 px-6';

// Hero arrival order, in steps of the `unveil` stagger (app.css): everything
// fades in at once, then the menu opens and its callouts follow.
export const LANDING_HERO_UNVEIL = {
	calloutGap: 10,
	callouts: 40,
	headline: 4,
	menu: 24,
	page: 4,
	rest: 4
} as const;

// -- Install commands ---------------------------------------------------------------
export const LANDING_BREW_COMMAND = 'brew install --cask llama-app';
export const LANDING_SH_INSTALL = 'curl -LsSf https://llama.app/install.sh | sh';
export const LANDING_CLI_INSTALL = [
	{ command: LANDING_SH_INSTALL, os: 'mac linux other' },
	{ command: 'irm https://llama.app/install.ps1 | iex', os: 'windows' }
];

// The Linux hero's terminal. `#` notes explain each command instead of its real
// output; `marks` puts callout numbers on the line they explain.
export type LandingTerminalLine = {
	kind: 'answer' | 'command' | 'note' | 'prompt';
	text: string;
	marks?: number[];
};

const LANDING_TERMINAL_MODEL = 'ggml-org/LFM3-Omni-2B-GGUF:Q8_0';

export const LANDING_TERMINAL_TABS: { command: string; lines: LandingTerminalLine[] }[] = [
	{
		command: 'llama serve',
		lines: [
			// The server's own log, as llama serve prints it (build 13112).
			{ kind: 'command', marks: [1], text: `llama serve -hf ${LANDING_TERMINAL_MODEL}` },
			{ kind: 'note', text: '0.00.000.389 I srv  llama_server: initializing ...' },
			{
				kind: 'note',
				text: `0.01.014.541 I srv    load_model: loading model '${LANDING_TERMINAL_MODEL}'`
			},
			{ kind: 'note', text: '0.02.577.874 I srv  server_run_i: model loaded' },
			{
				kind: 'note',
				marks: [2],
				text: '0.02.577.933 I srv  server_on_li: listening on http://127.0.0.1:9931'
			}
		]
	},
	{
		command: 'llama cli',
		lines: [
			{ kind: 'command', text: `llama cli -hf ${LANDING_TERMINAL_MODEL}` },
			{ kind: 'note', text: '# Downloads the model the first time, then starts a chat' },
			{ kind: 'prompt', marks: [3], text: 'hello, who are you?' },
			{
				kind: 'answer',
				text: "I'm LFM, the Liquid Foundation Model, built by Liquid AI. I'm designed to run efficiently on devices like phones and laptops."
			},
			{ kind: 'prompt', text: '' }
		]
	}
];

// -- Nothing to set up --------------------------------------------------------
// Mirrors the app's `ModelManager.generatedModelSections` and quant pick: keep in sync.
export const LANDING_EXAMPLE_MODEL =
	LANDING_MENU_INSTALLED.find((m) => m.name === 'Qwen 4') ?? LANDING_MENU_INSTALLED[0];

// The example model's download, rounded to whole GB.
export const LANDING_EXAMPLE_MODEL_GB = Math.round(parseFloat(LANDING_EXAMPLE_MODEL.size));
export const LANDING_EXAMPLE_MODEL_SIZE = `${LANDING_EXAMPLE_MODEL_GB} GB`;

// A setting, and what Llama picks for the example model on a Mac with room
// for it: one of `choices`, the `picked` one, or on and off where there are
// none. The ranges first, the switches last.
export type LandingTuned = {
	choices?: readonly string[];
	how: string;
	icon: typeof Gauge;
	picked?: number;
	setting: string;
	value: string;
};

export const LANDING_TUNED: LandingTuned[] = [
	{
		choices: ['Q4_K_M', 'Q6_K', 'Q8_0', 'BF16'],
		how: 'Highest precision that fits in memory',
		icon: Gauge,
		picked: 2,
		setting: 'Quantization',
		value: LANDING_EXAMPLE_MODEL.quant
	},
	{
		choices: ['32k', '64k', '128k', '256k'],
		how: 'Only sizes that fit in memory',
		icon: ScrollText,
		picked: 3,
		setting: 'Context size',
		value: LANDING_EXAMPLE_MODEL.ctx ?? ''
	},
	{
		choices: ['Standard', 'Larger'],
		how: 'Larger on Macs with 32 GB or more',
		icon: Layers,
		picked: 1,
		setting: 'Batch size',
		value: 'Larger'
	},
	{ how: 'On for models that understand images', icon: Image, setting: 'Image input', value: 'On' },
	{ how: 'On for models that support it', icon: Zap, setting: 'Speculative decoding', value: 'On' }
];

// The app's download and its size installed.
export const LANDING_APP_SIZE = { download: '1 MB', installed: '4 MB' };

// -- Lightweight ---------------------------------------------------------------
// Llama and llama.cpp as their typed lockups.
export const LANDING_SHARED_BY: { name: string; product?: LlamaProduct }[] = [
	{ name: 'Llama', product: 'llama' },
	{ name: 'llama.cpp', product: 'llama.cpp' },
	{ name: 'Other tools' }
];

// -- Models by memory --------------------------------------------------------
// Picks by memory; the tier is computed from the catalog (see LandingModels).
export const LANDING_PICKS = [
	{ family: 'Muse Glimmer 1.5', note: 'Always-on agents that read images and video' },
	{ family: 'Qwen 4', note: 'Coding agents with a 1M-token context' },
	{ family: 'Mistral 5 Nano', note: 'A large mixture of experts, light to run' }
];

// -- API call ------------------------------------------------------------------
export const LANDING_API_CALL = `curl http://localhost:9931/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "ggml-org/gpt-oss-20b-GGUF:MXFP4",
    "messages": [{"role": "user", "content": "Hi!"}]
  }'`;

// -- Without / with diagram ----------------------------------------------------
export const LANDING_DIAGRAM_APPS = ['Chat app', 'Coding agent', 'Your app'];
