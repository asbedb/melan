import { describe, expect, it } from 'vitest';
import { bumpMelan, ignorePosts, usesPrettier } from '../src/site-files.ts';

describe('bumpMelan', () => {
	it('sets the range and keeps the formatting', () => {
		const pkg =
			'{\n\t"devDependencies": {\n\t\t"@asbedb/melan": "^0.2.3",\n\t\t"vite": "^8"\n\t}\n}\n';
		expect(bumpMelan(pkg)).toBe(pkg.replace('^0.2.3', '^1.0.0'));
	});

	it('leaves local Melans alone', () => {
		for (const spec of ['workspace:^', 'link:../melan', 'file:../melan']) {
			const pkg = `{"dependencies":{"@asbedb/melan":"${spec}"}}`;
			expect(bumpMelan(pkg)).toBe(pkg);
		}
	});
});

describe('usesPrettier', () => {
	it('finds Prettier in dependencies or config files', () => {
		expect(usesPrettier('{"devDependencies":{"prettier":"^3"}}', [])).toBe(true);
		expect(usesPrettier('{}', ['prettier.config.ts'])).toBe(true);
		expect(usesPrettier('{}', ['.prettierrc'])).toBe(true);
		expect(usesPrettier('{}', ['package.json', 'src'])).toBe(false);
	});
});

describe('ignorePosts', () => {
	it('adds the posts to an existing file', () => {
		const out = ignorePosts('build\n')!;
		expect(out.startsWith('build\n\n# Posts')).toBe(true);
		expect(out.trimEnd().endsWith('/src/**/*.md')).toBe(true);
	});

	it('creates the file without a leading blank line', () => {
		expect(ignorePosts('')!.startsWith('# Posts')).toBe(true);
	});

	it('keeps Windows line endings', () => {
		const out = ignorePosts('build\r\n')!;
		expect(out.replace(/\r\n/g, '')).not.toContain('\n');
	});

	it('adds a newline to a file without one', () => {
		expect(ignorePosts('build')!.startsWith('build\n')).toBe(true);
	});

	it('does nothing when posts are already ignored', () => {
		expect(ignorePosts('build\n*.md\n')).toBeUndefined();
		expect(ignorePosts('  /src/**/*.md  \n')).toBeUndefined();
	});
});
