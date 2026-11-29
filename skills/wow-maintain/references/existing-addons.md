# Rebuilding an existing addon

The user has found an addon – on CurseForge, GitHub or somewhere else – and wants to
change it, rescue it after a patch, or make an own version. Follow the steps in order.

## 1. Find out the license first

The license decides what the user may do with their version:

| License | For own use | Share or publish |
|---|---|---|
| MIT, BSD | Yes | Yes – keep the license file and the author's name |
| GPL | Yes | Yes – the new version must also be GPL, with the license kept |
| Apache 2.0 | Yes | Yes – keep the license and any NOTICE file, and state that the files are changed |
| All Rights Reserved, or no license at all | Usually not a problem | No, not without the author's permission |

The license is in a `LICENSE` file in the addon, in the sidebar on the CurseForge page, or
in the README. If it is nowhere, "All Rights Reserved" applies. Give no legal advice – say
what the license says and suggest that the user asks the author if something is unclear.

**The best way is often to help the original.** If the addon is on GitHub and still
maintained, the fix can be sent to the author as a bug report or a pull request. Then all
players get it. Feel free to prepare it, but let the user decide and send it themselves.

## 2. Get the addon

- **Take the finished zip file**: the Download button on CurseForge (does not need the
  CurseForge app), or a release on GitHub. The source code straight from a GitHub
  repository often lacks parts: libraries fetched only when the package is built
  (`externals` in `.pkgmeta`), and placeholders such as `@project-version@` that are not
  replaced. Use it only if you build with the BigWigs packager (see
  `../../wow-release/references/automation.md`).
- **A package can contain several folders**, e.g. a main addon and modules. All folders
  are separate addons and follow the same rules.
- **Unpack** into an own project folder, and make a first commit with git before anything
  is changed (ask first). Then you can always see exactly what was changed compared with
  the original, and take in new versions of the original later.

## 3. Map the addon

1. Write an `AGENTS.md` as in step 1 of `SKILL.md`: purpose, features, files, saved data,
   events, commands – and the license, the author and where the addon came from.
2. Run `wow-check` with `--apis` and `--names`:
   - `--apis` shows which APIs the addon uses.
   - `--names` shows all names the addon makes global: the folder, the TOC file, saved
     settings, slash commands, global functions, named frames, addon messages and project
     ids on the websites.
3. Warnings about global variables are common in other people's addons. Fix them only in
   code that changes anyway – and rename them in an own copy (step 5B).
4. Check `## Interface:` and what has happened since, as described in `patch-update.md`.
   Addons from before Midnight (12.0) that rely on combat information may be impossible to
   make work – rate the features ✅/⚠️/⛔ before the work starts, and tell the user at once.
5. In a big addon: find the right place before you read everything. `/fstack` in the game
   shows the name of the frame under the mouse pointer, and the name can be searched for in
   the code.

## 4. Choose an approach

| The user wants to | Recommend |
|---|---|
| Change something small, only for themselves | **A. Change it directly** |
| Change a lot, rescue an abandoned addon, or publish an own version | **B. An own copy with a new name** |
| Add or change something while the original keeps being updated | **C. An add-on addon** – if the original can be influenced from outside |

Explain the choice in one sentence and wait for a yes.

## 5A. Change it directly

- Change the addon's own files, and write every change in `AGENTS.md`.
- **Warning to the user**: the next update of the original (e.g. in the CurseForge app)
  replaces the files, and the changes disappear. With git they can be redone: take in the
  new version and put the changes back.
- If the change is to be published: choose B instead.

## 5B. An own copy with a new name

Rename everything `--names` lists, so that the copy can sit next to the original without
clashing:

| Part | Do this |
|---|---|
| The folder and the TOC file | A new name, the same on both (e.g. `BagCounterPlus/BagCounterPlus.toc`). Naming rules: `../../wow-new-addon/references/interview.md`. |
| `## Title` and `## Notes` | A new name, and mention the original in Notes |
| `## Author` | Keep the author and add the user, e.g. `Ana (original), Sam` |
| `## Version` | Start over, e.g. `1.0.0` |
| `## X-Curse-Project-ID`, `## X-Wago-ID`, `## X-WoWI-ID` | **Remove.** Otherwise the packaging tries to upload to the original's project. |
| SavedVariables | A new name in the TOC file and in the code. If the user wants to keep their old settings: read the original's variable once at `ADDON_LOADED` if it exists, and copy it over. |
| Slash commands | New `SLASH_<NAME>1`, a new key in `SlashCmdList` and a new command |
| Global functions and variables | A new prefix. Even better: make them local or put them in `ns`. |
| Named frames (in Lua and XML) | A new prefix |
| Addon messages (`RegisterAddonMessagePrefix`) | A new prefix, so that the copy does not talk to the original |
| `Bindings.xml` | New names in `BINDING_HEADER_*` and `BINDING_NAME_*` |
| License and thanks | Keep the license file. Write in the README who made the original, with a link, and what is changed. |

Libraries in `Libs/` (e.g. LibStub and Ace3) are not renamed – they are built so that
several addons can have them at the same time.

Run `wow-check` again. Then tell the user to turn off the original in the addon list while
the copy is tried.

Publishing the copy follows `wow-release`, with CurseForge's rules for forks in
`../../wow-release/references/curseforge.md`: the license must allow it, the original must
be credited and linked, the changes must be described, and a copy without changes may not
be uploaded.

## 5C. An add-on addon

An own, small addon that loads after the original and changes it from outside. The
original is updated as usual.

1. Create the add-on addon with the skill `wow-new-addon`, and add
   `## Dependencies: <the original's folder name>` to its TOC file. Then the original is
   loaded first, and the add-on is not loaded at all if the original is missing.
2. Influence the original with one of the following, in this order:
   - **The original's own API**, if it has one (read its documentation or code).
   - **`hooksecurefunc`** on the original's global functions, or on methods in tables the
     original makes global:
     `hooksecurefunc(OriginalAddon, "Update", function(self) ... end)`. The code runs
     after the original's function, without replacing it.
   - **The original's named frames**, once the original has loaded.
   - **The original's private table**: only if the original's TOC file has
     `## AllowAddOnTableAccess: 1`, through `C_AddOns.GetAddOnLocalTable`. Verify with
     `wow-api-lookup`.
3. What is `local` in the original cannot be reached. If the change needs it: choose B.
4. The add-on depends on how the original looks inside. Write in `AGENTS.md` which version
   of the original it has been tried with, and try again when the original is updated.
