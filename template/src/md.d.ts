// `.md` files are compiled to Svelte components by mdsvex, set up by melan() (vite.config.ts).
declare module '*.md' {
	import type { Component } from 'svelte';

	const component: Component;
	export default component;
}
