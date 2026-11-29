---
name: wow-maintain
description: >-
  Develops and maintains an existing World of Warcraft addon: new features and changes,
  bugs and bug reports from players, updating for a new patch, and saved data that changes
  shape (migration) – without losing the players' settings. Use this skill when the user
  wants to add, change or remove something in an addon that already exists, when
  something has stopped working, when a player has reported a bug or asked for something,
  when a new patch has arrived, when the addon shows as "out of date", when an addon not
  made with this plugin is to be taken over, when the user wants to download someone
  else's addon and change it, rescue it or make their own version of it, and when the
  addon is to be translated into the game's languages or get a language choice – even if
  the user only describes what should be different.
---

# Developing an addon further

**Core rules first.** If you have not read them in this session, read
`../../rules/wow-core.md` (relative to this skill's folder) before anything else, and follow
them throughout the work.

An addon that other players use must keep working for them: their saved settings must
never be lost, and every new version must be tried and described in the changelog. If
the user does not program, explain plainly what you change and why.

Files in this skill:

| File | When you read it |
|---|---|
| `references/saved-data.md` | As soon as a change touches what the addon saves between logins |
| `references/bug-reports.md` | For errors, error messages and bug reports from players |
| `references/patch-update.md` | When the game has been updated, a new patch is on the way, or the user wonders whether something changed in the game |
| `references/existing-addons.md` | When the addon was made by someone else: license, download and the choice between changing it directly, making an own copy or building an add-on addon |
| `references/translations.md` | When the addon is to be translated, the player should be able to choose a language, or a text in the code changes in a translated addon |

## 1. Read the addon

1. Read the addon's `AGENTS.md`, `CHANGELOG.md` and the TOC file (version, Interface and
   SavedVariables).
2. **Was the addon made by someone else** (e.g. downloaded from CurseForge): follow
   `references/existing-addons.md` first – the license and the choice of approach come
   before anything else.
3. **Is `AGENTS.md` missing**: map the addon first. Read every file in TOC order and write
   an `AGENTS.md` based on the template in `../wow-new-addon/assets/AGENTS.md.template`:
   purpose, features, files, what is saved and how, events, commands and a test list. Show
   the summary to the user.
4. Run the skill `wow-check` to see the state before you change anything. If the addon has
   `.wow-check/`: also run `check-game.mjs --fetch`, so you know whether the game has
   changed since the state was saved. If the folder is missing: create it as described in
   `references/patch-update.md`.
5. If the project uses git: check that nothing is uncommitted. If it does not use git:
   suggest `git init` and a first commit, so that every change can be undone. Ask first.

## 2. What is it about?

| The user wants | Do this |
|---|---|
| A new feature, or to change or remove something | Step 3 |
| To fix something that does not work, or answer a bug report | `references/bug-reports.md`, then steps 4–6 |
| To change, rescue or make an own version of someone else's addon | `references/existing-addons.md`, then steps 3–6 |
| To update for a new patch | `references/patch-update.md`, then steps 5–6 |
| To translate the addon, or let the player choose a language | `references/translations.md`, then steps 4–6 |
| To publish a new version | Step 6 |

## 3. Change or add a feature

1. **Understand the wish.** Ask only the questions needed, with a recommended answer, as
   in `../wow-new-addon/references/interview.md`. If the wish comes from a player: the user
   decides whether it is done.
2. **Rate** the new or changed feature ✅/⚠️/⛔ as in step 3 of `wow-new-addon`, with the
   skill `wow-midnight-restrictions` for everything that touches combat, instances and chat.
3. **Give a short proposal** in everyday words: what the player notices, which files
   change, and whether saved data is affected. If the look changes: update or make a
   sketch as described in `../wow-new-addon/references/sketches.md` and show it. Wait for
   a yes.
4. **Is saved data affected?** Follow `references/saved-data.md`. A new setting with a
   default is usually enough. If something already saved changes or disappears, a
   migration is needed.
5. Go on to step 4.

## 4. Build and review

1. Do one thing at a time. Verify every API with the skill `wow-api-lookup`. If the change
   touches the game's windows, secure buttons, bags or bank: read the skill
   `wow-combat-and-taint` first, and add what the change relies on in the game's code to
   `.wow-check/watch.txt`.
2. Run `wow-check` and fix what it finds. `check-game.mjs` shows whether something new the
   addon uses is missing in the game version; save the state with `--save` when the change
   is done.
3. Update `AGENTS.md`: the feature list, decisions with dates, the section Saved data and
   the test list (add a test for every new feature and every fixed bug).
4. Write the change in `CHANGELOG.md` under the heading `## Unreleased` at the top, in
   English and in words players understand. The heading is replaced by the version number
   when the version is released.
5. If the project uses git: commit with a clear message. Push only after a yes.

## 5. Test in the game

Follow `../wow-new-addon/references/test-loop.md`: ask for a screenshot when the look has
changed, and compare it with the sketch. Ask the user to `/reload` and try:
- what is new or fixed
- the rest of the test list in `AGENTS.md`, so that nothing else has broken
- with the saved settings from the previous version, if saved data is affected (see
  `references/saved-data.md`)
- in combat, for everything that is ⚠️

Wait for feedback before drawing conclusions.

## 6. Release a new version

If the addon is published, follow step 9 in the skill `wow-release`. Choose the version
number like this:

| The change | Example |
|---|---|
| Only fixes | `1.2.0` → `1.2.1` |
| New features, nothing disappears | `1.2.1` → `1.3.0` |
| Something disappears or behaves completely differently | `1.3.0` → `2.0.0` – explain clearly in the changelog |

Feel free to gather several small changes into one version. CurseForge does not allow
updates that barely change anything.
