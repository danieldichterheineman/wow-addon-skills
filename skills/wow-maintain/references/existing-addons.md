# Bygga om ett befintligt addon

Användaren har hittat ett addon – på CurseForge, GitHub eller någon annanstans – och vill
ändra det, rädda det efter en patch, eller göra en egen version. Följ stegen i ordning.

## 1. Ta reda på licensen först

Licensen avgör vad användaren får göra med sin version:

| Licens | För eget bruk | Dela eller publicera |
|---|---|---|
| MIT, BSD | Ja | Ja – behåll licensfilen och upphovspersonens namn |
| GPL | Ja | Ja – den nya versionen måste också vara GPL, med licensen kvar |
| Apache 2.0 | Ja | Ja – behåll licensen och eventuell NOTICE-fil, och skriv att filerna är ändrade |
| All Rights Reserved, eller ingen licens alls | Brukar inte vara något problem | Nej, inte utan upphovspersonens tillstånd |

Licensen står i en `LICENSE`-fil i addonet, i sidorutan på CurseForge-sidan, eller i
README. Står den inte någonstans gäller "All Rights Reserved". Ge ingen juridisk
rådgivning – säg vad licensen säger och föreslå att användaren frågar upphovspersonen om
något är oklart.

**Bästa vägen är ofta att hjälpa originalet.** Är addonet på GitHub och fortfarande
underhållet, kan rättningen skickas till upphovspersonen som en felrapport eller en
pull request. Då får alla spelare den. Förbered den gärna, men låt användaren bestämma
och skicka den själv.

## 2. Hämta addonet

- **Ta den färdiga zip-filen**: knappen Download på CurseForge (kräver inte
  CurseForge-appen), eller en release på GitHub. Källkoden direkt från ett GitHub-repo
  saknar ofta delar: bibliotek som hämtas först när paketet byggs (`externals` i
  `.pkgmeta`), och platshållare som `@project-version@` som inte är ersatta. Använd den
  bara om du bygger med BigWigs packager (se `../wow-release/references/automation.md`).
- **Ett paket kan innehålla flera mappar**, t.ex. ett huvudaddon och moduler. Alla
  mappar är egna addons och följer samma regler.
- **Packa upp** i en egen projektmapp, och gör en första commit med git innan något
  ändras (fråga först). Då går det alltid att se exakt vad som är ändrat jämfört med
  originalet, och att ta in nya versioner av originalet senare.

## 3. Kartlägg addonet

1. Skriv en `AGENTS.md` enligt steg 1 i `SKILL.md`: syfte, funktioner, filer, sparad
   data, events, kommandon – och licensen, upphovspersonen och var addonet kom ifrån.
2. Kör `wow-check` med `--apis` och `--names`:
   - `--apis` visar vilka API:er addonet använder.
   - `--names` visar alla namn som addonet gör globala: mappen, TOC-filen, sparade
     inställningar, slash-kommandon, globala funktioner, namngivna ramar,
     addonmeddelanden och projekt-id på webbplatserna.
3. Varningar om globala variabler är vanliga i andras addons. Rätta dem bara i kod som
   ändras ändå – och döp om dem i en egen kopia (steg 5B).
4. Kontrollera `## Interface:` och vad som har hänt sedan dess, enligt
   `patch-update.md`. Addons från före Midnight (12.0) som bygger på stridsinformation
   kan vara omöjliga att få att fungera – klassa funktionerna ✅/⚠️/⛔ innan arbetet
   börjar, och säg det till användaren direkt.
5. I ett stort addon: hitta rätt ställe innan du läser allt. `/fstack` i spelet visar
   namnet på ramen under muspekaren, och namnet går att söka efter i koden.

## 4. Välj sätt

| Användaren vill | Rekommendera |
|---|---|
| Ändra något litet, bara för sig själv | **A. Ändra direkt** |
| Ändra mycket, rädda ett övergivet addon, eller publicera en egen version | **B. En egen kopia med nytt namn** |
| Lägga till eller ändra något, medan originalet fortsätter att uppdateras | **C. Ett tilläggsaddon** – om originalet går att påverka utifrån |

Förklara valet med en mening och vänta på ett ja.

## 5A. Ändra direkt

- Ändra i addonets egna filer, och skriv varje ändring i `AGENTS.md`.
- **Varning till användaren**: nästa uppdatering av originalet (t.ex. i
  CurseForge-appen) ersätter filerna, och ändringarna försvinner. Med git går det att
  göra om dem: ta in den nya versionen och lägg tillbaka ändringarna.
- Ska ändringen publiceras: välj B i stället.

## 5B. En egen kopia med nytt namn

Döp om allt som `--names` listar, så att kopian kan finnas bredvid originalet utan att de
krockar:

| Del | Gör så här |
|---|---|
| Mappen och TOC-filen | Nytt namn, samma på båda (t.ex. `BagCounterPlus/BagCounterPlus.toc`). Namnregler: `../wow-new-addon/references/interview.md`. |
| `## Title` och `## Notes` | Nytt namn, och nämn originalet i Notes |
| `## Author` | Behåll upphovspersonen och lägg till användaren, t.ex. `Ana (original), Daniel` |
| `## Version` | Börja om, t.ex. `1.0.0` |
| `## X-Curse-Project-ID`, `## X-Wago-ID`, `## X-WoWI-ID` | **Ta bort.** Annars försöker paketeringen ladda upp till originalets projekt. |
| SavedVariables | Nytt namn i TOC-filen och i koden. Vill användaren ta med sina gamla inställningar: läs originalets variabel en gång vid `ADDON_LOADED` om den finns, och kopiera över. |
| Slash-kommandon | Nya `SLASH_<NAMN>1`, ny nyckel i `SlashCmdList` och ett nytt kommando |
| Globala funktioner och variabler | Nytt prefix. Ännu bättre: gör dem lokala eller lägg dem i `ns`. |
| Namngivna ramar (i Lua och XML) | Nytt prefix |
| Addonmeddelanden (`RegisterAddonMessagePrefix`) | Nytt prefix, så att kopian inte pratar med originalet |
| `Bindings.xml` | Nya namn i `BINDING_HEADER_*` och `BINDING_NAME_*` |
| Licens och tack | Behåll licensfilen. Skriv i README vem som gjorde originalet, med länk, och vad som är ändrat. |

Bibliotek i `Libs/` (t.ex. LibStub och Ace3) döps inte om – de är byggda för att flera
addons ska kunna ha dem samtidigt.

Kör `wow-check` igen. Säg sedan till användaren att stänga av originalet i addonlistan
medan kopian provas.

Publicering av kopian följer `wow-release`, med CurseForges regler för forks i
`../wow-release/references/curseforge.md`: licensen måste tillåta det, originalet ska
krediteras och länkas, ändringarna ska beskrivas, och en kopia utan ändringar får inte
laddas upp.

## 5C. Ett tilläggsaddon

Ett eget, litet addon som laddas efter originalet och ändrar det utifrån. Originalet
uppdateras som vanligt.

1. Skapa tilläggsaddonet med skillen `wow-new-addon`, och lägg till
   `## Dependencies: <Originalets mappnamn>` i dess TOC-fil. Då laddas originalet först,
   och tillägget laddas inte alls om originalet saknas.
2. Påverka originalet med något av följande, i den här ordningen:
   - **Originalets eget API**, om det har ett (läs dess dokumentation eller kod).
   - **`hooksecurefunc`** på originalets globala funktioner, eller på metoder i tabeller
     som originalet gör globala: `hooksecurefunc(OriginalAddon, "Update", function(self) ... end)`.
     Koden körs efter originalets funktion, utan att ersätta den.
   - **Originalets namngivna ramar**, när originalet har laddats.
   - **Originalets privata tabell**: bara om originalets TOC-fil har
     `## AllowAddOnTableAccess: 1`, via `C_AddOns.GetAddOnLocalTable`. Verifiera med
     `wow-api-lookup`.
3. Det som är `local` i originalet går inte att nå. Kräver ändringen det: välj B.
4. Tillägget beror på hur originalet ser ut inuti. Skriv i `AGENTS.md` vilken version av
   originalet det är provat med, och prova igen när originalet uppdateras.
