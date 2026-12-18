# Homer: collapsible service groups

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by the Homer project.

![Homer with the Network group collapsed](images/after-network-collapsed.png)

Click a group's title to collapse or expand its services in the [Homer](https://github.com/homer-dashboard/homer) dashboard **v26.12.1**, remembered per group; `collapsed: true` in `config.yml` starts a group collapsed.

**Asked for in** [homer #161](https://github.com/homer-dashboard/homer/issues/161) ([our answer](https://github.com/homer-dashboard/homer/issues/161#issuecomment-7654325817)).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. It also runs on Linux. Checked on Debian, in a virtual machine.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me homer-dashboard/homer with this exact mod: https://github.com/modjolt/homer-collapsible-groups/tree/f7a3c0ec64f20cc1122fe10a863112a468dfe598/collapsible-groups and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the homer version the mod names. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `f7a3c0ec64f20cc1122fe10a863112a468dfe598`.

## What it does and does not do

Click (or Tab + Enter) on a group title to collapse or expand it, in the columns and list layouts; the state is remembered in the browser per page and group; `collapsed: true` on a group in `config.yml` starts it collapsed; search still finds services in collapsed groups. With no `collapsed` key and nothing clicked, the dashboard is unchanged (checked against stock in both layouts, three themes, light and dark). Groups without a name can't collapse; renaming a group forgets its state; no collapse-all. Verified on v26.12.1 only. It changes your own local copy of Homer. The upstream path is [homer#244](https://github.com/homer-dashboard/homer/pull/244); it answers [homer#161](https://github.com/homer-dashboard/homer/issues/161).

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-15, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. See Linux. |
| Linux | The app runs on Linux. | Debian 13 virtual machine. Code: Homer v26.12.1, mod tree `f7a3c0ec64f20cc1122fe10a863112a468dfe598`. Evidence: `collapsible-groups/images/after-network-collapsed.png` in that tree. Checks: `groups-collapse` and `stock-look-unchanged`. |

Checked with Node.js 22. pnpm: on macOS use pnpm 10 or 11 (pnpm 12 cannot install isolated). Builds the app before its checks.

## Licence

Independent mod, not endorsed by the Homer project; the code change follows Homer's Apache-2.0 licence ([UPSTREAM-LICENSE](collapsible-groups/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
