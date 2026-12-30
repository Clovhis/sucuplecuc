// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
	site: 'https://www.cineposta.com.ar',
	base: '/',
	compressHTML: true,
	// Keep executable scripts external for CSP without changing other assets.
	vite: {
		build: {
			assetsInlineLimit: (path) => path.endsWith('.js') ? false : undefined,
		},
	},
});
