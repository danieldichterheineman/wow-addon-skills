# Utveckling av wow-addon-skills

Den här filen är till för den som *utvecklar* pluginet (människa eller agent).
Den ingår inte i själva pluginet när det installeras.

## Vad pluginet är
- Ett kunskapspaket för AI-agenter som bygger World of Warcraft-addons, för både
  Claude Code och Google Antigravity.
- Bara kunskap: regler och skills. Inga MCP-servrar, inga verktyg. Verktyg som
  Hated WoW MCP och Context7 rekommenderas i README men installeras separat.
- Ägare: Daniel Dichter Heineman. Han programmerar inte själv – förklara ändringar
  pedagogiskt, på svenska.

## Beslut som redan är tagna
- Namn: `wow-addon-skills` för repo, plugin och marketplace. Skills har prefixet
  `wow-` eftersom Antigravity inte sätter pluginets namn framför skillnamn.
- En mapp för båda verktygen:
  - `.claude-plugin/plugin.json` och `.claude-plugin/marketplace.json` (Claude Code;
    marketplacen pekar på repots rot, `"source": "./"`)
  - `.antigravity-plugin/plugin.json` (Antigravity; platsen är avsedd för repon som
    också har ett Claude-manifest)
  - `skills/` delas av båda
- Regler har en källa: `rules/wow-core.md`.
  - Antigravity läser den som regel med `trigger: glob` på `**/*.lua, **/*.toc`.
  - Claude Code har ingen regelplats i plugins, så `hooks/hooks.json` kör
    `scripts/inject-rules.mjs` vid SessionStart. Skriptet tar bort frontmattern och
    lägger in texten som `additionalContext`, men bara om projektet har en `.toc`-fil.
  - Håll reglerna korta (ungefär en sida). Detaljer hör hemma i skills.
- Skills: kort SKILL.md, fördjupning i `references/`, mallar i `assets/`.
  Beskrivningar skrivs så att de hellre aktiveras för ofta än för sällan.
- Kodstil i mallar: engelska identifierare, svenska kommentarer, Lua 5.1.
- Licens: MIT. Repot är privat tills pluginet är provat; sedan publikt.

## Arbetssätt
- Höj `version` i båda `plugin.json` vid varje ändring och håll dem lika.
- Validera före varje push:
  - `claude plugin validate --strict .`
  - `agy plugin validate --strict .` (om Antigravity CLI finns)
- Lägg aldrig en `CLAUDE.md` i repots rot – Claude Codes validator varnar för det.
  Utvecklarinstruktioner ligger här, och `.claude/CLAUDE.md` importerar den här filen.

## Status
- v0.1.1: kärnregler + `wow-addon-anatomy`, `wow-api-lookup`, `wow-new-addon`.
  Validerat med `claude plugin validate --strict` (bara varning om saknad ikon).
- Pushat till `danieldichterheineman/wow-addon-skills` (privat, gren `main`).
  Beskrivningen och README:s installationsrader är rättade.
- Provinstallerat från GitHub med `claude plugin` i terminalen: alla tre skills fanns med
  och hooken skickade reglerna bara när projektet hade en `.toc`-fil. Den installationen
  är borttagen igen. Lägg till marknadsplatsen i Claude-appen (Inställningar → Plugin →
  Lägg till) i stället. En CLI-installation syns inte där och krockar med namnet.

## Verktygsnoteringar
- `claude` i Homebrew (`/opt/homebrew/bin/claude`) är för gammal för `plugin validate`.
  Använd en nyare Claude Code-CLI.
- `agy plugin validate` har ingen `--strict`-flagga och letar efter `plugin.json` i den
  mapp man anger. `agy plugin validate .antigravity-plugin` godkänner manifestet men
  hittar inte `skills/` (de ligger i roten). Kontrollera att skills laddas vid installation.

## Nästa steg
1. Prova pluginet i en riktig session i ett addonprojekt (med `.toc`-fil): kolla att
   reglerna dyker upp och att skills aktiveras.
2. Installera i Antigravity: `agy plugin install https://github.com/danieldichterheineman/wow-addon-skills`
   och kontrollera att skills och regeln syns.
3. Lägg till en kvadratisk ikon (512–2048 px PNG) i `.claude-plugin/icon.png`.
4. Nästa skills att skriva: `wow-midnight-restrictions`, `wow-ui-frames`, sedan
   resten av listan i README.
