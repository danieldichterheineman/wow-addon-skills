# Väskor, bank och reagensväska inifrån

Det som behövs för att bygga på spelets väskor och bank utan att bli blockerad. Läst i
`Gethe/wow-ui-source`, gren `forever`, bygge 1.60.1.70938 (november 2026). Filerna ligger
i `Blizzard_UIPanels_Game/` om inget annat står, och radnummer gäller det bygget.
**[spelet]** = sett i spelet, **[källkod]** = läst men inte provat.

Efter en patch: lägg filerna du bygger på i addonets `.wow-check/watch.txt`, så visar
`check-game.mjs` om något av det här har ändrats.

## Väskornas nummer

| Väska | Nummer |
|---|---|
| Ryggsäcken | 0 (`Enum.BagIndex.Backpack`) |
| Väskplats 1–4 | 1–4 |
| Reagensväskan | 5 (`Enum.BagIndex.ReagentBag`) |
| Bankens flikar (karaktär) | 6–14 (`Enum.BagIndex.CharacterBankTab_1` … `_9`) |
| Nyckelringen | `KEYRING_CONTAINER` (bara när `C_ActionBar.ShouldShowKeyring()`) |

Spelets egna gränser sätts när `Mainline/ContainerFrame.lua` laddas (rad 1–19):
`NUM_BAG_FRAMES` (4), `NUM_TOTAL_BAG_FRAMES` (4 + reagensväskan), `STARTING_BAG_INDEX` (0)
och `ENDING_BAG_INDEX`. Den sista är `NUM_BAG_FRAMES` med mus och `NUM_TOTAL_BAG_FRAMES`
med handkontroll (`InputUtil.IsGamepadUIEnabled()` när filen laddas; med handkontroll och
`showKeyring` börjar numren på nyckelringen). **Ändra dem aldrig** – de är spelets
variabler, och spelets kod läser dem i varje klick.

## Så öppnas väskan

- Ryggsäcksknappen: `BaseBagSlotButtonMixin:BagSlotOnClick` → `ToggleBag(0)` →
  `ToggleBackpack_Combined` (med "Combined Bags"): öppnar eller stänger
  `ContainerFrameCombinedBags`. Reagensväskan öppnas inte.
- "Öppna alla väskor" (bindningen `OPENALLBAGS`, tangenten B): `ToggleAllBags`. Med mus
  öppnar den också reagensväskans fönster. Med handkontroll öppnar den bara den
  kombinerade väskan (rad 2173).
- Bankiren: `BankFrameBaseMixin:OnShow` kör `OpenAllBags(self)`.
- Från addonets kod: **aldrig** – se mönster 1 i `taint-patterns.md`. Använd en säker
  knapp (`secure-buttons.md`).

Spelet bygger väskans rutor i `ContainerFrame_GenerateFrame` (rad 1295) varje gång den
öppnas, och lägger ut dem i `UpdateFrameSize`, `UpdateItemLayout` och `UpdateItems`. Det
är de tre ett addon hakar på med `hooksecurefunc` för att ordna om rutorna
(`../../wow-new-addon/references/building-blocks.md`, Ändra spelets eget fönster).

## Egna rutor som går att klicka, dra och använda [spelet 2026-11-15, Tidy Packs flik Bank]

Spelets mall för rutor läser själv var saken ligger:

```lua
-- ContainerFrameItemButtonMixin:GetBagID (ContainerFrame.lua:1845)
return self.bagID or self:GetParent():GetID();
```

Väskans nummer kommer alltså från förälderns `SetID`, och platsen från rutans egen. En
ruta som skapas så har spelets egna klick – högerklick, drag, Shift-klick, delning av
högar – utan att addonets kod rör `C_Container.UseContainerItem`:

```lua
-- One invisible holder per bag; the game's template reads the bag from its ID.
local holders = {}
local function holderFor(bagID, parent)
    local holder = holders[bagID]
    if not holder then
        holder = CreateFrame("Frame", nil, parent)
        holder:SetAllPoints()
        holder:SetID(bagID)
        holders[bagID] = holder
    end
    return holder
end

local function createItemButton(bagID, slot, parent)
    local button = CreateFrame("ItemButton", nil, holderFor(bagID, parent), "ContainerFrameItemButtonTemplate")
    button:SetID(slot)
    return button
end
```

- Sätt **inte** `button.bagID` och anropa inte `button:SetBagID` – låt mallen läsa
  föräldern. (`SetBagID` sätter attributet `bagid` just för att numret inte ska smitta
  klicken; en ruta utan det läser förälderns ID.)
- Fyll rutan med samma steg som spelet (`ContainerFrameMixin:UpdateItems`):
  `button:SetHasItem(texture)`, `button:SetItemButtonTexture(texture)`,
  `button:SyncAppearanceWithHasItem()`, `SetItemButtonQuality(button, quality, link, false, isBound)`,
  `SetItemButtonCount(button, count)`, `SetItemButtonDesaturated(button, isLocked)`,
  `button:UpdateQuestItem(…)`, `button:UpdateJunkItem(quality, noValue)`,
  `button:UpdateCooldown(texture)`, `button:SetReadable(…)`, `button:SetMatchesSearch(…)`.
  Data: `C_Container.GetContainerItemInfo(bagID, slot)` och
  `C_Container.GetContainerItemQuestInfo(bagID, slot)`.
- Rutorna skapas en gång och återanvänds. Skapa dem utanför strid.
- **Dölj butiksmarkeringen direkt** [spelet 2026-11-15]: mallens `BattlepayItemTexture`
  (`Interface\Store\store-item-highlight`, en blå ram) syns från början. Spelet döljer den först
  i `UpdateNewItem` eller när muspekaren varit över rutan. Anropar addonet inte `UpdateNewItem`
  fick varje ruta en blå ram första gången. Kör `button.BattlepayItemTexture:Hide()` och
  `button.NewItemTexture:Hide()` när rutan skapas (det är addonets egen ruta).
- Tekniken används av addonet Baganator och i Tidy Packs flik Bank (provad i spelet
  2026-11-15).
- Rutor som bara ska **visa** en sak (t.ex. bankens innehåll när man inte är där): typen
  `ItemButton` utan mall, med `SetItemButtonTexture`, `SetItemButtonCount`,
  `SetItemButtonQuality` och tooltip via `GameTooltip:SetHyperlink(link)`.

## Banken (WoW Forever) [källkod, delar provade i spelet 2026-11-15]

- Events: `BANKFRAME_OPENED`, `BANKFRAME_CLOSED`, `PLAYERBANKSLOTS_CHANGED`,
  `BANK_TABS_CHANGED`, `BAG_CONTAINER_UPDATE`.
- Köpta flikar: `C_Bank.FetchPurchasedBankTabIDs(Enum.BankType.Character)` ger
  behållarnas nummer (6–14). `Enum.BankType.Account` finns också (kontogemensam bank).
- **Dölj aldrig `BankFrame`.** `BankFrameBaseMixin:OnHide`
  (`Mainline/BankFrameTemplates.lua:104`) stänger banken. Gör det osynligt:
  `BankFrame:SetAlpha(0)` och `BankFrame:SetScale(0.01)`, och återställ (`SetAlpha(1)`,
  den sparade skalan) när addonets vy inte visas. Fönstret tar fortfarande en plats bland
  spelets paneler till vänster.
- **Gör det osynligt i samma bildruta som det visas** [spelet 2026-11-15]:
  `BankFrame:HookScript("OnShow", …)` och `HookScript("OnHide", …)`. Att vänta tills addonets
  vy är ritad (en bildruta senare) fick det gamla fönstret att blinka till. Behåll ett
  skyddsnät: blir det fel när vyn ritas, eller är den inte ritad inom en sekund, visas spelets
  fönster igen. Byt vy direkt vid `BANKFRAME_OPENED` och en gång till en bildruta senare (spelet
  kan stänga och öppna väskorna under tiden), utan övertoning.
- **Spelet krymper väskorna vid banken** [spelet 2026-11-15]: `GetContainerScale`
  (lokal i `ContainerFrame.lua`) räknar `leftLimit = BankFrame:GetRight() - 25` när
  `BankFrame` visas, och minskar skalan (ned till 0,75) tills väskorna inte når in över det.
  Det sker bara när spelet placerar väskorna, så de blev mindre när banken öppnade dem och inte
  när de redan var öppna. Med ett osynligt bankfönster: efter `UpdateContainerFrameAnchors`
  (`hooksecurefunc`) och när fönstret blir osynligt, räkna ut skalan utan banken – högsta
  skalan ≤ 1 där `frame:GetHeight(true) <= (GetScreenHeight() - CONTAINER_OFFSET_Y) / skala`
  – och sätt den, med punktens förskjutning gånger `gammal / ny`. Bevaka `GetContainerScale` i
  `.wow-check/watch.txt`.
- **Bankens platser** [spelet 2026-11-15]: flik 1 är själva banken (48 platser i spelet),
  flikarna 2 till `C_Bank.FetchMaxNumBankTabs(typ)` är platser för bankväskor, köpta en i taget.
  `C_Bank.FetchPurchasedBankTabData(typ)` tar med köpta platser utan väska (0 platser).
  Flikens nummer = `tab.ID - Enum.BagIndex.CharacterBankTab_1 + 1`. Spelets namn och ikon är
  platshållare ("Tab 1" och ett frågetecken) – visa "Bank" och väskans namn. Väskan själv ligger
  i `Enum.BagIndex.Characterbanktab` på platsen = fliknumret: `ItemLocation:CreateFromBagAndSlot`,
  `C_Container.PickupContainerItem` för att ta eller byta väska och `GameTooltip:SetBagItem` för
  tooltipen (som spelets `BankItemButtonBagMixin`). Nästa plats kostar
  `C_Bank.FetchNextPurchasableBankTabData(typ).tabCost` (koppar).
- Stäng banken med `C_Bank.CloseBankFrame()`.
- **Högerklick i väskan hos bankiren**: spelets klick skickar med vilken bank som visas,
  `C_Container.UseContainerItem(bag, slot, nil, BankFrame:GetActiveBankType(), false)`
  (`ContainerFrame.lua:1611`). `GetActiveBankType` är `nil` när bankens panel inte visas.
  Bankens egna rutor anropar `C_Container.UseContainerItem(flik, plats)` (rad 454). Vart
  ett högerklick skickar en sak när bankfönstret är osynligt men öppet måste provas i
  spelet.
- Köpa en bankflik: `C_Bank.PurchaseBankTab` har `HasRestrictions = true` – anropa den i
  ett klick från spelaren.
- Borta från banken går innehållet inte att läsa. Spara det när banken är öppen, per
  karaktär (`SavedVariablesPerCharacter`), och visa det med rutor som bara visar.

## Reagensväskan tillsammans med de andra [källkod – inte byggt]

Med mus visar spelet reagensväskan (väska 5) i ett eget fönster. Skälet är
`ENDING_BAG_INDEX`, som sätts när spelets fil laddas och inte får ändras.

**Det går ändå att visa den i samma fönster**, med samma teknik som bankens rutor:

1. Rita reagensväskans platser med egna rutor av `ContainerFrameItemButtonTemplate`, på en
   förälder med `SetID(Enum.BagIndex.ReagentBag)`. Antal platser:
   `C_Container.GetContainerNumSlots(5)` (0 när ingen reagensväska sitter på plats).
2. Spelets eget fönster för reagensväskan öppnas av "öppna alla väskor". Flytta det ur
   bild (eller gör det osynligt som bankfönstret) i stället för att dölja det, och öppna
   det aldrig från addonets kod.
3. Addonets egen knapp öppnar bara den kombinerade väskan (se ovan). Rutorna för
   reagensväskan fungerar ändå, eftersom de är addonets egna.
4. Med handkontroll ligger reagensväskan redan i den kombinerade väskan – gör inget då.

Måste provas i spelet med `/console taintLog 1`: klick, drag och att använda en reagens
från de egna rutorna, och att spelets fönster inte dyker upp.

Det andra sättet – att flytta spelets egna rutor ur reagensväskans fönster – fungerar bara
medan det fönstret är öppet, och rör spelets ramar mer. Välj egna rutor.

## Vad som går och inte går

| Önskemål | Går det? |
|---|---|
| Sortera och gruppera det som syns i spelets väska | ✅ flytta spelets rutor efter spelets utläggning |
| Egna rutor för bank och reagensväska | ✅ spelets mall på en förälder med väskans nummer |
| Öppna väskan från en egen knapp | ✅ säker knapp som klickar på spelets ryggsäcksknapp |
| Öppna väskan från ett slash-kommando eller en egen tangent | ⛔ ger taint – gör något annat |
| Ändra hur många väskor spelets fönster visar | ⛔ spelets konstanter får inte ändras |
| Dölja bankfönstret | ⛔ stänger banken – gör det osynligt |
| Visa bankens innehåll borta från banken | ⚠️ bara det som sparades senast |
| Köpa bankplats eller byta väska i banken från egna knappar | ⚠️ `C_Bank.PurchaseBankTab` i ett klick; annars spelets fönster |
