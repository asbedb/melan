// Puts server-rendered HTML into one stable spelling, so two renders of a post can be compared:
// Svelte's comment markers removed, one tag per line, attributes sorted and entities decoded.
// The 0.12 and 1.x engines write the same page differently in all of these ways. Melan's own
// corpus tests use this too, so its snapshots and the upgrade's check agree on what "same" is.

// Entities the two engines write differently for the same character; `&amp;` and `&lt;` are kept.
const ENTITIES: Record<string, string> = {
	'&gt;': '>',
	'&quot;': '"',
	'&#34;': '"',
	'&#39;': "'",
	'&#x27;': "'",
	'&#96;': '`',
	'&#123;': '{',
	'&#125;': '}'
};

const decode = (text: string) =>
	text.replace(/&(?:gt|quot|#34|#39|#x27|#96|#123|#125);/g, (e) => ENTITIES[e]);

/** Elements with no end tag, whatever the markup writes. */
const VOID = new Set('area base br col embed hr img input link meta source track wbr'.split(' '));

/**
 * A start tag with its attributes sorted by name and their values in one canonical spelling.
 * `<path />` and `<path></path>` are the same element, so a self-closed one gets its end tag.
 */
function canonicalTag(tag: string): string {
	const match = /^<([a-zA-Z][\w:-]*)([\s\S]*?)(\/?)>$/.exec(tag);
	if (!match) return tag;
	const [, name, rest, selfClosing] = match;
	const attributes = [
		...rest.matchAll(/([^\s=/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)
	]
		.map(([, attr, dq, sq, bare]) => {
			const value = dq ?? sq ?? bare;
			return value === undefined ? attr : `${attr}="${decode(value).replace(/"/g, '&quot;')}"`;
		})
		.sort();
	const start = `<${name}${attributes.map((a) => ` ${a}`).join('')}>`;
	return selfClosing && !VOID.has(name.toLowerCase()) ? `${start}\n</${name}>` : start;
}

/**
 * One tag per line where tags touch, attributes sorted, and entities in one spelling, so the
 * snapshot shows what a reader gets rather than how an engine chose to escape it.
 */
export function normalise(html: string): string {
	// Hydration markers, and the hash comments Svelte puts before `{@html}` output.
	const stripped = html.replace(/<!--(\[!?\d*|\]|[a-z0-9]+|)-->/g, '');
	const tokens = stripped.split(/(<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>)/);
	let out = '';
	let lastWasTag = false;
	tokens.forEach((token, i) => {
		const isTag = i % 2 === 1;
		if (!isTag) {
			if (!token.trim()) return;
			// Line breaks next to a tag are layout, which the engines lay out differently.
			out += decode(token.replace(/^\s*\n\s*/, '').replace(/\s*\n\s*$/, ''));
			lastWasTag = false;
			return;
		}
		const end = /^<\/([a-zA-Z][\w:-]*)/.exec(token)?.[1];
		if (end && VOID.has(end.toLowerCase())) return;
		if (lastWasTag) out += '\n';
		out += end || token.startsWith('<!--') ? token : canonicalTag(token);
		lastWasTag = true;
	});
	return out
		.split('\n')
		.map((line) => line.trimEnd())
		.filter((line) => line !== '')
		.join('\n');
}
