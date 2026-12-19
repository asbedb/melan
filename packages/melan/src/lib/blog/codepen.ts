// Loaded by vite.config.ts (through mdsvex.ts) at build time — keep imports relative.
import type { NodeView, ParsePlugin } from 'mdsvex';
import { replaceWithEmbed, soleUrl } from './embed.ts';

/** Class on the placeholder a CodePen link becomes; blog/codepen-embeds.ts swaps in the pen. */
export const CODEPEN_CLASS = 'codepen-embed';

/**
 * Matches pen URLs, `codepen.io/<user>/pen/<id>` or `codepen.io/team/<team>/pen/<id>`, and their
 * `embed`, `full` and `details` views.
 */
const PEN_URL =
	/^https?:\/\/codepen\.io\/((?:team\/)?[\w-]+)\/(?:pen|embed|full|details)\/(\w+)\/?(?:[?#].*)?$/i;

/**
 * Turns a CodePen link on a line of its own into an embedded pen. The placeholder is a plain link
 * to the pen, so it still works without JavaScript; the embed itself is mounted in the browser so
 * it can follow light and dark mode.
 */
export const codePenPlugin: ParsePlugin = {
	name: 'melan-codepen',
	sequential: true,
	paragraph: {
		parse(node: NodeView) {
			return () => {
				const url = soleUrl(node);
				const match = url?.match(PEN_URL);
				if (!match) return;
				const [, user, id] = match;
				replaceWithEmbed(
					node,
					{ class: CODEPEN_CLASS, 'data-user': user, 'data-pen': id },
					`https://codepen.io/${user}/pen/${id}`,
					'See the pen on CodePen'
				);
			};
		}
	}
};
