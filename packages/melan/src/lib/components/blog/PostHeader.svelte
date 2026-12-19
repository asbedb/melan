<script lang="ts">
	import { Badge } from '../ui/badge/index.ts';
	import PostMeta from './PostMeta.svelte';
	import Tag from './Tag.svelte';

	interface Props {
		title?: string;
		summary?: string;
		date?: string;
		updated?: string;
		author?: string;
		readingTime?: number;
		tags?: string[];
		draft?: boolean;
	}

	let { title, summary, date, updated, author, readingTime, tags = [], draft }: Props = $props();
</script>

<header class="melan-post-header flex flex-col gap-4">
	{#if title}
		<h1
			class="melan-post-title scroll-m-20 text-3xl text-balance wrap-break-word text-ink sm:text-4xl lg:text-5xl"
		>
			{title}
		</h1>
	{/if}

	{#if summary}
		<p class="melan-post-summary text-lg text-pretty text-muted-foreground">{summary}</p>
	{/if}

	<PostMeta {date} {updated} {author} {readingTime} />
	{#if tags.length || draft}
		<ul class="melan-tags flex flex-wrap gap-2">
			{#if draft}
				<li><Badge variant="destructive" class="melan-draft">Draft</Badge></li>
			{/if}
			{#each tags as tag (tag)}
				<li><Tag {tag} /></li>
			{/each}
		</ul>
	{/if}
</header>
