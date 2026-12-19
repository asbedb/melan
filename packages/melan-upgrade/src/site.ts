// Finds what the upgrade needs in a site: its config files, its `.md` files and the Melan it has.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export interface Site {
	root: string;
	packageJson: string;
	viteConfig: string | undefined;
	melanConfig: string | undefined;
	/** Every `.md` file under `src`, which 0.x compiled as a post. */
	markdown: string[];
	/** The `@asbedb/melan` range in package.json, if any. */
	melanRange: string | undefined;
	/** The major version of the `@asbedb/melan` installed in node_modules, if any. */
	installedMajor: number | undefined;
}

const CONFIG_EXTENSIONS = ['.ts', '.js', '.mts', '.mjs'];

function findConfig(root: string, name: string): string | undefined {
	return CONFIG_EXTENSIONS.map((ext) => path.join(root, name + ext)).find((file) =>
		fs.existsSync(file)
	);
}

function findMarkdown(dir: string, out: string[] = []): string[] {
	if (!fs.existsSync(dir)) return out;
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) findMarkdown(full, out);
		else if (entry.name.endsWith('.md')) out.push(full);
	}
	return out.sort();
}

const DEPENDENCY_FIELDS = ['dependencies', 'devDependencies'] as const;

export function readSite(root: string): Site {
	const packageJson = path.join(root, 'package.json');
	if (!fs.existsSync(packageJson)) {
		throw new Error(`There's no package.json in ${root}. Run this from your blog's folder.`);
	}
	const pkg = JSON.parse(fs.readFileSync(packageJson, 'utf8'));
	const melanRange = DEPENDENCY_FIELDS.map((field) => pkg[field]?.['@asbedb/melan']).find(Boolean);

	let installedMajor: number | undefined;
	const installed = path.join(root, 'node_modules', '@asbedb', 'melan', 'package.json');
	if (fs.existsSync(installed)) {
		const version: string = JSON.parse(fs.readFileSync(installed, 'utf8')).version;
		installedMajor = Number(version.split('.')[0]);
	}

	return {
		root,
		packageJson,
		viteConfig: findConfig(root, 'vite.config'),
		melanConfig: findConfig(root, 'melan.config'),
		markdown: findMarkdown(path.join(root, 'src')),
		melanRange,
		installedMajor
	};
}

/**
 * Whether the git working tree has changes, so the upgrade's own changes would be mixed in with
 * them. `undefined` when the site isn't in a git repository, or git isn't installed.
 */
export function gitIsDirty(root: string): boolean | undefined {
	try {
		const status = execFileSync('git', ['status', '--porcelain'], {
			cwd: root,
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'ignore']
		});
		return status.trim() !== '';
	} catch {
		return undefined;
	}
}
