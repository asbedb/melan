---
title: Svelte in Markdown
---

<script>
	import Badge from '../Badge.svelte';

	const count = 2 + 2;
</script>

Here's a badge: <Badge>New</Badge> and another: <Badge tone="warn">Careful</Badge>.

An expression: {count}.

<Badge tone="block">

A block component with **Markdown** inside.

</Badge>
