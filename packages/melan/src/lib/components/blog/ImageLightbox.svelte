<script lang="ts">
	import { onMount } from 'svelte';

	// One post image, enlarged in the middle of the screen. imageZoom (blog/image-zoom.ts) mounts
	// it when an image is clicked. It grows out of the image in the post and shrinks back into it
	// when it closes: on any click, Escape, scrolling or resizing the window.
	let { image, onclosed }: { image: HTMLImageElement; onclosed: () => void } = $props();

	const DURATION = 220;
	const EASING = 'cubic-bezier(0.2, 0, 0, 1)';
	// Room left around the enlarged image, in pixels.
	const MARGIN = 24;

	let dialog: HTMLDialogElement;
	let backdrop: HTMLDivElement;
	let zoomed: HTMLImageElement;
	let closing = false;

	const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

	/** The largest size that fits the window, never smaller than the image already is on the page. */
	function fit() {
		const { naturalWidth: width, naturalHeight: height } = image;
		const shown = image.getBoundingClientRect().width;
		const scale = Math.min(
			Math.max(1, shown / width),
			(innerWidth - MARGIN * 2) / width,
			(innerHeight - MARGIN * 2) / height
		);
		return { width: width * scale, height: height * scale };
	}

	/** The transform that puts the enlarged image over the one in the post. */
	function fromPost() {
		const from = image.getBoundingClientRect();
		const to = zoomed.getBoundingClientRect();
		const x = from.left + from.width / 2 - (to.left + to.width / 2);
		const y = from.top + from.height / 2 - (to.top + to.height / 2);
		return `translate(${x}px, ${y}px) scale(${from.width / to.width})`;
	}

	function animate(open: boolean) {
		const reduced = reducedMotion();
		const options = { duration: reduced ? 120 : DURATION, easing: EASING, fill: 'both' as const };
		const fade = [{ opacity: 0 }, { opacity: 1 }];
		const move = reduced ? fade : [{ transform: fromPost() }, { transform: 'none' }];
		if (!open) {
			fade.reverse();
			move.reverse();
		}
		backdrop.animate(fade, options);
		return zoomed.animate(move, options).finished;
	}

	async function close() {
		if (closing) return;
		closing = true;
		await animate(false).catch(() => {});
		dialog.close();
		image.style.visibility = '';
		image.focus({ preventScroll: true });
		onclosed();
	}

	onMount(() => {
		const { width, height } = fit();
		zoomed.style.width = `${width}px`;
		zoomed.style.height = `${height}px`;
		dialog.showModal();
		// The image lifts out of the post rather than being copied.
		image.style.visibility = 'hidden';
		animate(true);

		addEventListener('scroll', close, { passive: true, once: true });
		addEventListener('resize', close, { once: true });
		return () => {
			removeEventListener('scroll', close);
			removeEventListener('resize', close);
			image.style.visibility = '';
		};
	});
</script>

<!-- A click anywhere closes it; Escape closes it from the keyboard. -->
<dialog
	bind:this={dialog}
	class="melan-lightbox fixed inset-0 m-0 grid h-full max-h-none w-full max-w-none cursor-zoom-out place-items-center overflow-hidden border-0 bg-transparent p-0 backdrop:bg-transparent"
	aria-label={image.alt || 'Enlarged image'}
	onclick={close}
	oncancel={(event) => {
		event.preventDefault();
		close();
	}}
>
	<div
		bind:this={backdrop}
		class="melan-lightbox-backdrop absolute inset-0 bg-background/90 backdrop-blur-sm"
	></div>
	<img
		bind:this={zoomed}
		src={image.currentSrc || image.src}
		alt={image.alt}
		class="melan-lightbox-image relative rounded-lg shadow-2xl will-change-transform"
	/>
</dialog>
