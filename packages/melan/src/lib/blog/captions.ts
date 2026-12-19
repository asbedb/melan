// Loaded by vite.config.ts (through mdsvex.ts) at build time — keep imports relative.
import type { NodeView, ParsePlugin, PluginContext } from 'mdsvex';
import { escapeAttributes } from './html-attributes.ts';
import { sourceOf } from './sources.ts';

/** Class on the placeholder a captioned image becomes; blog/caption-embeds.ts swaps in the component. */
export const CAPTIONED_IMAGE_CLASS = 'captioned-image';

const CAPTION = /^\s*caption:\s*/i;

/**
 * The plain text of a node, ignoring formatting such as emphasis or links. A `{…}` expression is
 * kept as written, as Melan 0.x captions showed it; the parser keeps no text for one, so it is
 * read from the post's source.
 */
function textOf(node: NodeView, source: string | undefined): string {
	if (node.type === 'mustache') {
		const { start, end } = node.position ?? {};
		return source && start && end ? source.slice(start.offset, end.offset) : '{}';
	}
	if (!node.first_child) return node.text_content;
	let text = '';
	for (let child: NodeView | null = node.first_child; child; child = child.next)
		text += textOf(child, source);
	return text;
}

const offsetOf = (node: NodeView) => node.position?.start.offset ?? -1;

const isBreak = (node: NodeView) =>
	node.type === 'soft_break' || node.type === 'line_break' || node.type === 'hard_break';

const isBlank = (node: NodeView) =>
	isBreak(node) || (node.type === 'text' && !node.text_content.trim());

/** The text of `node` and the siblings after it, line breaks read as spaces. */
function textFrom(node: NodeView | null, source: string | undefined): string {
	let text = '';
	for (; node; node = node.next) text += isBreak(node) ? ' ' : textOf(node, source);
	return text;
}

/**
 * Gives an image a caption when the line straight after it reads `caption: …`, either on the next
 * line or as the next paragraph. The paragraph becomes a `figure.captioned-image`. Runs after the
 * asset paths plugin, so the image path is already resolved.
 */
export const captionsPlugin: ParsePlugin = {
	name: 'melan-captions',
	sequential: true,
	paragraph: {
		parse(node: NodeView, ctx: PluginContext) {
			return () => {
				// A caption paragraph an image before it took: a handler may only remove its own node.
				const drop: Set<number> = (ctx.scratch.drop ??= new Set());
				if (drop.has(offsetOf(node))) return node.remove();

				let image = node.first_child;
				while (image && image.type === 'text' && !image.text_content.trim()) image = image.next;
				if (image?.type !== 'image') return;

				let caption: string;
				const after = textFrom(image.next, sourceOf(ctx.filename));
				if (after.trim()) {
					// `![…](…)` then `caption: …` on the next line: one paragraph.
					if (!CAPTION.test(after)) return;
					caption = after;
					while (image.next) image.next.remove();
				} else {
					// The caption as its own paragraph after a blank line.
					let next = node.next;
					while (next?.type === 'line_break') next = next.next;
					const text =
						next?.type === 'paragraph' ? textFrom(next.first_child, sourceOf(ctx.filename)) : '';
					if (!CAPTION.test(text)) return;
					caption = text;
					drop.add(offsetOf(next!));
				}
				caption = caption.replace(CAPTION, '').trim().replace(/\s+/g, ' ');

				for (let kid = node.first_child; kid && kid !== image; kid = node.first_child) {
					if (!isBlank(kid)) break;
					kid.remove();
				}
				node.type = 'html';
				node.attrs.tag = 'figure';
				node.attrs.attributes = escapeAttributes({
					class: CAPTIONED_IMAGE_CLASS,
					'data-caption': caption
				});
				if (caption) node.append('html', { tag: 'figcaption' }).append('text', caption);
			};
		}
	}
};
