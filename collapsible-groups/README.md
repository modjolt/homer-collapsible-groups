# homer-dashboard/homer: Collapse and expand Homer service groups, remembered per group

_In the author's words:_ Collapsible service groups (Homer issue #161 'Feature request: Collapsible elements': 'Would be possible to implement collapsible elements? In the example, "Applications" would be collapsible when click on it'): clicking a service group's title collapses or expands that group only; the state is remembered per group in localStorage across reloads; an optional per-group 'collapsed: true' in config.yml starts a group collapsed; with no config and no clicks the dashboard looks exactly as before, in both the columns and the list layout.

## What it does

**Benefit:** on your Homer dashboard, **click a service group's title to collapse it** (its services are hidden, the title stays) and click again to expand it. Only that group changes. Your browser remembers each group's state, so it stays that way after a reload.

- Works in both of Homer's layouts (columns and list) and with every built-in theme, light and dark.
- A collapsed group shows a small chevron (›) after its title. Titles can also be reached with Tab and toggled with Enter or Space.
- To start a group collapsed, add `collapsed: true` to it in `config.yml`:

  ```yaml
  services:
    - name: "Admin"
      icon: "fas fa-lock"
      collapsed: true   # starts collapsed; click the title to open it
      items:
        - name: "Backups"
          url: "https://backups.example"
  ```

- Search still shows every match, including services of collapsed groups.
- With no `collapsed` key and nothing clicked, the dashboard looks exactly as before (a check compares it with stock Homer).

Answers [homer-dashboard/homer#161 "Feature request: Collapsible elements"](https://github.com/homer-dashboard/homer/issues/161).

![Before: all groups expanded](images/before-expanded.png)

![After: the Network group collapsed by a click](images/after-network-collapsed.png)

![List layout: Network collapsed by a click, Admin collapsed by `collapsed: true`](images/list-layout-collapsed.png)

- **Verified on:** Homer **v26.12.1** (commit `2928bdf706d5`, the latest release), Node 22.22.1 (Homer's `.nvmrc` says 24; install, build and the checks work on 22). The patch also applies cleanly to Homer's `main` as of 2026-12-12. This changes your own copy of Homer.

**Checks** (headless Chrome against the built app with a fixed test dashboard of five groups, one without a name; the check serves its own `config.yml`, nothing is added to the app; real mouse clicks on the group titles):

- `groups-collapse` (proof, fails without the mod): in the columns layout and again in the list layout: a group with `collapsed: true` starts with its services hidden; clicking a group's title hides that group's services (not displayed, not in the page text) and no others; clicking again shows them; a collapsed group stays collapsed after a reload; clicking the `collapsed: true` group opens it and that also survives a reload; Enter on a focused title toggles it; searching finds a service in a collapsed group, and closing the search returns to the same collapsed groups. A group collapsed in one layout is collapsed in the other.
- `stock-look-unchanged` (guard): with no clicks and no `collapsed` key, 14 page states (columns and list layouts × default, walkxcode and neon themes × light and dark, plus search results in both layouts) equal stock v26.12.1 (`checks/stock-baseline.json`, recorded from the untouched release with the same script): the page text, the number of services shown, the headings, and the position and size of every group title, every service and every group.
- The app's own tests: Homer has no automated test suite (no test runner in `package.json`). `eslint` and `prettier` are clean on the touched files.

**Limits**

- The state is kept in each browser (localStorage), per dashboard page and group name: another browser or device starts from `config.yml` again. Renaming a group forgets its state; two groups with the same name on one page share it.
- A click overrides `collapsed: true` (or its absence) in that browser until you click back; clearing the site's data resets it.
- Groups without a `name` have no title, so they cannot be collapsed.
- While searching, nothing is collapsed (all matches are shown).
- No animation and no "collapse all" button.

## Get this feature

_No link to this mod has been added yet, so there is no request to paste. Its author adds one when they publish it (`modjolt export collapsible-groups --url <its GitHub address, pinned to a commit>`)._

## What changes

- `src/components/ServiceGroup.vue` (the collapse state, the click and key handling, hiding the group's services)
- `src/components/GroupHeader.vue` (the chevron on a collapsed group)
- `src/App.vue` (one line: a per-page key, none while searching)
- `src/assets/components/base.scss` (pointer cursor on the titles, chevron style)
- `docs/configuration.md`, `.schema/config-schema.json` (the `collapsed` option)

88 lines added, 1 removed, 6 files; no new dependency.

## Compatibility and verification

| Field | Value |
|---|---|
| Upstream source | https://github.com/homer-dashboard/homer.git |
| Base / mod version | v26.12.1 (`2928bdf706d5`) / mod `063f3cbc61c7` |
| Last tested | VERIFIED on v26.12.1 · darwin-arm64 · Node 22.22.1 · 2026-12-12 |
| Behavioral checks | `groups-collapse` (fail without the mod, pass with it); guards: `stock-look-unchanged` (must not change) |
| Application regression coverage | Homer has no automated test suite to run (`modjolt test` has nothing to run); the guard check compares the rendered dashboard with stock in 14 states |
| Runtime | `modjolt use --link` gives you a command that runs the last verified copy |
| Permissions and trust | Someone else's code. Nothing of it runs before your own approval. Its checks, dependency install and build then run in the macOS sandbox: your home folder, other projects and drives closed, writes only inside the app copy, no network (the dependency download alone reaches package registries, with no install scripts). The app then runs with your own rights |
| Dependencies | none |

Author-reported evidence; your agent runs every check again on your copy before the mod is used. A passing check proves the behaviour it tests, not that the code is safe or bug-free. This is not a security certification.

## Make it yours

```text
Extend this mod with my idea: <your idea>. Keep collapsible-groups as a pinned parent, verify my new behavior independently and prepare my extension for sharing without publishing it yet.
```

## Update or remove

Ask your agent to update homer-dashboard/homer or remove this mod. An update carries the mod to the new release and checks it again; if it cannot be made green, your copy stays as it was. `modjolt undo` goes back one step. This covers the app's code only; data the app stored while the mod ran stays (here: the remembered group states in your browser).

## Credits and license

- Homer is made by Bastien Wirtz and the Homer authors and contributors (Apache-2.0). The request is #161 by jnaav; hydrian suggested the per-group default in `config.yml`, and bastienwirtz suggested remembering the state in local storage.
- Prior work on the same request: [homer-dashboard/homer#244 "Add Collapsible Service Groups"](https://github.com/homer-dashboard/homer/pull/244) by Aidan Bowers (Aidan-B), open since 2021. It is the upstream path; if it (or another native feature) is merged, this mod can be retired. #244 makes a group collapsible when it has a `collapsed` key and animates the change; this mod uses the same `collapsed` name and the local-storage idea, makes every named group collapsible by a click, and otherwise leaves the stock layout untouched.
- Upstream: [homer-dashboard/homer](https://github.com/homer-dashboard/homer.git), Apache-2.0; its licence: [UPSTREAM-LICENSE](UPSTREAM-LICENSE) (the project has no NOTICE file). The code change is a modification of homer-dashboard/homer and is shared under its licence.
- This mod: ModJolt
- Independent mod, not endorsed by the homer-dashboard/homer project. Made with ModJolt (this line may be removed; licence notices stay).
