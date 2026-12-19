// Loaded by vite.config.ts (through mdsvex.ts) at build time — keep imports relative.

/**
 * Escapes the values of the attributes a plugin gives an `html` node. mdsvex writes them out as
 * they are, quotes aside, and the page is compiled as Svelte, where `{` starts an expression, so
 * `&` and braces become entities.
 */
export function escapeAttributes(attributes: Record<string, string>): Record<string, string> {
	return Object.fromEntries(
		Object.entries(attributes).map(([name, value]) => [
			name,
			value.replace(/&/g, '&amp;').replace(/{/g, '&#123;').replace(/}/g, '&#125;')
		])
	);
}
