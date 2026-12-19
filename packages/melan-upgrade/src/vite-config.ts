// Moves a 0.x `vite.config.ts` to 1.x: `melanPreprocess(config, options)` comes out of
// `sveltekit({ preprocess })` and its options move into `melan(config, options)`, which sets up
// Markdown itself in 1.x. Only the parts that change are edited, so the rest of the file keeps its
// formatting and comments. A config shaped differently from the template's gets instructions instead.
import { parse } from '@babel/parser';
import MagicString from 'magic-string';

export type ViteConfigResult =
	| { status: 'rewritten'; code: string }
	| { status: 'unchanged' }
	| { status: 'manual'; reason: string };

export const MANUAL_EDIT = `In vite.config.ts:
  1. Remove melanPreprocess from the import of '@asbedb/melan/vite'.
  2. Remove melanPreprocess(config, { ... }) from sveltekit({ preprocess: [...] }).
  3. Pass the same options to melan instead: melan(config, { base, layout: '...' }).`;

interface Node {
	type: string;
	start: number;
	end: number;
	[key: string]: unknown;
}

const isNode = (value: unknown): value is Node =>
	typeof value === 'object' && value !== null && typeof (value as Node).type === 'string';

/** Calls `fn` with every node and its parent, depth first. */
function walk(node: Node, fn: (node: Node, parent: Node | undefined) => void, parent?: Node) {
	fn(node, parent);
	for (const [key, value] of Object.entries(node)) {
		if (key.endsWith('Comments') || key === 'loc' || key === 'extra') continue;
		for (const child of Array.isArray(value) ? value : [value]) {
			if (isNode(child)) walk(child, fn, node);
		}
	}
}

/** The whitespace a line starts with, for the line `offset` is on. */
function indentAt(code: string, offset: number): string {
	const lineStart = code.lastIndexOf('\n', offset - 1) + 1;
	return /^[ \t]*/.exec(code.slice(lineStart))![0];
}

const VITE_ENTRY = '@asbedb/melan/vite';

export function migrateViteConfig(code: string): ViteConfigResult {
	let ast: Node;
	try {
		ast = parse(code, { sourceType: 'module', plugins: ['typescript'] }) as unknown as Node;
	} catch (error) {
		return { status: 'manual', reason: `vite.config.ts didn't parse: ${(error as Error).message}` };
	}

	// The local names `melan` and `melanPreprocess` are imported as.
	let importDeclaration: Node | undefined;
	let preprocessSpecifier: Node | undefined;
	let melanName: string | undefined;
	let preprocessName: string | undefined;
	for (const statement of (ast.program as Node).body as Node[]) {
		if (statement.type !== 'ImportDeclaration') continue;
		if ((statement.source as { value: string }).value !== VITE_ENTRY) continue;
		for (const specifier of statement.specifiers as Node[]) {
			if (specifier.type !== 'ImportSpecifier') continue;
			const imported = (specifier.imported as { name?: string; value?: string }).name;
			const local = (specifier.local as { name: string }).name;
			if (imported === 'melan') melanName = local;
			if (imported === 'melanPreprocess') {
				preprocessName = local;
				preprocessSpecifier = specifier;
				importDeclaration = statement;
			}
		}
	}
	if (!preprocessName) return { status: 'unchanged' };

	const callsOf = (name: string | undefined) => {
		const calls: { node: Node; parent: Node | undefined }[] = [];
		walk(ast, (node, parent) => {
			const callee = node.callee as Node | undefined;
			if (node.type === 'CallExpression' && callee?.type === 'Identifier' && callee.name === name) {
				calls.push({ node, parent });
			}
		});
		return calls;
	};

	const preprocessCalls = callsOf(preprocessName);
	const melanCalls = callsOf(melanName);
	if (preprocessCalls.length !== 1) {
		return {
			status: 'manual',
			reason: `melanPreprocess is called ${preprocessCalls.length} times.`
		};
	}
	if (melanCalls.length !== 1) {
		return { status: 'manual', reason: `melan() is called ${melanCalls.length} times.` };
	}
	const { node: call, parent: array } = preprocessCalls[0];
	const melanCall = melanCalls[0].node;
	const [config, options, ...rest] = call.arguments as Node[];
	const melanArgs = melanCall.arguments as Node[];
	const source = (node: Node) => code.slice(node.start, node.end);

	if (rest.length || !config) {
		return { status: 'manual', reason: 'melanPreprocess has an unexpected number of arguments.' };
	}
	if (melanArgs.length !== 1) {
		return { status: 'manual', reason: 'melan() already has options, or has no config.' };
	}
	if (source(melanArgs[0]) !== source(config)) {
		return {
			status: 'manual',
			reason: `melan() and melanPreprocess() are given different configs (${source(melanArgs[0])} and ${source(config)}).`
		};
	}
	if (array?.type !== 'ArrayExpression') {
		return { status: 'manual', reason: "melanPreprocess() isn't in a preprocess array." };
	}

	const s = new MagicString(code);

	// Options move to melan(), re-indented from where they were to where they go.
	if (options) {
		const from = indentAt(code, call.start);
		const to = indentAt(code, melanCall.start);
		const moved = source(options)
			.split('\n')
			.map((line, i) => (i > 0 && line.startsWith(from) ? to + line.slice(from.length) : line))
			.join('\n');
		s.appendLeft(melanArgs[0].end, `, ${moved}`);
	}

	// The call comes out of its array. One short entry left goes on one line, as Prettier puts it.
	const elements = array.elements as Node[];
	const index = elements.indexOf(call);
	const others = elements.filter((element) => element !== call);
	if (others.length === 1 && !source(others[0]).includes('\n')) {
		s.overwrite(array.start, array.end, `[${source(others[0])}]`);
	} else if (others.length === 0) {
		s.overwrite(array.start, array.end, '[]');
	} else if (index > 0) {
		s.remove(elements[index - 1].end, call.end);
	} else {
		s.remove(call.start, elements[1].start);
	}

	// And out of the import.
	const specifiers = importDeclaration!.specifiers as Node[];
	if (specifiers.length === 1) {
		const end =
			code[importDeclaration!.end] === '\n' ? importDeclaration!.end + 1 : importDeclaration!.end;
		s.remove(importDeclaration!.start, end);
	} else {
		const i = specifiers.indexOf(preprocessSpecifier!);
		if (i > 0) s.remove(specifiers[i - 1].end, preprocessSpecifier!.end);
		else s.remove(preprocessSpecifier!.start, specifiers[1].start);
	}

	return { status: 'rewritten', code: s.toString() };
}
