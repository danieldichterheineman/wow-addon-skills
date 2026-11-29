# Utveckling av wow-addon-skills

Den här filen är till för den som *utvecklar* pluginet (människa eller agent).
Den ingår inte i själva pluginet när det installeras.

## Vad pluginet är
- Ett kunskapspaket för AI-agenter som bygger World of Warcraft-addons, för både
  Claude Code och Google Antigravity.
- Bara kunskap: regler och skills. Inga MCP-servrar, inga verktyg. Verktyg som
  Hated WoW MCP och Context7 rekommenderas i README men installeras separat.
- Ägare: Daniel Dichter Heineman. Ägaren programmerar inte själv – förklara ändringar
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
  - Claude Code har ingen regelplats i plugins. Varje SKILL.md (utom `wow-web-api`) börjar
    därför med att läsa `../../rules/wow-core.md`. Hooken (`hooks/hooks.json` och
    `scripts/inject-rules.mjs`) togs bort i v0.18.0, eftersom Anthropics katalog bara tar emot
    hookar från verifierade organisationer (se Katalogen nedan).
  - Håll reglerna korta (ungefär en sida). Detaljer hör hemma i skills.
- Skills: kort SKILL.md, fördjupning i `references/`, mallar i `assets/`.
  Beskrivningar skrivs så att de hellre aktiveras för ofta än för sällan.
- Språk (beslut 2026-11-29, inför Anthropics katalog): allt i pluginet är på engelska –
  regler, skills, references, mallarnas kommentarer, skriptens meddelanden, README och
  manifest. Agenten svarar på användarens språk ("explain in the user's language"), och
  "användaren programmerar inte" är omskrivet till "om användaren inte verkar programmera".
  Bara den här filen (DEVELOPMENT.md, för den som utvecklar pluginet) är kvar på svenska. Kodstil
  i mallar: engelska identifierare och kommentarer, Lua 5.1, text i spelet via `ns.L`.
  Platshållaren `{{NOTES_SV}}` heter nu `{{NOTES_DOC}}` (meningen på `AGENTS.md`:s språk).
  Skriptens rubriker är engelska: `✖ ERROR`, `⚠ WARNING`, `ℹ TIP`, `Done: …`, och i
  `check-game.mjs` `✖ MISSING IN THE GAME'S CODE`, `⚠ CHANGED IN THE GAME`, `ℹ ONLY IN THE
  GAME'S OWN CALLS` m.fl. Markeringarna i `wow-combat-and-taint` heter `[game]` och `[source]`.
  `check-game.mjs` byter det gamla delnamnet "(utanför funktionerna)" i sparade lägen mot
  "(outside the functions)" när filen läses, så att äldre `.wow-check/` fungerar.
- `wow-new-addon` arbetar i ordningen: läs reglerna → intervju (högst tre rundor, alltid
  ett rekommenderat svar) → klassa funktioner ✅/⚠️/⛔ → godkänt designförslag → bygge
  → `wow-check` → överlämning och test. Skillen läser `rules/wow-core.md` först, som alla skills.
- `wow-check` har ett granskningsskript i Node (`skills/wow-check/scripts/check-addon.mjs`)
  som läser Lua med den inbäddade tolkaren luaparse 0.3.1 (MIT,
  `skills/wow-check/scripts/vendor/`). Den ger syntaxkontroll enligt Lua 5.1 och exakt
  kontroll av globala variabler på alla datorer, utan installation. Filen är oförändrad
  från npm-paketet; källa och kontrollsumma står i `vendor/README.md`. Byt den bara mot
  en ny version efter att ha kontrollerat kontrollsumman och läst igenom koden.
- `wow-release` publicerar på CurseForge: första versionen laddas upp för hand av
  användaren (Claude förbereder allt och bygger zip-filen med
  `skills/wow-release/scripts/package-addon.mjs`), senare versioner för hand eller med
  GitHub Actions och BigWigs packager. Användaren skapar själv konton och API-nycklar,
  och Claude frågar före varje uppladdning och push av tagg. Betalfunktioner (Premium,
  early access) används aldrig, eftersom Blizzards policy förbjuder dem.
- Skisser: `wow-new-addon/references/sketches.md` och `assets/sketch.html.template`
  (en fristående HTML-sida i WoW-stil, 1366 × 768 enheter som spelets gränssnitt vid
  skala 1). Skissen sparas i addonets `.design/`, som aldrig följer med i paketet.
  Testloopen (`references/test-loop.md`): `/reload`, skärmbild, jämförelse med skissen,
  justering med reglage och `/run`. `Window.lua.template` ger ett flyttbart fönster med
  sparad position, storlek och låsning på inställningssidan.
- `wow-maintain` tar hand om befintliga addon: ändringar (kort förslag före kod),
  felrapporter, nya patchar och migrering av sparad data. `Core.lua`-mallen har
  `DATA_VERSION`, `migrations` och `migrate()` från början, och ändringar samlas under
  `## Unreleased` i `CHANGELOG.md` tills en version släpps. `check-addon.mjs --apis` listar
  alla API:er och events ett addon använder.
- Språk (`wow-maintain/references/translations.md`, provat i Tidy Pack 2026-11-15): engelskan är
  nyckeln i `L["..."]`, en fil per språk i `Locales/` via `ns.AddTranslation`, Automatic följer
  `GetLocale()` och ett val sparas i `ns.db.language` (bytet gäller efter `/reload`, `C_UI.Reload`).
  Spelets elva språk (WowLocale), ingen svenska. Inga texter byggs när en fil laddas. `%s`/`%d` i
  samma ordning, "Alt-" före ordet för klick, knappar som växer med texten. `check-locales.mjs`
  kontrollerar översättningarna och skriver ut texterna med `--keys`.
- Andras addons (`wow-maintain/references/existing-addons.md`): licensen först, sedan
  färdig zip i stället för källkod, kartläggning med `--apis` och `--names`, och ett av
  tre sätt – ändra direkt (eget bruk), egen kopia med nytt namn (allt i `--names` döps om,
  projekt-id tas bort) eller tilläggsaddon med `## Dependencies` och `hooksecurefunc`.
  Bibliotek i `Libs/` kontrolleras inte för globaler och listas inte av `--names`.
- Blizzards policy ligger i `skills/wow-new-addon/references/blizzard-policy.md`;
  CurseForges regler i `skills/wow-release/references/curseforge.md`.
- Fakta om API:er och TOC-formatet verifieras mot Blizzards källkod (GitHub-repot
  `Gethe/wow-ui-source`, gren `live`) och warcraft.wiki.gg, och skrivs med den version
  de gäller för.
- WoW Forever (släppt 2026-11-04, Blizzards kodnamn Camelot) körs på retail-klienten och
  granskas som retail: Interface 16001 (1.60.1), TOC-suffixen `_Forever`/`_Camelot` i
  familjen `_Mainline`, spelmappen `_forever_` och produkten `wowf` i `.build.info`.
  Forevers fakta verifieras mot grenen `forever`, där mappar som heter `Camelot` är
  Forevers egna ändringar. Läget för handkontroll (`InputUtil.IsGamepadUIEnabled`,
  `GamepadMode`) finns bara i Forever, inte i retail.
- `wow-ui-frames` samlar spelets egna mallar för gränssnitt: flikar (`TabSystemTemplate`),
  menyer (`DropdownButton`, `MenuUtil`), frågerutor (`DefaultPanelFlatTemplate`, aldrig
  `StaticPopup`), ikonväljaren, rullande listor, egna inställningssidor och
  `Bindings.xml`. Allt kontrollerat i både `live` (12.1.5) och `forever` (1.60.1).
  Byggstenar som inte är gränssnitt (föremål, handlare, robusthet) ligger kvar i
  `building-blocks.md`.
- `wow-release` utgår från CurseForges formulär som det såg ut 2026-11-09 (Create Project:
  Choose Game → General → Description → License; "Unlisted project" i stället för
  "Experimental"; uppladdningens "publish manually once approved"). Claude får rita en
  logga (SVG → PNG med Chrome utan fönster). Testversioner före publiceringen läggs som
  förhandsversioner på GitHub (`references/test-releases.md`). `package-addon.mjs
  --downloads` kopierar zip-filen och loggan till Hämtade filer.
- Automatisk publicering (`wow-release/references/automation.md`, `assets/release.yml.template`):
  mallen startar bara för rena versionstaggar (`vN.N.N`, GitHubs filter där `+` betyder en
  eller flera av föregående tecken), så testtaggar som `-alpha1` förblir förhandsversioner
  på GitHub och går inte till CurseForge; byt filtret till `'**'` för ett enda flöde.
  Versionen i TOC-filen är ett fast nummer, med ett kontrollsteg som stoppar körningen om
  taggen inte stämmer (alternativet `@project-version@` är beskrivet). Packagerns skript
  kräver bash 4.3 (Macens är 3.2), så provbygget görs helst på GitHub med
  `assets/package-check.yml.template` (manuell körning, flaggan `-d`, ingen nyckel); `brew
  install bash` är alternativet. Båda kräver användarens ja. Provet för Tidy Pack
  (2026-11-10) gav samma filer som `package-addon.mjs`, byte för byte lika med `-u` (annars
  skriver packagern CRLF), och Forever kändes igen (1.60.1). Packagern känner igen Forever (Interface 16xxx,
  spelversionstyp 88568) och uppdaterar en befintlig GitHub-release i stället för att
  skapa en ny.
- Felsökning med spelets egna filer (`wow-maintain/references/bug-reports.md`, avsnitt 4):
  konsolloggen `WTF/SavedVariables/Blizzard_Console.lua`, `AddOns.txt`, `Logs/` och eventen
  `ADDON_ACTION_FORBIDDEN`/`ADDON_ACTION_BLOCKED` (funktionens namn skrivs i chatten).
  Rutan "blocked from an action" ska besvaras med Ignore, inte Disable.
- Utseende (`wow-ui-frames/references/polish.md`): utvärdera efter skärmbilder, välj några
  åtgärder, bygg och be om nya bilder. `InsetFrameTemplate` som solid bakgrund, tomma lägen
  med text och knapp, en synlig menyknapp på varje rad i stället för bara högerklick.
- `wow-web-api` (Blizzards Web API utanför spelet): portalen heter nu
  community.developer.battle.net (develop.battle.net omdirigerar). Sidorna byggs med
  JavaScript, så läs dem med webbläsaren i stället för WebFetch. Fakta hämtade 2026-11-11:
  Authenticator krävs, högst 50 klienter, `oauth.battle.net/token`, nyckeln gäller 24 timmar,
  36 000 anrop i timmen och 100 i sekunden, namnrymder för retail och tre Classic-varianter
  (inga för Forever). Villkoren (2019-10-01): inga betalfunktioner, Blizzard som källa, inga
  Blizzard-varumärken i namnet, högst 30 dagars lagring, integritetspolicy. Mallen
  `assets/discord-bot/` (discord.js 14, Node 20.6+ med `--env-file`) har `blizzard.js` som
  är provad med en låtsas-fetch; boten själv är inte körd mot Discord.
- Patchkontroll (`skills/wow-check/scripts/check-game.mjs`, 2026-11-14): läser Blizzards
  källkod (`Gethe/wow-ui-source`, gren `live` eller `forever` efter TOC-filens Interface),
  räknar ut vilka filer spelversionen laddar ur Blizzards TOC-villkor, slår upp allt addonet
  använder och sparar fingeravtryck (sha1 av koden eller dokumentationsblocket) i addonets
  `.wow-check/game-baseline.json`. Nästa körning visar bara det som saknas eller ändrats,
  med raderna som skiljer (det gamla läget läses ur git, hämtas med `--fetch`).
  `.wow-check/watch.txt` (skrivs för hand) bevakar funktioner, filer och mappar som addonet
  bygger på utan att anropa dem; `ignore <namn>` tystar ett namn. Källkoden hämtas till
  `~/.cache/wow-addon-skills/wow-ui-source-<gren>`. Blizzards `break;` byts mot `break `
  innan tolkaren läser filen (luaparse godtar inte semikolonet; 217 av 2 383 filer).
  Provat: Tidy Pack mot Forever 70707 → 70938 (två riktiga ändringar i bevakade filer),
  konstgjorda ändringar (omdöpt API, ändrat fält i en struktur, nytt eventargument, ändrat
  `Enum`-värde, borttagen mall, hook och metod), testaddonet från mallarna mot retail
  12.1.5 och Forever 1.60.1, och `--fetch` från noll (ungefär 60 MB, 7 sekunder).
  Kan inte se: bilder (atlas), fält på tabeller som en funktion lämnar tillbaka, ändrat
  beteende i spelets motor.
  Metoder utan dokumentation (2026-11-15): en metod som inte står i Blizzards genererade
  dokumentation räknas som befintlig om spelets egen kod anropar den med kolon
  (`x:Namn(...)`, `x:Namn"..."`, `x:Namn{...}`) i de laddade filerna – i Lua läses anropen ur
  tolkarens träd, i XML:s skript ur texten. Gäller `:Namn` på lokala variabler, medlemmar
  på spelets globala objekt och hooks på lokala ramar. Sådana metoder visas under
  "ℹ BARA I SPELETS EGNA ANROP" med första stället och antalet anrop, och får inget
  fingeravtryck. Bakgrund: `GameTooltip:SetBagItem` och `:AddDoubleLine` flaggades som
  saknade i Tidy Pack 1.2.0. Provat: Tidy Pack utan sina två `ignore`-rader (0 saknas, båda
  under ℹ), påhittade metoder (`:Namn`, `GameTooltip.Namn`, hook) rapporteras fortfarande,
  och testaddonet från mallarna ger samma resultat som förut mot retail 12.1.5 (70783) och
  Forever 1.60.1 (70938).
- Lokala namn som används för tidigt (`check-addon.mjs`, 2026-11-17): en läsning av ett globalt
  namn som deklareras med `local`/`local function` på filens översta nivå längre ner ger en
  varning med raden för deklarationen. Tilldelningar räknas inte (de varnas redan som globaler),
  och bara deklarationer på översta nivån jämförs. Bakgrund: `canUseNavigation` och
  `updateSelectionMarker` i Tidy Packs `Gamepad.lua` (2026-11-17) som bara `check-game.mjs`
  hittade av en slump. Provat: mallarna och Tidy Pack ger 0 varningar, en kopia med felet ger
  varningen.
- Taint-kontroller i `check-addon.mjs` (2026-11-14): varning för `OpenAllBags`,
  `ToggleAllBags`, `OpenBag`, `ToggleBag`, `OpenBackpack`, `ToggleBackpack`,
  `StaticPopup_Show`, `StaticPopupDialogs`, `HelpTip:Show`, `RegisterGameMenuEscHandler`,
  `SetScript` på spelets ramar och överskrivna funktioner; tips för fält i spelets tabeller
  och för varje säker ram. Addonets egna globala namn och namngivna ramar räknas inte.
  Mallarna ger fortfarande 0 fel och 0 varningar.
- `wow-combat-and-taint` (2026-11-14): kort SKILL.md och `references/taint-patterns.md`,
  `secure-buttons.md` och `bags-and-bank.md`. Varje uppgift märkt **[spelet]** (sett i
  spelet, med datum) eller **[källkod]** (läst i bygge 1.60.1.70938, inte provat). Bygger på
  felen i Tidy Pack 2026-11-12 (väskan öppnad från addonets kod gav blockerad disenchant;
  `RegisterGameMenuEscHandler` gav blockerad Esc-meny) och granskningen 2026-11-14 (säker
  knapp på en sida i inställningarna, `HelpTip:Show`, attribut som inte återställs i
  `PostClick`, osynliga saker när en grupp saknas, reagensväskan).
- Handkontrollens markör (`wow-combat-and-taint/references/gamepad-cursor.md`, Tidy Pack 1.3.0,
  2026-11-28, bygge 1.60.1.71139): inga egna fält på knappar som markören når, värden bara via
  `SmartNavigation_*` (sparas med `SecureHelper`) utanför strid, hopp med knappar och aldrig
  funktioner, ingen `SetEnabled` på knappen under markören, en bildruta efter `SelectButton`,
  ingen meny med handkontroll, `GetBagID = nil` på egna `ItemButton` utan väska (LB/RB).
  Flikar under markören och D-pad i rader i `wow-ui-frames/references/tabs.md`; spelets layout
  för inställningssidor och "Stäng aldrig inställningarna" i `lists-and-settings.md`; flytta
  spelets fönster och raden längst ned i `polish.md`; `FrameGlow` och `SearchBoxIcon` i
  `building-blocks.md`; skärmbilder på en Mac i `wow-release/references/curseforge.md`.
- Licens: MIT. Repot är privat tills pluginet är provat; sedan publikt.

## Arbetssätt
- Höj `version` i båda `plugin.json` vid varje ändring och håll dem lika.
- Validera före varje push:
  - `claude plugin validate --strict .`
  - `agy plugin validate .antigravity-plugin` (om Antigravity CLI finns)
  - Om mallarna eller skripten ändrats: bygg ett testaddon från mallarna och kör
    `node skills/wow-check/scripts/check-addon.mjs <testaddon>` – det ska ge 0 fel och 0 varningar.
    Lägg sedan till filerna från `wow-release` och kör med `--release` och
    `node skills/wow-release/scripts/package-addon.mjs <testaddon>`.
  - Om `check-game.mjs` ändrats: kör den på testaddonet (retail och Forever) och på ett
    riktigt addon med `.wow-check/` (Tidy Pack). Gör en ändring i en kopia av spelets
    källkod och se att den syns i rapporten.
- Lägg aldrig en `CLAUDE.md` i repot – Claude Codes validator varnar för den i roten, och
  katalogen tar inte emot någon. Utvecklarinstruktioner ligger här, i `DEVELOPMENT.md` (katalogen tar inte emot en fil som
  heter AGENTS.md i roten). `.claude/CLAUDE.md` (bara
  `@../DEVELOPMENT.md`) finns lokalt men är undantagen i `.gitignore`; skapa den igen på en ny dator.
- Beslut 2026-11-29: pluginet finns bara på GitHub, inte i Anthropics katalog. Katalogen tar inte
  emot skript (`.mjs`, `.cjs`, `.js`) från konton som inte är verifierade, och skripten i `wow-check`
  och `wow-release` är en stor del av pluginet. En katalogversion utan skript valdes bort. Kan bli
  aktuellt igen med en verifierad organisation.
- Katalogen (claude.ai/directory/manage, provad 2026-11-29): kontrollen körs på grenen `main`
  vid "Validera" och sedan ungefär var sjätte timme. Konton som inte är verifierade får inte ha
  hookar, `CLAUDE.md`-filer, nycklar som kan lämna datorn (adresser som byggs med variabler i
  mallar) eller text med kommandon som hämtar och kör kod eller skickar nycklar (skriv inte ens
  programnamnen för sådan hämtning här). Nämn inte ikonfilens namn i text eller skript.
  Bara Markdown, text, JSON, YAML och PNG/JPEG/GIF/WebP/ICO godtas i repot: källorna till ikonen
  och förhandsbilden (`.design/`, SVG och HTML) är därför undantagna i `.gitignore` och finns
  bara lokalt. Kör om valideringen efter varje sådan ändring.

## Status
- v0.18.2: AGENTS.md omdöpt till DEVELOPMENT.md, eftersom katalogen inte tar emot AGENTS.md i
  roten (2026-11-29). Därefter stoppade katalogen skripten i `skills/` – se beslutet om katalogen.
- v0.18.1: `.design/` (SVG och HTML) bara lokalt, och AGENTS.md utan ord som katalogen läser som
  hämtning av kod (2026-11-29).
- v0.18.0: anpassat för Anthropics katalog (2026-11-29). Hooken borttagen; varje skill läser
  reglerna själv. `.claude/CLAUDE.md` inte längre i git. Discord-botens mall har fasta adresser per
  region, texter utan "hämta och kör"-kommandon, ikonen exporterad på nytt utan metadata.
- v0.17.1: sista granskningen före katalogen (2026-11-29). Inga e-postadresser, nycklar eller
  sökvägar i filerna (commits har GitHubs noreply-adress). Raden om ägaren är neutral. En gammal
  sökväg med datorns användarnamn finns kvar i historiken (beslut: låt den vara). Repot görs publikt.
- v0.17.0: hela pluginet översatt till engelska inför Anthropics katalog (2026-11-29). Provat:
  `claude plugin validate --strict`, testaddon från mallarna (`check-addon` med och utan
  `--release`: 0 fel, 0 varningar; `package-addon`, `find-unused`, `check-game` mot retail och
  Forever), Tidy Pack (`check-addon --release`, `check-locales`, `check-game` med det sparade
  läget: samma resultat som före översättningen) och hooken (`inject-rules.mjs`). Inte gjort:
  en konstgjord ändring i en kopia av spelets källkod (skriptets logik är oförändrad, bara
  texterna och läsningen av det gamla delnamnet).
- v0.16.1: förberett för Anthropics katalog (claude.ai/directory/manage, 2026-11-29): ikonen
  gjord till 512 × 512 (181 kB; katalogen håller filer över 256 KiB) och `icon` i
  `.claude-plugin/plugin.json`. Kraven enligt Claudes dokumentation: betalt konto, GitHub kopplat,
  licens, README på minst 40 ord, läsbar kod, högst 512 filer, publikt repo innan listningen
  visas. Användaren skickar in själv. Öppna frågor: svenska texter och "WoW" i namnet.
- v0.16.0: granskning av hela pluginet (2026-11-29). `wow-release` steg 9 sparar
  `check-game.mjs --save` före ett släpp, märkningar för det som nu är provat i spelet (flikarnas
  färg, D-pad i rader, LB/RB-blinkningen), README och Nästa steg uppdaterade, `.gitignore` för
  `.DS_Store`, oanvänd variabel i `Window.lua`-mallen borttagen.
  Ikon i samma stil som Tidy Packs logga (öppen bok: kodrader och sorterade rutor), ritad som
  SVG i `.design/` (lokalt) och gjord till PNG med Chrome utan fönster.
- v0.15.2: skärmbilder som Claude tar utan den orange ramen (användaren trycker själv, eller
  marginal mot skärmkanten och kontroll av kanterna) i `curseforge.md` (2026-11-29).
- v0.15.1: bilder i CurseForge-beskrivningen (ladda upp under Media, kopiera bildadressen,
  `![text](adress)` i Markdown) i `wow-release/references/curseforge.md` (2026-11-29).
- v0.15.0: lärdomar från Tidy Pack 1.3.0 (släppt på CurseForge 2026-11-28). Ny fil
  `wow-combat-and-taint/references/gamepad-cursor.md` (markören, LB/RB, menyer). `wow-ui-frames`:
  flikar som byter under markören och D-pad i rader (`tabs.md`), inställningssidor i spelets
  layout (`lists-and-settings.md`), att flytta spelets fönster och att rada upp raden längst ned
  (`polish.md`). `building-blocks.md`: glöden runt fönstret och sökrutans knappbild med
  handkontroll. `wow-release`: skärmbilder på en Mac. Mycket är byggt men inte provat i spelet
  än (märkt i texterna).
- v0.14.3: `check-addon.mjs` varnar när ett namn används innan sin `local`-deklaration längre ner
  i samma fil (2026-11-17, felet från Tidy Packs `Gamepad.lua`).
- v0.14.2: lärdomar från Tidy Pack 1.2.0 (släppt och godkänd på CurseForge 2026-11-15).
  `bags-and-bank.md`: butiksmarkeringen på egna rutor, bankfönstret osynligt i samma bildruta,
  `GetContainerScale` som krymper väskorna vid banken, bankens platser och väskor (provat i
  spelet). `building-blocks.md`: antal och pengar för alla karaktärer. `polish.md`: text i
  samma rad som pengarna, tooltips med samma form, andra karaktärer i en tooltip.
- v0.14.1: `check-game.mjs` räknar metoder som spelets egen kod anropar (`x:Namn(...)`) som
  befintliga, även när Blizzards dokumentation saknar dem, och visar dem under "ℹ BARA I
  SPELETS EGNA ANROP" (2026-11-15). Tidy Pack behöver inte längre sina `ignore`-rader för
  `SetBagItem` och `AddDoubleLine`.
- v0.14.0: språk och översättning från Tidy Pack (2026-11-15). Ny guide
  `wow-maintain/references/translations.md` (spelets elva språk, hur texterna byggs, regler för
  texterna, språkval i en meny med Reload Now, typsnitt, översättning och kontroll). Nytt skript
  `wow-check/scripts/check-locales.mjs`. Mallen `Locales.lua` har språkvalet (`ns.LANGUAGES`,
  `ns.SetLanguage`, `ns.AddTranslation`) och `Core.lua` har `language = "auto"` och anropar
  `ns.SetLanguage` före `ns.OnLoad`. Intervjun erbjuder översättning till spelets språk. Provat med
  ett testaddon från mallarna: 0 fel och 0 varningar, och zip-filen tar med `Locales/`.
- v0.13.1: två lärdomar från granskningen av Tidy Pack 2026-11-15 i `wow-combat-and-taint`: säkra
  knappar får inte ankras till text eller texturer (felet "Cannot anchor protected frames to
  regions"), och mallens metoder som skriver fält (`SetMatchesSearch` m.fl.) anropas bara på egna
  rutor, aldrig på spelets.
- v0.13.0: lärdomar från granskningen av Tidy Pack mot Forevers källkod (2026-11-14, bygge
  1.60.1.70938). Ny skill `wow-combat-and-taint`. Nytt skript `check-game.mjs` (finns allt i
  spelet, och vad har ändrats sedan sist) med `.wow-check/` i addonet. Taint-varningar i
  `check-addon.mjs`. Nya regler: inget får bli osynligt, fråga spelet efter listor, inga
  delade rutor, språk i publika repon, patchkontroll efter varje uppdatering av spelet.
  Uppdaterat: `wow-check`, `wow-maintain` (patchrutinen omskriven), `wow-api-lookup`
  (laddvillkor, flaggor), `wow-ui-frames` (egna tipsrutor av `HelpTipTemplate`, Esc, inga
  säkra knappar i inställningarna), `building-blocks.md` (egna rutor för saker, robusthet),
  `toc.md`, `AGENTS.md.template` och `wow-new-addon`. Alla API-namn i pluginets texter
  (188 st.) finns i Forever 1.60.1.
- v0.12.0: ny skill `wow-web-api` – Blizzards Web API (tillgång, OAuth, regioner,
  namnrymder, gränser, vilka API:er som finns, villkoren) och en mall för en Discord-bot.
- v0.11.0: lärdomar från Tidy Pack 1.0.1, som släpptes via GitHub Actions 2026-11-10 (första
  uppladdningen med Upload API:t). `wow-release`: `-n` i båda arbetsflödesmallarna (filnamn och
  visningsnamn `<Addon>-<version>`, versionen ur TOC-filen), vad uppladdningen gör och inte gör
  (beskrivningen ändras inte, varje fil granskas), läs loggen efter `Success!`, och städa
  ändringsloggen före släppet. `wow-ui-frames`: undermenyer vid skärmkanten och "ett kugghjul, tre
  punkter" i `menus.md`; i `polish.md` knapp i fönsterhuvudet (strata), text på flera rader, små
  rutor med `SetScale`, listor som öppnas en sak i taget, hur en funktion görs lätt att hitta
  (tips, märke med Alt, tooltip-rad, släppplats) och inställningssidans ordning och ord.
  `sketches.md`: skissen är ett löfte. Fakta gäller 1.60.1 och packager v2.
- v0.10.3: nytt skript `skills/wow-check/scripts/find-unused.mjs` som hittar oanvänd kod (delade
  tabellens medlemmar, odefinierade medlemmar och oanvända lokala variabler) med luaparse, och ett
  avsnitt om städning i `wow-check`. Provat på Tidy Pack (hittade bara en avsiktlig mall), på
  testaddonet från mallarna och på ett provaddon med kända fel.
- v0.10.2: fönster som kan bli stora (spelets skalning, kolumner efter behov, lika stort mellan
  flikar) i `building-blocks.md`, och luft innanför en egen bakgrund i `polish.md`.
- v0.10.1: provbygget på GitHub är gjort (Tidy Pack, 2026-11-10). Ny mall
  `package-check.yml.template`, `-u` i `release.yml.template` (Unix-radslut), och i
  `automation.md` vad provet visar (spelversion, byggtyp, filnamn) och fällan med
  `upload-artifact` och dolda mappar.
- v0.10.0: lärdomar från Tidy Pack 1.0.0–1.0.1 (2026-11-09–10). `wow-release`: tvåspårsflödet på
  GitHub (förhandsversioner för testare, rena versioner via arbetsflödet), tagg-filter och
  versionskontroll i `release.yml.template`, provbygge utan uppladdning, bash 4.3-kravet,
  att inte släppa en otestad fil. `wow-maintain`: läs spelets konsollogg, `AddOns.txt` och
  blockerade anrop själv. `wow-ui-frames`: ny `references/polish.md`. `building-blocks.md`:
  vad spelaren har på sig, spelets "Sell All Junk", att berätta när spelet stoppar addonet och
  att räkna ut innan man ankrar. `test-loop.md`: zip ersätter länken, `core.fileMode`, prova
  direkt efter `/reload` och med olika karaktärer. Fakta gäller 12.1.5, 1.60.1 och packager
  v2.7.0.
- v0.9.0: lärdomar från Tidy Pack efter v0.8.0 och den första publiceringen på
  CurseForge (2026-11-09). Ny skill `wow-ui-frames` (`references/tabs.md`, `menus.md`,
  `dialogs.md`, `lists-and-settings.md`). `building-blocks.md` har nya avsnitt om föremål,
  väskor och handlare, om robusthet (fel i chatten, arbete i bakgrunden) och mer om
  handkontrollen. `wow-release` har det nya formuläret, loggan, skärmbilder, beroenden,
  manuell publicering, testversioner och `--downloads`. Fakta gäller 12.1.5 och 1.60.1.
- v0.8.0: WoW Forever, med lärdomar från addonet Tidy Pack (repot `danieldichterheineman/TidyPack`).
  `check-addon.mjs` känner igen Forever (16001, `_Forever`/`_Camelot`), granskar det som
  retail och varnar när en `_Forever`-fil har ett annat Interface-nummer. Forever finns i
  intervjun (spelversion, spelmapp, Interface-numret ur `.build.info` och grenen
  `forever`), i steg 7 i `wow-new-addon`, i `wow-addon-anatomy/references/toc.md`
  (suffix och `[Game]`) och i `wow-api-lookup` (grenen `forever`, mapparna `Camelot`). `building-blocks.md` har nya byggstenar för att ändra spelets eget
  fönster med `hooksecurefunc` och för handkontrollen i Forever. Fakta gäller 1.60.1 och
  12.1.5 (november 2026).
- v0.7.0: guide för att bygga om andras addons, `--names` i `wow-check`, bibliotek i
  `Libs/` undantas från kontrollen av globaler.
- v0.6.0: skisser före bygget, snabb testloop med skärmbilder, fönstermall med reglage,
  djup `applyDefaults` för tabeller i tabeller, namngivna ramar tillåtna i reglerna.
- v0.5.0: ny skill `wow-maintain` (ändringar, felrapporter, patchar, migrering),
  migreringsstöd i `Core.lua`-mallen, `--apis` i `wow-check`, avsnitt om utseende i
  `building-blocks.md`.
- v0.4.0: syntaxkontroll och exakt kontroll av globala variabler i `wow-check` med den
  inbäddade tolkaren luaparse.
- v0.3.0: ny skill `wow-release` (CurseForge-regler, projektsida, zip-skript, Upload
  API:t, GitHub Actions med BigWigs packager), publiceringsläge `--release` i
  `wow-check`, namnregler i intervjun. Fakta gäller november 2026.
- v0.2.0: `wow-new-addon` omskriven (intervju, kontroll, designförslag, nya mallar med
  inställningssida, översättning och addonfacket), nya skills `wow-midnight-restrictions`
  och `wow-check`, uppdaterade regler och TOC-referens. Fakta gäller 12.1.5.
- v0.1.1: kärnregler + `wow-addon-anatomy`, `wow-api-lookup`, `wow-new-addon`.
  Validerat med `claude plugin validate --strict` (bara varning om saknad ikon).
- Pushat till `danieldichterheineman/wow-addon-skills` (publikt sedan 2026-11-29, gren `main`), med
  topics, beskrivning, förhandsbild och releasen v0.17.1. Inte i Anthropics katalog (se beslutet).
  Beskrivningen och README:s installationsrader är rättade.
- Installerat för alla projekt (scope user). Appen hämtar inte nya versioner själv: kör
  `claude plugin marketplace update wow-addon-skills` (med appens nya CLI) och installera om, eller
  använd Uppdatera på pluginets sida. 2026-11-29 stod appen kvar på 0.13.1 från 15 nov. tills
  marknadsplatsens kopia uppdaterades; sedan installerades 0.16.0 med
  `claude plugin install wow-addon-skills@wow-addon-skills --scope user`.
  Lägg inte till
  marknadsplatsen med `claude plugin` i terminalen samtidigt – namnen krockar.

## Verktygsnoteringar
- `claude` i Homebrew (`/opt/homebrew/bin/claude`) är för gammal för `plugin validate`.
  Använd en nyare Claude Code-CLI.
- `agy plugin validate` har ingen `--strict`-flagga och letar efter `plugin.json` i den
  mapp man anger. `agy plugin validate .antigravity-plugin` godkänner manifestet men
  hittar inte `skills/` (de ligger i roten). Kontrollera att skills laddas vid installation.
- Mallarna, inklusive de bortkommenterade exemplen i `Options.lua` och `Locales.lua`,
  är kontrollerade med tolkaren: inga syntaxfel och inga globala variabler.
- GitHubs kodsökning söker bara i standardgrenen (`live`) av `Gethe/wow-ui-source`. För
  att söka i Forevers kod: klona grenen grunt i en tillfällig mapp,
  `git clone --depth 1 --branch forever https://github.com/Gethe/wow-ui-source.git`
  (ungefär 50 MB), och använd `grep`.

## Nästa steg
0. Prova det som är märkt [källkod] i `wow-combat-and-taint` i spelet (Tidy Pack har
   testpunkter för det) och ändra märkningen till [spelet].
1. Prova `wow-new-addon` på riktigt i en ny session i en tom mapp: "Skapa ett addon som
   ...". Kontrollera intervjun, designförslaget och att addonet fungerar i spelet.
   Första provet var Tidy Pack för WoW Forever (2026-11-08–09), som nu används i spelet och är
   släppt i fyra versioner (1.0.1–1.3.0). Byggstenarna för spelets eget fönster och
   handkontrollen är provade där. Mallarna (särskilt `Options.lua` och `Window.lua`) är inte
   provade i spelet, eftersom Tidy Pack har egna filer.
2. Installera i Antigravity: `agy plugin install https://github.com/danieldichterheineman/wow-addon-skills`
   och kontrollera att skills och regeln syns.
3. Klart: pluginets ikon i `.claude-plugin/` (källa i `.design/`, 2026-11-29).
4. `wow-release` är provad till slut: Tidy Pack 1.0.1–1.3.0 släpptes via GitHub Actions
   (senast 2026-11-28) och godkändes. Kvar: Wago och WoWInterface är inte provade.
5. `wow-maintain` är använd för nya funktioner, rättningar, översättning och patchkontroller i
   Tidy Pack. Kvar att prova: en migrering med gamla sparade data, och att ta över någon
   annans addon (`existing-addons.md`).
6. Nästa skills att skriva: resten av listan i README. Flikarna och menyerna i
   `wow-ui-frames` är provade i Tidy Pack; ikonväljaren och `Bindings.xml` är inte provade i
   spelet.
