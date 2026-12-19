import { basename, dirname, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { migratePost } from '../src/migrate-post.ts';

const fixtures = import.meta.glob('./fixtures/legacy/**/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;

describe('the legacy corpus', () => {
	for (const [file, source] of Object.entries(fixtures)) {
		const name = relative('./fixtures/legacy', file);
		it(name, async () => {
			const { code, notes } = migratePost(source);
			expect(notes).toEqual([]);
			await expect(code).toMatchFileSnapshot(`__snapshots__/${dirname(name)}/${basename(name)}`);
		});
	}
});

// The migrator separates blocks with blank lines, which renders the same, so tests ignore them.
const md = (s: string) =>
	migratePost(s)
		.code.trim()
		.replace(/\n{2,}/g, '\n');

describe('callouts', () => {
	it('moves a title into a label, escaping brackets and backslashes', () => {
		expect(md(':::tip A [weird] \\ title\nBody\n:::')).toBe(
			':::tip[A \\[weird\\] \\\\ title]\nBody\n:::'
		);
	});

	it('keeps a type with no title as it is', () => {
		expect(md(':::Note\nBody\n:::')).toBe(':::Note\nBody\n:::');
	});

	it('pairs an opening line with the first close, without nesting', () => {
		expect(md(':::note\n:::tip\ninner\n:::\nafter\n:::')).toBe(
			':::note\n\\:::tip\ninner\n:::\nafter\n\\:::'
		);
	});

	it('leaves the lines of an unknown or unclosed callout as escaped text', () => {
		expect(md(':::aside\nx\n:::')).toBe('\\:::aside\nx\n\\:::');
		expect(md(':::note\nnever closed')).toBe('\\:::note\nnever closed');
	});

	it('closes a callout after a list item, not inside it', () => {
		expect(md(':::caution\n- three\n- four\n:::')).toBe(':::caution\n- three\n- four\n:::');
		expect(md(':::caution\n1. one\n   :::')).toMatch(/^:::$/m);
	});

	it('works inside blockquotes, matching the depth', () => {
		expect(md('> :::note\n> Quoted\n> :::')).toBe('> :::note\n> Quoted\n> :::');
		expect(md('> > :::tip Deep\n> > Body\n> > :::')).toBe('> > :::tip[Deep]\n> > Body\n> > :::');
	});

	it('ignores callout lines inside fenced code', () => {
		const src = '```md\n:::note\nExample\n:::\n```';
		expect(md(src)).toBe(src);
	});

	it('handles a code fence inside a callout', () => {
		const src = ':::tip\n```ts\nconst a = 1;\n```\n:::';
		expect(md(src)).toBe(src);
	});
});

describe('indented text (a paragraph in 0.12, which had indented code turned off)', () => {
	it('takes the indent away instead of making a code block', () => {
		expect(md('Before.\n\n    Indented.\n    Still.\n\nAfter.')).toBe(
			'Before.\nIndented.\nStill.\nAfter.'
		);
	});

	it('keeps it inside its list item', () => {
		expect(md('- Item\n\n      Indented.')).toBe('- Item\n  Indented.');
	});

	it('leaves indented frontmatter alone', () => {
		const { code } = migratePost('---\na:\n\n    - b\n---\n\nText.\n');
		expect(code).toContain('a:\n\n    - b');
	});
});

describe('footnotes (text in 0.12, which had none)', () => {
	it('escapes them so they stay text', () => {
		expect(md('A note[^1].\n\n[^1]: The note.')).toBe('A note\\[^1].\n\\[^1]: The note.');
	});

	it('leaves code alone', () => {
		expect(md('Code `[^1]` here.\n\n```\n[^1]\n```')).toBe('Code `[^1]` here.\n```\n[^1]\n```');
	});
});

describe('line endings', () => {
	it('keeps CRLF files as CRLF', () => {
		const { code } = migratePost('---\r\ntitle: A\r\n---\r\n\r\n:::note Hi\r\nBody\r\n:::\r\n');
		expect(code).toContain(':::note[Hi]\r\nBody\r\n:::');
		expect(code.replace(/\r\n/g, '')).not.toContain('\n');
	});
});

it('finds the fixtures', () => {
	expect(Object.keys(fixtures).length).toBeGreaterThan(20);
});
