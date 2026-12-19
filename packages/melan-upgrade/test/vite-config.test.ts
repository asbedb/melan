import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrateViteConfig } from '../src/vite-config.ts';

const legacy = fs.readFileSync(
	new URL('./fixtures/vite.config.legacy.ts', import.meta.url),
	'utf8'
);
const current = fs.readFileSync(
	new URL('../../../template/vite.config.ts', import.meta.url),
	'utf8'
);

const rewrite = (code: string) => {
	const result = migrateViteConfig(code);
	if (result.status !== 'rewritten')
		throw new Error(`expected a rewrite, got ${JSON.stringify(result)}`);
	return result.code;
};

describe('migrateViteConfig', () => {
	it("turns the 0.2 template's config into the 1.0 template's", () => {
		expect(rewrite(legacy).replace(/\r\n/g, '\n')).toBe(current.replace(/\r\n/g, '\n'));
	});

	it('leaves a config without melanPreprocess alone', () => {
		expect(migrateViteConfig(current)).toEqual({ status: 'unchanged' });
	});

	it('follows a renamed import', () => {
		const code = rewrite(
			[
				"import { melan as m, melanPreprocess as mp } from '@asbedb/melan/vite';",
				'export default { plugins: [m(cfg), kit({ preprocess: [a(), mp(cfg, { layout: "L.svelte" })] })] };'
			].join('\n')
		);
		expect(code).toContain("import { melan as m } from '@asbedb/melan/vite';");
		expect(code).toContain('m(cfg, { layout: "L.svelte" })');
		expect(code).toContain('preprocess: [a()]');
	});

	it('keeps the other preprocessors in order', () => {
		const code = rewrite(
			[
				"import { melan, melanPreprocess } from '@asbedb/melan/vite';",
				'export default [melan(c), kit({ preprocess: [a(), melanPreprocess(c), b()] })];'
			].join('\n')
		);
		expect(code).toContain('preprocess: [a(), b()]');
		expect(code).toContain('melan(c)');
	});

	it('empties the array when melanPreprocess was all there was', () => {
		const code = rewrite(
			[
				"import { melan, melanPreprocess } from '@asbedb/melan/vite';",
				'export default [melan(c), kit({ preprocess: [melanPreprocess(c)] })];'
			].join('\n')
		);
		expect(code).toContain('preprocess: []');
	});

	const manual = (code: string) => {
		const result = migrateViteConfig(
			"import { melan, melanPreprocess } from '@asbedb/melan/vite';\n" + code
		);
		expect(result.status).toBe('manual');
		return result.status === 'manual' ? result.reason : '';
	};

	it('asks for a manual edit when the shape is unexpected', () => {
		expect(manual('export default [melan(c), kit({ preprocess: melanPreprocess(c) })];')).toMatch(
			/preprocess array/
		);
		expect(manual('export default [melan(a), kit({ preprocess: [melanPreprocess(b)] })];')).toMatch(
			/different configs/
		);
		expect(manual('export default [kit({ preprocess: [melanPreprocess(c)] })];')).toMatch(
			/melan\(\) is called 0 times/
		);
		expect(
			manual('const p = [melanPreprocess(c)]; export default [melan(c), melanPreprocess(c)];')
		).toMatch(/called 2 times/);
		expect(
			manual('export default [melan(c, {}), kit({ preprocess: [melanPreprocess(c)] })];')
		).toMatch(/already has options/);
		expect(manual('export default [melan(c), kit({ preprocess: [melanPreprocess(c)] ')).toMatch(
			/didn't parse/
		);
	});
});
