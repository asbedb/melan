// Renders a compiled `.md` module to a stable text snapshot: its `metadata` export, then the
// server-rendered HTML with Svelte's comment markers removed and one tag per line, so a diff
// points at the element that changed. Engine-agnostic: the 0.12 and 1.x pipelines both produce
// a Svelte component plus a `metadata` export, so the same snapshots check the port.
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import { normalise } from '../../melan-upgrade/src/normalise.ts';

export { normalise };

export interface MarkdownModule {
	default: Component;
	metadata?: Record<string, unknown>;
}

export function snapshot(mod: MarkdownModule): string {
	const { body, head } = render(mod.default);
	const metadata = JSON.stringify(mod.metadata ?? null, null, 2);
	return [
		'<!-- metadata',
		metadata,
		'-->',
		head ? `<!-- head -->\n${normalise(head)}` : '',
		normalise(body),
		''
	]
		.filter((part) => part !== '')
		.join('\n');
}

/** `../../../template/src/routes/blog/article-1/+page.md` → `article-1`; fixtures keep their file name. */
export function nameOf(file: string): string {
	const parts = file.split('/');
	const base = parts.at(-1)!.replace(/\.md$/, '');
	return base === '+page' ? parts.at(-2)! : base;
}
