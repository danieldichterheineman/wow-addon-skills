# Secure buttons

A secure button (`SecureActionButtonTemplate`) is the addon's way of asking the game to do
something protected. The addon decides in advance *what* the button does, with attributes.
When the player clicks, the game's own code does the work, without the addon's code being
involved.

Marking: **[game]** = seen in the game, **[source]** = read in `Gethe/wow-ui-source`
(branch `forever`, build 1.60.1.70938), not tried.

## Clicking one of the game's own buttons [game]

This is how Tidy Pack opens the bag from its logo without taint (in use since 2026-11-12,
1.60.1): the button clicks the game's backpack button, which remains even when the bag bar
is hidden.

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

- `type` = `click` with `clickbutton` = a frame: the game's code clicks that frame
  (`SECURE_ACTIONS.click` in `Blizzard_FrameXML/SecureTemplates.lua`).
- **`useOnKeyDown` must match `RegisterForClicks`.** Otherwise nothing happens, or two
  things. Set it to `false` and listen for the release.
- The backpack button only opens the combined bag (`ToggleBag(0)` →
  `ToggleBackpack_Combined`). The reagent bag's own window is not opened – only the key for
  "open all bags" does that.
- Check that the game's button exists (`if not MainMenuBarBackpackButton then …`).

## Own steps before and after the click

`PreClick` and `PostClick` are ordinary scripts and run before and after the game's work.
There the addon can do its own things – but only with ordinary functions, and attributes
may only be changed outside combat.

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

**The trap [source]:** an attribute turned off in `PreClick` and not turned on again stays
off. The next click in combat runs `PreClick`, which may not change anything, and the
button does nothing. So always restore in `PostClick` (found while reviewing Tidy Pack
2026-11-14).

## Rules for secure frames

1. **Create them when the addon loads**, not when they are needed. They cannot be created,
   shown, hidden, moved or changed in combat.
2. **Wait for the end of combat** when something must change: set a flag, and make the
   change in a listener on `PLAYER_REGEN_ENABLED`. Register the listener once when the
   addon loads – not a new one every time something has to wait.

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
3. **A frame can become protected by what sits in it [source].** `frame:IsProtected()`
   gives two values: whether the frame is protected, and whether it is so explicitly
   (`isProtected, isProtectedExplicitly`). An ordinary frame that has a secure button as a
   child, or that a secure button is anchored to, counts as protected while combat lasts.
   Then it too cannot be shown, hidden or moved by insecure code. Check in the game:
   `/dump MyFrame:IsProtected()`.
4. **So never put a secure button in a window the game shows and moves for the addon
   [source].** The example: an own page in the game's options
   (`Settings.RegisterCanvasLayoutSubcategory`). When the page is shown the game runs
   `frame:SetParent(…)`, `frame:ClearAllPoints()`, `frame:SetPoint(…)` and `frame:Show()`
   on it (`SettingsPanelMixin:DisplayLayout`,
   `Blizzard_Settings_Shared/Blizzard_SettingsPanel.lua:933`), after reading a layout the
   addon registered. With a secure button on the page the page is protected, and in combat
   the game then cannot show it. Write a text about how to do it instead of putting the
   button there, or let the button be an ordinary button that does something unprotected.
5. **Anchor secure buttons to `UIParent` or to own frames** when possible. A secure button
   anchored to one of the game's frames makes that frame count as protected in combat for
   other addons (rule 3). **Never to a text or texture [game]:** `SetPoint` against a
   `FontString` or `Texture` gives the error "Action[SetPoint] failed because[Cannot anchor
   protected frames to regions]", and the code after the line does not run (in Tidy Pack
   2026-11-14 the options page was then not built at all). Anchor to a frame instead.
6. **A secure button cannot sit in the game's own windows** without following those
   windows' rules. Put it outside, or next to them.

## Using an item from an own button

`C_Container.UseContainerItem` may only be run by secure code. Two ways:

- **The game's own template for slots** (`ContainerFrameItemButtonTemplate`): click, drag
  and right-click work as in the game's bag. That is the best way for slots that show
  items – see `bags-and-bank.md`.
- **A secure button with a macro**: `type` = `macro` and `macrotext` = `/use <bag> <slot>`
  does the same as a right-click. The attributes cannot be changed in combat.

## Trying it in the game

- Click the button right after `/reload`, and then do a protected action (disenchant).
- Enter combat (a training dummy is enough) and click: the button should do its default
  job.
- Do every special case (right-click, an item on the cursor) outside combat, enter combat
  and click again – the button should still work.
- Open every window where a secure button sits while combat lasts.
- Have `/console taintLog 1` turned on and read `Logs/taint.log` afterwards.
