---
'@asbedb/melan': major
---

Melan 1.0 moves to mdsvex 1.x. Run `npx @asbedb/melan-upgrade` in your site to upgrade it. The command rewrites your posts and `vite.config.ts`, then renders every post with the old and the new version and reports anything that changed. See [Upgrading to 1.0](https://github.com/asbedb/melan/blob/main/docs/upgrading-to-1.md).

**Breaking changes**

- Posts use mdsvex 1.x's Markdown (PFM):
  - bold is `*bold*` and italics `_italic_`;
  - inline maths is ``$`x`$`` and display maths a ` ```math ` block, so a plain `$5` is no longer maths;
  - a callout title goes in square brackets, as in `:::tip[Did you know?]`;
  - a CodePen or YouTube embed is a link in angle brackets on a line of its own, as in `<https://codepen.io/…>`.
- `melanPreprocess()` is removed. `melan(config, { base, layout })` now sets up mdsvex itself, and `sveltekit()` needs only `preprocess: [vitePreprocess()]`.
- `layout: false` in a post's frontmatter is now `template: false`.
- Exclude posts from Prettier (`/src/**/*.md` in `.prettierignore`), because Prettier rewrites PFM as CommonMark.

**New**

- Every component has fixed `melan-*` classes (`melan-navbar`, `melan-footer`, `melan-post-card`, `melan-toc-link` …) to restyle it with plain CSS. New sites get `src/routes/components.css`, which has a commented-out example for each component. The full list is under [Styling components](https://github.com/asbedb/melan/blob/main/docs/customising.md#styling-components).

- A reading progress bar along the top of each post, in the accent colour, fills from left to right as the reader moves through the post. Turn it off with `blog: { progress: false }` in `melan.config.ts`, or with `progress: false` in one post's frontmatter. It is the `ReadingProgress` component, for custom post layouts.

- Clicking an image in a post enlarges it in the middle of the screen, and clicking anywhere, pressing Escape or scrolling puts it back. Turn it off with `blog: { zoom: false }` in `melan.config.ts`, or with `zoom: false` in one post's frontmatter. It is the `imageZoom` attachment, for custom post layouts; `npx @asbedb/melan-upgrade` adds it to yours.

**Fixes**

- Backslashes no longer disappear from code blocks and maths. `/\d+/` used to show as `/d+/`, `\\` as `\`, and an escape such as `\x` in a code block could break the build.
- A `caption:` line, YouTube link or CodePen link just before a callout's closing `:::` is now recognised. Before, it could leave the callout open.
- A callout can start on the line straight after another one closes.
