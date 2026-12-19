import { mount, unmount } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import ImageLightbox from '../components/blog/ImageLightbox.svelte';

/**
 * Attachment that enlarges the images inside the node in the middle of the screen when they are
 * clicked, or focused and Enter or Space pressed. Images inside links are left alone, since a
 * click on them follows the link. Attach it after captionEmbeds, which swaps in new images.
 */
export const imageZoom: Attachment<HTMLElement> = (node) => {
	const images = [...node.querySelectorAll('img')].filter((img) => !img.closest('a'));
	for (const img of images) {
		img.dataset.zoomable = '';
		img.tabIndex = 0;
		img.setAttribute('role', 'button');
		img.setAttribute('aria-label', img.alt ? `Enlarge image: ${img.alt}` : 'Enlarge image');
	}

	let open: ReturnType<typeof mount> | undefined;
	const show = (img: HTMLImageElement) => {
		// Nothing to enlarge until the image has arrived.
		if (open || !img.complete || !img.naturalWidth) return;
		const instance = mount(ImageLightbox, {
			target: document.body,
			props: {
				image: img,
				onclosed: () => {
					unmount(instance);
					open = undefined;
				}
			}
		});
		open = instance;
	};

	const target = (event: Event) => {
		const img = (event.target as Element).closest?.('img[data-zoomable]');
		return img instanceof HTMLImageElement && node.contains(img) ? img : undefined;
	};
	const onClick = (event: MouseEvent) => {
		const img = target(event);
		if (img) show(img);
	};
	const onKeydown = (event: KeyboardEvent) => {
		const img = target(event);
		if (!img || (event.key !== 'Enter' && event.key !== ' ')) return;
		event.preventDefault();
		show(img);
	};
	node.addEventListener('click', onClick);
	node.addEventListener('keydown', onKeydown);

	return () => {
		node.removeEventListener('click', onClick);
		node.removeEventListener('keydown', onKeydown);
		if (open) unmount(open);
		for (const img of images) {
			delete img.dataset.zoomable;
			img.removeAttribute('tabindex');
			img.removeAttribute('role');
			img.removeAttribute('aria-label');
		}
	};
};
