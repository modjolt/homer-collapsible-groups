# Homer: collapsible service groups

> **Official ModJolt catalog mod.**

Click a group's title to collapse or expand its services in the [Homer](https://github.com/homer-dashboard/homer) dashboard **v26.12.1**, remembered per group; `collapsed: true` in `config.yml` starts a group collapsed.

![Homer with the Network group collapsed](images/after-network-collapsed.png)

## Try this mod

Paste this into Claude Code on your Mac:

```text
Give me homer-dashboard/homer with this exact mod: https://github.com/modjolt/homer-collapsible-groups/tree/f7a3c0ec64f20cc1122fe10a863112a468dfe598/collapsible-groups and nothing else. If ModJolt is not installed, get it only from its official release https://github.com/modjolt/modjolt/releases/tag/v0.3.0-rc.23 and, before installing, verify the release and asset attestations with gh and check that the archive's SHA-256 is d61b5f0a4ea73868d3a0e43f57cf1e1f7023357aa31bf9c51152476cabd07a4c. Use a fresh copy of the Homer version the mod names. Show me what the mods change and stop for my own approval before any third-party code runs. Then open the working app. Stop if any verification fails.
```

This link is pinned to one exact version (commit `f7a3c0ec64f20cc1122fe10a863112a468dfe598`); this page can change, the pinned files can't.

**Before you paste it:**
- Check that the ModJolt link in it really is `github.com/modjolt/modjolt`. An attestation shows the file came from that release; it doesn't make the code safe.
- It needs Claude Code on an Apple-silicon Mac, Node.js 22, git, the GitHub CLI (`gh`) signed in to any GitHub account (to verify the release), Google Chrome and a few GB free ([full list](https://github.com/modjolt/modjolt/blob/main/docs/QUICKSTART.md)).
- Use a test setup: the customised app runs with your own rights, and undo restores code, not data.

**What it does and doesn't do:** Click (or Tab + Enter) on a group title to collapse or expand it, in the columns and list layouts; the state is remembered in the browser per page and group; `collapsed: true` on a group in `config.yml` starts it collapsed; search still finds services in collapsed groups. With no `collapsed` key and nothing clicked, the dashboard is unchanged (checked against stock in both layouts, three themes, light and dark). Groups without a name can't collapse; renaming a group forgets its state; no collapse-all. Verified on v26.12.1 only. It changes your own local copy of Homer. The upstream path is [homer#244](https://github.com/homer-dashboard/homer/pull/244); it answers [homer#161](https://github.com/homer-dashboard/homer/issues/161).

**[What it changes, its checks and evidence →](collapsible-groups/README.md)** · Problems with this mod: open an issue here (no tokens, private URLs or credentials). ModJolt itself: [its repository](https://github.com/modjolt/modjolt).

Made with [ModJolt](https://github.com/modjolt/modjolt): *Don't rebuild it. Make it yours.* Independent mod, not endorsed by the Homer project; the code change follows Homer's Apache-2.0 licence ([UPSTREAM-LICENSE](collapsible-groups/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

---

**This is a ModJolt mod:** one feature for your own copy of Homer, with the checks that show it works and the exact version it was built on. [ModJolt](https://github.com/modjolt/modjolt) brings game-style modding to the open-source apps you use every day, powered by AI: create features, install and combine other people's mods, share your own, and keep them working as the app evolves.

**[More mods in the catalog →](https://github.com/modjolt/modjolt#the-catalog)** · **[Make your own →](https://github.com/modjolt/modjolt#what-would-you-change)** · *Make the feature. Keep the change.*
