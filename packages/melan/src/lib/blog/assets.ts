// Loaded by vite.config.ts (through mdsvex.ts) at build time — keep imports relative.
import type { NodeView, ParsePlugin } from 'mdsvex';
import type { BlogConfig } from '../config/index.ts';
import { getImageDimensions } from './image-sizes.ts';

/** Frontmatter fields that hold a cover-style image. */
const COVER_FIELDS = ['cover', 'ogimage'];

/** Prefixes `src` with `dir` when it's a bare filename; paths, URLs and anchors are left alone. */
export function withAssetDir(src: string, dir: string): string {
	if (/^([a-z][a-z\d+.-]*:|\/|\.|#)/i.test(src)) return src;
	return `${dir.replace(/\/+$/, '')}/${src}`;
}

/**
 * Prefixes a root path (`/img/…`) with the site's base path, so images still load when the site
 * is served from a sub-path such as `/melan`. URLs, relative paths and paths already under the
 * base are left alone.
 */
export function withBase(src: string, base: string): string {
	if (!base || !src.startsWith('/') || src.startsWith('//')) return src;
	if (src === base || src.startsWith(`${base}/`)) return src;
	return `${base}${src}`;
}

type AssetOptions = BlogConfig['assets'] & { base?: string };

/** Looks up bare `cover`/`ogimage` filenames in `assets.covers` and adds the base path. */
export function coverPaths(fm: Record<string, unknown>, { base = '', ...assets }: AssetOptions) {
	for (const field of COVER_FIELDS) {
		if (typeof fm[field] === 'string') {
			fm[field] = withBase(withAssetDir(fm[field], assets.covers), base);
		}
	}
	return fm;
}

/**
 * Looks up bare image filenames in the post body in `assets.images`, then gives root paths the
 * site's base path, if there is one. Images found in `static/` get their width and height, so the
 * page saves their space instead of jumping when they load, and load lazily.
 */
export function assetPathsPlugin({ base = '', ...assets }: AssetOptions): ParsePlugin {
	return {
		name: 'melan-assets',
		sequential: true,
		image: {
			parse(node: NodeView) {
				return () => {
					const url = node.attrs.src ?? node.href;
					if (!url) return;
					const src = withAssetDir(url, assets.images);
					// Sized before the base path goes on, while the path still matches the file in static/.
					const size = getImageDimensions(src);
					node.attrs.src = withBase(src, base);
					if (size) Object.assign(node.attrs, size);
					node.attrs.loading = 'lazy';
					node.attrs.decoding = 'async';
				};
			}
		}
	};
}
