// The same fixtures built for a site served under a base path (`paths.base: '/melan'`):
// image paths in posts and in the cover/ogimage frontmatter must start with the base.
import { describe, expect, test } from 'vitest';
import { snapshot, type MarkdownModule } from './render.ts';

const modules: Record<string, MarkdownModule> = import.meta.glob(
	[
		'./fixtures/syntax/images.md',
		'./fixtures/syntax/captions.md',
		'./fixtures/syntax/frontmatter.md'
	],
	{ eager: true }
);

describe('base path', () => {
	for (const [file, mod] of Object.entries(modules)) {
		const name = file.split('/').at(-1)!.replace(/\.md$/, '');
		test(name, async () => {
			const html = snapshot(mod);
			for (const [, src] of html.matchAll(/src="([^"]+)"/g)) {
				if (src.startsWith('/')) expect(src).toMatch(/^\/melan\//);
			}
			await expect(html).toMatchFileSnapshot(`__snapshots__/base/${name}.html`);
		});
	}

	test('cover frontmatter gets the base', () => {
		const mod = modules['./fixtures/syntax/images.md'];
		expect(mod.metadata?.cover).toBe('/melan/img/covers/placeholder-cover-1.jpg');
	});
});
