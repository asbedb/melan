#!/usr/bin/env node
// `npx @asbedb/melan-upgrade`: moves a Melan 0.x blog to Melan 1.x, checking every post renders
// the same before and after. See docs/upgrading-to-1.md.
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import type { PluginOption } from 'vite';
import { importFromSite, loadMelanConfig, type Pipeline } from './render.ts';
import { gitIsDirty, readSite } from './site.ts';
import { REPORT_FILE, upgrade } from './upgrade.ts';
import { migrateViteConfig } from './vite-config.ts';

const HELP = `
Usage: melan-upgrade [options] [folder]

Upgrades the Melan blog in [folder], or the current folder, from Melan 0.x to 1.x:
rewrites the posts into the new Markdown syntax, moves the Markdown setup in
vite.config.ts into melan(), and checks that every post renders as it did.
What changed, and anything to look at, goes in ${REPORT_FILE}.

Options
  --check   write nothing but the report
  --force   run with uncommitted changes, or outside git
  -h, --help
`;

type MelanVite = {
	melan: (config: unknown, options: { layout: string }) => PluginOption[];
	melanPreprocess: (config: unknown, options: { layout: string }) => unknown;
};

function fail(message: string): never {
	console.error(`\n${message}\n`);
	process.exit(1);
}

async function main() {
	const args = process.argv.slice(2);
	if (args.includes('--help') || args.includes('-h')) {
		console.log(HELP);
		return;
	}
	const check = args.includes('--check');
	const force = args.includes('--force');
	const unknown = args.find((arg) => arg.startsWith('-') && !['--check', '--force'].includes(arg));
	if (unknown) fail(`Unknown option ${unknown}.${HELP}`);
	const root = path.resolve(args.find((arg) => !arg.startsWith('-')) ?? '.');

	let site;
	try {
		site = readSite(root);
	} catch (error) {
		fail((error as Error).message);
	}

	const major = Number(/\d+/.exec(site.melanRange ?? '')?.[0] ?? NaN);
	const viteConfig = site.viteConfig && fs.readFileSync(site.viteConfig, 'utf8');
	const stillPreprocessed = viteConfig && migrateViteConfig(viteConfig).status !== 'unchanged';
	if (major >= 1 && !stillPreprocessed) {
		console.log('\nThis blog is already on Melan 1. Nothing to do.\n');
		return;
	}
	if (!site.melanRange) fail(`${root} doesn't depend on @asbedb/melan.`);
	if (site.installedMajor === undefined) {
		fail(
			"Melan isn't installed here. Install your dependencies first (pnpm install), so the posts\ncan be rendered as they are now and checked against the upgrade."
		);
	}
	if (site.installedMajor !== 0) {
		fail(
			`The installed @asbedb/melan is ${site.installedMajor}.x, but package.json asks for ${site.melanRange}.\nInstall your dependencies (pnpm install) and run this again.`
		);
	}
	if (!site.melanConfig) fail(`There's no melan.config.ts in ${root}.`);

	if (!check && !force) {
		const dirty = gitIsDirty(root);
		if (dirty === undefined) {
			fail(
				"This folder isn't in git, so the upgrade couldn't be undone. Commit it to git first,\nor run with --force."
			);
		}
		if (dirty) {
			fail(
				'There are uncommitted changes. Commit or stash them first, so the upgrade is easy to\nreview and undo, or run with --force.'
			);
		}
	}

	console.log(`\nReading ${site.markdown.length} Markdown files…`);
	const config = await loadMelanConfig(root, site.melanConfig);
	const legacy = await importFromSite<MelanVite>(root, '@asbedb/melan/vite');
	const current = (await import('@asbedb/melan/vite')) as unknown as MelanVite;

	const result = await upgrade(site, {
		check,
		before: {
			plugins: () => [],
			preprocess: (layout) => legacy.melanPreprocess(config, { layout })
		},
		after: { plugins: (layout) => current.melan(config, { layout }) }
	});

	const { posts } = result.report;
	const same = posts.filter((post) => post.comparison?.status === 'identical').length;
	console.log(`${same} of ${posts.length} render exactly as before.`);
	console.log(
		check
			? `\nNothing was changed. See ${REPORT_FILE}.`
			: `\nUpgraded. See ${REPORT_FILE}, then run pnpm install and pnpm build.`
	);
	if (!result.clean) {
		console.log(`Some things need a look: they're under "Needs your attention" in ${REPORT_FILE}.`);
		process.exitCode = 1;
	}
	console.log('');
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
