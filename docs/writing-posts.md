# Writing posts

## Creating a post

Each post is a folder inside the blog folder, `src/routes/blog/`, holding a `+page.md` file. The folder name is the post's URL:

```
src/routes/blog/my-first-post/+page.md   →   /blog/my-first-post
```

The blog folder can be renamed, e.g. to `src/routes/writing` for `/writing/my-first-post`. See [Renaming the blog](configuration.md#renaming-the-blog). The examples here use the default, `/blog`.

New posts appear on the blog index, under the homepage's latest posts, and in the previous/next links of the posts around them. There's nothing to register.

## Frontmatter

The block between the `---` lines at the top of a post sets its details. Every field is optional.

```md
---
title: Code Blocks, Highlighting and Copy Buttons
date: 2026-10-10
updated: 2026-10-20
description: A sample post full of code samples.
author: Jane Doe
cover: my-cover.jpg
coveralt: A laptop on a wooden desk next to a cup of coffee
tags:
  - Development
  - Tutorial
---
```

| Field         | What it does                                                                                                          |
| ------------- | --------------------------------------------------------------------------------------------------------------------- |
| `title`       | The post title. Defaults to the folder name.                                                                          |
| `date`        | Publish date (`YYYY-MM-DD`). Posts are sorted by this, newest first.                                                  |
| `updated`     | Last-updated date, shown next to `date`.                                                                              |
| `description` | Shown under the title, on the post's card, and as the search/share description.                                       |
| `excerpt`     | Used if there's no `description`.                                                                                     |
| `author`      | Author name, shown with the date.                                                                                     |
| `cover`       | Image shown above the post and on its card. A bare filename is looked up in the covers folder, see [Images](#images). |
| `coveralt`    | Alt text for the cover image.                                                                                         |
| `ogimage`     | Image for social share cards. Defaults to `cover`. Looked up in the covers folder like `cover`.                       |
| `tags`        | A YAML list, or a comma-separated string like `tags: Development, Tutorial`. Readers can filter the index by tag.     |
| `draft`       | `true` hides the post in production and marks it `noindex`. It's still visible in `pnpm dev`.                         |
| `canonical`   | The original URL, for posts first published somewhere else.                                                           |
| `readingTime` | Minutes to read. Worked out from the word count unless you set it.                                                    |
| `toc`         | `false` hides the "On this page" contents for this post.                                                              |
| `progress`    | `false` hides the reading progress bar for this post.                                                                 |
| `zoom`        | `false` stops images in this post enlarging when they're clicked.                                                     |

## Headings and the "On this page" contents

Every `##` (h2) and `###` (h3) heading is listed in the "On this page" contents. On wide screens it's a sticky sidebar, and on phones a menu above the post. Use h3s for subsections and they're indented under their h2.

```md
## Images

### Inline images

### Alt text
```

- The contents only appear when a post has **two or more** h2/h3 headings.
- Each heading gets an address made from its text, so `## Alt text` can be linked to as `/blog/my-post#alt-text`.
- Each heading also gets a small `#` link after it, so readers can share a section. Clicking it scrolls smoothly to the heading and puts the section's address in the address bar, ready to copy. With a mouse the `#` appears when the heading is hovered; on touch screens it's always shown.
- To hide the contents on one post, set `toc: false` in its frontmatter.
- Start at `##`. The post title is already the page's `#` heading.

## Images

Image files live in `static/`. Give a **bare filename** and it's looked up in the folder set in `blog.assets` in `melan.config.ts`:

| Image                   | Default folder       | Write                       | Becomes                    |
| ----------------------- | -------------------- | --------------------------- | -------------------------- |
| `cover` / `ogimage`     | `static/img/covers/` | `cover: my-cover.jpg`       | `/img/covers/my-cover.jpg` |
| Images in the post body | `static/img/`        | `![A diagram](diagram.png)` | `/img/diagram.png`         |

Paths starting with `/` and full URLs are used exactly as written, so `![A diagram](/other/diagram.png)` and `cover: https://example.com/photo.jpg` work too.

To use different folders, e.g. `static/cover` for covers, change `assets` in the blog config. See [Image folders](configuration.md#image-folders).

Images get rounded corners from the post styles.

Clicking an image in a post enlarges it in the middle of the screen. Clicking anywhere, pressing Escape or scrolling puts it back. Readers using a keyboard can tab to an image and press Enter. An image inside a link follows the link instead. To turn this off, set `zoom: false` in the post's frontmatter, or `blog: { zoom: false }` in `melan.config.ts` for every post.

Images in `static/` get their width and height filled in when the site is built, so the page saves their space and doesn't jump as they load. Until an image arrives, its space shimmers, then the image fades in. Images in the post body also load lazily, only as they're scrolled near. Images from other sites can't be measured, so they still take up their space only once they load.

### Captions

To put a caption under an image, write `caption:` and the text on the line straight after it:

```md
![The orange Svelte logo on a blurred pink and yellow background](svelte-logo.jpg)
caption: Check out this cool Svelte logo!
```

- The caption can also go in its own paragraph, after a blank line.
- An image without a `caption:` line stays a plain image.
- Captions are plain text, so formatting such as `*bold*` or links is dropped.
- The caption is extra to the alt text, not a replacement. Still describe the image in the square brackets.

To caption an image from Svelte, or pass it other `<img>` attributes, use the component instead. The image path isn't looked up in the image folder here, so give the full path:

```md
<script>
	import { CaptionedImage } from '#lib/components/blog/index.ts';
</script>

<CaptionedImage src="/img/svelte-logo.jpg" alt="The orange Svelte logo" caption="Check out this cool Svelte logo!" />
```

### Alt text

Describe every image: in the square brackets for images in the post, and with `coveralt` for the cover. Screen readers read it out, and it shows if the image fails to load.

- **Say what the image shows**, e.g. `![The Vite logo, a yellow lightning bolt over a purple triangle](vite.png)`.
- **Don't start with "image of" or "picture of".** Screen readers already announce it as an image, and the build warns about alt text containing "image", "picture" or "photo" (`a11y_img_redundant_alt`).
- **A cover with no `coveralt`** is treated as decorative, and screen readers skip it. That's fine for a purely decorative cover, but describe it if it shows something meaningful.

## Code blocks

Fence code with three backticks and the language name:

````md
```ts
export function add(a: number, b: number) {
	return a + b;
}
```
````

Code is highlighted for light and dark mode and gets a copy button. Languages not listed in `blog.highlight.langs` in `melan.config.ts` are shown as plain text; see [Code highlighting](configuration.md#code-highlighting) to add more.

Wrap short snippets in single backticks, like `` `npm run build` ``, to show them as inline code.

## Maths

Equations are written in TeX and rendered with [KaTeX](https://katex.org). Wrap inline maths in a dollar sign and backticks, ``$`…`$``, and put display maths in a fenced `math` code block:

````md
The area of a circle is $`A = \pi r^2`$.

```math
\int_{-\infty}^{\infty} e^{-x^2} \, dx = \sqrt{\pi}
```
````

- Equations are rendered when the site is built, so they appear straight away and don't need any JavaScript in the browser.
- Wide display equations scroll sideways on small screens rather than stretching the page.
- If an equation has a mistake, the build prints a warning naming the file, and the post shows the TeX in red where the equation would be.
- A dollar sign on its own is just a dollar sign, so `$5` needs no escaping.

See [KaTeX's supported functions](https://katex.org/docs/supported) for what you can write.

## YouTube embeds

Put a link to a YouTube video in angle brackets on a line of its own and it becomes an embedded video:

```md
Check out this video:

<https://youtu.be/rv3Yq-B8qp4?si=9kmX3qK0v5CjXRmV>
```

- The angle brackets keep the link exactly as written, so a `_` or `*` in it isn't read as formatting.
- A YouTube link inside a sentence stays a normal link.
- Without JavaScript, readers get a link to the video instead.

The height of every video is set with `youtube.height` in the blog config. See [Configuration](configuration.md#blog-config-srclibblogconfigts). To change it for one video, or start partway through, use the component instead:

```md
<script>
	import { YouTube } from '#lib/components/blog/index.ts';
</script>

<YouTube url="https://youtu.be/rv3Yq-B8qp4" start={30} height={600} />
```

## CodePen embeds

Put a link to a pen in angle brackets on a line of its own and it becomes an embedded, runnable pen:

```md
Here's the demo:

<https://codepen.io/your-name/pen/abcDEF>
```

- Links to a pen's `pen`, `full`, `details` or `embed` view all work, as do team pens (`codepen.io/team/<team>/pen/<id>`).
- The embed follows the site's light and dark mode and loads only when it's scrolled near.
- A CodePen link inside a sentence stays a normal link.
- Without JavaScript, readers get a link to the pen instead.

The height and the tabs a pen opens on are set for every pen with `codepen` in the blog config. See [Configuration](configuration.md#blog-config-srclibblogconfigts). To change them for one pen, use the component instead:

```md
<script>
	import { CodePen } from '#lib/components/blog/index.ts';
</script>

<CodePen user="your-name" pen="abcDEF" height={600} tabs="html,result" title="A CSS loading spinner" />
```

## Callouts

Put a note, tip or warning in a coloured box by opening it with `:::` and the type, and closing it with `:::` on a line of its own:

```md
:::note
Posts are sorted by `date`, newest first.
:::
```

The types are `note`, `tip`, `important`, `warning` and `caution`. Each has its own colour; notes use the site's [accent colour](configuration.md#accent-the-accent-colour).

- The box gets a title from its type, e.g. "Note". Write your own in square brackets after the type to replace it: `:::tip[Did you know?]`.
- Anything goes inside: several paragraphs, lists, code blocks, images and embeds.
- An unknown type, or a callout with no closing `:::`, shows as plain text, so a typo is easy to spot.

## Links

Write links the usual Markdown way: `[the SvelteKit docs](https://svelte.dev/docs/kit)`.

- **Links to other websites** (`https://…`) open in a new tab and get a small external-link icon after them. You don't need to do anything to get this.
- **Links within your site** open in the same tab. Write them as paths, e.g. `[my last post](/blog/hello-world)`, or link to a section with `#`, e.g. `[see below](#alt-text)`.

Link underlines use the site's [accent colour](configuration.md#accent-the-accent-colour).

## Bold, italics, tables, quotes and lists

Posts are written in mdsvex's Markdown (PFM), which differs from the Markdown you may know in a few places:

| Write                    | For                        |
| ------------------------ | -------------------------- |
| `*bold*`                 | **bold**                   |
| `_italic_`               | _italic_                   |
| ``$`x^2`$``              | inline maths               |
| ` ```math ` fence        | display maths              |
| `:::tip[A title]`        | a callout with a title     |
| `<https://…>` on its own | a YouTube or CodePen embed |

Prettier formats Markdown the older way and would change what posts mean, so the site's `.prettierignore` leaves posts (`/src/**/*.md`) alone. Keep that line if you edit the file.

Tables, quotes and lists work as you'd expect. Wide tables scroll sideways on small screens rather than stretching the page, and quotes get a border in the accent colour.

## Using Svelte in a post

Posts are processed by [mdsvex](https://mdsvex.pngwn.io) 1.x, so you can import and use Svelte components inside the Markdown:

```md
<script>
	import { Badge } from '#lib/components/ui/badge/index.ts';
</script>

Here's a badge: <Badge>New</Badge>
```

## Drafts

Set `draft: true` to work on a post without publishing it. In `pnpm dev` it shows up with a red "Draft" badge. Production builds leave it off the index and out of the previous/next links, and mark the page `noindex`.

## Previous and next links

The bottom of each post links to the next (newer) post on the left and the previous (older) post on the right, based on `date`. The newest post only has a "Previous post" link, and the oldest only a "Next post" one.
