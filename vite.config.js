import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [sveltekit()],
	// stamped at build time; Google's ProfilePage wants a full ISO 8601 datetime for dateModified
	define: { __BUILD_TIME__: JSON.stringify(new Date().toISOString()) }
});
