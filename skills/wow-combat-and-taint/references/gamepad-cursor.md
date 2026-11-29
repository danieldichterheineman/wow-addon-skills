# Handkontrollens markör (SmartNavigation) i WoW Forever

Med handkontroll flyttar en markör mellan knapparna i spelets fönster
(`Blizzard_GamepadSmartNavigation`). Markörens kod körs hela tiden och läser knapparna den
står på. Allt addonet skriver på de knapparna, och allt addonet gör med dem, kan därför
hamna i spelets kod i addonets namn. Lärdomarna kommer från Tidy Pack 1.3.0 (släppt
2026-11-28) och Forevers kod i bygge 1.60.1.71139. Märkningen är som i resten av skillen:
**[spelet]** = sett i spelet, **[källkod]** = läst i koden, inte provat.

Gäller bara WoW Forever: markören och `InputUtil.IsGamepadUIEnabled` saknas i retail
12.1.5.

## Regler

1. **Inga egna fält för markören eller knapptipsen** på knappar som markören når
   (`buttonContext`, `isBag` och liknande). Med dem blockerade spelet
   `SetPreferredGamepadInteractTarget` [spelet, `Logs/taint.log` 2026-11-28].
2. **Värden sätts bara med spelets egna funktioner för addons**, och bara utanför strid:
   `SmartNavigation_AddJumpNavigationOverride`, `SmartNavigation_MarkFrameIgnored`,
   `SmartNavigation_MarkFrameBlockingSmartNavClick`, `SmartNavigation_ResetData`,
   `SmartNavigation:SetUseGridNavigation`, `SetTargetButtonForFrame`. De sparar värdet med
   `SecureHelper:SetSecureValue`, som spelets eget. Spelets kommentar i
   `Blizzard_GamepadSmartNavigation/Utility.lua` (rad 14): värdena "may be set without
   causing taint (only while out of combat)" [källkod]. Kontrollera
   `C_RestrictedActions.IsAddOnRestrictionActive(Enum.AddOnRestrictionType.Combat)` före
   varje anrop, och vänta annars på `ADDON_RESTRICTION_STATE_CHANGED` eller
   `PLAYER_REGEN_ENABLED`.
3. **Hopp anges med knappar, aldrig med funktioner.**
   `SmartNavigation_AddJumpNavigationOverride(button, direction, overrideButton)` tar en
   knapp eller en funktion som `overrideButton`. En funktion körs av markörens kod, alltså i
   addonets namn [källkod]. Räkna ut grannarna själv efter varje utläggning och skicka bara
   det som ändrats (se D-pad i rader i `../../wow-ui-frames/references/tabs.md`).
4. **Stäng aldrig av eller på knappen under markören** (`SetEnabled`, `Enable`,
   `Disable`). Markören lyssnar på `OnEnable`/`OnDisable` på den knappen
   (`SmartNavigationMixin:TrackButtonEnabledState`, `SmartNavigation.lua` rad 721) och kör då
   spelets kod i addonets namn [källkod]. Spärra ett klick med
   `SmartNavigation_MarkFrameBlockingSmartNavClick` i stället. Spelets flikar stänger av den
   valda fliken – se flikar under markören i `../../wow-ui-frames/references/tabs.md`.
5. **Vänta en bildruta efter `SelectButton`.** Haka på med
   `hooksecurefunc(SmartNavigation, "SelectButton", …)` och gör ändringen i
   `C_Timer.After(0, …)`, så att spelets eget arbete för markören är klart först
   [källkod; Tidy Pack 1.3.0].
6. **Öppna ingen meny och inget av spelets fönster med handkontroll** från addonets kod.
   Spelet hakar in markören i ett nytt fönster med funktioner som bara dess egen kod får
   anropa. En meny som Tidy Pack öppnade blockerades när den stängdes (`Menu.lua`)
   [spelet, `taint.log` 2026-11-28]; inställningarna gör samma sak när de öppnas
   (`SettingsPanelMixin:OnShow`) [källkod]. Skriv i stället i chatten eller tooltipen var
   saken finns ("Esc → Options → AddOns → <Addon>"), med spelets egna ord för knapparna.
7. **Dölj ramar som inte ska få markören** med `SmartNavigation_MarkFrameIgnored(frame)`.
   En ram med `OnMouseUp` räknas som en knapp: rubrikernas hover-ramar i Tidy Pack tog
   markören före sakerna [spelet 2026-11-28]. En ram för att dra med musen behöver bara
   `RegisterForDrag` och inget `OnMouseUp`, så räknas den inte.

## LB och RB i väskfönstret

Spelets väskfönster binder LB/RB till `Gamepad_SetCursorToBag`
(`Blizzard_UIPanels_Game/Mainline/ContainerFrame.lua`, rad 3356; bindningarna i
`ContainerFrameCombinedBagsMixin:SetupGamepad`). Funktionen läser `GetBagID()` på knappen
under markören, lägger till 1 eller drar ifrån 1 och väljer spelets väskknapp för den väskan
i `GamepadBagBar`.

- **Egna `ItemButton` behöver `button.GetBagID = nil`** om de inte hör till en väska (t.ex.
  en sparad bank som bara visas). Typen `ItemButton` har metoden, men den lämnar `nil`, och
  spelets kod stoppade med "attempt to perform arithmetic on a nil value" [spelet,
  2026-11-28]. Utan metoden går spelets funktion ut direkt (rad 3358) [källkod].
- **LB/RB går inte att stänga av.** Bindningarna är spelets, och egna bindningar på
  handkontrollen får inte läggas till. Döljer addonet väskknapparna: flytta tillbaka markören
  en bildruta senare (från `SelectButton`, se regel 5) till knappen den kom från. I en
  bildruta står markören på den dolda knappen och lyser upp väskans saker – en blinkning
  som inte går att undvika. Användaren såg blinkningen och godtog den [spelet 2026-11-28].
- **Låt aldrig markören stanna på en dold knapp.** Då slutar D-paden fungera tills fönstret
  stängs [spelet 2026-11-28]. Flytta den till närmaste synliga knapp efter varje
  utläggning.

## Markörens utseende i ett ändrat fönster

- Pilen är `SmartNavigation.Pointer`. `SetAlpha(0)` gömmer den i ett fönster där spelets
  eget glöd räcker; kontrollera `pointer:IsProtected() and InCombatLockdown()` först.
  Spelets glöd (gula flikar, ram runt knappen) ska vara kvar – en egen gul ram stängde av
  glöden så att flikarna inte lyste [spelet 2026-11-28].
- Glöden runt hela fönstret (`FrameGlow`) och sökrutans knappbild (`SearchBoxIcon`): se
  `../../wow-new-addon/references/building-blocks.md`, avsnittet Handkontroll.

## Checklista

- [ ] Inga egna fält på knappar som markören når.
- [ ] Varje `SmartNavigation_*`-anrop väntar på slutet av strid.
- [ ] Hopp med knappar, inte funktioner.
- [ ] Ingen `SetEnabled`/`Enable`/`Disable` på en knapp som markören kan stå på.
- [ ] Ingen meny och inget av spelets fönster öppnas med handkontroll.
- [ ] Egna `ItemButton` utan väska har `GetBagID = nil`; prova LB/RB på dem.
- [ ] Prov: `/console taintLog 1`, gå runt, byt flik, Use, Sell, disenchant, `/reload` – inga
  rader om addonet i `Logs/taint.log`.
