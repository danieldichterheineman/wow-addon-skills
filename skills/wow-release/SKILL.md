---
name: wow-release
description: >-
  Publishes a World of Warcraft addon on CurseForge, step by step: the check before
  publishing, license, changelog and project description, the zip file, the project page
  and the first upload, moderation, and then new versions – by hand or automatically with
  GitHub Actions and the BigWigs packager. Use this skill when the user wants to publish,
  share, upload or release an addon, put it on CurseForge (or Wago or WoWInterface),
  release a new version, update the addon for a new patch, or asks how other players can
  download it.
---

# Publishing an addon

**Core rules first.** If you have not read them in this session, read
`../../rules/wow-core.md` (relative to this skill's folder) before anything else, and follow
them throughout the work.

Lead the user through publishing so that the addon passes CurseForge's moderation the
first time and follows Blizzard's rules. Do all the preparation yourself, and let the user
do what needs their account.

Files in this skill:

| File | When you read it |
|---|---|
| `references/curseforge.md` | Always – rules, fields, categories, file requirements and the Upload API |
| `references/automation.md` | When new versions are to be released automatically through GitHub |
| `assets/*.template` | License, changelog, description, `.pkgmeta`, workflow and `.gitignore` |
| `references/test-releases.md` | When the addon is to be tried on another computer or by a friend before publishing |
| `scripts/package-addon.mjs` | Builds the zip file for uploading by hand |

## Safety – applies all the time

- **The user does it themselves**: creates accounts, accepts terms, creates API keys and
  pastes them into CurseForge and GitHub. Never ask for a key in the chat. If the user
  pastes one anyway: do not use it, and ask them to delete it and create a new one.
- **Ask first, every time**, before anything becomes public or leaves the computer:
  creating a GitHub repository, pushing, pushing a version tag (that releases a version)
  or uploading.
- **Never paid**: never turn on Premium, early access or other paid features for a WoW
  addon. It breaks Blizzard's policy (`../wow-new-addon/references/blizzard-policy.md`).
- **Never promise** that CurseForge approves the addon.
- **Fetch or run nothing from outside without a yes**, e.g. the packager's script
  (`references/automation.md`, "Trying the build without uploading"). Read it first.

## 1. Find out the state

Read the section Publishing in the addon's `AGENTS.md`, and check whether the TOC file has
`## X-Curse-Project-ID:` and whether `.github/workflows/release.yml` exists.

- **Never published** → steps 2–8.
- **Already published** → step 9.

## 2. Check the addon

1. Run the skill `wow-check` in release mode. The script is in `../wow-check/scripts/`
   relative to this skill's folder:
   `node "<wow-check folder>/scripts/check-addon.mjs" "<addon folder>" --release`.
   Fix all errors.
2. Ask: "Have you tried this version in the game, and does everything on the test list
   work?" Do not publish until the answer is yes. If more people should try it first (a
   friend, another computer): make a test version as described in
   `references/test-releases.md`. Do not count the answer until the addon has also been
   tried with different kinds of characters and situations
   (`../wow-new-addon/references/test-loop.md`, "Try different situations"): an error that
   only hits some characters, e.g. those with a special bag, does not show on the test
   character. If the first upload is urgent before the test is done: tick "publish
   manually once approved" (step 7) rather than releasing an untested file.
3. Go through Blizzard's policy and CurseForge's rules in `references/curseforge.md`.
   Nothing may require payment, and donation links belong only at the bottom of the
   project page, never in the game.

## 3. Prepare the files

Create or update the following in the addon folder. Show the texts to the user before you
save them.

| File | Template | Content |
|---|---|---|
| `LICENSE` | `LICENSE.template` | MIT unless the user wants something else |
| `CHANGELOG.md` | `CHANGELOG.md.template` | One line per change, newest version first, in English |
| `README.md` | `README.md.template` | The project description in English – used on both CurseForge and GitHub |
| The TOC file | – | `## Version:` set to the version being released, e.g. `1.0.0` |

- **Version number**: suggest `1.0.0` for the first public version. Then explain the
  format: the last number for fixes (`1.0.1`), the middle number for new features
  (`1.1.0`) and the first number for big changes (`2.0.0`).
- **The name**: check it against CurseForge's naming rules in `references/curseforge.md`
  and search CurseForge for the name, so that it does not exist already.
- **The changelog for the first version**: if the addon has only existed as test versions,
  merge everything under `## Unreleased` and older sections that were never released into
  one section, e.g. `## 1.0.0 (2026-11-09)` with the line "First public release." and a
  short list of what the addon does. Players do not care about changes between test
  versions.
- **Logo**: CurseForge needs an own square PNG image, at least 400×400 pixels. WoW icons,
  the game's logo, other people's images and images that are only one color or a gradient
  are not approved. If the user has none: offer to draw a proposal as described in
  `references/curseforge.md` (the section Logo). Save it in the addon's `.design/`.
- **Screenshots** (recommended): see the section Screenshots in `references/curseforge.md`.

## 4. Write the texts for the project page

Put together everything the user is to fill in, in a block that can be copied:

```
Name:        <unique English name, without "WoW", "Addon" or version numbers>
Summary:     <one sentence about what the addon does>
Class:       Addons
Main category:        <from the list in curseforge.md>
Additional categories: <at most four, or none>
License:     MIT License
Description: <the contents of README.md>
```

Check the texts against the moderation rules in `references/curseforge.md`. Also save the
block in the addon's `.design/curseforge-page.md`, together with the fields for the first
file (step 7), so that the user can open it while filling in.

## 5. Build the zip file

```bash
node "<this skill's folder>/scripts/package-addon.mjs" "<addon folder>"
```

The script puts `<AddonName>-<version>.zip` in `<addon folder>/.release/`. The addon
folder lies directly in the zip file, and development files (`AGENTS.md`, `CLAUDE.md`,
hidden files) are left out. Show the list of files the script prints, and say where the
zip file is.

**On a Mac** folders starting with a dot (`.release`, `.design`) do not show in Finder or
in the browser's file picker. Offer to copy the zip file and the logo to the user's
Downloads folder (`~/Downloads`) – the script does that with `--downloads`. Tip for the
user: ⌘ + Shift + G in a file picker accepts a whole path, even to hidden folders.

## 6. Let the user create the project

Go through the steps with the user, one at a time. Ask for a screenshot when they are
unsure, and answer with exactly what to write in each field. The form changes sometimes –
go by the screenshot, and correct `references/curseforge.md` if something has been
renamed.

1. Log in or create an account on curseforge.com and accept the terms for authors.
2. Open the Authors Console (authors.curseforge.com) and click **Create A Project**. The
   form has four steps: **Choose Game** (World of Warcraft), **General**, **Description**
   and **License**.
3. **General**: name, logo, summary, category, **Allow Comments** on and **Unlisted
   project** off (otherwise the addon does not show in search). Skip Social Links if the
   repository is private.
4. **Description**: choose Markdown if possible, and paste `README.md`. Give the text in a
   code block in the chat, so that it is easy to copy.
5. **License**: MIT License or what the user chose.

When the project is created it has the tabs Description, General, License, Files, Source,
Media, Default Relations, Members and Issues. The project is not visible to others until
it is approved.

- **Media**: the screenshots (see `references/curseforge.md`).
- **Source**: a link to the GitHub repository, only if the repository is public.
- **Default Relations**: dependencies that apply to all files (see step 7).
- **Members** and **Issues** are usually not needed.

## 7. Let the user upload the first file

Under the tab Files, **Add File**:

| Field | Value |
|---|---|
| File | the zip file from step 5 |
| Display name | `<AddonName> <version>`, e.g. `BagCounter 1.0.0` |
| Publishing | "I would like to publish this file manually once approved" – tick it if the user has not finished trying it. The file is reviewed, but released only when the user publishes it. |
| Game version | the version from `## Interface:`, e.g. `120105` → `12.1.5`, `16001` → `1.60.1` (WoW Forever) |
| Release type | **Release** – the project shows in the app only once there is a Release file |
| Changelog | the section for the version in `CHANGELOG.md`, in a code block in the chat |
| Related projects | **Add related project** → search for the name → choose the type. See below. |

The type of dependency:

- **Optional Dependency** – the addon uses the other addon if it is there (e.g.
  `## OptionalDeps:` in the TOC file). The usual one.
- **Required Dependency** – the CurseForge app installs the other addon for everyone who
  downloads yours. Only when the addon does not work without it (`## Dependencies:`).
- **Embedded Library** – a library in the addon's `Libs/`.

Check that it is the right project (name, author and id) before the user picks it.

The file then gets the status "Under Review". Explain that moderation can take a few days,
and that CurseForge sends a notice if something needs to change. If they ask for changes:
help the user fix what is asked. Never delete the project to upload it again.

## 8. After approval

1. Ask the user for the project's id. It is in the box "About Project" on the project
   page.
2. Add `## X-Curse-Project-ID: <id>` to the TOC file.
3. Fill in the section Publishing in `AGENTS.md`: address, id, date and how new versions
   are released.
4. Offer automatic releases as described in `references/automation.md`. Recommend it if
   the user has the addon on GitHub or wants it there, and that the build is first tried
   without uploading. Explain the two tracks on GitHub: clean versions (`v1.1.0`) are
   uploaded by the workflow, test versions (`v1.1.0-alpha1`) are added by hand as
   pre-releases.

## 9. Release a new version

Do this for every new version, even when it is only about a new patch:

1. **The changes are tried in the game** and `wow-check --release` gives no errors.
   If the addon has `.wow-check/`: run `check-game.mjs --save` and commit
   `game-baseline.json` with the version, so that the next patch check compares against
   what was released. (Tidy Pack 1.3.0 was released without it, and the next run showed
   17 names as "new in the addon".)
2. **New patch?** Follow `../wow-maintain/references/patch-update.md`: new Interface
   number, check of changed APIs and a test in the game.
3. **The changelog**: replace the heading `## Unreleased` in `CHANGELOG.md` with the
   version number and the date, e.g. `## 1.1.0 (2026-11-20)`, or write a new section if it
   is missing. Read the section as a player would before you replace the heading: after
   many small changes the lines often contradict each other (a button first added and
   then replaced, a setting that was renamed). Then rewrite the section so that it
   describes the version as it is, preferably under New, Changed and Fixed. CurseForge
   requires a changelog for every file. Gather small fixes into one version instead of
   releasing many small ones – CurseForge does not allow updates that barely change
   anything.
4. **Release the version**:
   - **By hand**: raise `## Version:` in the TOC file, build the zip file (step 5) and let
     the user upload it under Files (step 7).
   - **Automatically**: ask the user and then create the version tag as described in
     `references/automation.md`. Follow the run until it is done.
5. **Check** that the new file shows on CurseForge and update `AGENTS.md`.
