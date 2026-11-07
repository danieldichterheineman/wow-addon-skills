# WoW Addon Skills

Ett kunskapspaket för att bygga World of Warcraft-addons med AI-agenter i **Claude Code**
och **Google Antigravity**. Pluginet innehåller regler och skills – inga verktyg. Det
beskriver *hur* man bygger addons.

## Innehåll (v0.1.0)

| Del | Sökväg | Vad den gör |
|---|---|---|
| Kärnregler | `rules/wow-core.md` | Gäller alltid i addonprojekt |
| Skill | `skills/wow-addon-anatomy/` | Hur ett addon är uppbyggt och laddas |
| Skill | `skills/wow-api-lookup/` | Hur API:er verifieras innan de används |
| Skill | `skills/wow-new-addon/` | Skapar ett nytt addon från mallar |

## Så levereras reglerna

- **Antigravity** läser `rules/wow-core.md` som en riktig regel. Den aktiveras när
  `.lua`- eller `.toc`-filer finns i kontexten.
- **Claude Code** har ingen plats för regler i plugins. En SessionStart-hook
  (`hooks/hooks.json` och `scripts/inject-rules.mjs`) läser samma fil och lägger in den
  i kontexten – men bara när projektet innehåller en `.toc`-fil. Kräver Node.js.

En källa, två leveranssätt: ändra bara i `rules/wow-core.md`.

## Tre manifest i samma repo

- `.claude-plugin/plugin.json` läses av Claude Code.
- `.antigravity-plugin/plugin.json` läses av Antigravity.
- `.claude-plugin/marketplace.json` gör repot till en marketplace, så att Claude Code kan installera direkt från GitHub.

Skills ligger i `skills/` och delas av båda. Håll `version` lika i båda manifesten och
höj den vid varje ändring.

## Installera

### Claude Code

```
/plugin install wow-addon-skills --marketplace danieldichterheineman/wow-addon-skills
```

Eller i två steg:

```
/plugin marketplace add danieldichterheineman/wow-addon-skills
/plugin install wow-addon-skills@wow-addon-skills
```

Uppdatera senare med `/plugin marketplace update wow-addon-skills`.

### Antigravity

```bash
agy plugin install https://github.com/danieldichterheineman/wow-addon-skills
```

### Utveckla lokalt

```bash
claude plugin validate .                 # Claude Code
claude --plugin-dir .                    # testa utan att installera
agy plugin validate --strict .           # Antigravity
```

## Rekommenderade verktyg (installeras separat)

- **Hated WoW MCP**: exakt API-index, events och lint
- **Context7**: dokumentation

Skillen `wow-api-lookup` använder dem när de finns och faller annars tillbaka på webben.

## Planerade skills

`wow-ui-frames`, `wow-saved-variables`, `wow-combat-and-taint`,
`wow-midnight-restrictions`, `wow-comms-and-locale`, `wow-performance`, `wow-check`,
`wow-debug`, `wow-patch-update`, `wow-release`

## Licens

MIT – se `LICENSE`.
