// Loaded by vite.config.ts (through mdsvex.ts) at build time — keep imports relative.
import katex from 'katex';
import type { MathInfo } from 'mdsvex';

/** Class wrapped around display (```` ```math ```` fence) equations; styles/blog.css lets wide ones scroll. */
export const MATH_BLOCK_CLASS = 'math-block';

/**
 * Renders inline (`` $`…`$ ``) and display (```` ```math ````) maths with KaTeX at build time, so
 * no KaTeX script is sent to the browser — only its CSS. LaTeX KaTeX can't render is shown in
 * place, in red, with a warning, rather than failing the whole build.
 */
export function renderMath(latex: string, { display, filename }: MathInfo): string {
	let html: string;
	try {
		html = katex.renderToString(latex, { displayMode: display, throwOnError: true });
	} catch (error) {
		console.warn(`[melan] KaTeX couldn't render ${filename ?? 'a post'}: ${error}`);
		html = katex.renderToString(latex, { displayMode: display, throwOnError: false });
	}
	return display ? `<div class="${MATH_BLOCK_CLASS}">${html}</div>` : html;
}
