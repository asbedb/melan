---
title: Code
---

```ts
export function add(a: number, b: number) {
	return a + b;
}
```

```svelte
<script>
	let count = $state(0);
</script>

<button onclick={() => count++}>{count}</button>
```

```sh
pnpm add -D @twinkleplop/python
```

```cobol
DISPLAY 'An unknown language'.
```

```
No language at all, with {braces} and <tags> & ampersands.
```

Inline code with braces: `{ a: 1 }` and tags: `<div>`.

    An indented code block.

Backslashes in code must survive:

```js
const digits = /\d+\.\w*\s?/;
const path = 'C:\\Users\\me';
const quote = 'it\'s';
const accent = '\u00e9 \x41 \b \f \v \0';
```

```latex
\frac{1}{2} \pi \$ \\ \n \t
```
