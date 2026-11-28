# Mönster som får spelet att blockera ett addon

Varje mönster har: vad som händer, varför (med stället i Blizzards kod), vad man gör i
stället, och hur säker uppgiften är – **[spelet]** = sett i spelet, **[källkod]** = läst i
`Gethe/wow-ui-source`, gren `forever`, bygge 1.60.1.70938, men inte provat. Radnummer
gäller det bygget. Samma filer finns i retail (gren `live`) om inget annat står.

`check-addon.mjs` varnar för mönster 1–4 och 6–8.

## 1. Öppna väskan från addonets kod [spelet]

**Händer:** efter att addonet öppnat väskan (`OpenAllBags`, `ToggleAllBags`, `OpenBag`,
`ToggleBag`, `OpenBackpack`, `ToggleBackpack`) visar spelet "blocked from an action" när
spelaren disenchantar en sak eller använder en sak på en annan. Vanliga klick fungerar, så
felet märks inte vid ett snabbt prov. Hittat i Tidy Pack 2026-11-12 (1.60.1).

**Varför:** spelet bygger väskans rutor när den öppnas
(`ContainerFrame_GenerateFrame` → `frame:SetBagID`, `frame:UpdateItemSlots`,
`Blizzard_UIPanels_Game/Mainline/ContainerFrame.lua:1295`). Körs det i addonets namn blir
rutorna och deras värden addonets. Klicket läser dem
(`C_Container.UseContainerItem(self:GetBagID(), self:GetID(), …)`, rad 1611), och när
handlingen kräver säker kod – som en besvärjelse som väntar på ett mål – stoppas den.

**Gör så här:**
- En egen knapp öppnar väskan genom att klicka på spelets egen ryggsäcksknapp – se
  `secure-buttons.md`.
- Ett slash-kommando, addonmenyn vid minikartan och en tangentbindning kör alltid addonets
  kod. De kan inte öppna väskan utan taint. Låt dem göra något annat: öppna addonets sida,
  byta flik om väskan redan är öppen, eller skriva en rad om hur väskan öppnas.
- Hos bankiren och handlaren öppnar spelet väskan själv.
- Att **stänga** väskan från addonets kod är ofarligt (`CloseAllBags`, `frame:Hide()`).

**Prov i spelet:** `/reload`, öppna väskan på addonets sätt, disenchanta en sak och använd
en sak på en annan (t.ex. en slipsten på ett vapen). Ingen ruta ska komma.

Samma risk gäller andra fönster vars knappar gör skyddade saker (trollboken, actionbars).
Läs fönstrets kod innan addonet öppnar det åt spelaren.

## 2. StaticPopup [källkod, och välkänt bland addonutvecklare]

**Händer:** spelets egna frågor (radera en sak, lämna gruppen) blockeras med "Interface
action failed because of an AddOn".

**Varför:** `StaticPopupDialogs` och rutorna som `StaticPopup_Show` visar delas av hela
spelet. Ett addon som lägger sin fråga där skriver i spelets tabell och kör sin kod i
spelets rutor.

**Gör så här:** en egen ram av `DefaultPanelFlatTemplate` med `UIPanelButtonTemplate`
(`../../wow-ui-frames/references/dialogs.md`). Den ser likadan ut.

## 3. HelpTip:Show [källkod]

**Händer (förväntat):** samma slags smitta som StaticPopup, i spelets tipsrutor.

**Varför:** `HelpTip:Show` tar en ram ur en gemensam pool (`HelpTip.framePool`,
`Blizzard_SharedXML/HelpTip.lua:150`) och fyller den med addonets tabell (`frame.info`,
med addonets funktioner för `onAcknowledgeCallback`). Spelets egen kod går sedan igenom
alla aktiva tips i poolen – t.ex. varje gång väskan visas (`HelpTip:Hide` i
`ContainerFrame_OnShow`, `ContainerFrame.lua:834`) – och läser då addonets värden.

**Gör så här:** skapa egna ramar av mallen `HelpTipTemplate`, utanför poolen
(`../../wow-ui-frames/references/dialogs.md`, avsnittet Tipsrutor). Mallens kod klarar en
ram som inte hör till poolen: `HelpTip:Release` anropar poolen med
`canFailToFindObject = true` (rad 343).

Spelets tips är dessutom avstängda med handkontroll i Forever och när spelaren stängt av
dem (`HelpTip:AreHelpTipsEnabled`).

## 4. RegisterGameMenuEscHandler [spelet]

**Händer:** rutan "blocked from an action" när Esc öppnar spelets meny. Hittat i Tidy Pack
2026-11-12 (1.60.1).

**Varför:** funktionen lägger addonets funktion i spelets lista över Esc-hanterare
(`Blizzard_UIParentPanelManager`). Spelets skyddade kod går igenom listan när Esc trycks,
läser addonets värde och får inte längre öppna menyn.

**Gör så här:** `tinsert(UISpecialFrames, "<AddonNamn>Fönster")`. Spelet stänger sådana
ramar via `securecall("CloseSpecialWindows")`, som håller addonets märke borta från resten
av körningen. Behöver Esc göra något annat än att stänga (t.ex. gå tillbaka ett steg): låt
ramens `OnHide` göra det.

## 5. Dölja ett fönster vars OnHide gör något [källkod]

**Händer:** banken stängs så fort addonet döljer bankfönstret.

**Varför:** `BankFrameBaseMixin:OnHide` (`Mainline/BankFrameTemplates.lua:104`) kör
`CloseAllBags(self)` och `C_Bank.CloseBankFrame()`.

**Gör så här:** gör fönstret osynligt och litet i stället
(`BankFrame:SetAlpha(0)`, `BankFrame:SetScale(0.01)`), och återställ när addonets vy
stängs. `SetAlpha` och `SetScale` är vanliga metoder och smittar inget. Läs alltid
`OnShow` och `OnHide` för ett fönster innan addonet visar eller döljer det. Se
`bags-and-bank.md`.

## 6. Skriva i spelets tabeller och ramar [källkod, och välkänt]

**Händer:** en av spelets funktioner blockeras långt senare, till synes utan samband.

**Varför:** ett fält som addonet sätter på en av spelets ramar, eller ett värde det lägger
i en av spelets tabeller, bär addonets märke. När spelets kod läser det smittas körningen.
Värst är värden som spelets kod läser ofta: konstanter (`ENDING_BAG_INDEX`,
`NUM_BAG_FRAMES`), `UIPanelWindows`, och fält som spelet själv använder (`bagID`, `Items`).

**Gör så här:**
- Egen data om spelets ramar i en egen tabell: `local data = setmetatable({}, { __mode = "k" })`,
  med ramen som nyckel.
- Egna texturer och texter på spelets ramar går bra (`button:CreateTexture()`), så länge
  de sparas i den egna tabellen och inte som fält på ramen.
- `SetScript` på en av spelets ramar ersätter spelets kod. Använd `HookScript`.
- Anropa inte mallens egna metoder som skriver fält (`SetMatchesSearch`, `SetItemButtonTexture`,
  `UpdateQuestItem` …) på **spelets** rutor. De skriver fält (`self.matchesSearch`) som spelets kod
  läser senare. Spelet sätter sina rutors läge självt – sökningen till exempel via spelets sökruta
  (`C_Container.SetItemSearch` → `UpdateSearchResults`). Anropa dem bara på egna rutor (se
  `bags-and-bank.md`), och kontrollera vems rutan är, t.ex. `button:GetParent() ~= gameFrame`.
- Skriv aldrig över en funktion. Använd `hooksecurefunc`.
- Tabeller som är till för addons går bra: `SlashCmdList`, `UISpecialFrames`.

## 7. Säkra ramar på fel ställe eller i fel ögonblick [källkod]

Se `secure-buttons.md`: attribut som inte återställs, säkra knappar på en sida i spelets
inställningar, och ramar som blir skyddade för att en säker knapp sitter i dem.

## 8. Handkontroll i WoW Forever [källkod; delvis spelet]

- **Stäng inte av en ruta som markören kan stå på.** Markören lyssnar på om rutan är av
  eller på (`TrackButtonEnabledState` i `Blizzard_GamepadSmartNavigation`) och bygger då om
  knapptipsen i addonets namn. Sedan kan Use och Sell blockeras. Spärra i stället markörens
  klick: `SmartNavigation_MarkFrameBlockingSmartNavClick(button)`, och släpp med
  `SmartNavigation_ResetData(button)`.
- **Inga egna knappbindningar på handkontrollen.** Spelets knappsystem
  (`InputBindingManager`) delas.
- **Markörens funktioner bara utanför strid.** `SmartNavigation:SetUseGridNavigation`,
  `SetTargetButtonForFrame`, `RefreshButtonGroups` och
  `GamepadMode.FrameControlsManager:FrameShown`/`FrameHidden`/`HandlePopupShown`/`HandlePopupHide`
  är inslagna med `SecureHelper:WrapFunction`
  (`Blizzard_GamepadSmartNavigation/SecureHelper.lua`), som släpper igenom addons när
  `C_RestrictedActions.IsAddOnRestrictionActive(Enum.AddOnRestrictionType.Combat)` är
  falskt. I strid: vänta på `ADDON_RESTRICTION_STATE_CHANGED` eller `PLAYER_REGEN_ENABLED`.
  Under själva eventet svarar spelet ännu att ingen spärr gäller – kontrollera en bildruta
  senare.
- **Resten om markören** – egna fält på knappar, hopp för D-paden, menyer, LB/RB och
  `GetBagID` – står i `gamepad-cursor.md` (Tidy Pack 1.3.0, 2026-11-28).

## 9. Anrop som kräver ett klick från spelaren

Spelets dokumentation märker funktioner med `HasRestrictions = true` (kräver t.ex. en
hårdvaruhändelse – ett klick eller en tangent) och `IsProtectedFunction = true`.
`check-game.mjs --list` visar vilka av addonets anrop som är märkta. Kända:

| Funktion | Krav |
|---|---|
| `DeleteCursorItem` | Ett klick eller en tangent, en sak per händelse |
| `C_Bank.PurchaseBankTab` | `HasRestrictions` – anropas i en knapps `OnClick` |
| `C_Container.UseContainerItem` | Bara spelets egen kod, eller spelets egen mall för rutor (se `bags-and-bank.md`) |
| `C_Item.EquipItemByName` | Inte skyddad, men spelet byter ingen utrustning i strid |

## Checklista vid granskning

- [ ] Öppnar addonet något av spelets fönster från sin egen kod?
- [ ] Används `StaticPopup`, `HelpTip:Show` eller `RegisterGameMenuEscHandler`?
- [ ] Sätts fält på spelets ramar, eller ändras spelets tabeller och konstanter?
- [ ] Döljs något av spelets fönster – och vad gör dess `OnHide`?
- [ ] Har varje säker knapp sina attribut rätt även efter ett klick i strid?
- [ ] Ligger någon säker knapp i ett fönster som spelet visar och flyttar?
- [ ] Finns ett test i testlistan som gör en skyddad handling efter `/reload`?
- [ ] Står spelets funktioner som lösningen bygger på i `.wow-check/watch.txt`?
