# Testa snabbt i spelet

Det exakta utseendet syns bara i spelet, men varje test tar bara några sekunder. Sätt upp
det här en gång, och använd det sedan efter varje ändring – för nya addons (steg 7 i
`SKILL.md`) och i `wow-maintain`.

## En gång: förbered

1. **Länka projektmappen** till spelets `Interface/AddOns/` (se steg 7 i `SKILL.md`). Då
   läser spelet filerna direkt från projektet – inget behöver kopieras eller byggas.
   Packar användaren eller en testare upp en zip-fil av addonet i `AddOns` ersätter mappen
   länken, och ändringar syns inte längre: flytta undan mappen, länka igen och kontrollera
   med `ls -la` att raden har `->`. Visar `git status` att alla filer ändrats efter länkningen
   är det bara filrättigheterna: `git config core.fileMode false` i projektet.
2. **Fönsterläge**: be användaren ställa spelet i fönsterläge (Display Mode i spelets
   grafikinställningar), så att det går att växla snabbt mellan spelet och dig.
3. **Felmeddelanden**: `/console scriptErrors 1` i chatten. Rekommendera också addonen
   BugSack och BugGrabber, som samlar alla fel med kopierbar text.
4. **En lugn plats**, t.ex. ett värdshus. För test i strid finns träningsdockor i
   huvudstäderna.

## Varje ändring: fem steg

1. **Berätta vad användaren ska titta efter**, t.ex. "fönstret ska ligga under
   minikartan och visa 17".
2. **`/reload`** i chatten. Spelet läser in alla addons på nytt på några sekunder. Nya
   Lua-filer kommer med, men en ny eller omdöpt TOC-fil kräver att spelet startas om.
3. **Skärmbild**: be användaren ta en bild och klistra in den i chatten. I spelet sparar
   tangenten Print Screen bilden i spelmappens `Screenshots`, och på en Mac fungerar också
   Cmd+Skift+4. Kan användaren inte skicka en bild, be dem beskriva vad de ser.
4. **Jämför** bilden med skissen (`.design/sketch.html`) och med testlistan:
   - Ligger det på rätt ställe, och täcker det inget viktigt i spelets gränssnitt?
   - Går texten att läsa, och får den plats, utan att klippas av?
   - Stämmer färger och värden?
   - Kom det några felmeddelanden?
5. **Justera och upprepa.** Uppdatera skissen om utseendet ändrades.

## Justera utan att ändra filer

- **Reglage i addonet**: har addonet ett fönster från `Window.lua.template` kan
  användaren dra det med musen och ändra storlek och låsning på inställningssidan. Det
  syns direkt, utan `/reload`. `/<kommando> reset` lägger tillbaka fönstret i mitten.
- **`/run`** kör en rad Lua direkt i chatten, utanför strid. Bra för att prova innan
  koden ändras, t.ex. `/run BagCounterWindow:SetScale(1.3)` eller
  `/run BagCounterWindow:SetSize(300, 160)`. Det försvinner vid nästa `/reload` – skriv in
  det som blev bra i koden.
- **Spelets egna verktyg**:

  | Kommando | Visar |
  |---|---|
  | `/fstack` | Namnen på ramarna under muspekaren. Därför har addonets fönster ett namn. |
  | `/tinspect <namn>` | En ram eller tabell i ett fönster att bläddra i, t.ex. `/tinspect BagCounterDB` |
  | `/dump <uttryck>` | Ett värde i chatten, t.ex. `/dump BagCounterWindow:GetPoint()` |
  | `/etrace` | Events medan de inträffar |

- **Addons för utvecklare** (valfria, från CurseForge): WowLua (skriv och kör Lua i
  spelet), DevTool (titta i tabeller och events) och Toolbox (konsol, API-bläddrare och en
  bläddrare för spelets bilder).

## Prova olika lägen

- **Annan gränssnittsskala** (UI Scale i spelets inställningar) och fönsterstorlek – så att
  addonet fungerar för fler än användaren.
- **I strid**, för allt som är ⚠️: mot en träningsdocka.
- **Restriktionerna** utan strid, med testlägena i skillen `wow-midnight-restrictions`.
- **Med andra addons avstängda**, om något beter sig konstigt – för att utesluta krockar.
- **Direkt efter inloggning och `/reload`**, innan något öppnats: kod som bygger på något
  som räknats ut tidigare (en höjd, en lista) kan stanna första gången.
- **Olika sorters karaktärer**: en med specialväska (koger, ammunitionspåse, själsväska eller
  yrkesväska), en utan och en ny på nivå 1. Ett fel som bara drabbar vissa karaktärer syns
  inte på en testkaraktär.
- **Mus och handkontroll**, om addonet ska fungera med båda.
- **Spelets egna loggar**: finns spelet på datorn, läs konsolloggen själv
  (`../../wow-maintain/references/bug-reports.md`, avsnitt 4).
- **Ny installation**: med SavedVariables-filen bortflyttad (se
  `../wow-maintain/references/saved-data.md`), så att standardvärdena blir rätt.

Skriv in det som ska provas varje gång i testlistan i `AGENTS.md`.
