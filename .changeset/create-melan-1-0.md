---
'create-melan': major
---

New sites start on Melan 1.0:

- posts are written in mdsvex 1.x's Markdown, and `vite.config.ts` passes `layout` to `melan()` in place of `melanPreprocess()`;
- `.prettierignore` leaves posts alone, because Prettier rewrites PFM as CommonMark;
- `src/routes/components.css` has a commented-out example of restyling each component with its `melan-*` classes;
- the post layout shows the reading progress bar and enlarges images when they're clicked;
- a Gallery page, linked from the navigation, shows sites built with Melan and has a card to submit your own.
