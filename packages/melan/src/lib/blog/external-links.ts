// Loaded by vite.config.ts (through mdsvex.ts) at build time — keep imports relative.
import type { NodeView, ParsePlugin } from 'mdsvex';

/** Class on links to other sites, which styles/blog.css marks with an icon. */
export const EXTERNAL_LINK_CLASS = 'external-link';

/** Attributes of a link to another site, which opens in a new tab. */
export const EXTERNAL_LINK_ATTRIBUTES = {
	class: EXTERNAL_LINK_CLASS,
	target: '_blank',
	rel: 'nofollow noopener noreferrer'
};

const isExternal = (url: string | undefined) => /^(https?:)?\/\//i.test(url ?? '');

/** Marks links to other sites (`http://` and `https://` URLs) and opens them in a new tab. */
export const externalLinksPlugin: ParsePlugin = {
	name: 'melan-external-links',
	sequential: true,
	link: {
		parse(node: NodeView) {
			return () => {
				if (!isExternal(node.attrs.href ?? node.href)) return;
				Object.assign(node.attrs, EXTERNAL_LINK_ATTRIBUTES);
			};
		}
	}
};
