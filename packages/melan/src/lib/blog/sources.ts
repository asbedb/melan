// Loaded by vite.config.ts (through mdsvex.ts) at build time — keep imports relative.
import path from 'node:path';

/**
 * The Markdown of each post as mdsvex parses it, kept by mdsvex.ts, so a parse plugin can read
 * what the author wrote where the parser keeps no text, such as inside a `{…}` expression.
 */
const sources = new Map<string, string>();

const key = (file: string) => path.resolve(file.split('?')[0]).replace(/\\/g, '/');

/** Keeps a post's source; node offsets count every line ending as one `\n`. */
export function rememberSource(file: string, code: string): void {
	sources.set(key(file), code.replace(/\r\n?/g, '\n'));
}

/** The source of a post, as mdsvex parses it, or undefined when it isn't known. */
export function sourceOf(file: string | undefined): string | undefined {
	return file ? sources.get(key(file)) : undefined;
}
