---
trigger: glob
globs: "**/*.lua, **/*.toc"
description: Kärnregler för att bygga World of Warcraft-addons (Lua, TOC, Midnight)
---

# wow-addon-skills – kärnregler

Gäller allt arbete med World of Warcraft-addons i det här projektet.

## Korrekthet
- Verifiera varje API-funktion, event, eventargument och widgetmetod innan du använder den, enligt skillen `wow-api-lookup`. WoW:s API ändras varje patch och ditt minne är ofta inaktuellt. Gissa aldrig – säg hellre att du inte kunde verifiera.
- Skriv Lua 5.1: ingen `goto`, inga 5.3-operatorer (`//`, `&`, `|`, `~`, `<<`, `>>`). Använd WoW:s `bit`-bibliotek för bitoperationer och `unpack` i stället för `table.unpack`.
- Addonmappen och `.toc`-filen ska ha samma namn (`MyAddon/MyAddon.toc`, eller klientvarianter som `MyAddon_Mainline.toc`).

## Struktur
- Inga nya globala variabler utom SavedVariables, `SLASH_*` och poster i `SlashCmdList`. Allt annat ligger i addonets namnrymd: `local addonName, ns = ...`.
- Skriv aldrig över Blizzards funktioner. Använd `hooksecurefunc` för att reagera på dem.
- SavedVariables finns först när `ADDON_LOADED` kommer för det egna addonet. Fyll på standardvärden där, utan att skriva över sparad data.
- Varje ny fil ska in i `.toc`-filen, i rätt ordning.

## Strid och Midnight
- Anropa inte skyddade funktioner och ändra inte säkra ramar (visa, dölj, flytta, ändra storlek) medan `InCombatLockdown()` är sant. Skjut upp ändringen till `PLAYER_REGEN_ENABLED`.
- Räkna eller jämför aldrig med secret values. Försök aldrig kringgå Blizzards addon-restriktioner; föreslå ett tillåtet alternativ eller säg att det inte går.

## Klient
- Målklient är retail om inget annat står i projektets AGENTS.md.
- Interface-numret hämtas från den installerade klienten (`/dump select(4, GetBuildInfo())` i spelet). Hitta aldrig på det.

## Stil
- Engelska identifierare, svenska kommentarer.
- Små, tydliga filer med ett ansvar var.

## Arbetssätt
- Efter en kodändring: be användaren köra `/reload` i spelet och vänta på bekräftelse innan du drar slutsatser om resultatet.
- Förklara varje ändring kort och pedagogiskt: vad du gjorde, varför, och vilket WoW-koncept det bygger på. Användaren programmerar inte själv och vill förstå.
