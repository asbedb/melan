// Loaded by vite.config.ts (through mdsvex.ts) at build time — keep imports relative.
import type { NodeView } from 'mdsvex';
import { EXTERNAL_LINK_ATTRIBUTES } from './external-links.ts';
import { escapeAttributes } from './html-attributes.ts';

const isBlank = (node: NodeView) =>
	node.type === 'line_break' ||
	node.type === 'soft_break' ||
	(node.type === 'text' && !node.text_content.trim());

/** The URL when a paragraph holds nothing but a link, an autolink (`<https://…>`) or a bare URL. */
export function soleUrl(paragraph: NodeView): string | undefined {
	const kids: NodeView[] = [];
	for (let child = paragraph.first_child; child !== null; child = child.next) {
		if (!isBlank(child)) kids.push(child);
	}
	if (kids.length !== 1) return;
	const [kid] = kids;
	if (kid.type === 'link') return kid.attrs.href ?? kid.href;
	if (kid.type === 'text') return kid.text_content.trim();
}

/**
 * Turns `paragraph` into the placeholder `<div>` an embed is mounted on in the browser, holding a
 * plain link to `href`, so the page still works without JavaScript.
 */
export function replaceWithEmbed(
	paragraph: NodeView,
	attributes: Record<string, string>,
	href: string,
	label: string
) {
	while (paragraph.first_child) paragraph.first_child.remove();
	paragraph.type = 'html';
	paragraph.attrs.tag = 'div';
	paragraph.attrs.attributes = escapeAttributes(attributes);
	paragraph
		.append('html', {
			tag: 'a',
			attributes: escapeAttributes({ href, ...EXTERNAL_LINK_ATTRIBUTES })
		})
		.append('text', label);
}
