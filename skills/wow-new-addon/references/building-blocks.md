# Byggstenar

Här ser du vilka byggstenar en funktion behöver och hur filerna delas upp. API-namnen
nedan är startpunkter, inte facit: verifiera vart och ett med skillen `wow-api-lookup`
innan du använder det, och kontrollera Midnight-restriktionerna med
`wow-midnight-restrictions` för allt som kan hända i strid eller i instanser.

## Filstruktur

En fil per ansvarsområde. Ordningen i TOC-filen är laddordningen.

```
<AddonName>/
├── <AddonName>.toc   manifest och laddordning
├── Locales.lua       all text som visas i spelet (ns.L) och språkvalet
├── Locales/          en översättning per språk, t.ex. deDE.lua (om addonet är översatt)
├── Core.lua          start, SavedVariables, events, slash-kommando
├── Window.lua        ett eget fönster (om addonet har ett)
├── Options.lua       inställningssidan (om addonet har inställningar)
├── <Funktion>.lua    en fil per större funktion, t.ex. Window.lua, Tooltip.lua
├── Bindings.xml      tangentbindningar (bara om sådana finns; listas inte i TOC)
├── .design/         skisser – följer aldrig med till spelarna
├── AGENTS.md         projektets minne
└── CLAUDE.md         pekar på AGENTS.md
```

`Locales.lua` och översättningarna laddas först, så att texterna finns när de andra filerna
körs. Bygg ändå inga texter högst upp i en fil: språket spelaren valt är känt först i
`ns.OnLoad` (`../../wow-maintain/references/translations.md`, avsnitt 3). `Core.lua` skapar
`ns.RegisterEvent`, som funktionsfilerna använder för sina egna events.

## Från önskemål till byggsten

| Användaren vill | Byggsten | API:er att verifiera |
|---|---|---|
| Ett eget fönster som går att flytta | `Window.lua.template`: mallen `BasicFrameTemplateWithInset` (titelrad och stängknapp), dra-och-släpp, sparad position, och storlek och låsning på inställningssidan | `CreateFrame`, `Frame:SetMovable`, `Frame:RegisterForDrag`, `Frame:StartMoving`, `Frame:StopMovingOrSizing`, `Frame:SetClampedToScreen`, `Frame:SetScale`, `Region:GetPoint` |
| Text eller ikon som alltid syns | En liten ram med en FontString eller Texture | `Frame:CreateFontString`, `Frame:CreateTexture`, `FontString:SetText` |
| Extra rader i tooltips | Efterbehandling av spelets tooltip | `TooltipDataProcessor.AddTooltipPostCall`, `Enum.TooltipDataType`, `GameTooltip:AddLine`, `GameTooltip_AddMoneyLine` för pengar |
| Meddelanden i chatten | `ns.Print` från `Core.lua` | `print` – bara i användarens eget chattfönster, aldrig i allmänna kanaler |
| Inställningssida | `Options.lua` | `Settings.RegisterVerticalLayoutCategory`, `Settings.RegisterAddOnSetting`, `Settings.CreateCheckbox`, `Settings.CreateSlider`, `Settings.CreateDropdown`, `Settings.RegisterAddOnCategory`, `Settings.OpenToCategory` |
| Kommando i chatten | Finns i `Core.lua` | `SLASH_<NAMN>1`, `SlashCmdList` |
| Rad i addonfacket vid minikartan | TOC-raderna `## AddonCompartmentFunc`, `## IconTexture` och en global funktion i `Core.lua` | Funktionen anropas med `(addonName, mouseButton)` |
| Tangentbindning | `Bindings.xml`, globalerna `BINDING_HEADER_<NAMN>` och `BINDING_NAME_<NAMN>` och en namngiven ram – se skillen `wow-ui-frames` | `Bindings.xml` listas inte i TOC-filen |
| Flikar, menyer, frågerutor, ikonväljare, rullande listor, egna inställningssidor | Spelets egna mallar – se skillen `wow-ui-frames` | `TabSystemTemplate`, `DropdownButton`, `MenuUtil`, `DefaultPanelFlatTemplate`, `IconSelectorPopupFrameTemplate`, `WowScrollBoxList` |
| Ta på utrustning (t.ex. egna set) | Se "Föremål, väskor och handlare" nedan | `C_Item.EquipItemByName`, `C_Item.IsEquippableItem`, `C_Item.IsEquippedItem` |
| Sälja, använda eller radera saker | Se "Föremål, väskor och handlare" nedan | `SecureActionButtonTemplate`, `DeleteCursorItem` |
| Något som ska hända med jämna mellanrum | En timer, inte en `OnUpdate` som körs varje bildruta | `C_Timer.After`, `C_Timer.NewTicker` |
| Reagera på att strid börjar eller slutar | Events | `PLAYER_REGEN_DISABLED`, `PLAYER_REGEN_ENABLED`, `InCombatLockdown` |
| Väskor och föremål | `C_Container`, `C_Item` och väskornas events | t.ex. `C_Container.GetContainerNumFreeSlots`, `BAG_UPDATE_DELAYED` |
| Skicka data mellan spelare med samma addon | Addonmeddelanden | `C_ChatInfo.RegisterAddonMessagePrefix`, `C_ChatInfo.SendAddonMessage` – begränsat i instanser och i strid, se `wow-midnight-restrictions` |
| Ändra ett av spelets fönster, t.ex. ordna om väskorna | `hooksecurefunc` på fönstrets egna funktioner, inget eget fönster – se "Ändra spelets eget fönster" nedan | `hooksecurefunc`, fönstrets funktioner i Blizzards kod, `EventRegistry:RegisterCallback` |
| Fungera med handkontroll (WoW Forever) | Spelets egna fönster och rutor – se "Handkontroll i WoW Forever" nedan | `InputUtil.IsGamepadUIEnabled`, `GamepadMode.FrameControlsManager` |

Finns önskemålet inte i tabellen: sök i Blizzards egen UI-kod (`wow_ui_grep` i
wow-MCP:n, eller GitHub-repot `Gethe/wow-ui-source`) efter hur Blizzard själva gör
något liknande.

## Ändra spelets eget fönster

Ibland är det bättre att ändra ett av spelets fönster än att bygga ett eget. Då följer
spelets knappar, sökruta och tooltips med, och med handkontroll också spelets styrning.
Addonet Tidy Pack (WoW Forever) gör så med väskfönstret `ContainerFrameCombinedBags`:
det flyttar spelets egna rutor till grupper i stället för att skapa nya.

1. **Läs spelets kod för fönstret** (`wow_ui_grep` i wow-MCP:n eller repot
   `Gethe/wow-ui-source`, för WoW Forever grenen `forever`). Leta upp funktionerna som
   spelet kör när fönstret uppdateras. För väskfönstret är det `UpdateFrameSize`,
   `UpdateItemLayout` och `UpdateItems` i `Blizzard_UIPanels_Game/Mainline/ContainerFrame.lua`.
2. **Haka på med `hooksecurefunc`.** Addonets funktion körs direkt efter spelets, med samma
   argument (först fönstret självt), och spelets funktion gör som vanligt. För skript som
   `OnShow` finns på samma sätt `frame:HookScript("OnShow", funktion)`. Skriv aldrig över
   spelets funktioner eller skript. Då körs spelets kod som addonkod (taint), och skyddade
   handlingar, som att använda en sak, blockeras.
3. **Kontrollera att fönstret och funktionerna finns** innan du hakar på. Blizzard byter
   ibland namn i en patch. Saknas något: skriv ett meddelande i chatten och låt spelets
   fönster vara som det är.
4. **Spara ingen egen data i spelets ramar.** Lägg den i en egen tabell med ramen som
   nyckel, t.ex. `setmetatable({}, { __mode = "k" })`, så släpps ramen när spelet slutar
   använda den.
5. **Kontrollera om ramarna är skyddade** innan addonet flyttar, visar eller döljer dem i
   strid. Står det `protected="true"` eller en `Secure`-mall i spelets XML gäller reglerna
   för säkra ramar. Väskfönstrets rutor (`ContainerFrameItemButtonTemplate`) är inte
   skyddade.
6. **Skriv i addonets `AGENTS.md`** vilka av spelets namn addonet använder och i vilka av
   Blizzards filer de finns, och lägg filerna och funktionerna i `.wow-check/watch.txt`.
   Då visar `check-game.mjs` (skillen `wow-check`) efter varje patch om något av dem har
   ändrats, med raderna som skiljer.
7. **Öppna inte fönstret från addonets kod** om dess knappar gör skyddade saker (väskor,
   bank). Spelet bygger knapparna när fönstret öppnas, och då blir de addonets – spelet
   blockerar sedan t.ex. disenchant. Låt en säker knapp klicka på spelets egen knapp. Att
   stänga fönstret är ofarligt. Läs skillen `wow-combat-and-taint` innan du bygger.
8. **Läs fönstrets `OnShow` och `OnHide`** innan addonet visar eller döljer det. Spelets
   bankfönster stänger banken när det döljs; ett addon som ersätter det gör det osynligt
   (`SetAlpha(0)`, `SetScale(0.01)`) i stället.

Många av spelets fönster skickar också egna händelser via `EventRegistry`, t.ex.
`ContainerFrame.OpenBag` och `ContainerFrameItemButton.OnItemClicked` (sist i spelets klick
på en ruta). Lyssna med `EventRegistry:RegisterCallback("<händelse>", funktion, ägare)`.
Funktionen får ägaren som första argument.

```lua
-- Bags.lua – ordnar om rutorna i spelets väskfönster, direkt efter spelets egen utläggning.
local addonName, ns = ...
local L = ns.L

local function relayout(bagFrame)
    if not bagFrame:IsShown() then
        return
    end
    for _, button in bagFrame:EnumerateValidItems() do
        -- Flytta rutan med button:ClearAllPoints() och button:SetPoint(...),
        -- eller dölj den med button:Hide().
    end
end

ns.OnLoad(function()
    local bagFrame = ContainerFrameCombinedBags
    if not (bagFrame and bagFrame.UpdateItemLayout and bagFrame.UpdateItems) then
        ns.Print(L["Couldn't find the game's bag window, so the bags look as usual."])
        return
    end
    hooksecurefunc(bagFrame, "UpdateItemLayout", relayout)
    hooksecurefunc(bagFrame, "UpdateItems", relayout)
end)
```

## Fönster som kan bli stora

Ordnar addonet om innehållet i ett av spelets fönster kan fönstret bli högre än skärmen när
spelaren har mycket. Så fungerar spelets väskfönster (Forever 1.60.1 och retail 12.1.5,
`Blizzard_UIPanels_Game/Mainline/ContainerFrame.lua`) och så gjorde Tidy Pack:

- **Spelet krymper fönstret** (`GetContainerScale`) tills det ryms, men högst till 75 %
  (`CONTAINER_SCALE`), och räknar bara om när fönstret öppnas (`UpdateContainerFrameAnchors`).
  Fönstret ligger `CONTAINER_OFFSET_Y` (85) över skärmens nedre kant. Skärmen är 768 enheter
  hög vid skala 1.
- **Räkna ut höjden innan något placeras**, och välj fler kolumner (fönstret blir bredare, inte
  högre) när höjden annars överstiger det som ryms vid en rimlig skala (Tidy Pack siktar på
  0,85). Begränsa bredden, t.ex. till tre fjärdedelar av skärmen.
- Håll fönstret **lika stort mellan flikar**: den kortare fliken tar minst den andras höjd,
  så att fönstret inte hoppar när man byter.
- Anropa inte spelets `UpdateContainerFrameAnchors` från addonet: den läser och sparar
  spelets egna tabeller, och anropet sker då i addonets namn (taint).
- **Spelets lediga platser** (`CountContainer.Count`, t.ex. "(10)") visas bara med handkontroll.
  Vill du ha den med mus går det att visa texten själv (`Count:SetText`, `Count:Show()`).

## Handkontroll i WoW Forever

WoW Forever har ett eget läge för handkontroll. En markör hoppar mellan knapparna i
spelets fönster, och varje fönster har egna handlingar på handkontrollens knappar, t.ex.
Use och Sell i väskfönstret. Läget finns i Forever (1.60.1) men inte i retail (12.1.5). Fråga tidigt om addonet ska fungera med handkontroll, eftersom det avgör
om addonet kan ha ett eget fönster. Kontrollerat i grenen `forever` i `Gethe/wow-ui-source`
(1.60.1):

- **Är läget på?** `InputUtil.IsGamepadUIEnabled()` är sant när spelet visar gränssnittet
  för handkontroll (`Blizzard_SharedXML/Mainline/InputUtil.lua`). Funktionen och tabellen
  `GamepadMode` saknas i retail. Ska addonet fungera där också, kontrollera först:
  `InputUtil.IsGamepadUIEnabled and InputUtil.IsGamepadUIEnabled()`.
- **Knapparna för att använda saker finns bara i spelets egna fönster.** Väskfönstret
  bygger sina knappar (Use, Equip, Sell, Split, Destroy, länka i chatten) i
  `ContainerFrameCombinedBagsMixin:SetupGamepad`, och de gäller bara spelets egna rutor.
  Ett eget fönster får inte de knapparna. Att använda en sak är dessutom skyddat:
  `C_Container.UseContainerItem` får bara anropas av säker kod, så ett eget fönster
  behöver säkra knappar (`SecureActionButtonTemplate`). Enklast är att ändra spelets
  fönster i stället (se ovan).
- **Ett eget fönster i handkontrollens styrning.** `GamepadMode.FrameControlsManager:FrameShown(frame)`
  när fönstret öppnas, och `FrameHidden(frame)` när det stängs, låter markören hoppa dit.
  Addons får bara anropa dem utanför strid. Spelet kontrollerar
  `C_RestrictedActions.IsAddOnRestrictionActive(Enum.AddOnRestrictionType.Combat)`, och i
  strid stoppas anropet med spelets meddelande i chatten om en blockerad handling. Ett
  eget fönster som öppnas i strid kommer alltså inte med.
- **Egna tangentbindningar på handkontrollen** (t.ex. LB/RB) ska inte läggas till. Spelets
  knappsystem (`InputBindingManager`) delas, och en bindning från ett addon kan smitta
  spelets egna knappar så att Use och Sell blockeras.
- **Stäng inte av spelets rutor** som markören står på. Markören lyssnar på det och bygger
  om knapparna i addonets namn. Använd i stället spelets spärr för markörens klick,
  `SmartNavigation_MarkFrameBlockingSmartNavClick(button)` (och
  `SmartNavigation_ResetData(button)` för att släppa den), utanför strid.
- **Spelets tips** (`HelpTip`), hjälpskyltar (`HelpPlate`) och nybörjarguide är avstängda
  med handkontroll. En introduktion behöver egna ramar med mallen `HelpTipTemplate`.
- **Spelets fönster ser annorlunda ut med handkontroll.** Väskfönstret lägger t.ex. in
  väskorna man bär (`GamepadBagBar`, från `Blizzard_MainMenuBarBagButtons/Camelot/`) i
  rutnätet, och nyckelringen när inställningen `showKeyring` är på. Prova addonet med både
  mus och handkontroll.
- **Markören i detalj** (egna fält, D-pad i rader, LB/RB, menyer): se
  `../../wow-combat-and-taint/references/gamepad-cursor.md` och flikarna i
  `../../wow-ui-frames/references/tabs.md`.
- **Glöden runt fönstret följer ramens form** [spelet 2026-11-28, Tidy Pack 1.3.0]. Fönstret
  som har markören får en glöd (`frame.FrameGlow`, `FrameGlowMixin` i
  `Blizzard_SharedXMLBase/FocusEffects.lua`) vars bild och läge väljs efter `layoutType`.
  Väskfönstrets (`HeldBagLayout`) har hörnet för den runda ikonen. Tar addonet bort
  porträttet syns glödens kant ensam bredvid titeln. Byt bilden till den för ramar utan
  porträtt och flytta den – bara bild och läge, spelet visar och döljer den själv:
  ```lua
  local glow = frame.FrameGlow
  if glow and glow.GlowTexture and frame.NineSlice then
      glow.GlowTexture:SetAtlas("gamepad-uiframemetal-focus") -- ButtonFrameTemplateNoPortrait
      glow:ClearAllPoints()
      glow:SetPoint("TOPLEFT", frame.NineSlice, "TOPLEFT", -10, 14)     -- flytta lika mycket som ramens hörn
      glow:SetPoint("BOTTOMRIGHT", frame.NineSlice, "BOTTOMRIGHT", 14, -14)
  end
  ```
- **Sökrutans knappbild blir kvar** [spelet 2026-11-28]. Med handkontroll visar väskfönstret
  en bild av knappen som hoppar till sökrutan (`SearchBoxIcon` i `ContainerFrame.xml`) till
  vänster om sökrutan. Flyttar eller döljer addonet sökrutan står bilden ensam kvar. Gör den
  osynlig med `frame.SearchBoxIcon:SetAlpha(0)` – inte `Hide`, för spelet visar den igen; knappen
  fungerar som förut. Leta efter fler sådana bilder när addonet flyttar delar av spelets
  fönster, och be om en skärmbild med handkontroll.

## Föremål, väskor och handlare

Vad addons kan göra med spelarens saker, kontrollerat i Blizzards kod för retail 12.1.5
och WoW Forever 1.60.1 och använt i addonet Tidy Pack:

| Handling | Går det? | Så här |
|---|---|---|
| Läsa väskor, saker och utrustning | ✅ | `C_Container.GetContainerItemInfo`, `C_Item.GetItemInfoInstant`, `C_Item.GetItemCount`, `C_Item.IsEquippedItem`. Väskans sort: andra värdet från `C_Container.GetContainerNumFreeSlots(bagID)` (0 = vanlig väska). Reagensväskan är `Enum.BagIndex.ReagentBag`. |
| Ta på utrustning | ⚠️ bara utanför strid | `C_Item.EquipItemByName(itemID, plats)` är inte skyddad, men spelet byter ingen utrustning i strid. Ringar, smycken och enhandsvapen har två platser (`INVSLOT_FINGER1/2`, `INVSLOT_TRINKET1/2`, `INVSLOT_MAINHAND/OFFHAND`) – välj platsen själv, annars hamnar båda på samma. Kontrollera `InCombatLockdown()` först och säg till i chatten. |
| Egna rutor för saker som går att klicka, dra och använda | ✅ med spelets mall | `CreateFrame("ItemButton", nil, holder, "ContainerFrameItemButtonTemplate")` där `holder:SetID(väska)` och `button:SetID(plats)`. Mallen läser väskan från föräldern, och spelets egna klick fungerar utan att addonets kod rör något skyddat. Så byggs rutor för bank och reagensväska. Se `../../wow-combat-and-taint/references/bags-and-bank.md`. |
| Använda eller sälja en sak från en egen knapp | ⚠️ bara med en säker knapp | `C_Container.UseContainerItem` får bara anropas av spelets egen kod. En knapp med `SecureActionButtonTemplate`, `type` = `macro` och `macrotext` = `/use <väska> <plats>` gör samma sak som ett högerklick (säljer hos en handlare). Knappen kan inte ändras i strid och ska inte ligga inne i spelets egna fönster. |
| Öppna väskan från en egen knapp | ⚠️ bara med en säker knapp | Aldrig `ToggleAllBags` eller `OpenAllBags` från addonets kod – då blockerar spelet senare disenchant och liknande. En säker knapp med `type` = `click` och `clickbutton` = `MainMenuBarBackpackButton`. Ett slash-kommando kan inte öppna väskan. Se `../../wow-combat-and-taint/references/secure-buttons.md`. |
| Ersätta bankfönstret | ⚠️ osynligt, inte dolt | Egna rutor (raden ovan) för behållarna från `C_Bank.FetchPurchasedBankTabIDs`. Spelets `BankFrame` görs osynligt; döljs det stängs banken. Borta från banken visas det som sparades senast. |
| Visa reagensväskan i samma fönster som de andra väskorna | ⚠️ egna rutor | Med mus har reagensväskan (väska 5) ett eget fönster, och spelets gräns `ENDING_BAG_INDEX` får inte ändras. Rita dess platser med egna rutor av spelets mall. Inte provat i spelet. |
| Sälja många saker | ⚠️ högst 12 per klick | Handlarens Buyback rymmer de 12 senast sålda sakerna. Sälj högst 12 per klick, så att allt går att köpa tillbaka. |
| Läsa vad spelaren har på sig | ✅ | `GetInventoryItemID("player", plats)` för `INVSLOT_FIRST_EQUIPPED` till `INVSLOT_LAST_EQUIPPED`. Hoppa över `INVSLOT_BODY` (skjorta) och `INVSLOT_TABARD`, som sällan hör till ett set. Underlag för "spara det jag har på mig" i egna set. |
| Spelets egen "Sell All Junk" | ✅ finns | Knappen `MerchantSellAllJunkButton` i handlarfönstret (`C_MerchantFrame.IsSellAllJunkEnabled`, `C_MerchantFrame.SellAllJunkItems`) säljer alla grå saker, utan hänsyn till addonets lås eller egen skräplista. Den går att nå med handkontroll. Bygg en egen säljknapp (raden "Använda eller sälja en sak") bara om addonet måste respektera egna regler; den ligger då utanför spelets fönster och nås inte med handkontroll. |
| Radera en sak | ⚠️ bara när spelaren trycker | `C_Container.PickupContainerItem` och sedan `DeleteCursorItem()` kräver en hårdvaruhändelse (klick eller tangent) och raderar en sak per händelse. Fråga alltid först. |
| Flytta saker | ✅ utanför strid | `C_Container.PickupContainerItem` två gånger (plocka upp, lägg ner). |
| Låsa saker hos handlaren | ✅ | Stäng av spelets ruta (`button:Disable()`) när handlaren är öppen (`MERCHANT_SHOW`/`MERCHANT_CLOSED`), och `button:SetMotionScriptsWhileDisabled(true)` så att tooltipen ändå syns. Spelets egen "Sell All Junk" känner inte till låsen. |
| Märka saker som skräp | ✅ | Spelets skräpmynt finns på varje ruta som `button.JunkIcon`. |
| Märka att väskorna är fulla vid loot | ✅ | Eventet `UI_ERROR_MESSAGE` med meddelandet `ERR_INV_FULL`. |
| Länka en sak till ett eget fält | ✅ | `hooksecurefunc(ChatFrameUtil, "InsertLink", function(text) ... end)` fångar Shift-klick. |

Spelaren kan bära en sak på markören: `GetCursorInfo()` ger `"item", itemID`, och
`ClearCursor()` lägger tillbaka den. Eventet `CURSOR_CHANGED` säger till när det ändras.
Så kan en knapp ta emot en sak som släpps på den (`OnReceiveDrag`).

### Antal och pengar för alla karaktärer [spelet 2026-11-15, Tidy Pack 1.2.0]

- Spara per karaktär i den delade tabellen (`## SavedVariables`, inte `PerCharacter`):
  `["Namn-Realm"] = { name, realm, class, time, bags = { [itemID] = antal }, bank = { … }, money }`.
  Nyckel och data från `UnitName("player")`, `GetNormalizedRealmName()` och
  `UnitClassBase("player")` vid `PLAYER_LOGIN`.
- Räkna väskorna (0 till `NumBagSlots + NumReagentBagSlots`) två sekunder efter
  `BAG_UPDATE_DELAYED` och `PLAYER_MONEY`, när banken stängs och vid `PLAYER_LOGOUT`. Spara inte
  om ryggsäcken har 0 platser – då är väskorna inte lästa, och de gamla antalen ska stå kvar.
  Banken räknas från den sparade banken.
- Visa bara karaktärer på samma realm och ihopkopplade realms (`GetAutoCompleteRealms()`); de
  kan skicka saker till varandra.
- Ett val för att slå av det, och "Forget a Character" (med en fråga) för karaktärer som tagits
  bort – annars ligger de kvar för alltid.
- Pengarnas tooltip: `HookScript("OnEnter"/"OnLeave")` på `MoneyFrame.GoldButton`,
  `SilverButton` och `CopperButton`. Spelets klick (plocka upp pengar) fungerar som förut.
  Kontobankens pengar: `C_Bank.FetchDepositedMoney(Enum.BankType.Account)`.

## Robusthet

En testare kör sällan med spelets felrutor påslagna. Gör så här, så att fel går att hitta:

- **Fånga fel i den viktigaste funktionen** och skriv en rad i chatten, en gång:

  ```lua
  local errorReported = false
  local function safeUpdate()
      local ok, problem = pcall(update)
      if not ok then
          if not errorReported then
              errorReported = true
              ns.Print(L["Something went wrong. Please send this line to the author: %s"]:format(tostring(problem)))
          end
          geterrorhandler()(problem) -- spelets vanliga felhantering får det också
      end
  end
  ```

  Använd det bara runt kod som annars lämnar spelaren med ett trasigt fönster, inte runt
  allt.
- **Berätta när spelet stoppar addonet.** Rutan "X has been blocked from an action only
  available to the Blizzard UI" visar bara addonets namn. Eventen `ADDON_ACTION_FORBIDDEN`
  och `ADDON_ACTION_BLOCKED` ger också funktionens namn:

  ```lua
  local reported = {}
  local function onBlocked(blockedAddon, functionName)
      if blockedAddon == addonName and not reported[functionName] then
          reported[functionName] = true
          ns.Print(L["The game stopped %s because of this addon. Please send this line to the author."]
              :format(tostring(functionName)))
      end
  end
  ns.RegisterEvent("ADDON_ACTION_FORBIDDEN", onBlocked)
  ns.RegisterEvent("ADDON_ACTION_BLOCKED", onBlocked)
  ```
- **Inget får bli osynligt.** Kod som delar in saker i grupper måste ha en plats för det
  den inte känner igen. I Tidy Pack hamnade råvaror av en ovanlig sort i en grupp som
  aldrig lades ut, och rutorna doldes – sakerna fanns i väskan men syntes inte (hittat vid
  granskning 2026-11-14). Gör så här:
  - Utläggningen går först igenom de kända grupperna, och sedan **alla grupper som har
    innehåll men inte stod i listan**, under en rubrik som "Other".
  - En okänd typ får en egen grupp i samma stund som den dyker upp.
  - Prova koden med ett påhittat värde som inte står i någon lista.
- **Fråga spelet i stället för att skriva av listor.** Nummer för typer, klasser och
  yrken skiljer mellan spelversioner, och en avskriven lista är fel så fort spelet får en
  ny typ. Hämta listan från spelet (t.ex. `C_AuctionHouse.GetAuctionItemSubClasses(classID)`
  för undertyper, `C_Item.GetItemSubClassInfo` för namn) inom `pcall`, och behåll den egna
  listan bara som reserv och för ordningen.
- **Räkna ut innan du ankrar.** Allt som placeras utifrån ett värde som räknas ut i samma
  genomgång (t.ex. fönstrets höjd) ska placeras efter att värdet räknats. Lokala variabler
  på filens nivå har inget värde före första körningen, och just första genomgången efter
  inloggning eller `/reload` avslöjar det. Prova alltid direkt efter `/reload`.
- **Tungt arbete i bakgrunden.** Kod som kan ta tid (t.ex. uppslag i ett annat addons
  databas för hundra saker) delas upp: arbeta högst några millisekunder per bildruta
  (`debugprofilestop()`), och fortsätt nästa bildruta med `C_Timer.After(0, work)`.
  Uppdatera fönstret en gång när allt är klart. Fönster ska aldrig vänta på sådant arbete.
- **Gör mindre när events kommer tätt.** Många events (t.ex. `BAG_UPDATE`, `QUEST_LOG_UPDATE`)
  kommer flera gånger i rad. Samla dem och gör jobbet en gång per bildruta, eller använd
  eventet som kommer sist (`BAG_UPDATE_DELAYED`).
- **Valfria beroenden.** Kontrollera att det andra addonet finns
  (`C_AddOns.IsAddOnLoaded`) och att funktionen du använder finns, och anropa den med
  `pcall`. Fungera utan det, och säg en gång i chatten vad det låser upp.

## Utseende

Blizzard kräver inte att addons följer spelets grafiska profil – policyn har inga regler
om design, och addons som gör om hela gränssnittet är tillåtna. Det som gäller:

- **Innehåll** inom åldersgränsen ESRB "T" (Blizzards policy). CurseForge förbjuder
  vuxeninnehåll.
- **Andras bilder, typsnitt och ljud** kräver en licens som tillåter spridning (för
  typsnitt t.ex. SIL Open Font License) och ska krediteras.
- **Spelets egna bilder och ikoner**: peka på dem med sökväg eller fil-id, som mallen gör
  med `## IconTexture`. Kopiera inte in Blizzards bildfiler i addonet, och låt inte
  addonet se ut att vara officiellt från Blizzard.
- **Tekniska gränser**: egna ramar formger du fritt. Blizzards egna ramar går oftast att
  ändra, men säkra ramar är låsta i strid, och sedan Midnight får addons inte ändra vissa
  delar av vissa objekt alls (t.ex. byta textur) – se `wow-midnight-restrictions`.

Bra att göra, men inget krav:

- Utgå från spelets utseende: Blizzards ramar och typsnitt (t.ex. mallen
  `BackdropTemplate` och typsnittsobjekt som `GameFontNormal`) gör att addonet känns
  inbyggt och följer spelets skalning.
- Låt spelaren flytta, dölja och ändra storleken på det addonet visar, och spara
  positionen.
- Läsbar text, och lita inte bara på färger – tänk på färgblinda.
- Täck inte viktiga delar av standardgränssnittet.

## Prestanda och hänsyn

Blizzards policy förbjuder addons som försämrar servrarnas prestanda eller stör andra
spelare. Det betyder i praktiken:

- Reagera på events i stället för att fråga spelet hela tiden. Avregistrera events som
  inte längre behövs.
- Använd timers med rimliga intervall. Måste du använda `OnUpdate`, begränsa hur ofta
  koden faktiskt gör något.
- Uppdatera bara gränssnittet när något har ändrats.
- Skicka aldrig automatiska meddelanden i allmänna kanaler, och skicka addonmeddelanden
  sparsamt.
- Skapa inga nya tabeller eller ramar i kod som körs ofta. Återanvänd dem.

## Bibliotek

Bygg utan externa bibliotek om det går – det är enklare att förstå och underhålla.
Behövs ett bibliotek (t.ex. Ace3 eller LibStub), lägg det i `Libs/`, lista filerna först
i TOC-filen, kontrollera bibliotekets licens och skriv beslutet i `AGENTS.md`.

## Kategorier för `## Category`

Välj den som passar bäst, stavad exakt så här:

Action Bars · Auctions · Buffs & Debuffs · Chat · Collections · Combat · Data Broker ·
Development Tools · Dungeons & Raids · Equipment · Expansion Features · Housing ·
Inventory · Libraries · Loot · Map · Media · Minigames · Other · Pet Battles ·
Professions · PvP · Quests · Roleplay · UI Overhaul · Unit Frames · User Interface

Listan kommer från sidan "Addon Categories" på warcraft.wiki.gg, som också har
översättningar (`## Category-deDE:` osv.).
