# @asbedb/melan-upgrade

## 1.0.0

### Major Changes

- 798be69: First release. `npx @asbedb/melan-upgrade` upgrades a Melan 0.x blog to Melan 1.0:
  
  - rewrites posts into mdsvex 1.x's Markdown;
  - updates `vite.config.ts`, `package.json` and `.prettierignore`;
  - adds the new reading progress bar and image zoom to a post layout copied from the template, or says how to add them by hand;
  - renders every post with both versions and writes `melan-upgrade-report.md`, listing each post as identical, changed (with a diff) or needing a manual edit.
  
  `--check` reports without writing anything. `--force` runs even when the git working tree has uncommitted changes.

### Patch Changes

- Updated dependencies [798be69]
  - @asbedb/melan@1.0.0
