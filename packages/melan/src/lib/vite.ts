// The `@asbedb/melan/vite` entry, loaded by vite.config.ts at build time — keep imports relative.
import path from 'node:path';
import type { PreprocessorGroup } from 'svelte/compiler';
import type { Plugin } from 'vite';
import { collectImageDimensions, IMAGE_EXTENSIONS } from './blog/image-sizes.ts';
import { blogMdsvex } from './blog/mdsvex.ts';
import { resolveConfig, type MelanConfig, type ResolvedConfig } from './config/index.ts';

const CONFIG_ID = 'virtual:melan/config';
const POSTS_ID = 'virtual:melan/posts';
const IMAGE_SIZES_ID = 'virtual:melan/image-sizes';
const VIRTUAL_IDS = [CONFIG_ID, POSTS_ID, IMAGE_SIZES_ID];

export interface MelanOptions {
	/** The site's base path (`paths.base` in the SvelteKit options), added to image paths in posts. */
	base?: string;
	/**
	 * The layout wrapped around every post, relative to the project root, e.g.
	 * `src/lib/components/PostLayout.svelte`. Defaults to Melan's built-in post layout.
	 */
	layout?: string;
}

/**
 * Vite plugins for a Melan site. They turn `.md` files into pages (mdsvex, with Twinkleplop
 * highlighting, KaTeX maths, callouts, captions, CodePen and YouTube embeds and the post layout),
 * hand `melan.config.ts` to Melan's components, as `virtual:melan/config`, collect the posts in
 * the blog folder, as `virtual:melan/posts`, and read the width and height of the images in
 * `static/`, as `virtual:melan/image-sizes`. Vite restarts the dev server when the config file
 * changes, so edits show up straight away. Put them before `sveltekit()`.
 */
export function melan(config: MelanConfig, options: MelanOptions = {}): Plugin[] {
	const resolved = resolveConfig(config);
	return [
		...blogMdsvex(resolved.blog, {
			base: options.base,
			layout: options.layout && path.resolve(options.layout)
		}),
		melanPlugin(resolved)
	];
}

function melanPlugin(resolved: ResolvedConfig): Plugin {
	// Only posts directly inside the blog folder: `<blog path>/<slug>/+page.md`.
	const posts = `/src/routes${resolved.blog.path}/*/+page.md`;
	let staticDir = path.resolve('static');

	return {
		name: 'melan',
		// The components import the virtual modules above, so they must go through Vite's
		// pipeline rather than being pre-bundled or left to Node during SSR.
		config: () => ({
			optimizeDeps: { exclude: ['@asbedb/melan'] },
			ssr: { noExternal: ['@asbedb/melan'] }
		}),
		configResolved({ root }) {
			staticDir = path.resolve(root, 'static');
		},
		// Images added, changed or removed in static/ while the dev server runs get new sizes.
		configureServer(server) {
			const onChange = (file: string) => {
				if (!IMAGE_EXTENSIONS.test(file)) return;
				if (!path.resolve(file).startsWith(staticDir + path.sep)) return;
				for (const environment of Object.values(server.environments)) {
					const mod = environment.moduleGraph.getModuleById(`\0${IMAGE_SIZES_ID}`);
					if (mod) environment.moduleGraph.invalidateModule(mod);
				}
				server.ws.send({ type: 'full-reload' });
			};
			server.watcher.on('add', onChange).on('change', onChange).on('unlink', onChange);
		},
		resolveId(id) {
			if (VIRTUAL_IDS.includes(id)) return `\0${id}`;
		},
		load(id) {
			if (id === `\0${CONFIG_ID}`) return `export default ${JSON.stringify(resolved)};`;
			if (id === `\0${POSTS_ID}`) {
				return `export default import.meta.glob(${JSON.stringify(posts)}, { eager: true, import: 'metadata' });`;
			}
			if (id === `\0${IMAGE_SIZES_ID}`) {
				return `export default ${JSON.stringify(collectImageDimensions(staticDir))};`;
			}
		}
	};
}

const UPGRADE_DOC = 'https://github.com/asbedb/melan/blob/main/docs/upgrading-to-1.md';

/**
 * @deprecated Melan 1 compiles `.md` files with the plugins `melan()` returns. Pass `base` and
 * `layout` to `melan(config, { base, layout })` and remove this from `preprocess`;
 * `npx @asbedb/melan-upgrade` makes the change, and updates the posts, for you.
 */
// The parameters are kept so old configs still type-check and reach the error below.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function melanPreprocess(config: MelanConfig, options?: MelanOptions): PreprocessorGroup {
	// Ignoring it would quietly drop the site's layout and base path, so stop with the fix instead.
	throw new Error(
		'[melan] melanPreprocess was removed in Melan 1. Run `npx @asbedb/melan-upgrade` to upgrade ' +
			'the site (vite.config.ts and posts), or pass `base` and `layout` to ' +
			`melan(config, { base, layout }) and remove melanPreprocess yourself. See ${UPGRADE_DOC}`
	);
}

export type { MelanConfig } from './config/index.ts';
