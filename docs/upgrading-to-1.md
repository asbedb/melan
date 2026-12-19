# Upgrading to Melan 1.0

Melan 1.0 moves to [mdsvex](https://mdsvex.pngwn.io) 1.x, which reads Markdown a little differently. One command upgrades your site and checks that every post still renders the same.

## The short version

In your blog's folder, with your work committed to git:

```sh
pnpm install              # make sure Melan 0.x is installed: the check renders your posts with it
npx @asbedb/melan-upgrade
pnpm install
pnpm build
```

Then read `melan-upgrade-report.md`, try the site with `pnpm dev`, and commit when you're happy.

To undo the upgrade, run `git checkout .` and delete the report.

## What the command does

1. **Renders every Markdown file under `src/routes` with Melan 0.x**, the version you have installed, to record how it looks now.
2. **Rewrites your posts into the new syntax** (see below). Everything else in a post stays as you wrote it.
3. **Updates your project files:**
   - `vite.config.ts`: removes `melanPreprocess` and passes its options to `melan()`;
   - `package.json`: sets `@asbedb/melan` to `^1.0.0`;
   - `.prettierignore`: adds your posts, if the project uses Prettier.
4. **Renders the rewritten posts with Melan 1.0** and compares them with step 1.
5. **Writes `melan-upgrade-report.md`.**

### Options

| Option     | What it does                                                                                         |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| `--check`  | Does everything except write: you get the report, and your files are left alone. Good for a dry run. |
| `--force`  | Runs even with uncommitted changes, or outside git. Without git, there's no easy undo.               |
| `[folder]` | The blog to upgrade. Defaults to the current folder.                                                 |

## Reading the report

The report lists every Markdown file in one of three groups:

- **Render exactly as before.** Nothing to do. Differences in whitespace, attribute order and how characters are escaped are ignored, since they don't change what readers see.
- **Renders differently.** A diff shows the page's HTML before (`-`) and after (`+`). Look at the post in `pnpm dev`.
- **Couldn't be checked.** Usually a post that didn't build before either, such as one importing a file that's missing. Open it in `pnpm dev` to compare.

The command exits with an error code if anything needs your attention, so it can be used in CI.

### Bugs fixed in 1.0

Melan 0.2.3 and earlier had bugs that 1.0 fixes, so posts they affected show up as rendering differently:

- **Backslashes in code blocks and maths.** 0.x dropped them, so `/\d+/` showed as `/d+/`. The diff shows the backslashes coming back.
- **A `caption:`, YouTube or CodePen line just before a callout's closing `:::`.** 0.x didn't recognise it and could leave the callout open. The diff shows the caption or embed appearing.

A diff that only shows these needs nothing from you.

### Files to edit by hand

The command only edits `vite.config.ts` when it looks like the one Melan's template made. If yours is laid out differently, the report says so, and the edit is:

1. Remove `melanPreprocess` from the import of `@asbedb/melan/vite`.
2. Remove `melanPreprocess(config, { … })` from `sveltekit({ preprocess: […] })`.
3. Pass the same options to `melan()` instead:

```ts
(melan(config, {
	base,
	layout: 'src/lib/components/PostLayout.svelte'
}),
	sveltekit({
		// …
		extensions: ['.svelte', '.md'],
		preprocess: [vitePreprocess()]
	}));
```

If you've written your own post layout, the report checks that too. A layout gets the post's frontmatter as props and the post as `children`, so it uses `$props()` and `{@render children()}`, not `export let` and `<slot />`.

The upgrade also adds 1.0's reading progress bar and image zoom to a layout copied from the template. If your layout is shaped differently, it's left alone and the report's **Optional** section shows the few lines to add yourself. Both are optional: the upgrade counts as clean without them.

## Writing posts from now on

The upgrade rewrites your existing posts once. New posts use the new syntax:

| Before (0.x)                         | Now (1.0)                                 |
| ------------------------------------ | ----------------------------------------- |
| `**bold**`                           | `*bold*`                                  |
| `*italic*` or `_italic_`             | `_italic_`                                |
| `$x^2$`                              | ``$`x^2`$``                               |
| `$$` … `$$` on their own lines       | a ` ```math ` fenced block                |
| `\$5` for a dollar sign              | `$5`: a lone dollar sign is never maths   |
| `:::tip Did you know?`               | `:::tip[Did you know?]`                   |
| a CodePen or YouTube link on its own | the link in angle brackets, `<https://…>` |
| `layout: false` in frontmatter       | `template: false`                         |

Callouts, `caption:` lines, image filenames, frontmatter and Svelte components in posts work as before. [Writing posts](writing-posts.md) has the details.

### Prettier

Prettier formats Markdown the older way, and would turn `*bold*` back into italics. The upgrade adds this to `.prettierignore` so `pnpm format` leaves posts alone:

```
# Posts are Penguin-Flavoured Markdown (mdsvex 1.x), which Prettier reads as CommonMark and would
# change: it rewrites *bold* as _italic_, for one.
/src/**/*.md
```
