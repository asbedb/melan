// Adds 1.0's reading progress bar and image zoom to a site's own post layout. Melan's built-in
// layout has them already; a site that copied the template's PostLayout.svelte gets them here. Text edits, so the
// file keeps its formatting, and only on the template's shape: anything else gets instructions.

export type LayoutResult =
	{ status: 'added'; code: string } | { status: 'present' } | { status: 'skipped'; reason: string };

/** What to add by hand, for a layout that isn't shaped like the template's. */
export const PROGRESS_EDIT = `To add the reading progress bar, import \`blogConfig\` and \`ReadingProgress\` from \`@asbedb/melan\`, then:

\`\`\`svelte
<script lang="ts">
	// ...
	let body = $state<HTMLElement>();
</script>

{#if blogConfig.progress && meta.progress !== false}
	<ReadingProgress target={body} />
{/if}

<!-- On the element around the post's content: -->
<div bind:this={body} class="blog-prose">
	{@render children?.()}
</div>
\`\`\``;

/** What to add by hand, for a layout that isn't shaped like the template's. */
export const ZOOM_EDIT = `To enlarge images when they're clicked, import \`imageZoom\` from \`@asbedb/melan\`, then attach it to the element around the post's content, after any \`captionEmbeds\`:

\`\`\`svelte
<div {@attach imageZoom} class="blog-prose">
	{@render children?.()}
</div>
\`\`\``;

const IMPORT = /import\s*\{([^}]*)\}\s*from\s*(['"])@asbedb\/melan\2/;

/** Adds `names` to the import list in `list` (what's between the braces), keeping its layout. */
function addImports(list: string, names: string[], eol: string): string {
	const entries = list
		.split(',')
		.map((entry) => entry.trim())
		.filter(Boolean);
	const missing = names.filter((name) => !entries.includes(name));
	if (!missing.length) return list;
	for (const name of missing) {
		// Before the first entry that sorts after it, as the template's list does, and before the
		// type imports at the end.
		let at = entries.findIndex(
			(entry) => !entry.startsWith('type ') && entry.toLowerCase() > name.toLowerCase()
		);
		if (at === -1) at = entries.findIndex((entry) => entry.startsWith('type '));
		entries.splice(at === -1 ? entries.length : at, 0, name);
	}
	const indent = /\n([ \t]+)\S/.exec(list)?.[1];
	if (indent === undefined) return ` ${entries.join(', ')} `;
	const closing = /\n([ \t]*)$/.exec(list)?.[1] ?? '';
	return `${eol}${entries.map((entry) => indent + entry).join(`,${eol}`)}${eol}${closing}`;
}

const count = (text: string, part: string) => text.split(part).length - 1;

/** Adds the reading progress bar to a post layout shaped like the 0.x template's. */
export function addReadingProgress(source: string): LayoutResult {
	if (/\bReadingProgress\b/.test(source)) return { status: 'present' };
	const eol = source.includes('\r\n') ? '\r\n' : '\n';
	const skip = (reason: string): LayoutResult => ({ status: 'skipped', reason });

	const script = /<script\b(?![^>]*\bmodule\b)(?![^>]*context\s*=\s*["']module["'])[^>]*>/.exec(
		source
	);
	if (!script || !/\blang\s*=\s*["']ts["']/.test(script[0])) {
		return skip("The layout isn't a TypeScript Svelte 5 component like the template's.");
	}
	const close = source.indexOf('</script>', script.index);
	const instance = source.slice(script.index, close);
	if (!/\.\.\.meta\b[^}]*\}\s*(?::[^=]*)?=\s*\$props\(\)/.test(instance)) {
		return skip("The layout doesn't collect the frontmatter as `...meta` from `$props()`.");
	}
	const imports = IMPORT.exec(instance);
	if (!imports) return skip("The layout doesn't import from `@asbedb/melan`.");
	if (count(source, '<article') !== 1) {
		return skip("The layout doesn't have exactly one `<article>` to put the bar before.");
	}
	if (count(source, 'class="blog-prose') !== 1) {
		return skip('The layout doesn\'t have exactly one `class="blog-prose"` element to measure.');
	}

	let code = source;
	// The body element, which the bar measures: before its class, on its own line if that's how
	// the attributes are laid out.
	code = code.replace(/(\r?\n([ \t]*))?class="blog-prose/, (match, line, indent) =>
		line
			? `${eol}${indent}bind:this={body}${eol}${indent}class="blog-prose`
			: `bind:this={body} ${match}`
	);
	code = code.replace(
		'<article',
		`{#if blogConfig.progress && meta.progress !== false}${eol}\t<ReadingProgress target={body} />${eol}{/if}${eol}${eol}<article`
	);
	// The state, at the end of the instance script, and the imports.
	const end = code.indexOf('</script>', script.index);
	let before = code.slice(0, end).replace(/[ \t]*$/, '');
	if (!before.endsWith('\n')) before += eol;
	const indent = /\n([ \t]+)\S/.exec(instance)?.[1] ?? '\t';
	code =
		before +
		`${indent}// The post body, which the reading progress bar measures.${eol}` +
		`${indent}let body = $state<HTMLElement>();${eol}` +
		code.slice(end);
	code = code.replace(IMPORT, (match, list: string) =>
		match.replace(list, addImports(list, ['blogConfig', 'ReadingProgress'], eol))
	);
	return { status: 'added', code };
}

/** Adds image zoom to a post layout shaped like the 0.x template's, after its imageSkeletons. */
export function addImageZoom(source: string): LayoutResult {
	if (/\bimageZoom\b/.test(source)) return { status: 'present' };
	const eol = source.includes('\r\n') ? '\r\n' : '\n';
	const skip = (reason: string): LayoutResult => ({ status: 'skipped', reason });

	if (!IMPORT.test(source)) return skip("The layout doesn't import from `@asbedb/melan`.");
	const attach = /(\r?\n[ \t]*)?\{@attach imageSkeletons\}/g;
	const found = [...source.matchAll(attach)];
	if (found.length !== 1) {
		return skip("The layout doesn't have exactly one `{@attach imageSkeletons}` to put it after.");
	}

	// Its own line if that's how the attributes are laid out.
	let code = source.replace(attach, (match, line?: string) =>
		line
			? `${match}${line.replace(/^\r?\n/, eol)}{@attach imageZoom}`
			: `${match} {@attach imageZoom}`
	);
	code = code.replace(IMPORT, (match, list: string) =>
		match.replace(list, addImports(list, ['imageZoom'], eol))
	);
	return { status: 'added', code };
}
