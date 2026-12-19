import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { addReadingProgress } from '../src/post-layout.ts';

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

describe('addReadingProgress', () => {
	it('gives the 0.x template layout the 1.0 template', () => {
		const result = addReadingProgress(legacy);
		expect(result.status).toBe('added');
		expect(result.status === 'added' && result.code).toBe(current);
	});

	it('leaves a layout that has it alone', () => {
		expect(addReadingProgress(current)).toEqual({ status: 'present' });
	});

	it('keeps CRLF line endings', () => {
		const result = addReadingProgress(legacy.replace(/\n/g, '\r\n'));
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
