// The whole upgrade, on throwaway sites built in test/.sites: the 0.2 template with every legacy
// fixture as a post must come out identical, and a customised site must list what needs a person.
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { loadMelanConfig, type Pipeline } from '../src/render.ts';
import { readSite } from '../src/site.ts';
import { REPORT_FILE, upgrade } from '../src/upgrade.ts';

type MelanVite = {
	melan: (config: unknown, options: { layout: string }) => never[];
	melanPreprocess: (config: unknown, options: { layout: string }) => unknown;
};

const here = import.meta.dirname;
const template = path.resolve(here, '../../../template');
const sites = path.join(here, '.sites');

const PACKAGE_JSON = `{
	"name": "site",
	"private": true,
	"type": "module",
	"devDependencies": {
		"@asbedb/melan": "^0.2.3",
		"prettier": "^3.0.0"
	}
}
`;

/** A site in test/.sites/<name>: package.json, melan.config.ts, static/ and the given files. */
function makeSite(name: string, files: Record<string, string>): string {
	const root = path.join(sites, name);
	fs.rmSync(root, { recursive: true, force: true });
	fs.mkdirSync(root, { recursive: true });
	fs.cpSync(path.join(template, 'static'), path.join(root, 'static'), { recursive: true });
	fs.copyFileSync(path.join(template, 'melan.config.ts'), path.join(root, 'melan.config.ts'));
	fs.writeFileSync(path.join(root, 'package.json'), PACKAGE_JSON);
	for (const [file, from] of Object.entries(files)) {
		fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
		fs.copyFileSync(from, path.join(root, file));
	}
	return root;
}

/** Every file under `dir`, relative to it. */
const filesIn = (dir: string): string[] =>
	(fs.readdirSync(dir, { recursive: true }) as string[]).filter((file) =>
		fs.statSync(path.join(dir, file)).isFile()
	);

async function pipelines(root: string): Promise<{ before: Pipeline; after: Pipeline }> {
	const config = await loadMelanConfig(root, path.join(root, 'melan.config.ts'));
	const legacy = (await import('melan-legacy/vite')) as unknown as MelanVite;
	const current = (await import('@asbedb/melan/vite')) as unknown as MelanVite;
	return {
		before: {
			plugins: () => [],
			preprocess: (layout) => legacy.melanPreprocess(config, { layout })
		},
		after: { plugins: (layout) => current.melan(config, { layout }) }
	};
}

afterAll(() => fs.rmSync(sites, { recursive: true, force: true }));

describe('upgrade', () => {
	it(
		'upgrades the 0.2 template and its posts with nothing left to do',
		{ timeout: 300_000 },
		async () => {
			const legacy = path.join(here, 'fixtures/legacy');
			const files: Record<string, string> = {
				'vite.config.ts': path.join(here, 'fixtures/vite.config.legacy.ts'),
				'.prettierignore': path.join(here, 'fixtures/prettierignore.legacy'),
				'src/lib/components/PostLayout.svelte': path.join(
					here,
					'fixtures/PostLayout.legacy.svelte'
				),
				'src/routes/Badge.svelte': path.resolve(here, '../../melan/test/fixtures/Badge.svelte')
			};
			for (const file of filesIn(legacy)) files[`src/routes/${file}`] = path.join(legacy, file);
			const root = makeSite('template', files);
			const { report, clean } = await upgrade(readSite(root), await pipelines(root));

			// Released 0.2.3 dropped backslashes in code and maths and lost a caption that closed a
			// callout; 1.x renders those right, so they are the only differences.
			const notIdentical = report.posts
				.filter((post) => post.comparison?.status !== 'identical')
				.map((post) => `${post.file}: ${post.comparison?.status}`);
			expect(notIdentical).toEqual([
				'src/routes/syntax/callout-caption-close.md: changed',
				'src/routes/syntax/code.md: changed',
				'src/routes/syntax/math.md: changed'
			]);
			expect(report.posts.length).toBe(filesIn(legacy).length);
			expect(report.files.filter((file) => file.manual)).toEqual([]);

			const read = (file: string) =>
				fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
			const templateFile = (file: string) =>
				fs.readFileSync(path.join(template, file), 'utf8').replace(/\r\n/g, '\n');
			expect(read('vite.config.ts')).toBe(templateFile('vite.config.ts'));
			expect(read('.prettierignore')).toBe(templateFile('.prettierignore'));
			expect(read('package.json')).toContain('"@asbedb/melan": "^1.0.0"');
			// The layout gains the reading progress bar and image zoom, though not the melan-* hook classes.
			expect(read('src/lib/components/PostLayout.svelte')).toBe(
				templateFile('src/lib/components/PostLayout.svelte').replace(
					/ melan-[\w-]+|melan-[\w-]+ /g,
					''
				)
			);
			for (const file of filesIn(legacy)) {
				const expected = fs.readFileSync(path.join(here, '__snapshots__', file), 'utf8');
				expect(read(`src/routes/${file}`), file).toBe(expected.replace(/\r\n/g, '\n'));
			}
			expect(fs.existsSync(path.join(root, REPORT_FILE))).toBe(true);
		}
	);

	it(
		'lists what a customised site needs done by hand, and writes nothing in --check',
		{ timeout: 300_000 },
		async () => {
			const custom = path.join(here, 'fixtures/customised');
			const root = makeSite('customised', {
				'vite.config.ts': path.join(custom, 'vite.config.ts'),
				'src/lib/Post.svelte': path.join(custom, 'Post.svelte'),
				'src/routes/blog/broken/+page.md': path.join(custom, 'broken.md'),
				'src/routes/blog/callouts/+page.md': path.join(here, 'fixtures/legacy/syntax/callouts.md')
			});
			const before = new Map(
				filesIn(root).map((file) => [file, fs.readFileSync(path.join(root, file), 'utf8')])
			);

			const { report, clean, text } = await upgrade(readSite(root), {
				check: true,
				...(await pipelines(root))
			});

			expect(clean).toBe(false);
			const status = Object.fromEntries(
				report.posts.map((post) => [post.file, post.comparison?.status])
			);
			expect(status).toEqual({
				'src/routes/blog/broken/+page.md': 'error',
				'src/routes/blog/callouts/+page.md': 'identical'
			});
			expect(report.posts.find((post) => post.file.includes('callouts'))?.rewritten).toBe(true);
			const manual = report.files.filter((file) => file.manual).map((file) => file.file);
			expect(manual).toEqual(['vite.config.ts', 'src/lib/Post.svelte']);
			expect(text).toContain("melanPreprocess() isn't in a preprocess array.");
			expect(text).toContain(
				'`src/lib/Post.svelte`: reading progress bar not added: see Optional below.'
			);
			expect(text).toContain('`src/lib/Post.svelte`: image zoom not added: see Optional below.');

			// Only the report was written.
			for (const [file, content] of before) {
				expect(fs.readFileSync(path.join(root, file), 'utf8'), file).toBe(content);
			}
			expect(filesIn(root).sort()).toEqual([...before.keys(), REPORT_FILE].sort());
		}
	);
});
