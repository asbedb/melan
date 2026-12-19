// Loaded by vite.config.ts (through mdsvex.ts) at build time — keep imports relative.
import type { NodeView, ParsePlugin, PluginContext } from 'mdsvex';

/** Callout types and the title each shows when the opening line doesn't give one. */
export const CALLOUT_TYPES = {
	note: 'Note',
	tip: 'Tip',
	important: 'Important',
	warning: 'Warning',
	caution: 'Caution'
} as const;

type CalloutType = keyof typeof CALLOUT_TYPES;

const isType = (name: string): name is CalloutType => Object.hasOwn(CALLOUT_TYPES, name);

/**
 * Callout boxes: a `:::note` (or `tip`, `important`, `warning`, `caution`) container, closed by a
 * line reading `:::`, becomes a `div.callout`. A label replaces the default title, e.g.
 * `:::tip[Did you know?]`. Other directive names are left to mdsvex.
 */
export const calloutsPlugin: ParsePlugin = {
	name: 'melan-callouts',
	sequential: true,
	directive_container: {
		parse(node: NodeView, ctx: PluginContext) {
			const type = String(node.attrs.name ?? '').toLowerCase();
			if (!isType(type)) return;
			return () => {
				const label = node.first_child?.type === 'directive_label' ? node.first_child : null;
				const title = (label && ctx.text(label).trim()) || CALLOUT_TYPES[type];
				label?.remove();
				node.type = 'html';
				node.attrs.tag = 'div';
				node.attrs.attributes = { class: `callout callout-${type}`, role: 'note' };
				node
					.prepend('html', { tag: 'p', attributes: { class: 'callout-title' } })
					.append('text', title);
			};
		}
	}
};
