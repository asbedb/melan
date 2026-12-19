// Loaded by vite.config.ts (through mdsvex.ts) at build time — keep imports relative.
import type { NodeView, ParsePlugin, PluginContext } from 'mdsvex';
import type { PostHeading } from './types.ts';

/** Heading depths listed in the table of contents. */
const TOC_DEPTHS = [2, 3];

/** Class on the `#` link after each heading, styled in styles/blog.css. */
export const HEADING_ANCHOR_CLASS = 'heading-anchor';

function slugify(text: string): string {
	return (
		text
			.toLowerCase()
			.normalize('NFKD')
			.replace(/[̀-ͯ]/g, '')
			.replace(/[^\w\s-]/g, '')
			.trim()
			.replace(/[\s_]+/g, '-')
			.replace(/-+/g, '-') || 'section'
	);
}

interface HeadingState {
	used: Map<string, number>;
	headings: PostHeading[];
}

/**
 * The headings list lives in the frontmatter itself, so it reaches the template's props and the
 * module's `metadata` (frontmatterFirst in mdsvex.ts gives every post a frontmatter block).
 */
function state(ctx: PluginContext): HeadingState {
	const s = (ctx.scratch.headings ??= { used: new Map(), headings: [] }) as HeadingState;
	const fm = ctx.frontmatter;
	if (fm && fm.headings !== s.headings) {
		// Last, after `readingTime`, as in Melan 0.x's metadata.
		delete fm.headings;
		fm.headings = s.headings;
	}
	return s;
}

/**
 * Gives every heading an `id` to link to, adds a `#` link after it so readers can put the
 * section's address in the address bar and share it, and collects the h2/h3 headings for the
 * table of contents (written to the frontmatter as `headings`).
 */
export const headingsPlugin: ParsePlugin = {
	name: 'melan-headings',
	sequential: true,
	document(_root: NodeView, ctx: PluginContext) {
		state(ctx); // posts without headings still get `headings: []`
	},
	heading: {
		parse(node: NodeView, ctx: PluginContext) {
			return () => {
				const { used, headings } = state(ctx);
				const text = ctx.text(node).trim();
				const base = slugify(text);
				const count = used.get(base) ?? 0;
				used.set(base, count + 1);
				const id = count ? `${base}-${count}` : base;

				node.attrs.id = id;
				node
					.append('html', {
						tag: 'a',
						attributes: {
							href: `#${id}`,
							class: HEADING_ANCHOR_CLASS,
							'aria-label': 'Link to this section'
						}
					})
					.append('text', '#');
				if (TOC_DEPTHS.includes(node.depth!)) headings.push({ depth: node.depth!, text, id });
			};
		}
	}
};
