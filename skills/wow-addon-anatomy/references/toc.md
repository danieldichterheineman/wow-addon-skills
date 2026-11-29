# The TOC file in detail

Read this file when you create or change a `.toc` file. The facts apply to 12.1.5
(November 2026). The format sometimes gets new possibilities in a patch – check against the
page "TOC format" on warcraft.wiki.gg if you are unsure.

## Format

- Lines starting with `##` are directives: `## Name: value`.
- Lines starting with a single `#` are comments.
- Other lines are files to load, relative to the addon folder, in order. Only `.lua` and
  `.xml` files are listed. Images and sounds are not listed. `Bindings.xml` is loaded
  automatically.
- Use `\` in paths (`Libs\LibStub\LibStub.lua`), as the wiki recommends.
- Start the file with `## Interface:`. Do not start with a comment line – in 12.0.7 there
  was a bug where all directives were skipped if the first line was a comment.
- A line may be at most 1024 characters. The rest is ignored without warning.
- Preferably save as UTF-8 without BOM.
- `/reload` reads new files and changed directives. A new or renamed TOC file needs the
  game to be restarted.

## Common directives

| Directive | Meaning |
|---|---|
| `## Interface: 120105` | The client version the addon is built for. Several versions can be given comma-separated. |
| `## Title: My Addon` | The name in the addon list. `## Title-deDE:` and so on give translated names – put them after `Title`. |
| `## Notes: ...` | Description, shown as a tooltip in the addon list. Can be translated the same way. |
| `## Category: Inventory` | Heading in the addon list (since 11.1.0). Use a name from the page "Addon Categories" on the wiki. |
| `## Group: MainAddon` | Shows the addon indented under a main addon (since 11.1.0). |
| `## Author:` / `## Version:` | Metadata. Read in code with `C_AddOns.GetAddOnMetadata(addonName, "Version")`. |
| `## IconTexture: Interface\Icons\...` | Icon in the addon list and the addon compartment. `## IconAtlas:` is an alternative. |
| `## AddonCompartmentFunc: MyAddon_OnClick` | Global function run on a click in the addon compartment by the minimap. It is called with `(addonName, mouseButton)`. `...FuncOnEnter` and `...FuncOnLeave` exist for hovering. |
| `## SavedVariables: MyAddonDB` | Global variables saved per account. |
| `## SavedVariablesPerCharacter: MyAddonCharDB` | Saved per character. |
| `## LoadSavedVariablesFirst: 1` | Loads the SavedVariables before any file runs (since 11.1.5). |
| `## Dependencies: OtherAddon` | Must be loaded first (also `RequiredDeps` or anything else starting with `Dep`). |
| `## OptionalDeps: OtherAddon` | Loaded first if it is installed. |
| `## LoadOnDemand: 1` | Loaded only when something calls `C_AddOns.LoadAddOn`. |
| `## LoadWith: OtherAddon` | Loaded when the other addon is loaded. |
| `## DefaultState: disabled` | The user must turn the addon on in the list themselves. |
| `## AllowLoadGameType: standard` / `## ExcludeLoadGameType: vanilla` | Limits which game versions load the addon. |
| `## X-Website: ...` | Own fields with the prefix `X-`. Read with `C_AddOns.GetAddOnMetadata`. |

`120105` is only an example of the format (patch 12.1.5). Get the value as
`wow-new-addon/references/interview.md` describes.

## Several clients

- Client-specific TOC files are named `MyAddon_<Suffix>.toc`. The client first picks the
  file for the exact game version, then the file for the family and last `MyAddon.toc`.
  - Families: `_Mainline` (retail and its variants, WoW Forever included) and `_Classic`
    (all Classic versions).
  - Exact game versions: `_Standard` (retail, since 12.1.5), `_Forever` or `_Camelot` (WoW
    Forever, since 1.60.1, Interface 16001), `_Vanilla`, `_TBC`, `_Wrath`, `_Cata`,
    `_Mists` and more. The game version for `AllowLoadGameType` is called `forever` or
    `camelot`.
- An addon built only for retail needs only `MyAddon.toc`.
- Single file lines can have conditions: `StandardOnly.lua [AllowLoadGameType standard]` or
  `German.lua [AllowLoadTextLocale deDE]`. Since 12.0.7 this also works for directives,
  e.g. `## Dep: Addon_X [AllowLoadGameType classic]`.
- Blizzard's own TOC files (in `Gethe/wow-ui-source`, checked in 1.60.1 and 12.1.5) use the
  names `standard` (retail only), `mainline` (the family: retail and WoW Forever),
  `camelot` (WoW Forever only) and `classic`, `vanilla`, `tbc`, `wrath`, `cata`, `mists`.
  `[ExcludeLoadGameType camelot]` skips a line in Forever.
- File lines can contain variables such as `[Family]` (becomes `Mainline` or `Classic`),
  `[Game]` (the game version, e.g. `Standard`, or `Camelot` in WoW Forever) and
  `[TextLocale]` (the game's language), e.g. `Locales\[TextLocale].lua`.
