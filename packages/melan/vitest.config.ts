// Renders every post in the syntax corpus (test/corpus.test.ts) through the real Markdown pipeline,
// so any change to how Markdown is turned into HTML shows up as a snapshot diff. The pipeline is
// wired in here, not in the tests, so swapping the Markdown engine doesn't touch the tests.
import path from 'node:path';
import process from 'node:process';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';
import { blogMdsvex } from './src/lib/blog/mdsvex.ts';
import { defaultBlogConfig } from './src/lib/config/index.ts';

const root = import.meta.dirname;

// Image sizes are read from `static/` and extra highlighters from `package.json`, both relative to
// the working folder, so work from the template like a real site does. The config's own transforms
// run in this process.
process.chdir(path.resolve(root, '../../template'));

const markdown = (base: string) => [
	...blogMdsvex(defaultBlogConfig, {
		base,
		layout: path.resolve(root, 'test/fixtures/Layout.svelte')
	}),
	svelte({ extensions: ['.svelte', '.md'] })
];

export default defineConfig({
	root,
	test: {
		// The Markdown transform is what's under test. The module cache keys on the file, not on
		// the plugin options or the parse plugins' source, so it served the base-path project's
		// output to the other project and would hide changes to the plugins.
		fsModuleCache: false,
		projects: [
			{
				extends: true,
				plugins: markdown(''),
				test: { name: 'corpus', include: ['test/corpus.test.ts'] }
			},
			{
				// The site served from a sub-path: image paths must get the base in front.
				extends: true,
				plugins: markdown('/melan'),
				test: { name: 'corpus-base', include: ['test/corpus-base.test.ts'] }
			},
			{
				extends: true,
				test: { name: 'hooks', include: ['test/hooks.test.ts'] }
			}
		]
	}
});
