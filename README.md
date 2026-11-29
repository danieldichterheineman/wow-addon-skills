# WoW Addon Skills

Ett kunskapspaket för att bygga World of Warcraft-addons med AI-agenter i **Claude Code**
och **Google Antigravity**. Pluginet innehåller regler och skills – inga verktyg. Det
beskriver *hur* man bygger addons.

## Så använder du det

Säg till agenten vad du vill ha, t.ex. *"Skapa ett addon som visar hur många lediga
platser jag har i väskorna"*. Skillen `wow-new-addon` tar över:

1. **Intervju** – högst tre korta rundor frågor om vad addonet ska göra, hur det ska
   synas och styras, vad det ska komma ihåg, namn, språk och spelversion (retail, WoW
   Forever eller Classic). Varje fråga har ett rekommenderat svar.
2. **Kontroll** – varje funktion klassas som ✅ fungerar, ⚠️ fungerar med begränsningar
   eller ⛔ går inte, mot Blizzards addonpolicy och Midnight-restriktionerna.
3. **Designförslag** – med en skiss av hur addonet ser ut i spelet, om det visar något
   på skärmen. Du godkänner innan någon fil skapas.
4. **Bygge** – från mallar med inställningssida, översättningsstöd och slash-kommando.
   Varje API verifieras mot aktuell dokumentation.
5. **Granskning** – skillen `wow-check` kör ett granskningsskript och en checklista, och
   kontrollerar att allt addonet använder finns i spelets egen källkod.
6. **Test** – agenten länkar in addonet i spelet och går igenom en testlista med dig. Du
   gör `/reload` och skickar en skärmbild, och agenten jämför med skissen och justerar.
   Fönster går att flytta och ändra storlek på direkt i spelet.
7. **Publicering** (när du vill) – skillen `wow-release` förbereder licens, ändringslogg,
   beskrivning och zip-fil, går igenom CurseForge steg för steg och kan sätta upp
   automatisk publicering med GitHub Actions.
8. **Vidareutveckling** – skillen `wow-maintain` tar hand om nya funktioner, felrapporter,
   nya patchar och sparad data som byter form, utan att spelarnas inställningar går
   förlorade. Efter en uppdatering av spelet visar en kontroll bara det som har ändrats i
   det addonet bygger på – inget behöver granskas från början igen. Den kan också ta över någon annans addon: kontrollera licensen, och ändra
   det direkt, göra en egen kopia med nytt namn eller bygga ett tilläggsaddon. Och den kan
   översätta ett addon till spelets elva språk, med ett språkval i addonet och ett skript som
   kontrollerar översättningarna.

Mer än addons: skillen `wow-web-api` bygger saker utanför spelet med Blizzards Web API, t.ex.
en Discord-bot som visar karaktärer, Mythic+-betyg eller WoW Tokens pris.

## Innehåll (v0.16.0)

| Del | Sökväg | Vad den gör |
|---|---|---|
| Kärnregler | `rules/wow-core.md` | Gäller alltid i addonprojekt |
| Skill | `skills/wow-new-addon/` | Intervju, kontroll, designförslag och bygge av ett nytt addon |
| Skill | `skills/wow-check/` | Granskningsskript och checklista före överlämning eller publicering, och patchkontroll mot spelets källkod |
| Skill | `skills/wow-combat-and-taint/` | Hur ett addon undviker att spelet blockerar det: taint, säkra knappar, spelets delade rutor, väskor och bank |
| Skill | `skills/wow-release/` | Publicering på CurseForge, för hand eller automatiskt med GitHub Actions |
| Skill | `skills/wow-ui-frames/` | Flikar, menyer, frågerutor, ikonväljare, listor, inställningssidor och tangentbindningar med spelets egna mallar |
| Skill | `skills/wow-maintain/` | Ändringar, felrapporter, nya patchar, migrering av sparad data, ombyggnad av andras addons och översättning |
| Skill | `skills/wow-midnight-restrictions/` | Vad addons får göra i strid, i instanser och med chatt |
| Skill | `skills/wow-addon-anatomy/` | Hur ett addon är uppbyggt och laddas |
| Skill | `skills/wow-api-lookup/` | Hur API:er verifieras innan de används |
| Skill | `skills/wow-web-api/` | Blizzards Web API utanför spelet: tillgång, OAuth, namnrymder, villkor och en mall för en Discord-bot |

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
claude plugin validate --strict .        # Claude Code
claude --plugin-dir .                    # testa utan att installera
agy plugin validate .antigravity-plugin  # Antigravity
```

## Rekommenderade verktyg (installeras separat)

- **Hated WoW MCP**: exakt API-index, events och lint
- **Context7**: dokumentation
- **Node.js**: krävs för regel-hooken i Claude Code och för skripten i `wow-check` och `wow-release`
- **git**: krävs för att `check-game.mjs` ska kunna hämta spelets källkod (`--fetch`)

Skillen `wow-api-lookup` använder dem när de finns och faller annars tillbaka på webben.

## Planerade skills

`wow-comms` (addonmeddelanden och chatt) och `wow-performance`. Översättning finns redan i
`wow-maintain`.

## Licens

MIT – se `LICENSE`.

Tredjepartskod: `skills/wow-check/scripts/vendor/luaparse.cjs` är Lua-tolkaren
[luaparse](https://github.com/fstirlitz/luaparse) 0.3.1 av Oskar Schöldström, MIT-licens
(se `luaparse-LICENSE.txt` i samma mapp).
