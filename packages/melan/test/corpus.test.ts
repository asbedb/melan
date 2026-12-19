// Syntax corpus: every way an author can write a post, rendered through the blog pipeline and
// snapshotted. The mdsvex 1.x port must leave every snapshot unchanged (see vitest.config.ts).
import { describe, expect, test } from 'vitest';
import { nameOf, snapshot, type MarkdownModule } from './render.ts';

const groups: Record<string, Record<string, MarkdownModule>> = {
	posts: import.meta.glob('../../../template/src/routes/blog/*/+page.md', { eager: true }),
	examples: import.meta.glob('../../../template/src/routes/about/examples/*.md', { eager: true }),
	syntax: import.meta.glob('./fixtures/syntax/*.md', { eager: true })
};

for (const [group, modules] of Object.entries(groups)) {
	describe(group, () => {
		test('finds files', () => {
			expect(Object.keys(modules).length).toBeGreaterThan(0);
		});

		for (const [file, mod] of Object.entries(modules)) {
			const name = nameOf(file);
			test(name, async () => {
				await expect(snapshot(mod)).toMatchFileSnapshot(`__snapshots__/${group}/${name}.html`);
			});
		}
	});
}
