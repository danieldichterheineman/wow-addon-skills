# Blizzards regler och publicering

## Blizzards addonpolicy

Blizzards "UI Add-On Development Policy" (publicerad 2009 och fortfarande grunden)
gäller alla addons, även sådana som bara du använder. Sammanfattning med egna ord:

1. **Gratis.** Addonet får inte kosta något: inga betalversioner, inga avgifter för
   nedladdning eller tjänster kopplade till addonet, och ingen funktion bakom betalvägg.
2. **Läsbar kod.** Koden får inte döljas eller göras oläslig, och ska kunna läsas av vem
   som helst.
3. **Ingen belastning.** Addonet får inte försämra servrarnas prestanda eller störa andra
   spelare, t.ex. genom för mycket chatt, onödig diskanvändning eller låg bildfrekvens.
4. **Ingen reklam.** Addonet får inte göra reklam för varor eller tjänster.
5. **Inga donationsförfrågningar i spelet.** Sådant hör hemma på addonets webbplats eller
   nedladdningssida.
6. **Lämpligt innehåll.** Innehållet ska hålla sig inom åldersgränsen ESRB "T" eller
   motsvarande.
7. **Användarvillkoren gäller.** Addonet måste följa WoW:s Terms of Use och EULA.
   Automatisering som spelar åt spelaren (botting) är förbjuden.
8. **Blizzard bestämmer.** Blizzard kan stänga av vilken addonfunktion som helst.

Källa: tråden "UI Add-On Development Policy" på Blizzards forum
(us.forums.blizzard.com). Frågor om policyn går till WoWUI@blizzard.com.

Sedan Midnight gäller dessutom att addons inte ska ge konkurrensfördelar i strid. Det
upprätthålls tekniskt av spelet – se skillen `wow-midnight-restrictions`.

## Innan addonet delas

- **Licens.** Föreslå MIT om användaren inte har önskemål, och lägg en `LICENSE`-fil i
  mappen. Utan licens får andra inte använda koden.
- **README.md** för webbplatsen: vad addonet gör, hur det används, kända begränsningar
  (alla ⚠️) och var man rapporterar fel.
- **CHANGELOG.md** med en kort rad per version.
- **Version** i TOC-filen. Höj den vid varje release.
- **Ta inte med utvecklingsfiler** i paketet: `AGENTS.md`, `CLAUDE.md`, `.git`.
- **Inga användardata** i paketet, t.ex. SavedVariables från `WTF`-mappen.

## Var addons publiceras

De vanliga platserna är CurseForge, Wago Addons och WoWInterface. Var och en har egna
villkor – be användaren läsa dem när de skapar sitt projekt, och lova inte att ett addon
godkänns.

## Automatisk paketering

BigWigs packager (GitHub-repot `BigWigsMods/packager`) bygger zip-filen och kan ladda
upp den till alla tre platserna från GitHub Actions, varje gång en ny versionstagg
pushas.

- I TOC-filen kan `## Version: @project-version@` användas. Packagern ersätter den med
  versionstaggen.
- Projektens id läggs i TOC-filen: `## X-Curse-Project-ID:`, `## X-Wago-ID:` och
  `## X-WoWI-ID:`.
- Nycklarna läggs som hemligheter i GitHub-repot: `CF_API_TOKEN`, `WAGO_API_TOKEN` och
  `WOWI_API_TOKEN`. Användaren skapar och klistrar in dem själv – hantera aldrig nycklar
  åt användaren.
- En `.pkgmeta` i addonmappen styr paketeringen, t.ex.:

  ```yaml
  package-as: MyAddon

  ignore:
    - AGENTS.md
    - CLAUDE.md
  ```

Kontrollera aktuell syntax för arbetsflödet och `.pkgmeta` i packagerns README och wiki
innan du skriver filerna – de ändras ibland.
