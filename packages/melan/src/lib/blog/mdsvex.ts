// Loaded by vite.config.ts at build time — keep imports relative.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import MagicString from 'magic-string';
import { mdsvex, type NodeView, type ParsePlugin, type PluginContext } from 'mdsvex';
import type { Plugin } from 'vite';
import YAML from 'yaml';
import { assetPathsPlugin, coverPaths } from './assets.ts';
import { calloutsPlugin } from './callouts.ts';
import { captionsPlugin } from './captions.ts';
import { codePenPlugin } from './codepen.ts';
import type { BlogConfig } from '../config/index.ts';
import { CODE_BLOCK_CLASS } from './code-block.ts';
import { externalLinksPlugin } from './external-links.ts';
import { headingsPlugin } from './headings.ts';
import { highlightCode, loadHighlighters, type Highlight } from './highlight.ts';
import { renderMath } from './math.ts';
import { rememberSource } from './sources.ts';
import { readingTime } from './reading-time.ts';
import { youTubePlugin } from './youtube.ts';

export interface BlogMdsvexOptions {
	/**
	 * The template wrapped around every `.md` file, relative to the project root, e.g.
	 * `src/lib/components/PostLayout.svelte`. Defaults to the bundled BlogLayout.
	 */
	layout?: string;
	extensions?: string[];
	/** The site's base path (`paths.base` in the SvelteKit options), added to image paths in posts. */
	base?: string;
}

const defaultLayout = new URL('../components/blog/BlogLayout.svelte', import.meta.url);

/** Frontmatter at the very start of a file, which is where mdsvex looks for it. */
const FRONTMATTER = /^\uFEFF?---\r?\n/;

/**
 * Writes `readingTime` (unless the post gives its own) into the frontmatter, so it reaches both
 * the template's props and the module's `metadata`.
 */
const metaPlugin: ParsePlugin = {
	name: 'melan-meta',
	document(root: NodeView, ctx: PluginContext) {
		// Always there, as frontmatterFirst gives every post a frontmatter block.
		const fm = ctx.frontmatter;
		if (!fm) return;
		fm.readingTime ??= readingTime(root);
		// `headings` stays last, as in Melan 0.x's metadata, whichever plugin got there first.
		if ('headings' in fm) {
			const headings = fm.headings;
			delete fm.headings;
			fm.headings = headings;
		}
	}
};

/**
 * mdsvex only gives a post `metadata`, and the template its props, when the post has
 * frontmatter. Posts written without any get an empty block, so they still get `readingTime` and
 * `headings` like every other post.
 */
function frontmatterFirst(extensions: string[]): Plugin {
	return {
		name: 'melan:frontmatter-first',
		enforce: 'pre',
		transform: {
			order: 'pre',
			handler(code, id) {
				const file = id.split('?')[0];
				if (!extensions.some((ext) => file.endsWith(ext))) return;
				if (FRONTMATTER.test(code)) return void rememberSource(file, code);
				const s = new MagicString(code);
				s.prepend('---\n---\n');
				rememberSource(file, s.toString());
				return { code: s.toString(), map: s.generateMap({ hires: true, source: file }) };
			}
		}
	};
}

/**
 * The mdsvex 1.x Vite plugins for a Melan blog: Twinkleplop highlighting, KaTeX maths, callouts,
 * captions, CodePen and YouTube embeds and image sizes, wrapped in the post layout.
 */
export function blogMdsvex(blog: BlogConfig, options: BlogMdsvexOptions = {}): Plugin[] {
	const extensions = options.extensions ?? ['.md'];
	const assets = { ...blog.assets, base: options.base ?? '' };

	// mdsvex wants a synchronous highlighter, so the languages load before the first post compiles.
	let highlighters = new Map<string, Highlight>();
	const loading = loadHighlighters(blog.highlight.langs).then((map) => (highlighters = map));

	return [
		{
			name: 'melan:highlighters',
			async buildStart() {
				await loading;
			}
		},
		frontmatterFirst(extensions),
		...mdsvex({
			extensions,
			smart_punctuation: true,
			import_images: false,
			templates: {
				default: options.layout ? pathToFileURL(path.resolve(options.layout)) : defaultLayout
			},
			frontmatter: {
				parse(raw) {
					// YAML 1.1 like mdsvex 0.12, so `date: 2026-10-10` is a date and reaches
					// `metadata` as an ISO string, as it always has.
					const fm = YAML.parse(raw, { schema: 'yaml-1.1' }) ?? {};
					return coverPaths(JSON.parse(JSON.stringify(fm)), assets);
				}
			},
			math: renderMath,
			highlight(code, { lang, inline }) {
				if (inline) return null;
				return `<div class="${CODE_BLOCK_CLASS} group relative">${highlightCode(highlighters, code, lang)}</div>`;
			},
			parse_plugins: [
				// Before the embeds and captions, so a link or caption straight before the closing
				// `:::` is already inside the callout when they look at it.
				calloutsPlugin,
				codePenPlugin,
				youTubePlugin,
				externalLinksPlugin,
				assetPathsPlugin(assets),
				// After the asset paths, so the image path is already resolved.
				captionsPlugin,
				headingsPlugin,
				metaPlugin
			]
		})
	];
}
