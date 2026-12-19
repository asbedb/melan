// The small edits to a site's other files: the Melan version in package.json, and keeping
// Prettier away from posts. Text edits, so the files keep their formatting.

/** The range of `@asbedb/melan` an upgraded site depends on. */
export const MELAN_RANGE = '^1.0.0';

/**
 * Sets `@asbedb/melan` to `range` wherever package.json depends on it. A workspace or link
 * dependency is left alone: it points at a local Melan, which is upgraded separately.
 */
export function bumpMelan(packageJson: string, range = MELAN_RANGE): string {
	return packageJson.replace(
		/("@asbedb\/melan"\s*:\s*")([^"]*)(")/g,
		(match, before: string, current: string, after: string) =>
			/^(workspace|link|file):/.test(current) ? match : before + range + after
	);
}

const PRETTIER_ENTRY = '/src/**/*.md';
const PRETTIER_BLOCK = `
# Posts are Penguin-Flavoured Markdown (mdsvex 1.x), which Prettier reads as CommonMark and would
# change: it rewrites *bold* as _italic_, for one.
${PRETTIER_ENTRY}
`;

/** Whether a site uses Prettier, from its dependencies or config files. */
export function usesPrettier(packageJson: string, files: string[]): boolean {
	return (
		/"prettier"\s*:/.test(packageJson) ||
		files.some((file) => /^(\.prettierrc|prettier\.config\.|\.prettierignore$)/.test(file))
	);
}

/**
 * Adds the posts to `.prettierignore` (given as text, empty if there's none). Prettier formats
 * `.md` as CommonMark, which would undo the upgrade the next time someone runs `format`. Returns
 * undefined when markdown under `src` is already ignored.
 */
export function ignorePosts(prettierIgnore: string): string | undefined {
	const lines = prettierIgnore.split(/\r?\n/).map((line) => line.trim());
	const covered = [
		'/src/**/*.md',
		'src/**/*.md',
		'*.md',
		'**/*.md',
		'/src/',
		'src/',
		'/src',
		'src'
	];
	if (lines.some((line) => covered.includes(line))) return undefined;
	const eol = prettierIgnore.includes('\r\n') ? '\r\n' : '\n';
	const body =
		prettierIgnore === '' || prettierIgnore.endsWith('\n') ? prettierIgnore : prettierIgnore + eol;
	return (
		body + (prettierIgnore === '' ? PRETTIER_BLOCK.trimStart() : PRETTIER_BLOCK).replace(/\n/g, eol)
	);
}
