import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	test: {
		// Plain Node tests only: the site has no browser tests, so CI needs no
		// browser (and no Docker image to bring one) and can run on the HF Jobs
		// runner. Logic worth testing goes in a module these tests can import.
		environment: 'node',
		expect: { requireAssertions: true },
		include: ['tests/**/*.{test,spec}.{js,ts}']
	}
});
