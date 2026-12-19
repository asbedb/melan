<script lang="ts">
	// Sites built with Melan. The list lives in ./sites.ts; the last card asks for more, by
	// opening a GitHub issue on the Melan repository.
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { asset } from '$app/paths';
	import { getRoute, siteConfig } from '@asbedb/melan';
	import { Separator } from '@asbedb/melan/ui';
	import { sites } from './sites.ts';

	const title = getRoute('/gallery')?.label ?? 'Gallery';
	const description = 'Websites built with Melan.';

	const SUBMIT_URL = `https://github.com/asbedb/melan/issues/new?${new URLSearchParams({
		title: 'gallery site submission',
		body: 'enter your url and screenshot for your site'
	})}`;

	/** The address without its scheme or trailing slash, as a caption. */
	const host = (url: string) => url.replace(/^https?:\/\//, '').replace(/\/$/, '');
</script>

<svelte:head>
	<title>{title} · {siteConfig.title}</title>
	<meta name="description" content={description} />
	<meta property="og:title" content="{title} · {siteConfig.title}" />
	<meta property="og:description" content={description} />
</svelte:head>

<main class="mx-auto w-full max-w-6xl px-4 py-10 sm:py-16">
	<header class="flex max-w-3xl flex-col gap-4">
		<h1 class="scroll-m-20 text-3xl sm:text-4xl lg:text-5xl">{title}</h1>
		<p class="text-lg text-pretty text-muted-foreground">{description}</p>
	</header>

	<Separator class="my-8 sm:my-10" />

	<ul class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
		{#each sites as site (site.url)}
			<li>
				<!-- Another website, so there's no route to resolve. -->
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					href={site.url}
					target="_blank"
					rel="noopener noreferrer"
					class="group flex h-full flex-col overflow-hidden rounded-xl border bg-card text-card-foreground transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
				>
					<img
						src={asset(site.screenshot)}
						alt=""
						loading="lazy"
						class="aspect-16/10 w-full border-b bg-muted object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
					/>
					<div class="flex flex-col gap-1 p-5">
						<h2 class="text-lg font-semibold tracking-tight text-balance text-ink">
							{site.title}
							<span class="sr-only">(opens in a new tab)</span>
						</h2>
						<p class="truncate text-sm text-muted-foreground">{host(site.url)}</p>
					</div>
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			</li>
		{/each}

		<li>
			<a
				href={SUBMIT_URL}
				target="_blank"
				rel="noopener noreferrer"
				class="flex h-full min-h-64 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-5 text-center text-muted-foreground transition-colors hover:border-ink hover:text-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
			>
				<PlusIcon class="size-10" aria-hidden="true" />
				<span class="text-lg font-semibold">Submit your site</span>
				<span class="text-sm text-pretty">
					Built something with Melan? Open an issue to be featured here.
					<span class="sr-only">(opens GitHub in a new tab)</span>
				</span>
			</a>
		</li>
	</ul>
</main>
