---
trigger: glob
globs: "**/*.lua, **/*.toc"
description: Kärnregler för att bygga World of Warcraft-addons (Lua, TOC, strid och taint, Midnight, Blizzards policy)
---

# wow-addon-skills – kärnregler

Gäller allt arbete med World of Warcraft-addons i det här projektet.

## Korrekthet
- Verifiera varje API-funktion, event, eventargument och widgetmetod innan du använder den, enligt skillen `wow-api-lookup`. WoW:s API ändras varje patch och ditt minne är ofta inaktuellt. Gissa aldrig – säg hellre att du inte kunde verifiera.
- Skriv Lua 5.1: ingen `goto`, inga 5.3-operatorer (`//`, `&`, `|`, `~`, `<<`, `>>`). Använd WoW:s `bit`-bibliotek för bitoperationer och `unpack` i stället för `table.unpack`.
- Addonmappen och `.toc`-filen ska ha samma namn (`MyAddon/MyAddon.toc`, eller klientvarianter som `MyAddon_Mainline.toc`).

## Struktur
- Inga nya globala variabler utom SavedVariables, `SLASH_*`, poster i `SlashCmdList`, `BINDING_*`, funktioner som TOC-filen pekar på (t.ex. `## AddonCompartmentFunc`) och namngivna ramar som börjar med addonets namn (t.ex. `MyAddonWindow`). Allt annat ligger i addonets namnrymd: `local addonName, ns = ...`.
- Skriv aldrig över Blizzards funktioner. Använd `hooksecurefunc` för att reagera på dem.
- Allt addonet visar ska ha en plats även när det inte känns igen: en okänd typ, grupp eller ett okänt värde hamnar i en reservgrupp och får aldrig bli osynligt. Fråga spelet efter listor (typer, klasser, flikar) i stället för att skriva av dem, och ha en reserv när frågan inte ger svar.
- SavedVariables finns först när `ADDON_LOADED` kommer för det egna addonet. Fyll på standardvärden där, utan att skriva över sparad data.
- Varje ny fil ska in i `.toc`-filen, i rätt ordning.

## Strid, taint och Midnight
- Anropa inte skyddade funktioner och ändra inte säkra ramar (visa, dölj, flytta, ändra storlek, sätta attribut) medan `InCombatLockdown()` är sant. Skjut upp ändringen till `PLAYER_REGEN_ENABLED`.
- Gör inte spelets egna delar till addonets (taint): öppna aldrig spelets väskor eller andra fönster med skyddade knappar från addonets kod, använd inte spelets delade rutor (`StaticPopup`, `HelpTip:Show`, `RegisterGameMenuEscHandler`), och skriv inga fält eller värden i spelets ramar och tabeller. Läs skillen `wow-combat-and-taint` innan addonet rör ett av spelets fönster, använder en säker knapp eller visar saker ur väskor och bank.
- Räkna, jämför eller testa aldrig secret values – visa dem bara. Stridsloggen (`COMBAT_LOG_EVENT_UNFILTERED`) är spärrad, och chatt och addonmeddelanden begränsas i instanser och strid. Detaljer i skillen `wow-midnight-restrictions`.
- Försök aldrig kringgå Blizzards addon-restriktioner. Föreslå ett tillåtet alternativ, eller säg att det inte går.

## Blizzards policy
- Addons ska vara gratis och ha läsbar kod: inga betalfunktioner, ingen dold eller obfuskerad kod.
- Ingen reklam och inga donationsförfrågningar i spelet. Inga automatiska meddelanden till andra spelare och inget som belastar servrarna.
- Inget som spelar åt spelaren. Detaljer i `wow-new-addon/references/blizzard-policy.md`.

## Klient
- Målklient är retail om inget annat står i projektets AGENTS.md.
- Interface-numret hämtas från klienten (`/dump select(4, GetBuildInfo())` i spelet), från installationens `.build.info` eller från sidan "TOC format" på warcraft.wiki.gg. Skriv i AGENTS.md var det kom ifrån. Hitta aldrig på det.

## Stil
- Engelska identifierare. Kommentarer, commit-meddelanden och dokument i ett repo som är eller ska bli publikt (GitHub, CurseForge) skrivs på engelska; i ett privat projekt på svenska. Blanda inte språk i samma fil. Förklaringar till användaren ges alltid på svenska. Text som visas i spelet går via `ns.L`.
- Små, tydliga filer med ett ansvar var.

## Arbetssätt
- Ett nytt addon: följ skillen `wow-new-addon` – intervju och godkänt designförslag före kod.
- Ändringar, fel och nya patchar i ett befintligt addon: följ skillen `wow-maintain`. Spelarnas sparade inställningar får aldrig gå förlorade – migrera när sparad data ändrar form.
- Efter en uppdatering av spelet: kör `check-game.mjs --fetch` (skillen `wow-check`). Den jämför spelets källkod med addonets sparade läge i `.wow-check/` och visar bara det som ändrats. Bygger addonet på hur en av spelets funktioner beter sig, lägg funktionen i `.wow-check/watch.txt` med en rad om varför.
- Efter en större ändring: kör skillen `wow-check`, be sedan användaren köra `/reload` i spelet och vänta på bekräftelse innan du drar slutsatser om resultatet.
- Publicering: följ skillen `wow-release`. Skapa aldrig konton och hantera aldrig nycklar åt användaren, och fråga alltid innan något laddas upp eller en versionstagg pushas.
- Förklara varje ändring kort och pedagogiskt: vad du gjorde, varför, och vilket WoW-koncept det bygger på. Användaren programmerar inte själv och vill förstå.
