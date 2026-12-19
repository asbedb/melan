import { describe, expect, it } from 'vitest';
import { canonical, compare, diff } from '../src/compare.ts';

const html = (s: string) => ({ html: s, metadata: { title: 'T' } });

describe('canonical', () => {
	it("drops 1.x's maths wrappers and their end tags only", () => {
		const after = canonical(
			'<p>a <span class="math math-inline" translate="no"><span class="katex">x</span></span> b</p>'
		);
		expect(after).toBe(canonical('<p>a <span class="katex">x</span> b</p>'));
		expect(canonical('<div class="math math-display" translate="no">\n<div>m</div>\n</div>')).toBe(
			canonical('<div>m</div>')
		);
	});

	it('ignores the TeX annotation text', () => {
		expect(canonical('<annotation encoding="application/x-tex">\\frac{a}{b}</annotation>')).toBe(
			canonical('<annotation encoding="application/x-tex">fracab</annotation>')
		);
	});

	it('drops task-list classes', () => {
		expect(canonical('<li class="task-list-item">x</li>')).toBe(canonical('<li>x</li>'));
	});

	it('ignores only the space before a nested list', () => {
		expect(canonical('<li>a \n<ul>')).toBe(canonical('<li>a\n<ul>'));
		expect(canonical('<p>a <b>b</b></p>')).not.toBe(canonical('<p>a<b>b</b></p>'));
	});
});

describe('compare', () => {
	it('is identical when only 1.x differences remain', () => {
		expect(
			compare(
				{ html: '<li>x</li>', metadata: { title: 'T', layout: false } },
				{ html: '<li class="task-list-item">x</li>', metadata: { title: 'T', template: false } }
			)
		).toEqual({ status: 'identical' });
	});

	it('shows a diff when the HTML changes', () => {
		const result = compare(html('<p>a</p>'), html('<p>b</p>'));
		expect(result.status).toBe('changed');
		if (result.status === 'changed') expect(result.diff).toMatch(/^- a$/m);
	});

	it('shows a diff when metadata changes', () => {
		const result = compare(
			{ html: '<p>a</p>', metadata: { readingTime: 1 } },
			{ html: '<p>a</p>', metadata: { readingTime: 2 } }
		);
		expect(result.status).toBe('changed');
	});

	it('reports render errors', () => {
		expect(compare({ error: 'boom' }, html('<p/>')).status).toBe('error');
		expect(compare(html('<p/>'), undefined).status).toBe('error');
	});
});

describe('diff', () => {
	it('is empty for equal text and marks changed lines', () => {
		expect(diff('a\nb', 'a\nb')).toBe('');
		expect(diff('a\nb\nc', 'a\nB\nc')).toBe(['  a', '- b', '+ B', '  c'].join('\n'));
	});
});
