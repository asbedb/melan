import { sveltekit } from '@sveltejs/kit/vite';
import { melan, melanPreprocess } from '@asbedb/melan/vite';
import { defineConfig } from 'vite';
import config from './melan.config.ts';

const preprocess = melanPreprocess(config, { layout: 'src/lib/Post.svelte' });

export default defineConfig({
	plugins: [melan(config), sveltekit({ extensions: ['.svelte', '.md'], preprocess })]
});
