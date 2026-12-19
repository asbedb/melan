// Compares what a post rendered to before and after the upgrade. A few differences are 1.x's own
// and don't change what a reader sees, so both sides are put in one form for those first:
//   - 1.x wraps maths in `<span class="math math-inline">` / `<div class="math math-display">`;
//   - 1.x drops the `task-list-item` / `contains-task-list` classes, which nothing styles;
//   - 1.x drops the space before a list nested in a list item;
//   - Melan 0.2.3 dropped the backslashes from KaTeX's copy of the TeX source;
//   - `layout: false` in frontmatter is `template: false` in 1.x.
import type { Rendered } from './render.ts';

const MATH_WRAPPER = /^<(span|div) class="math math-(?:inline|display)" translate="no">$/;
const TEX_ANNOTATION = '<annotation encoding="application/x-tex">';

/**
 * The form both renders are compared in: one tag or run of text per line, with 1.x's own
 * differences evened out. Normalised HTML can have text and a tag on one line, so it is split into
 * tokens first.
 */
export function canonical(html: string): string {
	const out: string[] = [];
	// Per tag name, whether each open element is a maths wrapper, so its end tag goes too.
	const open = new Map<string, boolean[]>();
	let inAnnotation = false;
	const tokens = html.split(/(<[^>]+>)|\n/).filter(Boolean);
	tokens.forEach((raw, i) => {
		const token = raw.replace(/ class="(?:task-list-item|contains-task-list)"/g, '');
		const start = /^<([a-zA-Z][\w:-]*)[\s>]/.exec(token)?.[1];
		const end = /^<\/([a-zA-Z][\w:-]*)>$/.exec(token)?.[1];
		if (start) {
			const wrapper = MATH_WRAPPER.test(token);
			if (!open.has(start)) open.set(start, []);
			open.get(start)!.push(wrapper);
			if (token === TEX_ANNOTATION) inAnnotation = true;
			if (wrapper) return;
		} else if (end) {
			if (end === 'annotation') inAnnotation = false;
			if (open.get(end)?.pop()) return;
		} else {
			// The TeX source KaTeX keeps for screen readers: 0.2.3 dropped its backslashes, which
			// 1.x keeps. The maths itself is compared.
			if (inAnnotation) return;
			// 1.x drops the space before a list nested in a list item.
			const text = /^<(?:ul|ol)>$/.test(tokens[i + 1] ?? '') ? token.trimEnd() : token;
			if (text.trim()) out.push(text);
			return;
		}
		out.push(token);
	});
	return out.join('\n');
}

/** Metadata as JSON, with `layout`/`template` taken out: 1.x renames the key. */
function canonicalMetadata(metadata: unknown): string {
	if (!metadata || typeof metadata !== 'object') return JSON.stringify(metadata, null, 2);
	const { layout: _layout, template: _template, ...rest } = metadata as Record<string, unknown>;
	return JSON.stringify(rest, null, 2);
}

export type Comparison =
	| { status: 'identical' }
	| { status: 'changed'; diff: string }
	| { status: 'error'; message: string };

export function compare(before: Rendered | undefined, after: Rendered | undefined): Comparison {
	if (!before || 'error' in before) {
		return {
			status: 'error',
			message: `It couldn't be rendered before the upgrade${before ? `: ${before.error}` : ''}.`
		};
	}
	if (!after || 'error' in after) {
		return {
			status: 'error',
			message: `It couldn't be rendered after the upgrade${after ? `: ${after.error}` : ''}.`
		};
	}
	const a = `${canonicalMetadata(before.metadata)}\n${canonical(before.html)}`;
	const b = `${canonicalMetadata(after.metadata)}\n${canonical(after.html)}`;
	return a === b ? { status: 'identical' } : { status: 'changed', diff: diff(a, b) };
}

/**
 * A unified-style diff of two texts, by line, with `context` lines around each change. Posts are
 * small, so a plain longest-common-subsequence table is fast enough.
 */
export function diff(a: string, b: string, context = 3): string {
	const x = a.split('\n');
	const y = b.split('\n');
	const lcs: number[][] = Array.from({ length: x.length + 1 }, () =>
		new Array(y.length + 1).fill(0)
	);
	for (let i = x.length - 1; i >= 0; i--) {
		for (let j = y.length - 1; j >= 0; j--) {
			lcs[i][j] = x[i] === y[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
		}
	}
	const ops: { kind: ' ' | '-' | '+'; line: string }[] = [];
	let i = 0;
	let j = 0;
	while (i < x.length || j < y.length) {
		if (i < x.length && j < y.length && x[i] === y[j]) {
			ops.push({ kind: ' ', line: x[i++] });
			j++;
		} else if (i < x.length && (j === y.length || lcs[i + 1][j] >= lcs[i][j + 1])) {
			ops.push({ kind: '-', line: x[i++] });
		} else {
			ops.push({ kind: '+', line: y[j++] });
		}
	}
	const near = ops.map((_, k) =>
		ops.slice(Math.max(0, k - context), k + context + 1).some((op) => op.kind !== ' ')
	);
	const out: string[] = [];
	ops.forEach((op, k) => {
		if (near[k]) out.push(`${op.kind} ${op.line}`);
		else if (near[k - 1]) out.push('…');
	});
	return out.join('\n');
}
