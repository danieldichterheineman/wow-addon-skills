# Säkra knappar

En säker knapp (`SecureActionButtonTemplate`) är addonets sätt att be spelet göra något
skyddat. Addonet bestämmer i förväg *vad* knappen ska göra, med attribut. När spelaren
klickar gör spelets egen kod jobbet, utan att addonets kod är inblandad.

Märkning: **[spelet]** = sett i spelet, **[källkod]** = läst i `Gethe/wow-ui-source`
(gren `forever`, bygge 1.60.1.70938), inte provat.

## Klicka på en av spelets egna knappar [spelet]

Så öppnar Tidy Pack väskan från sin logga utan taint (i bruk sedan 2026-11-12, 1.60.1):
knappen klickar på spelets ryggsäcksknapp, som finns kvar även när väskraden är dold.

```lua
-- A secure button that clicks the game's own backpack button.
local button = CreateFrame("Button", "MyAddonBagButton", UIParent, "SecureActionButtonTemplate")
button:SetSize(45, 45)
button:SetPoint("BOTTOMRIGHT", -40, 40)
button:RegisterForClicks("LeftButtonUp", "RightButtonUp")
-- Secure buttons act on key down by default (the setting ActionButtonUseKeyDown), but this
-- button only listens for the release. useOnKeyDown = false: act on release, once per click.
button:SetAttribute("useOnKeyDown", false)
button:SetAttribute("type", "click")
button:SetAttribute("clickbutton", MainMenuBarBackpackButton)
```

- `type` = `click` med `clickbutton` = en ram: spelets kod klickar på den ramen
  (`SECURE_ACTIONS.click` i `Blizzard_FrameXML/SecureTemplates.lua`).
- **`useOnKeyDown` måste stämma med `RegisterForClicks`.** Annars händer inget, eller två
  saker. Sätt den till `false` och lyssna på uppsläpp.
- Ryggsäcksknappen öppnar bara den kombinerade väskan (`ToggleBag(0)` →
  `ToggleBackpack_Combined`). Reagensväskans eget fönster öppnas inte – det gör bara
  tangenten för "öppna alla väskor".
- Kontrollera att spelets knapp finns (`if not MainMenuBarBackpackButton then …`).

## Egna steg före och efter klicket

`PreClick` och `PostClick` är vanliga skript och körs före och efter spelets jobb. Där kan
addonet göra sitt eget – men bara med vanliga funktioner, och attribut får bara ändras
utanför strid.

```lua
button:SetScript("PreClick", function(self, mouseButton)
    if InCombatLockdown() then
        return -- attributes can't change now; the button does its default
    end
    if mouseButton == "RightButton" and MyBagIsOpen() then
        self:SetAttribute("type", nil) -- skip the game's click this time
    else
        self:SetAttribute("type", "click")
    end
end)
button:SetScript("PostClick", function(self, mouseButton)
    -- Always restore the attribute right away. Otherwise it stays off until the next
    -- click out of combat, and a click in combat in between does nothing.
    if not InCombatLockdown() then
        self:SetAttribute("type", "click")
    end
    if mouseButton == "RightButton" then
        C_Timer.After(0, OpenMyMenu) -- one frame later, when the bag is on screen
    end
end)
```

**Fällan [källkod]:** ett attribut som stängs av i `PreClick` och inte slås på igen ligger
kvar. Nästa klick i strid kör `PreClick`, som inte får ändra något, och knappen gör
ingenting. Återställ därför alltid i `PostClick` (hittat vid granskning av Tidy Pack
2026-11-14).

## Regler för säkra ramar

1. **Skapa dem när addonet laddas**, inte när de behövs. De kan inte skapas, visas,
   döljas, flyttas eller ändras i strid.
2. **Vänta in stridens slut** när något måste ändras: sätt en flagga, och gör ändringen i
   en lyssnare på `PLAYER_REGEN_ENABLED`. Registrera lyssnaren en gång när addonet laddas –
   inte en ny varje gång något får vänta.

   ```lua
   local waitingForCombat = false
   local function apply()
       if InCombatLockdown() then
           waitingForCombat = true
           return
       end
       -- show, hide or move the secure button here
   end
   ns.RegisterEvent("PLAYER_REGEN_ENABLED", function()
       if waitingForCombat then
           waitingForCombat = false
           apply()
       end
   end)
   ```
3. **En ram kan bli skyddad av det som sitter i den [källkod].** `frame:IsProtected()` ger
   två värden: om ramen är skyddad, och om den är det uttryckligen
   (`isProtected, isProtectedExplicitly`). En vanlig ram som har en säker knapp som barn,
   eller som en säker knapp är ankrad till, räknas som skyddad så länge striden pågår. Då
   kan inte heller den visas, döljas eller flyttas av osäker kod. Kontrollera i spelet:
   `/dump MyFrame:IsProtected()`.
4. **Lägg därför aldrig en säker knapp i ett fönster som spelet visar och flyttar åt
   addonet [källkod].** Exemplet: en egen sida i spelets inställningar
   (`Settings.RegisterCanvasLayoutSubcategory`). När sidan visas kör spelet
   `frame:SetParent(…)`, `frame:ClearAllPoints()`, `frame:SetPoint(…)` och `frame:Show()`
   på den (`SettingsPanelMixin:DisplayLayout`,
   `Blizzard_Settings_Shared/Blizzard_SettingsPanel.lua:933`), efter att ha läst en layout
   som addonet registrerat. Med en säker knapp på sidan är sidan skyddad, och i strid kan
   spelet då inte visa den. Skriv en text om hur man gör i stället för att lägga knappen
   där, eller låt knappen vara en vanlig knapp som gör något oskyddat.
5. **Ankra säkra knappar till `UIParent` eller till egna ramar** när det går. En säker
   knapp som ankras till en av spelets ramar gör att den ramen räknas som skyddad i strid
   för andra addons (regel 3). **Aldrig till en text eller textur [spelet]:** `SetPoint` mot
   en `FontString` eller `Texture` ger felet "Action[SetPoint] failed because[Cannot anchor
   protected frames to regions]", och koden efter raden körs inte (i Tidy Pack 2026-11-14
   byggdes då inte inställningssidan alls). Ankra till en ram i stället.
6. **En säker knapp kan inte ligga i spelets egna fönster** utan att följa de fönstrens
   regler. Lägg den utanför, eller bredvid.

## Använda en sak från en egen knapp

`C_Container.UseContainerItem` får bara köras av säker kod. Två vägar:

- **Spelets egen mall för rutor** (`ContainerFrameItemButtonTemplate`): klick, drag och
  högerklick fungerar som i spelets väska. Det är det bästa sättet för rutor som visar
  saker – se `bags-and-bank.md`.
- **En säker knapp med ett makro**: `type` = `macro` och `macrotext` = `/use <väska> <plats>`
  gör samma sak som ett högerklick. Attributen kan inte ändras i strid.

## Prova i spelet

- Klicka på knappen direkt efter `/reload`, och gör sedan en skyddad handling (disenchant).
- Gå in i strid (en träningsdocka räcker) och klicka: knappen ska göra sitt standardjobb.
- Gör varje specialfall (högerklick, en sak på markören) utanför strid, gå in i strid och
  klicka igen – knappen ska fortfarande fungera.
- Öppna varje fönster där en säker knapp sitter medan striden pågår.
- Ha `/console taintLog 1` påslaget och läs `Logs/taint.log` efteråt.
