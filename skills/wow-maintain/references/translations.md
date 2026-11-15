# Språk och översättning

Hur ett addon visas på spelarens språk, hur spelaren kan välja ett annat, och hur
översättningarna görs och kontrolleras. Mönstret är provat i Tidy Pack (2026-11-15, WoW
Forever 1.60.1). Fakta märkta [källkod] är kontrollerade i Blizzards kod (`Gethe/wow-ui-source`,
grenen `forever`); [spelet] betyder att det måste provas i spelet.

## 1. Spelets språk

World of Warcraft finns på elva språk [källkod: strukturen `WowLocale` i
`Blizzard_APIDocumentationGenerated/LFGListInfoDocumentation.lua`]:

| Kod | Språk | Namn i menyn |
|---|---|---|
| enUS | Engelska (även brittisk: spelet svarar `enUS` för `enGB`) | English |
| deDE | Tyska | Deutsch |
| esES | Spanska (Spanien) | Español (España) |
| esMX | Spanska (Latinamerika) | Español (Latinoamérica) |
| frFR | Franska | Français |
| itIT | Italienska | Italiano |
| ptBR | Portugisiska (även Portugal: `ptPT` blir `ptBR`) | Português (Brasil) |
| ruRU | Ryska | Русский |
| koKR | Koreanska | 한국어 |
| zhCN | Kinesiska, förenklad | 简体中文 |
| zhTW | Kinesiska, traditionell | 繁體中文 |

- Det finns ingen svensk klient. Erbjud inte svenska: spelets egna texter skulle ändå vara på
  ett annat språk.
- Vilka språk spelaren kan välja i spelet beror på region. `/dump GetAvailableLocales()` i
  spelet visar listan.
- `GetLocale()` ger spelets textspråk.

## 2. Hur texterna är byggda

Mallen `Locales.lua` (i `wow-new-addon/assets/`) har allt som behövs:

- Koden skriver `L["Engelsk text"]`. Engelskan är nyckeln, och en text som saknas i en
  översättning visas på engelska.
- `L` slår upp översättningen **varje gång** en text används. Därför fungerar ett språk som
  väljs efter att filerna laddats.
- Varje språk är en fil i mappen `Locales`, som står i TOC-filen efter `Locales.lua` och före
  resten av koden:

  ```lua
  -- Locales/deDE.lua
  local _, ns = ...

  ns.AddTranslation("deDE", {
      ["Enabled"] = "Aktiviert",
      ["%d items in %d slots"] = "%d Gegenstände auf %d Plätzen",
  })
  ```

- En variant av ett språk kan bygga på ett annat, t.ex. esMX ovanpå esES: esES-filen sparar
  sin tabell i `ns`, och esMX-filen gör `CopyTable(...)` och byter bara de ord som skiljer sig
  ("basura" i stället för "chatarra", "eliminar" i stället för "borrar").
- **Bara automatiskt språk?** Då räcker raden `Locales\[TextLocale].lua` i TOC-filen
  (`wow-addon-anatomy/references/toc.md`), så laddas bara spelets språk. Ska spelaren kunna
  välja, måste alla filer laddas.

## 3. Regler för texterna i koden

Följ reglerna redan när addonet byggs, så går det att översätta senare utan omskrivning.

1. **Bygg aldrig texter när filen laddas.** En tabell som `local names = { New = L["New"] }`
   högst upp i en fil läses innan addonet vet vilket språk spelaren valt. Bygg den i
   `ns.OnLoad` i stället, eller i den funktion som visar den. `Core.lua` anropar
   `ns.SetLanguage(ns.db.language)` före alla `ns.OnLoad`.
2. **Hela meningar, inte bitar.** `L["Delete %s?"]` går att översätta; `L["Delete"] .. " " ..
   name .. "?"` gör det inte, eftersom ordföljden skiljer sig mellan språk.
3. **`%s` och `%d` måste stå i samma ordning i varje översättning.** Lua 5.1:s
   `string.format` har inga numrerade platshållare. Behöver ett språk en annan ordning:
   skriv om meningen.
4. **Ental och flertal som egna texter:** `L["1 item"]` och `L["%d items"]`. Ryska har tre
   flertalsformer; skriv där så att talet står för sig själv: `"Предметов: %d"`.
5. **Använd spelets egna ord när de finns.** Spelets globala texter (`CANCEL`, `DELETE`,
   `OKAY` m.fl.) och namn som spelet ger (`C_Item.GetItemClassInfo`,
   `C_Item.GetItemSubClassInfo`) är redan översatta.
6. **Skriv "Alt-" före ordet för klick** i varje språk ("Alt-Klick", "Alt-clic", "Alt-클릭").
   En funktion som visar "Option-" på Mac kan då byta `"Alt%-"` mot `"Option-"` för alla språk.
7. **Låt knappar växa med texten.** Översättningar är ofta längre än engelskan ("Umbenennen",
   "Переименовать"). En knapp med fast bredd klipper texten:

   ```lua
   -- Makes a button wide enough for its text, never narrower than minWidth.
   local function fitButtonText(button, minWidth)
       local text = button:GetFontString()
       local width = text and math.ceil(text:GetStringWidth()) + 24 or minWidth
       button:SetWidth(math.max(minWidth, width))
   end
   ```

   Flikar och rader med fast bredd: prova med tyska och ryska.

## 4. Låta spelaren välja språk

Rekommendera **Automatic** (spelets språk) som standard, och ett val för den som vill ha
något annat. Med Automatic stämmer addonets språk med spelets egna texter, som sakernas namn
och spelets knappar.

- **Sparat val:** `ns.db.language`, `"auto"` från början (mallen `Core.lua`).
- **Menyn**, t.ex. under addonets kugghjul (spelets menysystem, `wow-ui-frames/references/menus.md`):

  ```lua
  local function addLanguageMenu(rootDescription)
      local menu = rootDescription:CreateButton(L["Language"])
      local function isSelected(choice)
          return (ns.db.language or "auto") == choice
      end
      local function setSelected(choice)
          ns.db.language = choice
          return MenuResponse.Refresh -- keep the menu open so Reload Now can be clicked
      end
      menu:CreateRadio(L["Automatic (%s)"]:format(nameOf(ns.ResolveLanguage("auto"))),
          isSelected, setSelected, "auto")
      for _, language in ipairs(ns.LANGUAGES) do
          menu:CreateRadio(language.name, isSelected, setSelected, language.code)
      end
      menu:CreateDivider()
      local reload = menu:CreateButton(L["Reload Now"], function()
          C_UI.Reload()
      end)
      -- A function is polled by the menu, so the button wakes up after a choice.
      reload:SetEnabled(function()
          return ns.ResolveLanguage(ns.db.language) ~= ns.language
      end)
  end
  ```

  [källkod] `CreateRadio`, `MenuResponse.Refresh` och `SetEnabled` med en funktion
  (`MenuElementDescriptionProxyMixin:IsEnabled` frågar funktionen) finns i
  `Blizzard_Menu`. `C_UI.Reload` har inga begränsningar i dokumentationen.
- **Bytet gäller efter `/reload`.** Flikar, knappar och inställningssidan har redan sina
  texter. Skriv det i chatten när spelaren väljer, och ge en knapp som gör det.
- Visa språken med **sina egna namn** (`ns.LANGUAGES`), inte spelets översatta namn: en
  spelare som letar efter sitt språk känner igen "Deutsch", inte "German".

## 5. Typsnitt

[källkod] Spelets vanliga typsnitt är familjer med ett typsnitt per alfabet: roman
(`FRIZQT__.TTF`), korean (`2002.TTF`), simplifiedchinese (`ARKai_T.ttf`),
traditionalchinese (`blei00d.TTF`) och russian (`FRIZQT___CYR.TTF`)
(`Blizzard_Fonts_Shared/Shared/Fonts.xml`, `<FontFamily>`). Text med spelets typsnitt
(`GameFontNormal` m.fl.) ska därför kunna visa alla språk, oavsett spelets eget språk.
[spelet] Prova ryska, koreanska och kinesiska: syns tecknen, eller rutor? Ett eget typsnitt
(`SetFont` med en egen fil) har bara sitt eget alfabet.

## 6. Översätta

1. Skriv ut de engelska texterna: `node <wow-check>/scripts/check-locales.mjs <addonmapp> --keys`.
2. Översätt en fil per språk. Använd spelets egna ord där de är kända: tyska "Plunder" och
   franska "Camelote" för skräp, "Bank", "Quests"/"Quêtes"/"Misiones"/"Задания", koreanska
   "착귀" och kinesiska "装绑"/"裝綁" för BoE. Översätt inte addonets namn.
3. Kontrollera (avsnitt 7) och prova i spelet (avsnitt 8).
4. **Maskinöversättning:** skriv i README att översättningarna är maskinöversatta och att
   rättelser är välkomna, och i varje fils första rad vem som översatt och när.
5. **Låta spelare översätta:** CurseForge har ett översättningsverktyg för WoW-projekt, och
   packagern hämtar översättningarna med nyckelordet `@localization(...)@`
   (`wow-release/references/curseforge.md`). Bara om användaren vill.

## 7. Kontrollera

```bash
node "<wow-check-mappen>/scripts/check-locales.mjs" "<addonmapp>"
```

Skriptet läser koden och varje fil i `Locales/` och rapporterar:

- **fel:** syntaxfel, och `%s`/`%d` i en annan ordning än i engelskan
- **varningar:** texter som saknas (visas på engelska; addonets namn ur TOC-filen räknas
  inte) och översättningar av texter som inte längre finns i koden – engelskan har ändrats,
  så översätt igen
- **tips:** "Alt-click" översatt utan "Alt-"

Kör skriptet efter varje ändring av en text i koden. En ändrad engelsk text betyder att
översättningen försvinner tills den görs om.

## 8. Prova i spelet

- Välj ett språk, tryck Reload Now: flikar, menyer, rubriker, tooltipar och frågor är på det
  språket.
- Prova minst tyska (långa ord), ryska (kyrilliska) och koreanska eller kinesiska (tecken).
- Knappar och rader med text: klipps något?
- På Mac: raden om Alt-klick visar "Option-".
- Tillbaka till Automatic: spelets språk igen.
