# Languages and translation

How an addon is shown in the player's language, how the player can choose another, and how
the translations are made and checked. The pattern is tried in Tidy Pack (2026-11-15, WoW
Forever 1.60.1). Facts marked [source] are checked in Blizzard's code
(`Gethe/wow-ui-source`, the `forever` branch); [game] means it must be tried in the game.

## 1. The game's languages

World of Warcraft exists in eleven languages [source: the structure `WowLocale` in
`Blizzard_APIDocumentationGenerated/LFGListInfoDocumentation.lua`]:

| Code | Language | Name in the menu |
|---|---|---|
| enUS | English (also British: the game answers `enUS` for `enGB`) | English |
| deDE | German | Deutsch |
| esES | Spanish (Spain) | Español (España) |
| esMX | Spanish (Latin America) | Español (Latinoamérica) |
| frFR | French | Français |
| itIT | Italian | Italiano |
| ptBR | Portuguese (also Portugal: `ptPT` becomes `ptBR`) | Português (Brasil) |
| ruRU | Russian | Русский |
| koKR | Korean | 한국어 |
| zhCN | Chinese, simplified | 简体中文 |
| zhTW | Chinese, traditional | 繁體中文 |

- There is no client in other languages (e.g. Swedish, Dutch or Polish). Do not offer them
  as addon languages: the game's own texts would be in another language anyway.
- Which languages the player can choose in the game depends on the region.
  `/dump GetAvailableLocales()` in the game shows the list.
- `GetLocale()` gives the game's text language.

## 2. How the texts are built

The template `Locales.lua` (in `wow-new-addon/assets/`) has everything needed:

- The code writes `L["English text"]`. The English is the key, and a text missing in a
  translation is shown in English.
- `L` looks up the translation **every time** a text is used. So a language chosen after
  the files have loaded works.
- Every language is a file in the folder `Locales`, listed in the TOC file after
  `Locales.lua` and before the rest of the code:

  ```lua
  -- Locales/deDE.lua
  local _, ns = ...

  ns.AddTranslation("deDE", {
      ["Enabled"] = "Aktiviert",
      ["%d items in %d slots"] = "%d Gegenstände auf %d Plätzen",
  })
  ```

- A variant of a language can build on another, e.g. esMX on top of esES: the esES file
  keeps its table in `ns`, and the esMX file does `CopyTable(...)` and changes only the
  words that differ ("basura" instead of "chatarra", "eliminar" instead of "borrar").
- **Only the automatic language?** Then the line `Locales\[TextLocale].lua` in the TOC file
  is enough (`wow-addon-anatomy/references/toc.md`), and only the game's language is
  loaded. If the player is to choose, all files must be loaded.

## 3. Rules for the texts in the code

Follow the rules already when the addon is built, and it can be translated later without
rewriting.

1. **Never build texts when the file loads.** A table such as
   `local names = { New = L["New"] }` at the top of a file is read before the addon knows
   which language the player chose. Build it in `ns.OnLoad` instead, or in the function
   that shows it. `Core.lua` calls `ns.SetLanguage(ns.db.language)` before all `ns.OnLoad`.
2. **Whole sentences, not pieces.** `L["Delete %s?"]` can be translated;
   `L["Delete"] .. " " .. name .. "?"` cannot, since word order differs between languages.
3. **`%s` and `%d` must be in the same order in every translation.** Lua 5.1's
   `string.format` has no numbered placeholders. If a language needs another order: rewrite
   the sentence.
4. **Singular and plural as separate texts:** `L["1 item"]` and `L["%d items"]`. Russian
   has three plural forms; write there so that the number stands on its own:
   `"Предметов: %d"`.
5. **Use the game's own words when they exist.** The game's global texts (`CANCEL`,
   `DELETE`, `OKAY` and more) and names the game gives (`C_Item.GetItemClassInfo`,
   `C_Item.GetItemSubClassInfo`) are already translated.
6. **Write "Alt-" before the word for clicks** in every language ("Alt-Klick", "Alt-clic",
   "Alt-클릭"). A function that shows "Option-" on a Mac can then replace `"Alt%-"` with
   `"Option-"` for all languages.
7. **Let buttons grow with the text.** Translations are often longer than the English
   ("Umbenennen", "Переименовать"). A button with a fixed width cuts the text:

   ```lua
   -- Makes a button wide enough for its text, never narrower than minWidth.
   local function fitButtonText(button, minWidth)
       local text = button:GetFontString()
       local width = text and math.ceil(text:GetStringWidth()) + 24 or minWidth
       button:SetWidth(math.max(minWidth, width))
   end
   ```

   Tabs and rows with a fixed width: try with German and Russian.

## 4. Letting the player choose a language

Recommend **Automatic** (the game's language) as the default, and a choice for those who
want something else. With Automatic the addon's language matches the game's own texts,
such as item names and the game's buttons.

- **Saved choice:** `ns.db.language`, `"auto"` from the start (the template `Core.lua`).
- **The menu**, e.g. under the addon's gear (the game's menu system,
  `wow-ui-frames/references/menus.md`), or a dropdown on the options page:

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

  [source] `CreateRadio`, `MenuResponse.Refresh` and `SetEnabled` with a function
  (`MenuElementDescriptionProxyMixin:IsEnabled` asks the function) exist in
  `Blizzard_Menu`. `C_UI.Reload` has no restrictions in the documentation.
- **The change applies after `/reload`.** Tabs, buttons and the options page already have
  their texts. Say so in the chat when the player chooses, and give a button that does it.
- Show the languages with **their own names** (`ns.LANGUAGES`), not the game's translated
  names: a player looking for their language recognizes "Deutsch", not "German".

## 5. Fonts

[source] The game's ordinary fonts are families with one font per alphabet: roman
(`FRIZQT__.TTF`), korean (`2002.TTF`), simplifiedchinese (`ARKai_T.ttf`),
traditionalchinese (`blei00d.TTF`) and russian (`FRIZQT___CYR.TTF`)
(`Blizzard_Fonts_Shared/Shared/Fonts.xml`, `<FontFamily>`). Text with the game's fonts
(`GameFontNormal` and more) should therefore be able to show all languages, whatever the
game's own language. [game] Try Russian, Korean and Chinese: do the characters show, or
boxes? An own font (`SetFont` with an own file) has only its own alphabet.

## 6. Translating

1. Print the English texts:
   `node <wow-check>/scripts/check-locales.mjs <addon folder> --keys`.
2. Translate one file per language. Use the game's own words where they are known: German
   "Plunder" and French "Camelote" for junk, "Bank", "Quests"/"Quêtes"/"Misiones"/
   "Задания", Korean "착귀" and Chinese "装绑"/"裝綁" for BoE. Do not translate the addon's
   name.
3. Check (section 7) and try it in the game (section 8).
4. **Machine translation:** write in the README that the translations are machine-made and
   that corrections are welcome, and in each file's first line who translated it and when.
5. **Letting players translate:** CurseForge has a translation tool for WoW projects, and
   the packager fetches the translations with the keyword `@localization(...)@`
   (`wow-release/references/curseforge.md`). Only if the user wants.

## 7. Checking

```bash
node "<wow-check folder>/scripts/check-locales.mjs" "<addon folder>"
```

The script reads the code and every file in `Locales/` and reports:

- **errors:** syntax errors, and `%s`/`%d` in a different order than in the English
- **warnings:** missing texts (shown in English; the addon's name from the TOC file does
  not count) and translations of texts no longer in the code – the English has changed, so
  translate again
- **tips:** "Alt-click" translated without "Alt-"

Run the script after every change of a text in the code. A changed English text means the
translation disappears until it is redone.

## 8. Trying it in the game

- Choose a language, press Reload Now: tabs, menus, headings, tooltips and questions are in
  that language.
- Try at least German (long words), Russian (Cyrillic) and Korean or Chinese (characters).
- Buttons and rows with text: is anything cut?
- On a Mac: the line about Alt-click shows "Option-".
- Back to Automatic: the game's language again.
