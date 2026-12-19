<!-- A component for the corpus to use inside Markdown. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let { tone = 'plain', children }: { tone?: string; children?: Snippet } = $props();
</script>

<span class="badge badge-{tone}">{@render children?.()}</span>
