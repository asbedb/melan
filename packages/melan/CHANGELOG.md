# melan

## 1.0.0

### Major Changes

- 798be69: Melan 1.0 moves to mdsvex 1.x. Run `npx @asbedb/melan-upgrade` in your site to upgrade it. The command rewrites your posts and `vite.config.ts`, then renders every post with the old and the new version and reports anything that changed. See [Upgrading to 1.0](https://github.com/asbedb/melan/blob/main/docs/upgrading-to-1.md).
  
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

## 0.2.3

### Patch Changes

- d7870b3: Feature: image sizes outside posts
  Images in `static/` used by Melan's components, such as post card covers, post covers and the site icon, now get their width and height at build time, so the page saves their space instead of jumping as they load. The icon no longer starts out zero-width.
  
  For your own components, import `imageDimensions` from `@asbedb/melan` and spread it onto the image: `<img {src} {alt} {...imageDimensions(src)} />`. It accepts root paths, paths under the base path and relative ones from `asset()`, and gives nothing for URLs or images it can't read.

## 0.2.2

### Patch Changes

- 2a65647: Feature: tag styling
  Adds `blog.tags` to the config. `tags.variant` picks how tags look on post cards and post headers (`'secondary'`, `'outline'`, `'default'`, `'ghost'` or `'link'`), and `tags.hash` shows them as `#tag`. The defaults keep the current look. Tags are drawn by a new `Tag` component, also exported for custom layouts.
- d878805: Feature: callouts
  Posts can now hold note, tip, important, warning and caution boxes. Open one with `:::note` (or another type) and close it with `:::` on a line of its own; everything between goes inside, including lists and code blocks. A title after the type, e.g. `:::tip Did you know?`, replaces the default one.
- a518920: Feature: initial page loader
  Adds an optional `InitialLoader` component that covers the page on the first visit until it has finished loading, then fades out. It shows the site icon (`brand.icon`) with a shimmer, or the same minimal bar as `PageLoader` when no icon is set. It never stays up longer than its `timeout` prop (6000 ms by default) and is skipped for visitors without JavaScript. The template layout includes it; delete `<InitialLoader />` to turn it off.
- c05143d: Fix: images no longer pop in
  Images in posts that live in `static/` now get their width and height at build time, so the page saves their space instead of jumping as they load. Images still loading shimmer in that space and fade in once they arrive, and post images load lazily. Covers show a muted fill until they load.
  
  If you've customised `src/lib/components/PostLayout.svelte`, import `imageSkeletons` from `@asbedb/melan` and add `{@attach imageSkeletons}` after `{@attach captionEmbeds}` to get the shimmer.

## 0.2.1

### Patch Changes

- 850cc7f: Feature: YouTube Embeds
  This change introduces YouTube embeds similar to the CodePen functionality. A user can now leave a YouTube link on a single line in a markdown file and it will embed it into the post. The width and height of embeds can be edited from the melan config file.

## 0.2.0

### Minor Changes

- a26bd73: Code blocks are now highlighted with [Twinkleplop](https://twinkleplop.pngwn.at) instead of Shiki.
  Highlighting still happens when the site is built, and the output uses classes and a theme
  stylesheet instead of inline styles.
  
  **To update:** remove `themes` from `blog.highlight` in `melan.config.ts` (`pnpm check` points at
  it). Colours now come from a Twinkleplop theme stylesheet; Melan uses the GitHub theme, and you can
  import another in `src/routes/layout.css`. Languages beyond the default nine need their package,
  e.g. `pnpm add -D @twinkleplop/python`. See "Code highlighting" in the configuration guide.

## 0.1.1

### Patch Changes

- cac40b0: The library is now published as `@asbedb/melan`, because npm doesn't allow the name `melan`. New
  blogs from `create-melan` depend on it and import from `@asbedb/melan`, `@asbedb/melan/vite` and
  so on. `create-melan@0.1.0` pointed at a package that was never published, so use this version
  or later.

## 0.1.0

### Minor Changes

- ede4f19: First release. `melan` holds the blog's components, Markdown pipeline and styles, set up from
  `melan.config.ts`; `pnpm create melan` starts a new blog from the template.
