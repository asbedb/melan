// Writes melan-upgrade-report.md: what changed, and what a person should look at.
import type { MigrationNote } from '@mdsvex/migrate';
import type { Comparison } from './compare.ts';

export interface PostResult {
	/** Path from the site's root, with forward slashes. */
	file: string;
	rewritten: boolean;
	notes: MigrationNote[];
	comparison: Comparison | undefined;
}

export interface FileChange {
	file: string;
	/** What happened, or what to do by hand. */
	summary: string;
	manual?: boolean;
	/** More on an optional change, listed apart from the summary. */
	details?: string;
}

export interface Report {
	check: boolean;
	from: string | undefined;
	to: string;
	posts: PostResult[];
	files: FileChange[];
}

const needsAttention = (post: PostResult) =>
	post.notes.length > 0 || (post.comparison && post.comparison.status !== 'identical');

/** Whether anything needs a person: a post that renders differently, a note, a manual edit. */
export function isClean(report: Report): boolean {
	return !report.posts.some(needsAttention) && !report.files.some((file) => file.manual);
}

function postSection(post: PostResult): string {
	const parts = [`### ${post.file}`, ''];
	const { comparison } = post;
	if (comparison?.status === 'changed') {
		parts.push(
			'Renders differently after the upgrade. Lines starting `-` were there before, `+` are there now:',
			'',
			'```diff',
			comparison.diff,
			'```',
			''
		);
	} else if (comparison?.status === 'error') {
		parts.push(
			`Couldn't be checked. ${comparison.message} Open it in \`pnpm dev\` to compare.`,
			''
		);
	}
	if (post.notes.length) {
		parts.push('To check by hand (line numbers are from before the upgrade):', '');
		for (const note of post.notes) parts.push(`- Line ${note.line}: ${note.message}`);
		parts.push('');
	}
	return parts.join('\n');
}

export function formatReport(report: Report): string {
	const identical = report.posts.filter((post) => !needsAttention(post));
	const attention = report.posts.filter(needsAttention);
	const changed = report.posts.filter((post) => post.comparison?.status === 'changed').length;
	const unchecked = report.posts.filter((post) => post.comparison?.status === 'error').length;
	const rewritten = report.posts.filter((post) => post.rewritten).length;

	const lines = [
		'# Melan upgrade report',
		'',
		report.check
			? `A check of upgrading \`@asbedb/melan\` ${report.from ?? ''} to ${report.to}. Nothing was changed.`
			: `\`@asbedb/melan\` ${report.from ?? ''} was upgraded to ${report.to}. Run \`pnpm install\`, then \`pnpm build\`, and commit when you're happy. \`git checkout .\` undoes the upgrade.`,
		'',
		'## Summary',
		'',
		`- ${report.posts.length} Markdown files: ${rewritten} ${report.check ? 'would be' : 'were'} rewritten into the new syntax.`,
		`- ${identical.length} render exactly as before.`,
		...(changed ? [`- ${changed} render differently: see below.`] : []),
		...(unchecked ? [`- ${unchecked} couldn't be checked: see below.`] : []),
		...report.files.map((file) => `- \`${file.file}\`: ${file.summary}`),
		''
	];

	const manual = report.files.filter((file) => file.manual);
	if (attention.length || manual.length) {
		lines.push('## Needs your attention', '');
		if (changed)
			lines.push(
				"Melan 0.2.3 and earlier had bugs that 1.0 fixes. They dropped backslashes from code blocks and maths, and missed a `caption:`, YouTube or CodePen line just before a callout's closing `:::`. A diff that only brings those back is the fix, and needs nothing from you.",
				''
			);
		for (const file of manual) lines.push(`### ${file.file}`, '', file.summary, '');
		for (const post of attention) lines.push(postSection(post));
	}

	const optional = report.files.filter((file) => file.details);
	if (optional.length) {
		lines.push('## Optional', '');
		for (const file of optional) lines.push(`### ${file.file}`, '', file.details!, '');
	}

	if (identical.length) {
		lines.push('## Render exactly as before', '');
		for (const post of identical)
			lines.push(`- ${post.file}${post.rewritten ? '' : ' (unchanged)'}`);
		lines.push('');
	}

	lines.push(
		'## Writing posts from now on',
		'',
		'Posts are now Penguin-Flavoured Markdown. The upgrade rewrote yours; new posts use the new syntax:',
		'',
		'- `*bold*` and `_italic_`, where `**bold**` was before.',
		'- `` $`x`$ `` for inline maths, and a ```` ```math ```` fence for a block.',
		'- `:::tip[A title]` for a callout with a title.',
		'- `<https://…>` on a line of its own for a CodePen or YouTube embed.',
		'',
		'See https://github.com/asbedb/melan/blob/main/docs/upgrading-to-1.md.',
		''
	);
	return lines.join('\n');
}
