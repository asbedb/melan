// Loaded by vite.config.ts (through mdsvex.ts) at build time — keep imports relative.
import type { NodeView, ParsePlugin } from 'mdsvex';
import { replaceWithEmbed, soleUrl } from './embed.ts';

/** Class on the placeholder a YouTube link becomes; blog/youtube-embeds.ts swaps in the embed. */
export const YOUTUBE_CLASS = 'youtube-embed';

const VIDEO_ID = /^[\w-]{11}$/;
// youtube.com, www./m./music. subdomains, and the -nocookie variant — but not e.g. "notyoutube.com"
const YOUTUBE_HOST = /^(?:(?:www|m|music)\.)?youtube(?:-nocookie)?\.com$/;

/**
 * Extracts the 11-character video ID from a YouTube link (watch, youtu.be, embed, shorts, live, v).
 * A bare ID is accepted too unless `allowBareId` is false.
 */
export function getYouTubeId(input: string, { allowBareId = true } = {}): string | null {
	input = input.trim();
	if (VIDEO_ID.test(input)) return allowBareId ? input : null;
	let u: URL;
	try {
		u = new URL(input);
	} catch {
		return null;
	}
	let id: string | null | undefined;
	if (u.hostname === 'youtu.be' || u.hostname === 'www.youtu.be') {
		id = u.pathname.split('/')[1];
	} else if (YOUTUBE_HOST.test(u.hostname)) {
		id = u.searchParams.get('v') ?? u.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/]+)/)?.[1];
	}
	return id && VIDEO_ID.test(id) ? id : null;
}

/**
 * Turns a YouTube link on a line of its own into an embedded video. The placeholder is a plain
 * link, so it still works without JavaScript; the embed itself is mounted in the browser so it can
 * follow light and dark mode.
 */
export const youTubePlugin: ParsePlugin = {
	name: 'melan-youtube',
	sequential: true,
	paragraph: {
		parse(node: NodeView) {
			return () => {
				const url = soleUrl(node);
				// Only real links: a paragraph that is just an 11-letter word ("programming") isn't a video.
				const id = url && getYouTubeId(url, { allowBareId: false });
				if (!id) return;
				replaceWithEmbed(
					node,
					{ class: YOUTUBE_CLASS, 'data-id': id },
					`https://www.youtube.com/watch?v=${id}`,
					'Watch the video on YouTube'
				);
			};
		}
	}
};
