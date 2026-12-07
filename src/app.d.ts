// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		interface PageData {
			/** per-page share preview (og:/twitter: tags), see SeoMetadata */
			seo?: { description?: string; image?: string; title?: string };
		}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
