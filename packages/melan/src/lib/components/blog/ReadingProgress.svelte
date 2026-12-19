<script lang="ts">
	import { cn } from '../../utils.ts';

	interface Props {
		/**
		 * The element to measure: the bar is empty while its top is below the top of the window and
		 * full once its bottom is in view. Leave out to measure the whole page.
		 */
		target?: HTMLElement | null;
		class?: string;
	}

	let { target, class: className }: Props = $props();

	let progress = $state(0);

	$effect(() => {
		let frame = 0;

		function measure() {
			frame = 0;
			const viewport = window.innerHeight;
			let value: number;
			if (target) {
				const rect = target.getBoundingClientRect();
				const distance = rect.height - viewport;
				value = distance > 0 ? -rect.top / distance : rect.bottom <= viewport ? 1 : 0;
			} else {
				const distance = document.documentElement.scrollHeight - viewport;
				value = distance > 0 ? window.scrollY / distance : 1;
			}
			// Only written, never read, here: reading `progress` would make the effect rerun on
			// every change and loop.
			progress = Math.min(1, Math.max(0, value));
		}

		function schedule() {
			if (!frame) frame = requestAnimationFrame(measure);
		}

		measure();
		window.addEventListener('scroll', schedule, { passive: true });
		window.addEventListener('resize', schedule, { passive: true });
		// Images and embeds loading change the post's height without a scroll.
		const observer = new ResizeObserver(schedule);
		observer.observe(target ?? document.body);

		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('scroll', schedule);
			window.removeEventListener('resize', schedule);
			observer.disconnect();
		};
	});
</script>

<!-- Decorative: the scrollbar already tells screen readers where they are. -->
<div
	aria-hidden="true"
	class={cn(
		'melan-reading-progress reading-progress pointer-events-none fixed inset-x-0 top-0 z-55 h-1',
		className
	)}
>
	<div
		class="melan-reading-progress-bar h-full origin-left bg-ink"
		style:transform="scaleX({progress})"
	></div>
</div>

<style>
	/* Out of the view transition snapshot, so the bar stays above the navbar while pages swap. */
	.reading-progress {
		view-transition-name: reading-progress;
	}
</style>
