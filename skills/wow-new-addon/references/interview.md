# The interview

The goal is to get everything needed for the design proposal in at most three rounds of
questions. The questions are about what the user wants to see and do in the game, never
about code – many who make addons do not program. Ask in the user's language.

## Ground rules

- **Skip what has already been said.** Read what the user has written and what an existing
  `AGENTS.md` says before you ask. Never ask about the same thing twice.
- **Always recommend.** Put the answer you recommend first and mark it "(Recommended)". The
  user should be able to answer "yes" to everything.
- **At most four questions per round.** Every question has two to four answer options. That
  suits tools for multiple-choice questions (in Claude Code `AskUserQuestion`), and the user
  can always answer with own text.
- **No jargon.** Say "an options page in the game's menu", not "Settings API". If you need
  a technical word, explain it in half a sentence.
- **No questions about what you can find out yourself.** Get the Interface number, the
  author's name (e.g. from `git config user.name`) and the like on your own and ask only if
  that fails.

## Round 1 – the idea (free text)

Skip the round if the user has already described the idea clearly.

> Tell me in your own words what the addon should do. What do you want to see or be able
> to do in the game, and in which situations – for example in cities, while questing, in
> dungeons or in combat? If you have seen something similar in another addon, feel free
> to mention it.

Then, without asking:
1. Split the idea into concrete features.
2. Rate every feature ✅/⚠️/⛔ as in step 3 of `SKILL.md`.
3. If there are ⛔ or important ⚠️: explain them briefly now and suggest alternatives, so
   that rounds 2 and 3 build on something that can be done.

If the idea is vague, ask at most two follow-up questions in free text, e.g. "Should the
number show all the time or only when you open the bag?".

## Round 2 – look, control and memory

Ask only the questions the idea does not already answer.

**Question 1 – How should the addon show?** (several choices)
- An own window you can move (Recommended when the addon shows a list or several values)
- Text or an icon on the screen that always shows
- Extra lines in the game's tooltips (the box shown when you hold the mouse over something)
- Only messages in the chat

If the addon shows something on screen, you make a sketch in the design proposal
(`sketches.md`), so that the user sees how it turns out before anything is built.

**Question 2 – How do you want to control the addon?** (several choices)
- An options page in the game's menu, under Esc → Options → AddOns (Recommended)
- A command in the chat, e.g. `/bagcounter`
- A row in the addon compartment, the button with addon icons by the minimap
- A key you choose under the key bindings

**Question 3 – Should the addon remember something between logins?**
- Yes, the same for all your characters (Recommended for settings)
- Yes, separately for each character
- Both – some things per account, others per character
- No, nothing needs to be saved

**Question 4 – Should the addon behave differently in combat?** Ask it only when a feature
got ⚠️ because of combat. Phrase the options after the feature, e.g.:
- Hide the window in combat (Recommended)
- Show it but without numbers that may not be calculated with in combat
- Make no difference (only if the feature is not affected)

## Round 3 – name, languages and game version

**Question 1 – Name.** Suggest a name based on the idea.
- `<Suggestion>` (Recommended) – becomes the folder and file name, so no spaces or letters
  outside A–Z
- `<Alternative>`

Suggest names that pass CurseForge's rules, in case the addon is published later: unique,
in English, without "WoW", "Warcraft", "Addon" or version numbers. `BagCounter` is fine,
but not `WoWBagAddon2`.

The title in the game may have spaces (`Bag Counter`). The slash command becomes the name in
lower case (`/bagcounter`), unless it clashes with a known command. Ask about the command
only if the user chose it in round 2 and the name gets long; then suggest an abbreviation.

**Question 2 – Languages in the game.** The game exists in eleven languages (see
`../../wow-maintain/references/translations.md`). If the user's own language is not one of
them, explain that players with that language play the game in English.
- English (Recommended)
- English and translated into the game's eleven languages – the addon follows the game's
  language, and the player can choose another (machine-translated, corrections welcome)
- Only the user's own language – if the game does not exist in it, only people who read it
  understand the text

The template `Locales.lua` makes all text translatable later, whatever the answer.

**Question 3 – Game version.** First check which game versions are installed: the lines in
`.build.info` (see the Interface number below) or the folders in the game folder
(question 4). If there is only one, put it first and recommend it. Otherwise retail is
recommended.
- Retail, the ordinary version of WoW (Recommended)
- WoW Forever, Blizzard's version of the original WoW (released 4 November 2026)
- A Classic version (then ask which)
- Both retail and Classic

WoW Forever (Blizzard's code name Camelot) runs on the retail client. Almost all retail
APIs exist there, and the same addon restrictions apply as in Midnight (secret values, a
blocked combat log). Forever also has its own changes and features, e.g. its own controller
mode. Write in `AGENTS.md` that the target client is WoW Forever and which version (e.g.
1.60.1), and verify APIs against the `forever` branch (skill `wow-api-lookup`).

**Question 4 – Where do you play?**
- On this computer – I link the addon into the game for you (Recommended)
- On another computer – you get a zip file to copy
- Don't know yet

Check yourself first: on macOS the game is normally in `/Applications/World of Warcraft/`,
on Windows usually in `C:\Program Files (x86)\World of Warcraft\`, with one folder per game
version: `_retail_` for retail and `_forever_` for WoW Forever (1.60.1, November 2026). The
Classic versions have their own folders. Addons live in
`<the game version's folder>/Interface/AddOns/`, and if that folder does not exist yet you
can create it. If the game version's folder exists you can ask "Do you play on this
computer?" instead.

## The Interface number

The number tells the game which version the addon is built for. If it is wrong the addon
is marked out of date. Get it in this order and write in `AGENTS.md` where it came from:

1. **From the game**: ask the user to type `/dump select(4, GetBuildInfo())` in the chat and
   tell you the number.
2. **From the installation**: the file `.build.info` in the game folder
   (`World of Warcraft/`) has one line per installed game version, with the version, e.g.
   `12.1.5.70783`. The Interface number is formed as `12 * 10000 + 1 * 100 + 5 = 120105`.
   Check the product in the line's last column: `wow` is retail and `wowf` is WoW Forever
   (e.g. `1.60.1.70862`, which gives `1 * 10000 + 60 * 100 + 1 = 16001`).
3. **From the web**: the page "TOC format" on warcraft.wiki.gg lists current values for all
   game versions, WoW Forever included. The version in Blizzard's own source code also
   shows in the commit messages in the GitHub repository `Gethe/wow-ui-source` and is
   worked out the same way: the `live` branch for retail (e.g. `12.1.5 (70783)` → 120105)
   and the `forever` branch for WoW Forever (e.g. `1.60.1 (70862)` → 16001).

Never take the number from your memory.

## Publishing

Ask only if the user brings up sharing the addon with others. Build the addon to the end
first, and then follow the skill `wow-release`. Otherwise you build the addon for the
user's own use.

## After the interview

Go on to the design proposal (step 4 in `SKILL.md`). The answers and decisions are written
into the section Decisions in the addon's `AGENTS.md`.
