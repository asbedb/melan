<!-- Stands in for BlogLayout in the corpus tests: shows the props a layout receives, then the post. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children, ...props }: { children?: Snippet } & Record<string, unknown> = $props();
</script>

<pre data-layout-props>{JSON.stringify(props, null, 2)}</pre>
<article>{@render children?.()}</article>
