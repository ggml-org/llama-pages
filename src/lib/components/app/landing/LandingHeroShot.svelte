<script lang="ts" module>
	// The apps the hero's picture can show.
	const HeroApp = { MAC: 'mac', WINDOWS: 'windows' } as const;

	type HeroApp = (typeof HeroApp)[keyof typeof HeroApp];
</script>

<script lang="ts">
	import Logo from '../misc/Logo.svelte';
	import MacStatusIcon from '../misc/MacStatusIcon.svelte';
	import LandingHeroAppPicture from './LandingHeroAppPicture.svelte';
	import LandingHeroCalloutText from './LandingHeroCalloutText.svelte';
	import LandingHeroChat from './LandingHeroChat.svelte';
	import LandingHeroCursor, { type HeroCursor } from './LandingHeroCursor.svelte';
	import LandingHeroLlamaGlyph from './LandingHeroLlamaGlyph.svelte';
	import LandingHeroTerminal from './LandingHeroTerminal.svelte';
	import LandingMacOr from './LandingMacOr.svelte';
	import LandingMarker from './LandingMarker.svelte';
	import {
		Button,
		MacMenu,
		type MacMenuPart,
		type MacMenuRow,
		ToggleGroup,
		WindowsTray,
		type WindowsTrayEntry,
		type WindowsTrayModel,
		type WindowsTrayPart
	} from '@ggml-org/llama-ui';
	import {
		BatteryCharging,
		ChevronDown,
		ChevronLeft,
		ChevronRight,
		ChevronUp,
		Volume2,
		Wifi
	} from '@lucide/svelte';
	import { afterNavigate, replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import appleIcon from '$lib/assets/apple-icon.svg?raw';
	import { logoFor } from '$lib/assets/logos';
	import windowsIcon from '$lib/assets/windows-icon.svg?raw';
	import {
		LANDING_CLIENTS,
		LANDING_HERO_CHAPTERS,
		LANDING_HERO_CHAT_STORIES,
		LANDING_HERO_HERMES,
		LANDING_HERO_HUB,
		LANDING_HERO_HUB_MODEL,
		LANDING_HERO_HUB_REPO,
		LANDING_HERO_MARKS,
		LANDING_HERO_STORY,
		LANDING_HERO_UNVEIL,
		LANDING_HERO_ZED,
		LANDING_MENU_INSTALLED,
		LANDING_MENU_RECOMMENDED,
		LANDING_TRAY_MORE,
		type LandingCatalogModel,
		type LandingHeroHermesStage,
		type LandingHeroHubStep,
		type LandingHeroZedStage,
		type LandingMenuModel
	} from '$lib/constants';
	import { type Snippet, tick, untrack } from 'svelte';

	// A callout's text, marker and part pulse all start on this step.
	const calloutStep = (n: number) =>
		step(LANDING_HERO_UNVEIL.callouts + (n - 1) * LANDING_HERO_UNVEIL.calloutGap);

	// The point (a callout and its markers, by number) under the pointer:
	// the others dim. Where the story shows, a click opens its chapter.
	let pointed = $state<number | null>(null);
	let storied = $state(false);
	const dimmed = (n: number) => (storied && pointed !== null && pointed !== n ? '' : undefined);

	function pick(n: number) {
		if (storied) {
			goTo(n - 1);
		}
	}

	// The app shown to "other" visitors: moves "other" between the Mac and
	// Windows parts' `data-os-only`.
	let shown = $state<HeroApp>(HeroApp.MAC);
	const macOnly = $derived(shown === HeroApp.MAC ? 'mac other' : 'mac');
	const windowsOnly = $derived(shown === HeroApp.WINDOWS ? 'windows other' : 'windows');

	// After a switch, show the picture at once instead of replaying the opening.
	let switched = $state(false);
	const step = (n: number) => (switched ? 0 : n);

	// Linux's step numbers shown in the terminal so far; null shows every step.
	let terminalMarks = $state<number[] | null>(null);
	const waiting = (n: number) => (terminalMarks && !terminalMarks.includes(n) ? '' : undefined);

	// The story: scrolling grows the banner to the full screen, where it stays
	// while the page scrolls through LANDING_HERO_CHAPTERS: the text on its
	// left third changes and the rest plays each chapter's scene. Sizes
	// follow `--grow` (the style block); the scenes are plain transitions.
	let track: HTMLElement | undefined = $state();
	let grow = $state(0);
	let viewportWidth = $state<number | null>(null);
	let chapter = $state(0);

	let panel: HTMLElement | undefined = $state();
	// The story's cursor, placed in the banner.
	let cursor = $state<HeroCursor>({ move: 0, pressed: false, shown: false, x: 0, y: 0 });
	// The chapter whose cursor tour is playing, and where each tour has got.
	type Tour = 'chat' | 'hermes' | 'hub' | 'zed';
	let tour = $state<Tour | null>(null);
	// The tours the page has scrolled away from: each plays once, and shows
	// its last frame from then on.
	let played = $state<Record<Tour, boolean>>({
		chat: false,
		hermes: false,
		hub: false,
		zed: false
	});
	let tourTimers: ReturnType<typeof setTimeout>[] = [];
	// Runs `run` in `ms`, unless the tour stops first.
	const at = (ms: number, run: () => void) => tourTimers.push(setTimeout(run, ms));
	let chatOpen = $state(false);
	// The chat's story, and whether its exchange shows whole or plays.
	let chatStory = $state(0);
	let chatWhole = $state(false);
	let hubStep = $state<LandingHeroHubStep>('page');
	let hermesStage = $state<LandingHeroHermesStage>('setup');
	let zedStage = $state<LandingHeroZedStage>('general');
	// The model's download in Llama's menu, as the app shows it: estimating,
	// then so much of it at a speed, then verifying, then installed.
	type DownloadStage = 'estimating' | 'downloading' | 'verifying' | 'done';
	let stage = $state<DownloadStage>('estimating');
	let downloaded = $state(0);
	// Whether Llama's item shows the download's check, for a while once done.
	let checked = $state(false);
	let speed = $state(0);
	// Once Llama has the model from the Hub, its menu lists it under Installed,
	// last, downloading, and its menu bar item shows the download.
	const fetching = $derived(hubStep === 'download' || hubStep === 'progress');
	const HUB_MODEL = LANDING_HERO_HUB_MODEL;
	const HUB_GB = parseFloat(HUB_MODEL.size);
	const gigabytes = (gb: number) =>
		gb < 1 ? `${Math.round(gb * 1000)} MB` : `${gb.toFixed(1)} GB`;
	const downloadSubtitle = $derived(
		stage === 'estimating'
			? 'estimating…'
			: stage === 'downloading'
				? `${gigabytes(downloaded * HUB_GB)} of ${HUB_MODEL.size} · ${speed} MB/s`
				: `${HUB_MODEL.size} of ${HUB_MODEL.size} · Verifying…`
	);
	const menuInstalled = $derived(
		fetching
			? [
					...LANDING_MENU_INSTALLED.map(menuRow),
					stage === 'done'
						? menuRow(HUB_MODEL)
						: { ...menuRow(HUB_MODEL), subtitle: downloadSubtitle }
				]
			: LANDING_MENU_INSTALLED.map(menuRow)
	);

	// Llama's item: muted unless a model is loaded, badged with the download
	// as it runs, then with a check.
	const anyLoaded = LANDING_MENU_INSTALLED.some((m) => m.loaded);
	const badge = $derived<'download' | 'done' | null>(
		!fetching ? null : stage !== 'done' ? 'download' : checked ? 'done' : null
	);

	// Marks the downloading row, for its dimmed logo and pause button.
	$effect(() => {
		const marked = fetching && stage !== 'done' ? stage : null;

		tick().then(() => {
			for (const row of panel?.querySelectorAll<HTMLElement>('.mac-menu .row.model') ?? []) {
				const mine =
					row.querySelector('.title')?.firstChild?.textContent?.trim() === HUB_MODEL.name;

				if (mine && marked) {
					row.dataset.download = marked;
				} else {
					delete row.dataset.download;
				}
			}
		});
	});

	const CHAT_CHAPTER = LANDING_HERO_CHAPTERS.findIndex((c) => c.scene === 'chat');
	// The chat chapter keeps the menu up until the cursor clicks Open chat.
	const scene = $derived(
		chapter === CHAT_CHAPTER && !chatOpen ? 'menu' : LANDING_HERO_CHAPTERS[chapter].scene
	);
	// The apps in the API scene.
	const API_APPS = LANDING_CLIENTS.flatMap((client) => client.apps ?? []);
	// The one pictured, by its place among them.
	let apiApp = $state(0);
	// The next app, or the one before, round and round.
	const turnApp = (by: 1 | -1) => (apiApp = (apiApp + by + API_APPS.length) % API_APPS.length);
	// The widest of the apps' artworks, measured: the chevrons sit beside it.
	let apps: HTMLElement | undefined = $state();
	let widest = $state(0);

	$effect(() => {
		const artworks = [...(apps?.querySelectorAll<HTMLElement>('.picture > :first-child') ?? [])];
		const observer = new ResizeObserver(
			() => (widest = Math.max(...artworks.map((art) => art.offsetWidth)))
		);

		artworks.forEach((art) => observer.observe(art));

		return () => observer.disconnect();
	});
	// The apps the cursor tours, and their tours.
	const APP_TOURS: Record<string, Tour> = { Hermes: 'hermes', Zed: 'zed' };
	// Pi plays its own setup, again each time this counts up.
	let piRun = $state(0);

	// How long the scroll must be idle to count as ended, where there's no `scrollend`.
	const SETTLE_IDLE_MS = 150;

	// How often the download's progress moves on.
	const PROGRESS_TICK_MS = 100;
	const SECOND_MS = 1000;

	// Where the story shows: the style block's media query.
	const STORY_MEDIA = '(min-width: 48rem) and (prefers-reduced-motion: no-preference)';

	const clamp = (n: number) => Math.min(Math.max(n, 0), 1);

	const CHAPTER_PX = LANDING_HERO_STORY.chapter;
	const LAST_CHAPTER = LANDING_HERO_CHAPTERS.length - 1;

	// Whether the story shows, as its styles do: Mac, md and up, motion allowed.
	const storyShows = () =>
		document.documentElement.dataset.os === 'mac' && matchMedia(STORY_MEDIA).matches;
	// With the track's top `top` px down the viewport: whether the page is on
	// the story's chapters, and the nearest of them.
	const inStory = (top: number) => top <= 0 && -top <= (LAST_CHAPTER + 0.5) * CHAPTER_PX;
	const nearest = (top: number) =>
		Math.min(Math.round(Math.max(-top, 0) / CHAPTER_PX), LAST_CHAPTER);
	// Where a chapter starts in the page.
	const chapterTop = (index: number) =>
		(track?.getBoundingClientRect().top ?? 0) + scrollY + index * CHAPTER_PX;

	// The site's header (+layout.svelte, app.css): it scrolls away as ever,
	// then from the story down to the page's end it slides back in whenever
	// the page is scrolled up, and stays up to the top.
	const HEADER = '.site-header-bar';
	let lastY = 0;
	let headerShown = false;
	// A scroll of the story's own making, till the visitor scrolls again.
	let steering = false;

	function placeHeader(top: number | null) {
		const { dataset, style } = document.documentElement;

		if (top === null) {
			delete dataset.storyHeader;
			style.removeProperty('--header-shift');

			return;
		}

		if (!steering && scrollY !== lastY) {
			headerShown = scrollY < lastY && (top <= 0 || headerShown);
		}

		lastY = scrollY;

		const height = document.querySelector<HTMLElement>(HEADER)?.offsetHeight ?? 0;

		dataset.storyHeader = headerShown ? 'shown' : scrollY > height ? 'hidden' : 'flow';
		style.setProperty('--header-shift', `${-scrollY}px`);
	}

	$effect(() => () => placeHeader(null));

	// The banner starts to grow only once it has shown whole at its resting
	// size, its bottom GROW_AFTER_PX up the screen, and over GROW_MIN_PX of
	// scroll at least, where the screen is too short for that.
	const GROW_AFTER_PX = 48;
	const GROW_MIN_PX = 160;
	let restHeight = 0;

	function follow() {
		if (!track) {
			return;
		}

		storied = storyShows();

		if (!storied) {
			chapter = 0;
			stopTour();
			placeHeader(null);

			return;
		}

		// Rounded: a smooth scroll can leave it a fraction of a pixel off.
		const top = Math.round(track.getBoundingClientRect().top);
		const start = top + scrollY;

		placeHeader(top);

		if (grow === 0 && panel) {
			restHeight = panel.offsetHeight;
		}

		// From where the banner has shown whole, to the track's start.
		const from = Math.max(
			Math.min(start + restHeight + GROW_AFTER_PX - innerHeight, start - GROW_MIN_PX),
			0
		);

		grow = start > from ? clamp((scrollY - from) / (start - from)) : 1;
		viewportWidth = document.documentElement.clientWidth;
		// The nearest chapter, as the scroll settles on one or the other.
		chapter = nearest(top);

		// On a chapter, the URL names it; scrolled off the story, it doesn't.
		keepInUrl(inStory(top) ? LANDING_HERO_CHAPTERS[chapter].hash : null);

		// A chapter's tour plays only on it, with the banner full screen, and
		// stops the moment the page scrolls away either way. Back on it, the
		// chapter shows how its tour ended.
		const here = top <= 0 ? LANDING_HERO_CHAPTERS[chapter].scene : null;
		const app = here === 'apps' ? (APP_TOURS[API_APPS[apiApp].name] ?? null) : null;
		const wanted = here === 'chat' || here === 'hub' ? here : app;

		if (wanted !== tour) {
			stopTour();

			if (wanted && played[wanted]) {
				finish(wanted);
			} else if (wanted) {
				TOURS[wanted]();
			}
		}
	}

	// Whether the router is up, so the URL can be replaced.
	let routed = false;
	const chapterAt = (hash: string) => LANDING_HERO_CHAPTERS.findIndex((c) => `#${c.hash}` === hash);

	// Keeps the chapter in the URL's hash, or takes a chapter's hash out of it.
	function keepInUrl(hash: string | null) {
		const to = hash ? `#${hash}` : '';

		if (!routed || location.hash === to || (!hash && chapterAt(location.hash) < 0)) {
			return;
		}

		// eslint-disable-next-line svelte/no-navigation-without-resolve -- resolve()d, plus the query and hash
		replaceState(`${resolve('/')}${location.search}${to}`, page.state);
	}

	// A page opened on a chapter's hash scrolls straight to it, then shows
	// itself (app.html hides it till then), and the chapter plays as scrolled to.
	afterNavigate(({ type }) => {
		const index = chapterAt(location.hash);

		if (type === 'enter' && index >= 0 && storyShows()) {
			goTo(index, 'instant');
		}

		follow();
		document.documentElement.removeAttribute('data-opening');
		// The router takes URL changes only once this has returned.
		setTimeout(() => {
			routed = true;
			follow();
		});
	});

	// Where `target` (a selector) is in the banner, at its middle.
	function locate(target: string) {
		const box = panel?.querySelector(target)?.getBoundingClientRect();
		const bounds = panel?.getBoundingClientRect();

		return box && bounds
			? { x: box.left + box.width / 2 - bounds.left, y: box.top + box.height / 2 - bounds.top }
			: null;
	}

	// The cursor shows at the banner's right edge, below `target`.
	function enter(target: string) {
		const to = locate(target);

		if (to && panel) {
			const y = to.y + LANDING_HERO_STORY.cursorRise;

			cursor = { move: 0, pressed: false, shown: true, x: panel.offsetWidth, y };
		}
	}

	// The cursor glides to `target` over `ms`.
	function glide(target: string, ms: number) {
		const to = locate(target);

		if (to) {
			cursor = { ...cursor, move: ms, pressed: false, ...to };
		}
	}

	// A tour's step: after `wait`, the cursor glides to `target` over `move`,
	// runs `arrive`, rests `rest`, and clicks it, which runs `click`.
	interface TourStep {
		arrive?: () => void;
		click: () => void;
		move: number;
		rest?: number;
		target: string;
		wait?: number;
	}

	// Plays a chapter's tour from `start`: the cursor comes in, takes each
	// step, then leaves. Returns when it made its last click.
	function play(name: Tour, start: number, steps: TourStep[]) {
		const { cursorLingerMs, enterMs } = LANDING_HERO_STORY;

		let time = start;

		tour = name;
		at(time, () => enter(steps[0].target));
		time += enterMs;
		for (const step of steps) {
			time += step.wait ?? 0;
			at(time, () => glide(step.target, step.move));
			time += step.move;

			if (step.arrive) {
				at(time, step.arrive);
			}

			time += step.rest ?? 0;
			at(time, () => {
				cursor.pressed = true;
				step.click();
			});
		}
		at(time + cursorLingerMs, () => (cursor.shown = false));

		return time;
	}

	// The chat's tour: Open chat in Llama's menu, which opens the window.
	function playChat() {
		play('chat', 0, [
			{
				click: () => (chatOpen = true),
				move: LANDING_HERO_STORY.cursorMoveMs,
				target: '.mac-menu .open'
			}
		]);
	}

	// The models' tour: Use this model, then Llama under Local Apps, which
	// starts the download, then Llama's item in the menu bar, which shows it.
	function playHub() {
		const {
			hoverMs,
			iconMoveMs,
			iconPause,
			menuPause,
			pickMoveMs,
			progressMs,
			start,
			useMoveMs,
			zoomMs
		} = LANDING_HERO_HUB;

		at(start, () => (hubStep = 'zoom'));
		const picked = play('hub', start + zoomMs, [
			{
				click: () => (hubStep = 'menu'),
				move: useMoveMs,
				target: '.hub-use'
			},
			{
				arrive: () => (hubStep = 'hover'),
				click: () => (hubStep = 'download'),
				move: pickMoveMs,
				rest: hoverMs,
				target: '.hub-pick',
				wait: menuPause
			},
			{
				click: () => (hubStep = 'progress'),
				move: iconMoveMs,
				target: '.llama-glyph',
				wait: iconPause
			}
		]);
		// Llama's menu is open on the download: estimating, downloading a
		// step a frame, verifying, installed.
		const { doneMs, estimateMs, speeds, verifyMs } = LANDING_HERO_HUB;
		const from = picked + estimateMs;

		for (let ms = 0; ms <= progressMs; ms += PROGRESS_TICK_MS) {
			at(from + ms, () => {
				stage = 'downloading';
				downloaded = ms / progressMs;
				speed = speeds[Math.floor(ms / SECOND_MS) % speeds.length];
			});
		}
		at(from + progressMs, () => (stage = 'verifying'));
		at(from + progressMs + verifyMs, () => {
			stage = 'done';
			checked = true;
		});
		at(from + progressMs + verifyMs + doneMs, () => (checked = false));
	}

	// Hermes's tour in the API scene: Let me choose on its setup card, then
	// Turn on for the llama.cpp runtime it found.
	function playHermes() {
		const { moveMs, pause, start } = LANDING_HERO_HERMES;

		play('hermes', start, [
			{ click: () => (hermesStage = 'ready'), move: moveMs, target: '.hermes .choose' },
			{
				click: () => (hermesStage = 'running'),
				move: moveMs,
				target: '.hermes .start',
				wait: pause
			}
		]);
	}

	// Zed's tour in the API scene: AI in its settings, LLM Providers'
	// Configure, the list scrolled down to llama.cpp, and its Configure.
	function playZed() {
		const { moveMs, pause, scrollMs, start } = LANDING_HERO_ZED;

		play('zed', start, [
			{ click: () => (zedStage = 'ai'), move: moveMs, target: '.zed .ai' },
			{
				click: () => {
					zedStage = 'providers';
					at(pause, () => (zedStage = 'scrolled'));
				},
				move: moveMs,
				target: '.zed .providers',
				wait: pause
			},
			{
				click: () => (zedStage = 'llama'),
				move: moveMs,
				target: '.zed .configure',
				wait: pause + scrollMs
			}
		]);
	}

	const TOURS: Record<Tour, () => void> = {
		chat: playChat,
		hermes: playHermes,
		hub: playHub,
		zed: playZed
	};

	// Plays a story's exchange in the chat, from its start.
	function pickStory(index: number) {
		chatStory = index;
		chatWhole = false;
	}

	// Plays the pictured app's setup again, from its start.
	function replay() {
		const app = APP_TOURS[API_APPS[apiApp].name];

		if (!app) {
			piRun++;

			return;
		}

		stopTour();
		played[app] = false;
		hermesStage = 'setup';
		zedStage = 'general';
		follow();
	}

	// A tour's last frame, with no cursor: the chat open on its exchange,
	// Hermes's runtime running, Zed on llama.cpp's page, or Llama's menu open
	// on the model it downloaded.
	function finish(name: Tour) {
		tour = name;

		if (name === 'chat') {
			chatOpen = true;
			chatWhole = true;
		} else if (name === 'hub') {
			hubStep = 'progress';
			stage = 'done';
			downloaded = 1;
		} else {
			endApp(name);
		}
	}

	// An app's screen as its tour leaves it.
	function endApp(name: Tour | null) {
		if (name === 'hermes') {
			hermesStage = 'running';
		} else if (name === 'zed') {
			zedStage = 'llama';
		}
	}

	// Stops a tour at once: the menu is back, the chat empty, the model's page
	// as it was, and the cursor fades where it is.
	function stopTour() {
		if (tour) {
			played[tour] = true;
		}

		// An app stays as its tour leaves it, while its picture fades out.
		endApp(tour);

		tourTimers.forEach(clearTimeout);
		tourTimers = [];
		tour = null;
		chatOpen = false;
		hubStep = 'page';
		downloaded = 0;
		stage = 'estimating';
		checked = false;
		cursor = { ...cursor, move: 0, pressed: false, shown: false };
	}

	// Once the scroll stops inside the story, it settles on the nearest
	// chapter, so that chapter's scene plays from its start. Above and below
	// the story the page scrolls freely.
	function settle() {
		if (!track || !storyShows()) {
			return;
		}

		const top = Math.round(track.getBoundingClientRect().top);
		const to = nearest(top);

		if (inStory(top) && to * CHAPTER_PX !== -top) {
			goTo(to);
		}
	}

	// Settles when the scroll ends: on `scrollend` where there is one, else
	// once the scroll has been idle for SETTLE_IDLE_MS.
	$effect(() => {
		if ('onscrollend' in window) {
			addEventListener('scrollend', settle);

			return () => removeEventListener('scrollend', settle);
		}

		let timer: ReturnType<typeof setTimeout>;

		const wait = () => {
			clearTimeout(timer);
			timer = setTimeout(settle, SETTLE_IDLE_MS);
		};

		addEventListener('scroll', wait, { passive: true });

		return () => {
			clearTimeout(timer);
			removeEventListener('scroll', wait);
		};
	});

	// Picking an app in the API scene starts or stops its tour.
	$effect(() => {
		void apiApp;
		untrack(follow);
	});

	// The scroll hint under the full-screen banner: shown once the pointer,
	// the keys and the scroll have been still for `hintIdleMs`.
	let hinting = $state(false);
	let hintTimer: ReturnType<typeof setTimeout> | undefined;

	// Scrolling or a key takes it away again; the pointer only delays it, so
	// it can be reached and pressed.
	function stir(hide = true) {
		if (hide) {
			hinting = false;
		} else if (hinting) {
			return;
		}

		clearTimeout(hintTimer);
		hintTimer = setTimeout(() => (hinting = true), LANDING_HERO_STORY.hintIdleMs);
	}

	$effect(() => {
		stir();

		return () => clearTimeout(hintTimer);
	});

	// The next chapter, or past the story after the last one.
	function onward() {
		if (chapter < LAST_CHAPTER) {
			goTo(chapter + 1);
		} else if (track) {
			scrollTo({ behavior: 'smooth', top: chapterTop(0) + track.offsetHeight });
		}
	}

	function goTo(index: number, behavior: ScrollBehavior = 'smooth') {
		if (track) {
			steering = true;
			scrollTo({ behavior, top: chapterTop(index) });
		}
	}

	// Once the track is there; untracked, as following writes what it reads.
	$effect(() => {
		void track;
		untrack(follow);
	});

	function show(app: string) {
		// Pressing the selected item again yields no value; ignore it.
		if (app !== HeroApp.MAC && app !== HeroApp.WINDOWS) {
			return;
		}

		shown = app;
		switched = true;
	}

	function menuRow(m: LandingMenuModel): MacMenuRow {
		return {
			active: m.loaded,
			audio: m.audio,
			logo: logoFor(m.brand),
			name: m.name,
			params: m.params,
			quant: m.quant,
			subtitle: m.ctx ? `${m.size}  ∣  ${m.ctx} ctx` : m.size,
			tags: m.tags,
			vision: m.vision
		};
	}

	const trayModel = (m: LandingMenuModel): WindowsTrayModel => ({
		name: m.name,
		size: m.size,
		tags: [m.params, m.quant, ...(m.tags ?? [])],
		vision: m.vision
	});

	// The tray puts these logos on a white plate, as the app does.
	const TRAY_PLATES: Record<string, WindowsTrayEntry['plate']> = {
		'Liquid AI': 'round',
		Meta: 'square'
	};

	const trayEntry = (m: LandingCatalogModel): WindowsTrayEntry => ({
		about: m.about ?? '',
		logo: logoFor(m.brand),
		name: m.name,
		plate: TRAY_PLATES[m.brand],
		sizes: m.params
	});
</script>

<svelte:window
	onscroll={() => (follow(), stir())}
	onresize={follow}
	onpointermove={() => stir(false)}
	onkeydown={() => (stir(), (steering = false))}
	onwheel={() => (steering = false)}
	ontouchmove={() => (steering = false)}
/>

<!-- Markers undo the picture's zoom so they match the callouts' size. Like
     their callouts, they dim the other points when pointed at, and open
     their chapter of the story. -->
{#snippet heroMark(part: MacMenuPart | WindowsTrayPart)}
	{@const mark = LANDING_HERO_MARKS[part]}
	{#if mark}
		<span
			role="presentation"
			data-dim={dimmed(mark.n)}
			onpointerenter={() => (pointed = mark.n)}
			onpointerleave={() => (pointed = null)}
			onclick={() => pick(mark.n)}
			style:--unveil-step={calloutStep(mark.n)}
			class="callout-mark unveil-fade rounded-full ring-2 ring-background [zoom:calc(1/var(--hero-zoom,1))] {mark.side ===
			'left'
				? '-translate-x-1'
				: 'translate-x-1'}"><LandingMarker n={mark.n} /></span
		>
	{/if}
{/snippet}

<!-- A callout: its number and its words. Where the story shows, a button
     that opens its chapter, and pointing at it dims the others. -->
{#snippet callout(n: number, words: Snippet)}
	<li data-waiting={waiting(n)} style:--unveil-step={calloutStep(n)} class="unveil-fade">
		<svelte:element
			this={storied ? 'button' : 'div'}
			type={storied ? 'button' : undefined}
			role={storied ? 'button' : 'presentation'}
			data-dim={dimmed(n)}
			onpointerenter={() => (pointed = n)}
			onpointerleave={() => (pointed = null)}
			onclick={() => pick(n)}
			class="callout flex gap-3 text-left"
		>
			<LandingMarker {n} />
			{@render words()}
		</svelte:element>
	</li>
{/snippet}

<!-- 2. Hero shot: the Mac menu, the Windows tray flyout or, on Linux, a
     terminal, with numbered callouts. -->
<section class="pb-24">
	<!-- Linux's terminal is wider than the menus, so its two columns start at lg.
	     One height for every OS: the Mac and Windows pictures, the tallest, get less padding.
	     Linux's wider padding on the left puts its steps where the menus' sit. -->
	<div
		bind:this={track}
		style:--chat-scroll="{CHAPTER_PX * LAST_CHAPTER}px"
		style:--grow={grow}
		data-full={grow === 1 || undefined}
		style:--viewport-width={viewportWidth && `${viewportWidth}px`}
		class="chat-track"
	>
		<div
			bind:this={panel}
			style:--unveil-step={LANDING_HERO_UNVEIL.rest}
			data-switched={switched || undefined}
			data-scene={scene}
			data-hub={hubStep}
			class="hero-panel @container relative grid unveil-fade grid-cols-1 gap-6 overflow-hidden rounded-2xl bg-(image:--gradient-day-sky) p-6 md:min-h-136 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-x-10 md:p-12 in-data-[os=mac]:md:py-7 in-data-[os=windows]:md:py-7 in-data-[os=linux]:md:max-lg:grid-cols-1 in-data-[os=linux]:xl:pl-34 dark:bg-(image:--gradient-night-sky)"
		>
			<!-- The story's text, in the left third of the banner's sky once it
			     fills the screen: one chapter at a time, the others above or below
			     it. Inside the banner, so it leaves with it. -->
			<div data-os-only="mac" aria-hidden={grow < 1} class="chat-aside">
				<div class="grid w-full items-center">
					{#each LANDING_HERO_CHAPTERS as c, i (c.scene)}
						<div
							data-place={i < chapter ? 'before' : i > chapter ? 'after' : undefined}
							class="chapter col-start-1 row-start-1 flex w-1/3 flex-col items-start gap-4 pr-8 pl-24 *:max-w-md"
						>
							{#if c.kicker}<p class="figure-kicker">{c.kicker}</p>{/if}
							<!-- With words around it, only the title stands out: bold, in the
							     foreground, the rest muted. -->
							{#if c.lead || c.like}
								<h2 class="text-3xl leading-tight tracking-tight text-muted-foreground">
									{#if c.lead}{c.lead}{/if}
									<span class="font-bold text-foreground">{c.title}</span>
									{#if c.like}{c.like}{/if}
								</h2>
							{:else}
								<h2 class="text-3xl leading-tight font-semibold tracking-tight">{c.title}</h2>
							{/if}
							<p class="text-lg leading-relaxed text-pretty">{c.body}</p>
						</div>
					{/each}
				</div>

				<!-- The story's chapters, as stripes under the text: the current
				     one lit, each a way straight to its chapter, past any between. In by the text's pl-24, less
				     a stripe's own padding, so the first lines up with the text. -->
				<div inert={grow < 1} class="story-nav w-1/3 pr-8 pl-[calc(6rem-0.25rem)]">
					{#each LANDING_HERO_CHAPTERS as c, i (c.scene)}
						<button
							type="button"
							aria-label={c.title}
							aria-current={i === chapter ? 'step' : undefined}
							onclick={() => goTo(i, 'instant')}
							class="group px-1 py-2"
						>
							<span
								class="block h-0.5 w-8 rounded-full bg-foreground/25 transition-colors group-hover:bg-foreground/60 group-aria-[current]:bg-foreground"
							></span>
						</button>
					{/each}
				</div>
			</div>

			<!-- App switcher for visitors offered both apps. -->
			<div data-os-only="other" class="app-switcher order-first flex justify-center md:col-span-2">
				<ToggleGroup.Root aria-label="App shown" type="single" bind:value={() => shown, show}>
					<ToggleGroup.Item class="gap-2 px-3" value={HeroApp.MAC}>
						<!-- eslint-disable-next-line svelte/no-at-html-tags -->
						<span class="mb-0.5 [&>svg]:size-3.5">{@html appleIcon}</span>
						Mac
					</ToggleGroup.Item>
					<ToggleGroup.Item class="gap-2 px-3" value={HeroApp.WINDOWS}>
						<!-- eslint-disable-next-line svelte/no-at-html-tags -->
						<span class="[&>svg]:size-3.5">{@html windowsIcon}</span>
						Windows
					</ToggleGroup.Item>
				</ToggleGroup.Root>
			</div>

			<!-- macOS menu bar; the menu hangs from Llama's item, its first. As
			     wide as the menu below lg; from lg, every item with one gap, so
			     the bar runs on past the menu. Logo sizes itself from
			     --logo-height. -->
			<div
				data-os-only={macOnly}
				aria-hidden="true"
				class="mac-picture flex w-75 flex-col gap-2.5 justify-self-center [zoom:var(--hero-zoom,1)] max-sm:[--hero-zoom:0.92] md:self-start lg:w-max"
			>
				<div
					style:--unveil-step={step(LANDING_HERO_UNVEIL.rest)}
					class="menu-strip flex unveil-fade items-center justify-between text-xs font-medium text-foreground/85 lg:justify-start lg:gap-4.5"
				>
					<!-- Llama's item; its highlight arrives with the menu. -->
					<span class="relative isolate flex h-[22px] items-center px-3">
						<span
							style:--unveil-step={step(LANDING_HERO_UNVEIL.menu)}
							class="menu-highlight absolute inset-0 -z-10 unveil-fade rounded-full bg-white/20"
						></span>
						<LandingHeroLlamaGlyph muted={!anyLoaded} {badge} />
						<!-- The models chapter's download, as Llama shows it. -->
						<span
							data-os-only="mac"
							class="download-tip absolute top-full left-1/2 mt-3 rounded-2xl px-4 py-2.5 text-sm font-normal whitespace-nowrap text-white"
						>
							Downloading {LANDING_HERO_HUB_REPO}…
						</span>
					</span>

					<!-- Bluetooth and Focus only where the bar has room. -->
					<MacStatusIcon name="bluetooth" class="max-lg:hidden @max-2xl:hidden" />
					<MacStatusIcon name="wifi" />
					<!-- Focus, off. -->
					<MacStatusIcon name="moon" class="opacity-40 max-lg:hidden @max-2xl:hidden" />
					<MacStatusIcon name="sound" />
					<MacStatusIcon name="battery" />
					<MacStatusIcon name="spotlight" />
					<MacStatusIcon name="controlCenter" />

					<!-- The date only where there's room for it. -->
					<span>Wed <span class="max-sm:hidden">Sep 23&nbsp;</span>10:24</span>
				</div>

				<!-- Animate the menu itself: fading a wrapper breaks its backdrop blur. -->
				<div
					style:--unveil-step={step(LANDING_HERO_UNVEIL.menu)}
					class="mac-menu w-75 [--unveil-transform:var(--unveil-open)] *:origin-top-left *:unveil"
				>
					<MacMenu
						annotate={heroMark}
						installed={menuInstalled}
						recommended={LANDING_MENU_RECOMMENDED.map(menuRow)}
					/>
				</div>
			</div>

			<!-- Windows flyout over the tray. 417px, as measured off the app;
		     zoomed to match the Mac menu's 300px (0.66 on phones). -->
			<div
				data-os-only={windowsOnly}
				aria-hidden="true"
				class="flex w-[417px] flex-col gap-3 justify-self-center [--hero-zoom:0.72] [zoom:var(--hero-zoom)] max-sm:[--hero-zoom:0.66]"
			>
				<div
					style:--unveil-step={step(LANDING_HERO_UNVEIL.menu)}
					class="windows-tray [--unveil-transform:var(--unveil-open)] *:origin-bottom-right *:unveil"
				>
					<WindowsTray
						annotate={heroMark}
						catalog={[...LANDING_MENU_RECOMMENDED, ...LANDING_TRAY_MORE].map(trayEntry)}
						installed={LANDING_MENU_INSTALLED.map(trayModel)}
					/>
				</div>

				<!-- The tray; the mask fades it in so it reads as part of a taskbar. -->
				<div
					style:--unveil-step={step(LANDING_HERO_UNVEIL.rest)}
					class="flex h-12 unveil-fade items-center justify-end rounded-r-lg border border-l-0 border-white/10 bg-black/60 mask-[linear-gradient(to_right,transparent,black_45%)] px-1 font-['Segoe_UI_Variable_Text','Segoe_UI',system-ui,sans-serif] text-xs text-white/85 backdrop-blur-xl"
				>
					<span class="flex items-center gap-1">
						<ChevronUp class="mx-1 size-4" />
						<span class="relative isolate flex h-9 items-center px-2">
							<span
								style:--unveil-step={step(LANDING_HERO_UNVEIL.menu)}
								class="absolute inset-0 -z-10 unveil-fade rounded-md bg-white/10"
							></span>
							<Logo --logo-height="0.75rem" />
						</span>
						<span class="flex h-9 items-center gap-2.5 rounded-md px-2">
							<Wifi class="size-4" />
							<Volume2 class="size-4" />
							<BatteryCharging class="size-4" />
						</span>
						<span class="flex flex-col items-end px-1 leading-4">
							<span>10:24 AM</span>
							<span>9/23/2026</span>
						</span>
					</span>
				</div>
			</div>

			<div
				data-os-only="linux"
				style:--unveil-step={step(LANDING_HERO_UNVEIL.menu)}
				class="contents *:unveil"
			>
				<LandingHeroTerminal bind:marks={terminalMarks} />
			</div>

			<!-- The callouts, numbered to match the markers. -->
			<ol
				class="callouts flex max-w-md flex-col gap-8 md:order-first md:justify-self-center in-data-[os=linux]:md:max-lg:order-none"
			>
				{#snippet words1()}
					<LandingHeroCalloutText os={macOnly} title="Open chat"
						>Chat with any model in your browser. Like ChatGPT, but on your <LandingMacOr
							other="computer"
						/>.</LandingHeroCalloutText
					>
					<LandingHeroCalloutText os={windowsOnly} title="Chat with your models"
						>Run one and chat, or press Alt + Space in any app. Like ChatGPT, but on your PC.</LandingHeroCalloutText
					>
					<LandingHeroCalloutText os="linux" title="A local API"
						>One command runs the server. It speaks the OpenAI API, so coding agents, editors, and
						scripts just work.</LandingHeroCalloutText
					>
				{/snippet}
				{@render callout(1, words1)}
				{#snippet words2()}
					<LandingHeroCalloutText os="linux" title="Chat in your browser"
						>The server comes with a full chat UI. Like ChatGPT, but on your computer.</LandingHeroCalloutText
					>
					<LandingHeroCalloutText os={macOnly} title="A local API"
						>Your apps connect here. It speaks the OpenAI API, so coding agents, editors, and
						scripts just work.</LandingHeroCalloutText
					>
					<LandingHeroCalloutText os={windowsOnly} title="A local API"
						>Llama runs the server for you. It speaks the OpenAI API, so coding agents, editors, and
						scripts just work.</LandingHeroCalloutText
					>
				{/snippet}
				{@render callout(2, words2)}
				{#snippet words3()}
					<LandingHeroCalloutText os={macOnly} title="Recommended for your Mac"
						>Models that fit your <LandingMacOr other="computer" />, one click to install. Llama
						picks the settings.</LandingHeroCalloutText
					>
					<LandingHeroCalloutText os={windowsOnly} title="Good models to start with"
						>Picks from llama.app’s catalog, one click to install. Or search all of Hugging Face.</LandingHeroCalloutText
					>
					<LandingHeroCalloutText os="linux" title="Or chat in your terminal"
						>The other command starts a chat right where you typed it.</LandingHeroCalloutText
					>
				{/snippet}
				{@render callout(3, words3)}
			</ol>

			<LandingHeroCursor {cursor} />

			<!-- The chat's stories and its window, below the menu bar. -->
			<div
				data-os-only="mac"
				class="hero-chat absolute top-9 right-10 bottom-14 left-1/3 flex flex-col gap-9 max-md:hidden"
			>
				<!-- The stories to pick from, over the window while it shows the
				     chat; the models' page keeps their room, so the window does
				     not change size. -->
				<div
					aria-hidden="true"
					class={['flex flex-none justify-center gap-2', scene !== 'chat' && 'invisible']}
				>
					{#each LANDING_HERO_CHAT_STORIES as { label }, i (label)}
						<Button
							size="sm"
							tabindex={-1}
							variant={i === chatStory ? 'tertiary' : 'ghost'}
							onclick={() => pickStory(i)}
						>
							{label}
						</Button>
					{/each}
				</div>
				<LandingHeroChat
					class="min-h-0 w-full flex-1"
					page={scene === 'hub' ? 'hub' : 'chat'}
					hub={hubStep}
					play={chatOpen}
					done={chatWhole}
					story={chatStory}
				/>
			</div>

			<!-- The API scene: one of the apps that use it pictured on Llama,
			     and the apps' marks to pick it by. -->
			<div
				data-os-only="mac"
				aria-hidden="true"
				class="hero-apps absolute top-14 right-10 bottom-10 left-1/3 flex flex-col items-center gap-5 max-md:hidden"
			>
				<div bind:this={apps} style:--widest="{widest}px" class="group relative w-full flex-1">
					{#each API_APPS as app, i (app.name)}
						<div data-shown={i === apiApp || undefined} class="app absolute inset-0 flex">
							<LandingHeroAppPicture
								name={app.name}
								hermes={hermesStage}
								zed={zedStage}
								play={i === apiApp && scene === 'apps'}
								run={piRun}
								onreplay={replay}
							/>
						</div>
					{/each}
					<!-- To the app before and the next one, while the pointer is
					     over the picture, beside the widest of them. -->
					{#each [{ by: -1, Icon: ChevronLeft, side: 'right-(--beside)' }, { by: 1, Icon: ChevronRight, side: 'left-(--beside)' }] as const as { by, Icon, side } (by)}
						<Button
							size="icon"
							variant="ghost"
							tabindex={-1}
							onclick={() => turnApp(by)}
							class="absolute top-1/2 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100 {side}"
						>
							<Icon />
						</Button>
					{/each}
				</div>
				<div class="flex items-center gap-2">
					{#each API_APPS as app, i (app.name)}
						<button
							type="button"
							tabindex="-1"
							title={app.name}
							data-shown={i === apiApp || undefined}
							onclick={() => (apiApp = i)}
							class="app-pick rounded-lg p-2"
						>
							<img src={app.mark} alt="" class={['h-6 w-auto', app.markDark && 'dark:hidden']} />
							{#if app.markDark}
								<img src={app.markDark} alt="" class="hidden h-6 w-auto dark:block" />
							{/if}
						</button>
					{/each}
				</div>
			</div>
		</div>

		<!-- In the gap under the full-screen banner, while nothing moves. -->
		<div
			inert={!hinting || grow < 1}
			data-shown={hinting || undefined}
			class="scroll-hint items-center justify-center"
		>
			<Button size="sm" variant="ghost" class="text-foreground/50" onclick={onward}>
				Scroll down <ChevronDown />
			</Button>
		</div>
	</div>
</section>

<style>
	/* The chat demo, on Mac: the banner pins to the top and grows with --grow
	   inside a track as tall as the viewport plus the hold. */
	@media (min-width: 48rem) and (prefers-reduced-motion: no-preference) {
		:global([data-os='mac']) .chat-track {
			--inset: 5rem;
			--max-width: 100rem;
			--max-height: 60rem;

			height: calc(100vh + var(--chat-scroll));
		}

		/* Fills the gap under the full-screen banner; its arrow bobs. */
		:global([data-os='mac']) .scroll-hint {
			position: fixed;
			inset: auto 0 0;
			display: flex;
			height: var(--inset);
			opacity: 0;
			pointer-events: none;
			transition: opacity 400ms ease;
		}

		:global([data-os='mac']) .scroll-hint > :global(*) {
			pointer-events: auto;
		}

		:global([data-os='mac']) .chat-track[data-full] .scroll-hint[data-shown] {
			opacity: 1;
		}

		:global([data-os='mac']) .scroll-hint :global(svg) {
			animation: scroll-hint 1.6s ease-in-out infinite;
		}

		@keyframes scroll-hint {
			50% {
				transform: translateY(0.1875rem);
			}
		}

		/* The story's text and stripes, over the banner's sky: they fade in
		   once the banner fills the screen, and out as soon as it shrinks. */
		:global([data-os='mac']) .chat-aside {
			position: absolute;
			inset: 0;
			display: flex;
			flex-direction: column;
			justify-content: center;
			gap: 2rem;
			z-index: 1;
			opacity: 0;
			pointer-events: none;
			transition: opacity 500ms var(--ease-out-quint);
		}

		:global([data-os='mac']) .chat-track[data-full] .chat-aside {
			opacity: 1;
		}

		/* Grows from its place to the viewport, less --inset all round and no
		   larger than --max-width by --max-height, in the middle, its corners
		   rounding out from 2xl to 3xl as it does. */
		:global([data-os='mac']) .hero-panel {
			--full: min(var(--viewport-width, 100vw) - var(--inset) * 2, var(--max-width));
			--tall: min(100vh - var(--inset) * 2, var(--max-height));

			--rest-wide: calc(100% * var(--rest, 1));
			--rest-tall: calc(34rem * var(--rest, 1));
			--wide: calc(var(--rest-wide) + (var(--full) - var(--rest-wide)) * var(--grow));

			position: sticky;
			top: calc((100vh - var(--tall)) / 2 * var(--grow));
			width: var(--wide);
			height: calc(var(--rest-tall) + (var(--tall) - var(--rest-tall)) * var(--grow));
			margin-left: calc((100% - var(--wide)) / 2);
			border-radius: calc(
				var(--radius-2xl) + (var(--radius-3xl) - var(--radius-2xl)) * var(--grow)
			);
		}

		/* On large screens the banner rests --rest times larger, out of the
		   page's column, its picture and steps at their usual size: as large
		   as fits the first screen under the hero's text, and no larger than
		   it grows to. */
		@media (min-width: 96rem) and (min-height: 81rem) {
			:global([data-os='mac']) .chat-track {
				--rest: 1.25;
			}
		}

		@media (min-width: 110rem) and (min-height: 90rem) {
			:global([data-os='mac']) .chat-track {
				--rest: 1.5;
			}
		}

		:global([data-os='mac']) .story-nav {
			display: flex;
			pointer-events: auto;
		}

		/* The steps and their numbers fade out over the first half of the
		   growth, with the scroll, before the story's text takes their place. */
		:global([data-os='mac']) :is(.callouts, .callout-mark) {
			opacity: calc((1 - var(--grow) * 2) * var(--dim, 1));
		}

		/* A point opens its chapter; the others dim while it is pointed at. */
		:global([data-os='mac']) :is(.callout, .callout-mark) {
			cursor: pointer;
			transition: opacity 400ms ease;
		}

		:global([data-os='mac']) .callout-mark[data-dim] {
			--dim: 0.4;
		}

		:global([data-os='mac']) .callout[data-dim] {
			opacity: 0.4;
		}
	}

	.chat-aside,
	.scroll-hint,
	.story-nav {
		display: none;
	}

	/* The scenes: the menu, the browser window and the apps cross-fade as the
	   chapter changes. The menu itself fades, as fading a wrapper breaks its
	   backdrop blur. */
	:is(
		.menu-strip,
		.app-switcher,
		.menu-highlight,
		.mac-menu > :global(*),
		.hero-chat,
		.hero-apps,
		.chapter
	) {
		transition:
			opacity 300ms var(--ease-out-quint),
			transform 300ms var(--ease-out-quint);
	}

	/* The browser window waits for the menu to close before it opens. */
	.hero-panel {
		--scene-scale: 0.985;
	}

	.hero-chat {
		--window-wait: 400ms;

		transition-delay: var(--window-wait);
	}

	.hero-panel:not([data-scene='menu'])
		:is(.callouts, .app-switcher, .menu-strip, .menu-highlight, .mac-menu > :global(*)),
	.hero-panel:not([data-scene='chat'], [data-scene='hub']) .hero-chat,
	.hero-panel:not([data-scene='apps']) .hero-apps {
		opacity: 0;
		pointer-events: none;
	}

	/* The window and the apps also settle in from a touch smaller; the menu
	   bar and the menu only fade. */
	.hero-panel:not([data-scene='chat'], [data-scene='hub']) .hero-chat,
	.hero-panel:not([data-scene='apps']) .hero-apps {
		transform: scale(var(--scene-scale));
	}

	.hero-panel:not([data-scene='chat'], [data-scene='hub']) .hero-chat {
		transition-delay: 0ms;
	}

	/* Llama's tooltip, macOS's: dark glass with an arrow up to its item. */
	.download-tip {
		translate: -50% 0;
		background: rgb(40 40 40 / 0.85);
		box-shadow: 0 8px 24px rgb(0 0 0 / 0.25);
		backdrop-filter: blur(20px);
		opacity: 0;
		pointer-events: none;
		transition: opacity 200ms var(--ease-out-quint);
	}

	.download-tip::before {
		position: absolute;
		bottom: 100%;
		left: 50%;
		translate: -50% 0;
		border: 7px solid transparent;
		border-bottom-color: rgb(40 40 40 / 0.85);
		content: '';
	}

	/* Once Llama is clicked on the model's page, the page zooms back out and
	   stays, and the menu bar comes back over it where the chat chapter has
	   it, Llama's item lit, with the download's tooltip; then Llama's menu
	   opens with the download. */
	.hero-panel:is([data-hub='download'], [data-hub='progress']) :is(.menu-strip, .menu-highlight),
	.hero-panel[data-hub='download'] .download-tip,
	.hero-panel[data-hub='progress'] .mac-menu > :global(*) {
		transform: none;
		opacity: 1;
	}

	/* The downloading row in Llama's menu, as the app shows it: its logo
	   dimmed, and a pause button in place of the chevron. */
	.mac-menu :global(.row.model[data-download] .icon) {
		opacity: 0.5;
	}

	.mac-menu :global(.row.model[data-download] .trailing) {
		display: none;
	}

	.mac-menu :global(.row.model[data-download]::after) {
		width: 18px;
		height: 18px;
		flex: none;
		background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Ccircle cx='10' cy='10' r='8.5' fill='none' stroke='%23007aff' stroke-width='1.5'/%3E%3Crect x='7' y='6.5' width='1.75' height='7' rx='.6' fill='%23007aff'/%3E%3Crect x='11.25' y='6.5' width='1.75' height='7' rx='.6' fill='%23007aff'/%3E%3C/svg%3E")
			center / contain no-repeat;
		content: '';
	}

	.hero-panel:is([data-hub='download'], [data-hub='progress']) .mac-picture {
		z-index: 2;
	}

	/* One app's picture at a time, cross-fading; the others' marks wait
	   half faded. */
	/* The chevrons' edge: --gap out from the widest picture, centred. */
	.group {
		--gap: 1.5rem;
		--beside: calc(50% + var(--widest) / 2 + var(--gap));
	}

	.app {
		transition: opacity 300ms var(--ease-out-quint);
	}

	.app:not([data-shown]) {
		opacity: 0;
		pointer-events: none;
	}

	.app-pick {
		opacity: 0.4;
		transition: opacity 200ms var(--ease-out-quint);
	}

	.app-pick:hover {
		opacity: 0.7;
	}

	.app-pick[data-shown] {
		opacity: 1;
	}

	/* The story's text: the chapters before the current one wait above it,
	   the ones after below. */
	.chapter[data-place] {
		opacity: 0;
		pointer-events: none;
	}

	.chapter[data-place='before'] {
		transform: translateY(-2rem);
	}

	.chapter[data-place='after'] {
		transform: translateY(2rem);
	}

	/* Taller than the tray's own 560px, so the picture is as tall as the Mac
	   menu's (485px at the 0.72 zoom); the catalog shows more models. */
	.windows-tray :global(.flyout:not(.only-card)) {
		height: 614px;
	}

	/* On Linux, a step shows once its number appears in the terminal. */
	li > :global(*) {
		transition: opacity 500ms;
	}

	:global([data-os='linux']) li[data-waiting] > :global(*) {
		opacity: 0;
	}
</style>
