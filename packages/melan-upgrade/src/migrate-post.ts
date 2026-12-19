// Rewrites one post written for Melan 0.x (mdsvex 0.12: CommonMark, remark-math, smartypants)
// into the syntax of Melan 1.x (mdsvex 1.x: Penguin-Flavoured Markdown), so it renders the same.
// The Markdown itself goes through @mdsvex/migrate; Melan's own syntax is handled here, because
// the migrator doesn't know it and would escape it.
import { migrate_document, type MigrationNote } from '@mdsvex/migrate';
import { fromMarkdown } from 'mdast-util-from-markdown';

/** Callout types Melan 0.x turned into boxes. Any other `:::name` line was plain text. */
const CALLOUT_TYPES = new Set(['note', 'tip', 'important', 'warning', 'caution']);

/** `:::note` or `:::note Custom title`, after any blockquote markers. */
const OPEN = /^((?:[ \t]*>)*)[ \t]*:::(\w+)(?:[ \t]+(.*?))?[ \t]*$/;
/** `:::` on its own, after any blockquote markers. */
const CLOSE = /^((?:[ \t]*>)*)[ \t]*:::[ \t]*$/;
/** Opening or closing line of a fenced code block, whose lines are never callout markers. */
const FENCE = /^(?:[ \t]*>)*[ \t]{0,3}(`{3,}|~{3,})/;

/** Stands in for a callout line while the migrator runs; letters only, so nothing escapes it. */
const token = (i: number) => `MELANCALLOUTLINE${i}X`;
const TOKEN = /^([ \t>]*?)[ \t]*MELANCALLOUTLINE(\d+)X[ \t]*$/gm;

export interface MigratedPost {
	/** The post in Melan 1.x syntax. */
	code: string;
	/** What a person should check, from @mdsvex/migrate. */
	notes: MigrationNote[];
}

/** A label is Markdown in 1.x, so a bracket or backslash in a 0.x title would end or escape it. */
const escapeLabel = (title: string) => title.replace(/[\\[\]]/g, '\\$&');

/**
 * Finds the callouts Melan 0.x would have rendered: a known type opening, then the first `:::`
 * after it inside the same blockquote. Callouts didn't nest, and one that is never closed, or of
 * an unknown type, stayed as text, so those lines are left for the migrator to escape.
 */
function findCallouts(lines: string[]): Map<number, string> {
	const marked = new Map<number, string>();
	const open = new Map<string, number>();
	let fence: string | undefined;

	lines.forEach((line, i) => {
		const fenceMatch = FENCE.exec(line);
		if (fenceMatch) {
			const marker = fenceMatch[1];
			if (!fence) fence = marker;
			else if (marker[0] === fence[0] && marker.length >= fence.length) fence = undefined;
			return;
		}
		if (fence) return;

		const close = CLOSE.exec(line);
		if (close) {
			const depth = close[1].replace(/\s/g, '');
			const at = open.get(depth);
			if (at === undefined) return;
			open.delete(depth);
			const [, prefix, type, title] = OPEN.exec(lines[at])!;
			const label = title?.trim() ? `[${escapeLabel(title.trim())}]` : '';
			marked.set(at, `${prefix}:::${type}${label}`);
			marked.set(i, `${close[1]}:::`);
			return;
		}

		const opening = OPEN.exec(line);
		if (opening && CALLOUT_TYPES.has(opening[2].toLowerCase())) {
			const depth = opening[1].replace(/\s/g, '');
			if (!open.has(depth)) open.set(depth, i);
		}
	});
	return marked;
}

/** Walks an mdast tree, depth first. */
function visit(node: { type: string; children?: unknown[] }, fn: (node: any) => void) {
	fn(node);
	for (const child of node.children ?? []) visit(child as typeof node, fn);
}

/**
 * mdsvex 0.12 turned indented code blocks off, so text indented by four spaces rendered as an
 * ordinary paragraph. The migrator (and 1.x) read it as code, so the indent is taken away here:
 * up to four columns of whitespace where the block starts, on every line of it.
 */
function dedentIndentedCode(lines: string[]): void {
	// The frontmatter is YAML, not Markdown: blank it out so its indented lines are left alone.
	const markdown = [...lines];
	if (/^\uFEFF?---[ \t]*$/.test(markdown[0] ?? '')) {
		const close = markdown.findIndex((line, i) => i > 0 && /^(---|\.\.\.)[ \t]*$/.test(line));
		for (let i = 0; i <= close; i++) markdown[i] = '';
	}
	const tree = fromMarkdown(markdown.join('\n'));
	visit(tree, (node) => {
		if (node.type !== 'code' || !node.position) return;
		const { start, end } = node.position;
		const column = start.column - 1;
		// Fenced code starts with its fence; only the indented kind starts with whitespace.
		if (!/^[ \t]/.test(lines[start.line - 1].slice(column))) return;
		for (let n = start.line - 1; n < end.line; n++) {
			const line = lines[n];
			let cut = column;
			for (let width = 0; width < 4 && /[ \t]/.test(line[cut] ?? ''); cut++) {
				width = line[cut] === '\t' ? 4 : width + 1;
			}
			lines[n] = line.slice(0, column) + line.slice(cut);
		}
	});
}

/**
 * Melan 0.x had no footnotes, so `[^1]` showed as written; 1.x makes it a footnote. Escaping the
 * bracket keeps the text, outside code. An author who wants the footnote takes the `\\` away.
 */
function escapeFootnotes(code: string): string {
	let fence: string | undefined;
	return code
		.split('\n')
		.map((line) => {
			const fenceMatch = FENCE.exec(line);
			if (fenceMatch) {
				const marker = fenceMatch[1];
				if (!fence) fence = marker;
				else if (marker[0] === fence[0] && marker.length >= fence.length) fence = undefined;
				return line;
			}
			if (fence) return line;
			// Odd pieces are code spans, split on runs of backticks.
			return line
				.split(/(`+[^`]*`+)/)
				.map((piece, i) => (i % 2 ? piece : piece.replace(/(?<!\\)\[\^/g, '\\[^')))
				.join('');
		})
		.join('\n');
}

/** Rewrites a Melan 0.x post into Melan 1.x syntax. */
export function migratePost(source: string): MigratedPost {
	const crlf = source.includes('\r\n');
	const lines = source.replace(/\r\n/g, '\n').split('\n');
	dedentIndentedCode(lines);

	const marked = findCallouts(lines);
	const restored: string[] = [];
	for (const [i, line] of marked) {
		restored.push(line);
		lines[i] =
			`${OPEN.exec(lines[i])?.[1] ?? CLOSE.exec(lines[i])![1]}${token(restored.length - 1)}`;
	}

	const result = migrate_document(lines.join('\n'), { smartypants: true, math: true });
	// The migrator can indent a closing line it read as the lazy end of a list item, which in
	// 1.x would put it inside the item; the blockquote markers in front are all that stay.
	let code = (result.code ?? '').replace(TOKEN, (_m, prefix: string, i: string) => {
		const quote = prefix.replace(/[^>]/g, '');
		const line = restored[Number(i)].replace(/^[ \t>]*/, '');
		return quote ? `${quote.split('').join(' ')} ${line}` : line;
	});
	code = escapeFootnotes(code);
	if (crlf) code = code.replace(/\n/g, '\r\n');
	return { code, notes: result.notes };
}
