// Loaded by vite.config.ts (through mdsvex.ts) at build time — keep imports relative.
import type { NodeView } from 'mdsvex';

const WORDS_PER_MINUTE = 230;

/** Node types whose text a reader doesn't read: markup, scripts and the frontmatter. */
const SKIP = new Set(['frontmatter', 'html_comment', 'svelte_block', 'script', 'style']);

function countWords(node: NodeView): number {
	if (SKIP.has(node.type)) return 0;
	if (node.first_child === null) {
		return node.text_content.split(/\s+/).filter(Boolean).length;
	}
	let sum = 0;
	for (let child: NodeView | null = node.first_child; child; child = child.next)
		sum += countWords(child);
	return sum;
}

/** Minutes to read the document under `root`, at least 1. */
export function readingTime(root: NodeView): number {
	return Math.max(1, Math.round(countWords(root) / WORDS_PER_MINUTE));
}
