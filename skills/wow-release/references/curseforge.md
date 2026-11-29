# CurseForge for WoW addons

The facts were fetched in November 2026 from CurseForge's support pages, terms and blog and
from the source code of the BigWigs packager. CurseForge changes its rules sometimes – read
"Moderation Policies" on support.curseforge.com if something seems to have changed.

## Terms

- The author must be of age and accept CurseForge's **Mod Authors Terms**. The author keeps
  the ownership of the addon but gives CurseForge (Overwolf) the right to store, spread and
  show it.
- Forbidden by the terms: malicious code, infringing other people's copyright or
  trademarks, and copying code, text or design from other CurseForge projects. Attribution
  requirements in open source must be followed.
- **Premium Mods, early access and CurseForge Pro** exist, but for WoW addons paid features
  go against Blizzard's policy. Never use them.
- **Rewards Program**: CurseForge hands out points to authors (18 or older) that can be
  redeemed for money or gift cards. The players pay nothing, and it is common among WoW
  authors. The user chooses whether to join, under the settings for the Rewards Program in
  the Authors Console.
- CurseForge sometimes holds contests for WoW addons, e.g. the Midnight contest 2026
  (finished).

## Moderation rules

Every new project and every new file is reviewed, with both automatic and manual checks.
CurseForge reviews around 2,000 new projects a week, so it can take a few days. There are
no special rules for WoW – the general ones apply:

| Part | Rule |
|---|---|
| Name | Unique and in English. No game name ("WoW", "Warcraft"), no category or class ("Addon", "Mod") and no version numbers. Not too long. |
| Logo (avatar) | An own square PNG, at least 400×400 pixels. Not one color or a simple gradient, not an existing logo or game art, nothing copyrighted. Avoid WebP. |
| Summary | One sentence about what the addon does, not who made it. Not copied from the description. Shown in search results. |
| Description | Concrete: what the addon does, how it is used, what sets it apart from similar addons. English first if there are translations. No walls of text and no needless capitals. This is the most common reason projects are sent back. |
| Links | No download links to other sites. Donation links and own websites only at the bottom, after the description, in a reasonable size. Do not advertise features that require a donation. |
| Copyright | Other people's images, code or music need a license or explicit permission, and must be credited. |
| Forks | Check that the original's license allows it, credit and link the original, and describe what is changed. Without a license "All Rights Reserved" applies. |
| Updates | Every file must have a changelog. No updates that barely change anything, no identical projects and no re-uploads without changes. |
| Rejection | Never delete the project and upload it again. Fix what is asked, or appeal through a support ticket – politely. |
| AI images | Screenshots changed with AI that can give a wrong picture of the addon must be clearly marked. |
| Feedback | A channel for bug reports and ideas is strongly recommended, e.g. the comments or GitHub Issues. |

The user must also follow Blizzard's policy and terms of use – CurseForge requires projects
to follow the game developer's rules.

## The fields when the project is created

| Field | Value |
|---|---|
| Game | World of Warcraft |
| Name | See the naming rules above |
| Summary | One sentence |
| Class | Addons |
| Main category | A category from the list below |
| Additional categories | At most four. Unrelated categories can get the project sent back. |
| Logo | See the rules for the logo above |
| Allow Comments | On (recommended). If they are turned off the description must link to another channel. |
| Unlisted project | Off – a hidden project does not show in search or on the profile, only through a direct link |
| Social Links | Optional. Do not link to a private repository. |
| Text editor | WYSIWYG, or Markdown if the description is pasted from `README.md` |
| Description | The content of `README.md` |
| License | MIT License, or what the user chose |

The form (November 2026) has the steps Choose Game → General → Description → License. The
box "Experimental", which older guides mention, no longer exists in the form.

After the project has been created there are the tabs Description, General, License, Files,
Source (a source code link, e.g. GitHub), Media (screenshots), Default Relations
(dependencies for all files), Members and Issues (bug reporting).

## Logo

The requirements from the form: no single-color image or gradient, no game logo, no
trademark and no unsuitable content. A square PNG, at least 400×400.

If the user has no logo you can draw a proposal:

1. Write an SVG image, 1024 × 1024, in the addon's `.design/logo.svg`. A simple motif that
   shows what the addon does (e.g. a backpack with sorted slots for a bag addon), a clear
   border and big shapes that show even when the image is small. No WoW icons, no fonts or
   images from the game and no text except possibly the addon's name.
2. Turn it into a PNG with a browser without a window, e.g. on a Mac:
   `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --default-background-color=00000000 --window-size=1024,1024 --screenshot="<folder>/logo.png" "file://<folder>/logo.svg"`.
   Check the size with `sips -g pixelWidth -g pixelHeight logo.png`. For a smaller file,
   render at the SVG's own size and scale down afterwards (`sips -Z 512 logo.png`) – a
   smaller window only shows a corner of the image.
3. Look at the result (read the image) before you show it, and send the image to the user.
   Change it until the user is happy.

## Screenshots

Not a requirement for ordinary addons (only for visual projects such as textures), but
they help both players and reviewers. Suggest three or four images that show the addon's
most important features, one per image, and a short heading in English for each.

- In the game: the Print Screen key (on a Mac without that key: choose a key for "Screen
  Shot" under Esc → Options → Keybindings). The images land in the game folder's
  `Screenshots`, e.g. `/Applications/World of Warcraft/_retail_/Screenshots` or
  `_forever_/Screenshots`.
- **On a Mac** (Tidy Pack 1.3.0, 2026-11-28):
  - Do not use the game's `Screenshot()` through `/run`. The game then asks "Allow custom
    scripts?" – ask the user to answer **No** and take the picture the way below.
  - Cmd+Shift+3 takes the whole screen and always works. Then crop with `sips`, which
    exists on every Mac:
    `sips -c <height> <width> --cropOffset <y> <x> image.png --out <Addon>-1-bags.png`
    (height first, then width). Look at the cropped image before it is shown.
  - In windowed mode the window's resolution limits how big the image gets (Tidy Pack's
    images were about 930 × 600). If the user wants bigger images: full screen, or a
    bigger window under Esc → Options → Graphics.
  - **When Claude takes the picture** (computer use with full control): while Claude
    controls the computer an orange frame glows along the screen's edges, and Cmd+Shift+3
    captures it. In Tidy Pack's images 2026-11-28 it showed at the right edge, since the
    game window went all the way to the screen's edge. This is how to avoid it:
    1. Preferably: Claude sets up what should show and releases control
       (`release_full_control`). The user presses Cmd+Shift+3 themselves, and Claude crops
       the image from the Desktop. Then there is no frame.
    2. If Claude takes the picture: move the game window so that no edge lies against the
       screen's edge, or crop at least 20 pixels inside every screen edge the image
       reaches.
    3. Always enlarge all four edges of the cropped image (read a narrow strip of each
       edge) and check that no orange remains, before the image is shown.
  - Save the images in the addon's `.design/curseforge/`, which never goes into the
    package, with numbers in the name in the order they are to be shown.
- Cropping is fine. Images changed with AI that can give a wrong picture of the addon must
  be marked.
- Ask to see the images before they are uploaded.

### Images in the description

The images under the tab Media are shown in a gallery next to the description, not in the
text. This is how an image gets into the description itself (Tidy Pack 1.3.0, 2026-11-29 –
the user did it themselves):

1. Upload the image under **Media** first, so that it lies on CurseForge's own server. Do
   not link to images on other sites – they can disappear, and the reviewers want the
   images on CurseForge.
2. Open the image on the project page, right-click and choose "Copy image address".
3. Under the tab **Description**:
   - Markdown: write `![Sorted bags](<the image address>)` where the image should be. The
     text in the square brackets is the image's description for those who cannot see it.
   - WYSIWYG: use the image button in the toolbar and paste the address.
4. Save and check on the project page that the image shows.

Feel free to prepare the description with one line per image in the right place (after the
section the image shows), so that the user only has to paste in the addresses.

## Categories for WoW addons on CurseForge

CurseForge's categories are not the same as the TOC file's `## Category:`. The list comes
from the filter on curseforge.com/wow (November 2026) and may have more categories than
these.

Achievements · Action Bars · Artwork · Auction & Economy · Audio & Video ·
Bags & Inventory · Boss Encounters · Buffs & Debuffs · Camping · Chat & Communication ·
Class (with one subcategory per class) · Combat (Caster, Damage Dealer, Healer, Tank) ·
Companions (Battle Pets) · Data Export · Development Tools · Garrison · Guild · Housing ·
Libraries · Mail · Map & Minimap · Minigames · Miscellaneous ·
Plugins (Data Broker, FuBar, Titan Panel) · Professions (one subcategory per profession) ·
PvP (Arena, Battleground) · Quests & Leveling · Roleplay (Transmogrification) · Tooltip ·
Twitch Integration · Unit Frames (HUDs, Raid Frames)

Suggestions based on the TOC category:

| `## Category:` | CurseForge |
|---|---|
| Action Bars | Action Bars |
| Auctions | Auction & Economy |
| Buffs & Debuffs | Buffs & Debuffs |
| Chat | Chat & Communication |
| Collections | Achievements, Companions or Transmogrification |
| Combat | Combat |
| Data Broker | Plugins → Data Broker |
| Development Tools | Development Tools |
| Dungeons & Raids | Boss Encounters |
| Housing | Housing |
| Inventory, Loot, Equipment | Bags & Inventory |
| Libraries | Libraries |
| Map | Map & Minimap |
| Media | Artwork or Audio & Video |
| Minigames | Minigames |
| Pet Battles | Companions → Battle Pets |
| Professions | Professions |
| PvP | PvP |
| Quests | Quests & Leveling |
| Roleplay | Roleplay |
| Unit Frames | Unit Frames |
| Others | Miscellaneous, or Tooltip if the addon mainly changes tooltips |

## The file

- A real `.zip` file (not a renamed `.rar` or `.7z`), smaller than 2 GB.
- The addon folder must lie directly in the zip file: `BagCounter-1.0.0.zip` →
  `BagCounter/…`. An extra folder around it means the addon is not loaded after
  installation.
- The display name is optional, but give every file its own name, e.g. `BagCounter 1.0.0`.
- Release type:
  - **Release** – the usual. Downloaded by everyone in the CurseForge app.
  - **Beta** – only for those who chose to get beta versions.
  - **Alpha** – only for those who chose to get alpha versions.
  - The project shows in the CurseForge app only once it has at least one Release file.
- Game version: one or more, e.g. `12.1.5` for Interface `120105` and `1.60.1` for WoW
  Forever (Interface `16001`).
- Related projects: Required Dependency (downloaded automatically), Optional Dependency,
  Embedded Library, Incompatible and Tool.
- The file can be released right after approval, or by the user themselves: the box "I
  would like to publish this file manually once approved". Good when the file is uploaded
  before the test in the game is done.
- Related projects are chosen in the box "Add related project": search by name or id,
  choose the type under "Choose Dependency" and click "Add to relations". Optional
  Dependency when the addon only uses the other one if it is there; Required Dependency
  installs it for everyone.

## The Upload API

The API for authors is used by the BigWigs packager and can be used directly. The
documentation is called "CurseForge API" on support.curseforge.com.

- **Address for WoW**: `https://wow.curseforge.com`
- **Key**: created by the user at `https://authors.curseforge.com/#/settings/api-tokens`.
  Sent in the header `X-Api-Token` (or as the parameter `token`). Without a key the API
  answers 401.
- **Game versions**: `GET /api/game/versions` according to the documentation. The packager
  uses `GET /api/game/wow/versions`. The answer is a list with `id`, `gameVersionTypeID`,
  `name` (e.g. `12.1.5`) and `slug`. The version types (`gameVersionTypeID`) according to
  the packager: retail `517`, Classic Era `67408`, TBC `73246`, Wrath `73713`, Cata
  `77522`, Mists `79434`, Titan `81212`, Forever `88568`.
- **Upload**: `POST /api/projects/{projectId}/upload-file`, multipart with the fields
  `metadata` (JSON) and `file`. Answer: `{ "id": <the file's id> }`.

  | Field in `metadata` | Value |
  |---|---|
  | `changelog` | Text |
  | `changelogType` | `text`, `html` or `markdown` (default `text`) |
  | `displayName` | An optional name for the file |
  | `gameVersions` | A list of the versions' `id` from the version list |
  | `releaseType` | `alpha`, `beta` or `release` |
  | `isMarkedForManualRelease` | `true` if the file is to be released by hand after approval |
  | `relations.projects` | A list of `{ "slug": ..., "type": ... }`, where `type` is `embeddedLibrary`, `incompatible`, `optionalDependency`, `requiredDependency` or `tool` |

- **Change a file**: `POST /api/projects/{projectId}/update-file` with `fileID` and the
  fields to change.
- **Translations** (WoW only): `GET /api/projects/{projectId}/localization/export` and
  `POST /api/projects/{projectId}/localization/import`. The packager's keyword
  `@localization(...)@` fetches the translations when the zip file is built. Only relevant
  if the user wants to let others translate the addon on CurseForge.

## The Core API – not needed for publishing

`https://api.curseforge.com` (the header `x-api-key`) is for apps that read CurseForge's
catalog: games, categories, search, projects, files and download links. The key requires an
application that CurseForge reviews, and the terms ("3rd Party API Terms") only allow apps
that add something of their own. Do not use it for publishing.
