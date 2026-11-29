# WoW Addon Skills

A knowledge pack for building World of Warcraft addons with AI agents in **Claude Code**
and **Google Antigravity**. The plugin contains rules and skills – no tools. It describes
*how* addons are built, and the agent answers in your own language.

## How to use it

Tell the agent what you want, e.g. *"Make an addon that shows how many free slots I have
in my bags"*. The skill `wow-new-addon` takes over:

1. **Interview** – at most three short rounds of questions about what the addon should do,
   how it is shown and controlled, what it remembers, its name, languages and game version
   (retail, WoW Forever or Classic). Every question has a recommended answer.
2. **Check** – every feature is rated ✅ works, ⚠️ works with limits or ⛔ not possible,
   against Blizzard's addon policy and the Midnight restrictions.
3. **Design proposal** – with a sketch of how the addon looks in the game, if it shows
   anything on screen. You approve it before any file is created.
4. **Build** – from templates with an options page, translation support and a slash
   command. Every API is verified against current documentation.
5. **Review** – the skill `wow-check` runs a review script and a checklist, and checks that
   everything the addon uses exists in the game's own source code.
6. **Test** – the agent links the addon into the game and goes through a test list with
   you. You `/reload` and send a screenshot, and the agent compares it with the sketch and
   adjusts. Windows can be moved and resized right in the game.
7. **Publishing** (when you want) – the skill `wow-release` prepares the license,
   changelog, description and zip file, walks through CurseForge step by step and can set
   up automatic releases with GitHub Actions.
8. **Further development** – the skill `wow-maintain` handles new features, bug reports,
   new patches and saved data that changes shape, without losing the players' settings.
   After a game update a check shows only what changed in what the addon relies on –
   nothing has to be reviewed from scratch again. It can also take over someone else's
   addon: check the license, then change it directly, make your own copy under a new name
   or build an add-on addon. And it can translate an addon into the game's eleven
   languages, with a language choice in the addon and a script that checks the
   translations.

More than addons: the skill `wow-web-api` builds things outside the game with Blizzard's
Web API, e.g. a Discord bot that shows characters, Mythic+ ratings or the WoW Token price.

## Contents (v0.17.0)

| Part | Path | What it does |
|---|---|---|
| Core rules | `rules/wow-core.md` | Always apply in addon projects |
| Skill | `skills/wow-new-addon/` | Interview, check, design proposal and build of a new addon |
| Skill | `skills/wow-check/` | Review script and checklist before hand-over or publishing, and a patch check against the game's source code |
| Skill | `skills/wow-combat-and-taint/` | How an addon avoids being blocked by the game: taint, secure buttons, the game's shared boxes, bags and bank |
| Skill | `skills/wow-release/` | Publishing on CurseForge, by hand or automatically with GitHub Actions |
| Skill | `skills/wow-ui-frames/` | Tabs, menus, dialogs, icon picker, lists, options pages and key bindings with the game's own templates |
| Skill | `skills/wow-maintain/` | Changes, bug reports, new patches, migration of saved data, rebuilding other people's addons and translation |
| Skill | `skills/wow-midnight-restrictions/` | What addons may do in combat, in instances and with chat |
| Skill | `skills/wow-addon-anatomy/` | How an addon is put together and loaded |
| Skill | `skills/wow-api-lookup/` | How APIs are verified before they are used |
| Skill | `skills/wow-web-api/` | Blizzard's Web API outside the game: access, OAuth, namespaces, terms and a Discord bot template |

## How the rules are delivered

- **Antigravity** reads `rules/wow-core.md` as a real rule. It is activated when `.lua` or
  `.toc` files are in the context.
- **Claude Code** has no place for rules in plugins. A SessionStart hook
  (`hooks/hooks.json` and `scripts/inject-rules.mjs`) reads the same file and adds it to
  the context – but only when the project contains a `.toc` file. Requires Node.js.

One source, two ways of delivery: change only `rules/wow-core.md`.

## Three manifests in one repository

- `.claude-plugin/plugin.json` is read by Claude Code.
- `.antigravity-plugin/plugin.json` is read by Antigravity.
- `.claude-plugin/marketplace.json` makes the repository a marketplace, so that Claude
  Code can install straight from GitHub.

Skills live in `skills/` and are shared by both. Keep `version` the same in both
manifests and raise it with every change.

## Install

### Claude Code

```
/plugin marketplace add danieldichterheineman/wow-addon-skills
/plugin install wow-addon-skills@wow-addon-skills
```

Update later with `/plugin marketplace update wow-addon-skills`.

### Antigravity

```bash
agy plugin install https://github.com/danieldichterheineman/wow-addon-skills
```

### Develop locally

```bash
claude plugin validate --strict .        # Claude Code
claude --plugin-dir .                    # try without installing
agy plugin validate .antigravity-plugin  # Antigravity
```

## Recommended tools (installed separately)

- **Hated WoW MCP**: exact API index, events and lint
- **Context7**: documentation
- **Node.js**: needed for the rule hook in Claude Code and for the scripts in `wow-check`
  and `wow-release`
- **git**: needed for `check-game.mjs` to fetch the game's source code (`--fetch`)

The skill `wow-api-lookup` uses them when they are there and otherwise falls back to the
web.

## Planned skills

`wow-comms` (addon messages and chat) and `wow-performance`. Translation is already in
`wow-maintain`.

## License

MIT – see `LICENSE`.

Third-party code: `skills/wow-check/scripts/vendor/luaparse.cjs` is the Lua parser
[luaparse](https://github.com/fstirlitz/luaparse) 0.3.1 by Oskar Schöldström, MIT license
(see `luaparse-LICENSE.txt` in the same folder).
