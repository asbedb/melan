# @asbedb/melan-upgrade

Upgrades a [Melan](https://github.com/asbedb/melan) 0.x blog to Melan 1.0, then checks that every post still renders the same.

In your blog's folder, with your work committed to git:

```sh
pnpm install              # Melan 0.x must be installed: the check renders your posts with it
npx @asbedb/melan-upgrade
pnpm install
pnpm build
```

Then read `melan-upgrade-report.md`. It lists every post as identical, changed (with a diff) or needing a manual edit.

- `--check` writes only the report and changes nothing else.
- `--force` runs even when git has uncommitted changes.

To undo the upgrade, run `git checkout .` and delete the report.

See [Upgrading to 1.0](https://github.com/asbedb/melan/blob/main/docs/upgrading-to-1.md) for what the command changes and how to read the report.
