// The sites in the gallery, in the order they're shown. To feature one, put its screenshot in
// static/img/gallery (16:10 crops best, about 1600×1000) and add an entry:
//
// { title: 'My blog', url: 'https://example.com', screenshot: 'img/gallery/my-blog.png' }
//
// The screenshot is checked against the files in static/: `pnpm check` flags a mistyped path.
import type { asset } from '$app/paths';

export interface GallerySite {
	/** The site's name, shown under its screenshot. */
	title: string;
	/** The full address, opened in a new tab. */
	url: string;
	/** The screenshot's path under static/, without a leading slash. */
	screenshot: Parameters<typeof asset>[0];
}

export const sites: GallerySite[] = [
	{
		title: 'Pantaris',
		url: 'https://pantaris.org',
		screenshot: 'img/gallery/pantaris-screenshot.png'
	},
	{
		title: 'asbedb.dev',
		url: 'https://asbedb.dev',
		screenshot: 'img/gallery/asbedb-scrreenshot.png'
	}
];
