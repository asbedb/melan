// The `melan-*` classes on components are public API: sites aim their CSS at them. This keeps the
// components, the list in docs/customising.md and the template's commented-out examples in step.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

const repo = path.resolve(import.meta.dirname, '../../..');
const read = (file: string) => fs.readFileSync(path.join(repo, file), 'utf8');

const HOOK = /\bmelan-[a-z]+(?:-[a-z]+)*/g;
const hooksIn = (text: string) => new Set(text.match(HOOK));

const components = fs
	.readdirSync(path.join(repo, 'packages/melan/src/lib/components'), { recursive: true })
	.map(String)
	.filter((file) => file.endsWith('.svelte') && !file.startsWith(`ui${path.sep}`))
	.map((file) => read(path.join('packages/melan/src/lib/components', file)));
const templateFiles = ['src/lib/components/Hero.svelte', 'src/lib/components/PostLayout.svelte'];

const inMarkup = hooksIn(
	[...components, ...templateFiles.map((file) => read(path.join('template', file)))].join('\n')
);
const docs = read('docs/customising.md');
const tableStart = docs.indexOf('| Component ');
const documented = hooksIn(docs.slice(tableStart, docs.indexOf('\n\n', tableStart)));
const examples = new Set(
	read('template/src/routes/components.css').match(/(?<=\.)melan-[a-z]+(?:-[a-z]+)*/g)
);

describe('component hook classes', () => {
	test('every hook on a component is documented', () => {
		expect([...inMarkup].filter((hook) => !documented.has(hook))).toEqual([]);
	});

	test('every documented hook is on a component', () => {
		expect([...documented].filter((hook) => !inMarkup.has(hook))).toEqual([]);
	});

	test('the CSS template only uses real hooks', () => {
		expect(examples.size).toBeGreaterThan(0);
		expect([...examples].filter((hook) => !inMarkup.has(hook))).toEqual([]);
	});
});
