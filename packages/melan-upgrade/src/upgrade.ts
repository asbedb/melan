// The upgrade itself, apart from the command line: rewrite every post and the config, check each
// post renders as it did, and say what changed. Exported for tests, which pass their own pipelines.
import fs from 'node:fs';
import path from 'node:path';
import { check_template } from '@mdsvex/migrate';
import { compare } from './compare.ts';
import { migratePost } from './migrate-post.ts';
import { addReadingProgress, PROGRESS_EDIT } from './post-layout.ts';
import { renderAll, type Pipeline } from './render.ts';
import { formatReport, isClean, type FileChange, type PostResult, type Report } from './report.ts';
import { bumpMelan, ignorePosts, MELAN_RANGE, usesPrettier } from './site-files.ts';
import type { Site } from './site.ts';
import { MANUAL_EDIT, migrateViteConfig } from './vite-config.ts';

export interface UpgradeOptions {
	/** Write nothing but the report. */
	check?: boolean;
	/** The pipelines to render with, before and after; without them nothing is rendered. */
	before?: Pipeline;
	after?: Pipeline;
}

export interface UpgradeResult {
	report: Report;
	text: string;
	clean: boolean;
}

const REPORT_FILE = 'melan-upgrade-report.md';

const relative = (site: Site, file: string) =>
	path.relative(site.root, file).split(path.sep).join('/');

const read = (file: string) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');

/** The layout file a 0.x vite config names, when it's a plain string. */
function layoutOf(viteConfig: string): string | undefined {
	return /\blayout\s*:\s*(['"])([^'"]+)\1/.exec(viteConfig)?.[2];
}

export async function upgrade(site: Site, options: UpgradeOptions = {}): Promise<UpgradeResult> {
	const writes = new Map<string, string>();
	const files: FileChange[] = [];

	// Posts.
	const migrated = new Map<string, string>();
	const posts: PostResult[] = site.markdown.map((file) => {
		const source = read(file);
		const { code, notes } = migratePost(source);
		if (code !== source) {
			migrated.set(path.resolve(file), code);
			writes.set(file, code);
		}
		return { file: relative(site, file), rewritten: code !== source, notes, comparison: undefined };
	});

	// Render both ways and compare.
	if (options.before && options.after) {
		const absolute = site.markdown.map((file) => path.resolve(file));
		const before = await renderAll(site.root, absolute, options.before);
		const after = await renderAll(site.root, absolute, options.after, migrated);
		absolute.forEach((file, i) => {
			posts[i].comparison = compare(before.get(file), after.get(file));
		});
	}

	// vite.config.ts, and the layout it names.
	if (site.viteConfig) {
		const name = relative(site, site.viteConfig);
		const source = read(site.viteConfig);
		const result = migrateViteConfig(source);
		if (result.status === 'rewritten') {
			writes.set(site.viteConfig, result.code);
			files.push({ file: name, summary: 'melanPreprocess removed; its options moved to melan().' });
		} else if (result.status === 'manual') {
			files.push({ file: name, summary: `${result.reason}\n\n${MANUAL_EDIT}`, manual: true });
		}

		const layout = layoutOf(source);
		const layoutFile = layout && path.resolve(site.root, layout);
		if (layoutFile && fs.existsSync(layoutFile)) {
			const file = relative(site, layoutFile);
			const layoutSource = read(layoutFile);
			const notes = check_template(layoutSource);
			if (notes.length) {
				const summary = notes.map((note) => `Line ${note.line}: ${note.message}`).join('\n');
				files.push({ file, summary, manual: true });
			}
			// The reading progress bar is new in 1.0 and optional, so a layout it can't go in
			// still upgrades cleanly: the report says how to add it.
			const progress = addReadingProgress(layoutSource);
			if (progress.status === 'added') {
				writes.set(layoutFile, progress.code);
				files.push({ file, summary: 'reading progress bar added.' });
			} else if (progress.status === 'skipped') {
				files.push({
					file,
					summary: 'reading progress bar not added: see Optional below.',
					details: `${progress.reason}\n\n${PROGRESS_EDIT}`
				});
			} else if (!notes.length) {
				files.push({ file, summary: 'works as it is.' });
			}
		}
	} else {
		files.push({ file: 'vite.config.ts', summary: `Not found.\n\n${MANUAL_EDIT}`, manual: true });
	}

	// package.json.
	const pkg = read(site.packageJson);
	const bumped = bumpMelan(pkg);
	if (bumped !== pkg) {
		writes.set(site.packageJson, bumped);
		files.push({ file: 'package.json', summary: `@asbedb/melan set to ${MELAN_RANGE}.` });
	}

	// .prettierignore.
	if (usesPrettier(pkg, fs.readdirSync(site.root))) {
		const ignoreFile = path.join(site.root, '.prettierignore');
		const ignored = ignorePosts(read(ignoreFile));
		if (ignored !== undefined) {
			writes.set(ignoreFile, ignored);
			files.push({
				file: '.prettierignore',
				summary: "posts added, so Prettier's `format` doesn't rewrite the new syntax."
			});
		}
	}

	const report: Report = {
		check: options.check ?? false,
		from: site.melanRange,
		to: MELAN_RANGE,
		posts,
		files
	};
	const text = formatReport(report);
	if (!options.check) {
		for (const [file, code] of writes) fs.writeFileSync(file, code);
	}
	fs.writeFileSync(path.join(site.root, REPORT_FILE), text);
	return { report, text, clean: isClean(report) };
}

export { REPORT_FILE };
