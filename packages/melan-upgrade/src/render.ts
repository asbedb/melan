// Renders a site's `.md` files the way one Markdown pipeline would, to compare the pipelines. Each
// pipeline gets its own Vite server in the site, using the site's own Vite, Svelte and plugin, so
// the components render exactly as they would there. Posts are wrapped in a stand-in layout that
// shows the props it receives: the layout is the site's own code and doesn't change, so only what
// Markdown makes, and the metadata a layout is given, are compared.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import type { InlineConfig, Plugin, PluginOption, ViteDevServer } from 'vite';
import { normalise } from './normalise.ts';

/** What one post renders to, or why it couldn't be rendered. */
export type Rendered = { html: string; metadata: unknown } | { error: string };

const STAND_IN_LAYOUT = `<script>
	let { children, ...props } = $props();
</script>

<pre data-layout-props>{JSON.stringify(props, null, 2)}</pre>
<article>{@render children?.()}</article>
`;

/** The upgrade's own folder in the site, removed when it's done. */
const workDir = (root: string) => path.join(root, 'node_modules', '.melan-upgrade');

/** Where the stand-in layout is written: inside the site, so it uses the site's own Svelte. */
export function standInLayout(root: string): string {
	return path.join(workDir(root), 'Layout.svelte');
}

/** Options every Vite server here shares: no config file, no HMR, its cache in the work folder. */
const serverOptions = (root: string): InlineConfig => ({
	root,
	configFile: false,
	cacheDir: path.join(workDir(root), 'vite'),
	logLevel: 'silent',
	appType: 'custom',
	server: { middlewareMode: true, hmr: false, watch: null },
	optimizeDeps: { noDiscovery: true, include: [] }
});

/** Imports a package as the site would, from its own node_modules. */
export async function importFromSite<T>(root: string, specifier: string): Promise<T> {
	const require = createRequire(path.join(root, 'package.json'));
	return import(pathToFileURL(require.resolve(specifier)).href) as Promise<T>;
}

/** The default export of the site's `melan.config.ts`, loaded through the site's own Vite. */
export async function loadMelanConfig(root: string, file: string): Promise<unknown> {
	const { createServer } = await importFromSite<typeof import('vite')>(root, 'vite');
	const server = await createServer(serverOptions(root));
	try {
		return (await server.ssrLoadModule(file)).default;
	} finally {
		await server.close();
		fs.rmSync(workDir(root), { recursive: true, force: true });
	}
}

export interface Pipeline {
	/** The Vite plugins that turn `.md` into Svelte, given the stand-in layout. */
	plugins: (layout: string) => PluginOption[] | Promise<PluginOption[]>;
	/** Svelte preprocessors that do the same, for 0.x, which was a preprocessor. */
	preprocess?: (layout: string) => unknown | Promise<unknown>;
}

/**
 * Renders each file in `files` (absolute paths) through `pipeline`, keyed by the same paths. A file
 * whose source is given in `sources` is rendered from that text instead of what's on disk, so the
 * rewritten posts can be checked before they are written.
 */
export async function renderAll(
	root: string,
	files: string[],
	pipeline: Pipeline,
	sources: Map<string, string> = new Map()
): Promise<Map<string, Rendered>> {
	const layout = standInLayout(root);
	fs.mkdirSync(path.dirname(layout), { recursive: true });
	fs.writeFileSync(layout, STAND_IN_LAYOUT);

	const { createServer } = await importFromSite<typeof import('vite')>(root, 'vite');
	const { svelte } = await importFromSite<typeof import('@sveltejs/vite-plugin-svelte')>(
		root,
		'@sveltejs/vite-plugin-svelte'
	);

	// Serves the rewritten text of a post in place of the file. Ahead of every other plugin, so
	// the Markdown pipeline reads it as it would read the file.
	const overrides: Plugin = {
		name: 'melan-upgrade:sources',
		enforce: 'pre',
		load(id) {
			const file = path.resolve(id.split('?')[0]);
			return sources.get(file) ?? null;
		}
	};

	// mdsvex 1.x keeps a manifest here; a check of a 0.x site shouldn't leave one behind.
	const manifest = path.join(root, 'node_modules', '.mdsvex');
	const hadManifest = fs.existsSync(manifest);

	const preprocess = await pipeline.preprocess?.(layout);
	// Image sizes and extra highlighters are read relative to the working folder, as in a build.
	const cwd = process.cwd();
	process.chdir(root);
	let server: ViteDevServer | undefined;
	const out = new Map<string, Rendered>();
	try {
		server = await createServer({
			...serverOptions(root),
			resolve: { alias: { $lib: path.join(root, 'src', 'lib') } },
			plugins: [
				overrides,
				...(await pipeline.plugins(layout)),
				svelte({
					configFile: false,
					extensions: ['.svelte', '.md'],
					...(preprocess ? { preprocess: preprocess as never } : {})
				})
			]
		});
		const { render } = (await server.ssrLoadModule(
			'svelte/server'
		)) as typeof import('svelte/server');
		for (const file of files) {
			try {
				const mod = await server.ssrLoadModule(file);
				const { body } = render(mod.default);
				out.set(file, { html: normalise(body), metadata: mod.metadata ?? null });
			} catch (error) {
				out.set(file, { error: error instanceof Error ? error.message : String(error) });
			}
		}
	} finally {
		await server?.close();
		process.chdir(cwd);
		fs.rmSync(workDir(root), { recursive: true, force: true });
		if (!hadManifest) fs.rmSync(manifest, { recursive: true, force: true });
	}
	return out;
}
