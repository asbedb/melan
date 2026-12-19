import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { addImageZoom, addReadingProgress } from '../src/post-layout.ts';

const here = import.meta.dirname;
const lf = (text: string) => text.replace(/\r\n/g, '\n');
const legacy = lf(fs.readFileSync(path.join(here, 'fixtures/PostLayout.legacy.svelte'), 'utf8'));
// The 1.0 template's layout without the melan-* hook classes, which the upgrade doesn't add.
const current = lf(
	fs.readFileSync(
		path.resolve(here, '../../../template/src/lib/components/PostLayout.svelte'),
		'utf8'
	)
).replace(/ melan-[\w-]+|melan-[\w-]+ /g, '');

/** Both 1.0 additions, in the order the upgrade makes them. */
const upgradeLayout = (source: string) => {
	const progress = addReadingProgress(source);
	if (progress.status !== 'added') return progress;
	return addImageZoom(progress.code);
};

describe('addReadingProgress', () => {
	it('gives the 0.x template layout the 1.0 template, with addImageZoom', () => {
		const result = upgradeLayout(legacy);
		expect(result.status).toBe('added');
		expect(result.status === 'added' && result.code).toBe(current);
	});

	it('leaves a layout that has it alone', () => {
		expect(addReadingProgress(current)).toEqual({ status: 'present' });
	});

	it('keeps CRLF line endings', () => {
		const result = upgradeLayout(legacy.replace(/\n/g, '\r\n'));
		expect(result.status === 'added' && result.code).toBe(current.replace(/\n/g, '\r\n'));
	});

	it('handles a one-line import and attributes', () => {
		const source = [
			'<script lang="ts">',
			"\timport { PostHeader, type PostFrontmatter } from '@asbedb/melan';",
			'\tlet { children, ...meta }: PostFrontmatter = $props();',
			'</script>',
			'',
			'<article><div class="blog-prose">{@render children?.()}</div></article>',
			''
		].join('\n');
		const result = addReadingProgress(source);
		expect(result.status === 'added' && result.code).toBe(
			[
				'<script lang="ts">',
				"\timport { blogConfig, PostHeader, ReadingProgress, type PostFrontmatter } from '@asbedb/melan';",
				'\tlet { children, ...meta }: PostFrontmatter = $props();',
				'\t// The post body, which the reading progress bar measures.',
				'\tlet body = $state<HTMLElement>();',
				'</script>',
				'',
				'{#if blogConfig.progress && meta.progress !== false}',
				'\t<ReadingProgress target={body} />',
				'{/if}',
				'',
				'<article><div bind:this={body} class="blog-prose">{@render children?.()}</div></article>',
				''
			].join('\n')
		);
	});

	it("skips layouts that aren't shaped like the template's", () => {
		const svelte4 = '<script>\n\texport let title;\n</script>\n\n<h1>{title}</h1>\n<slot />\n';
		expect(addReadingProgress(svelte4).status).toBe('skipped');
		const noBody = legacy.replace('class="blog-prose', 'class="prose');
		expect(addReadingProgress(noBody).status).toBe('skipped');
		const named = legacy.replace('...meta', '...frontmatter');
		expect(addReadingProgress(named).status).toBe('skipped');
	});
});

describe('addImageZoom', () => {
	it('leaves a layout that has it alone', () => {
		expect(addImageZoom(current)).toEqual({ status: 'present' });
	});

	it('adds it after imageSkeletons on the same line', () => {
		const source = [
			'<script lang="ts">',
			"\timport { imageSkeletons } from '@asbedb/melan';",
			'\tlet { ...meta } = $props();',
			'</script>',
			'',
			'<div {@attach imageSkeletons} class="blog-prose"></div>',
			''
		].join('\n');
		const result = addImageZoom(source);
		expect(result.status === 'added' && result.code).toBe(
			[
				'<script lang="ts">',
				"\timport { blogConfig, imageSkeletons, imageZoom } from '@asbedb/melan';",
				'\tlet { ...meta } = $props();',
				'</script>',
				'',
				'<div {@attach imageSkeletons} {@attach blogConfig.zoom && meta.zoom !== false && imageZoom} class="blog-prose"></div>',
				''
			].join('\n')
		);
	});

	it('skips a layout without imageSkeletons or a melan import', () => {
		expect(addImageZoom(legacy.replace('{@attach imageSkeletons}', '')).status).toBe('skipped');
		expect(addImageZoom('<div {@attach imageSkeletons}></div>\n').status).toBe('skipped');
		expect(addImageZoom(legacy.replace('...meta', '...rest')).status).toBe('skipped');
	});
});
