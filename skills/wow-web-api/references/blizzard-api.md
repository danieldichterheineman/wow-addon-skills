# Blizzard's Web API

The facts were fetched 2026-11-11 from Blizzard's developer portal
(community.developer.battle.net, which replaces the old address develop.battle.net) and
from the "Blizzard Developer API Terms of Use" (last changed 2019-10-01). Check the portal
if something seems to have changed.

## Access

The user does these steps themselves:

1. **A Battle.net account** with the **Battle.net Authenticator** (two-step verification).
   It is required for all use of the API.
2. **Log in** at community.developer.battle.net and **accept the Blizzard Developer API
   Terms of Use**.
3. **API Access → Create New Client**:
   - **Client Name**: a name that is unique among all developers and may be shown to users.
     No Blizzard trademarks (see the terms below).
   - **Redirect URIs**: needed only if players are to log in with their Battle.net account
     (see OAuth below). Must be an https address.
   - **Service URL**: the address of the service, or the checkbox for there being none.
   - **Intended Use**: a sentence about what the client will do, e.g. "A Discord bot that
     shows World of Warcraft character information to our guild."
   - At most 50 clients per developer.
4. **Generate New Secret** on the page Manage Client. Copy the **Client ID** and the
   **Client Secret** and write them into the project's `.env` file (never in the chat,
   never in git). A new secret can be created later; the old one then stays valid as long
   as the user chooses.

## Key (OAuth)

The API needs an access token. There are two ways to get one:

| Way | Used for | How |
|---|---|---|
| **Client credentials** | Almost everything: the game's data, characters, guilds, realms, auctions | The program asks with its Client ID and Client Secret |
| **Authorization code** | The player's own account: all their characters and collections (`/profile/user/wow` and its subpages, `/userinfo`) | The player logs in at Blizzard and approves, scope `wow.profile` (and `openid` for `/userinfo`) |

- **Token address**: `https://oauth.battle.net/token` (US, EU and Asia), China
  `https://oauth.battlenet.com.cn/token`. The login page for authorization code is
  `https://oauth.battle.net/authorize`.
- **Client credentials**: a `POST` to the token address with the client's id and secret as
  Basic authentication and the body `grant_type=client_credentials` (see `blizzard.js` in
  the bot template).
- **The token is valid for 24 hours.** Keep it and reuse it, and fetch a new one when a
  call answers 401.
- **Send the token in the header** `Authorization: Bearer {access_token}`.
- **Authorization code**: use a ready OAuth library, as Blizzard recommends, and do not
  write the flow yourself. Check a token with `/check_token?token={token}`.

## Addresses, regions and languages

| Region | Address | Languages (`locale`) |
|---|---|---|
| North America | `https://us.api.blizzard.com` | `en_US`, `es_MX`, `pt_BR` |
| Europe | `https://eu.api.blizzard.com` | `en_GB`, `es_ES`, `fr_FR`, `ru_RU`, `de_DE`, `pt_PT`, `it_IT` |
| Korea | `https://kr.api.blizzard.com` | `ko_KR` |
| Taiwan | `https://tw.api.blizzard.com` | `zh_TW` |
| China | `https://gateway.battlenet.com.cn` | `zh_CN` |

Players in Europe play on European realms: region `eu`, e.g. language `en_GB`. Data exists
only in its region – a character on an EU realm does not exist in `us`. Without `locale`
the text fields contain all languages; with `locale` only one.

## Namespaces

Every call to WoW's APIs needs a namespace, as the parameter `?namespace=` or the header
`Battlenet-Namespace:`. Every endpoint in the documentation says which.

| Game version | Game data | Events (prices, rankings) | Profiles (characters, guilds) |
|---|---|---|---|
| Retail | `static-{region}` | `dynamic-{region}` | `profile-{region}` |
| Classic Era | `static-classic1x-{region}` | `dynamic-classic1x-{region}` | `profile-classic1x-{region}` |
| Mists of Pandaria Classic | `static-classic-{region}` | `dynamic-classic-{region}` | `profile-classic-{region}` |
| Burning Crusade Classic (Anniversary) | `static-classicann-{region}` | `dynamic-classicann-{region}` | `profile-classicann-{region}` |

`{region}` is `us`, `eu`, `kr`, `tw` or `cn`, e.g. `profile-eu`. The documentation has no
namespaces for WoW Forever (2026-11-11).

## Limits

- **36,000 calls per hour and 100 per second** per client. Above the hourly limit the
  answers get slower; above the per-second limit the API answers 429 for the rest of the
  second.
- Keep answers and do not ask about the same thing needlessly. Do not use several clients
  or other services to get around the limit – the terms forbid it.
- Character data is updated when the player logs out, and guild data at regular intervals.
- The answer 404 usually means that the character does not exist, has not logged in for a
  long time or has the wrong realm or spelling.

## What exists

**Game data** (`/data/wow/...`): Achievement, Auction House (auctions per connected realm
and commodities for the whole region), Azerite Essence, Connected Realm, Covenant,
Creature, Guild Crest, Heirloom, Housing Decor, Item, Item Appearance, Journal (expansions,
instances, bosses), Media Search, Modified Crafting, Mount, Mythic Keystone Affix, Mythic
Keystone Dungeon, Mythic Keystone Leaderboard, Mythic Raid Leaderboard, Neighborhood, Pet,
Playable Class, Playable Race, Playable Specialization, Power Type, Profession, PvP Season,
PvP Tier, Quest, Realm, Region, Reputations, Spell, Talent, Tech Talent, Title, Toy and WoW
Token.

**Profiles** (`/profile/wow/character/{realmSlug}/{characterName}/...`): profile,
achievements and statistics, appearance, collections (mounts, pets, toys, transmog,
heirlooms, decor), dungeons and raids, equipment, house, hunter pets, images
(`character-media`), Mythic+ profile per season, professions, PvP, quests, reputation,
talents, statistics, titles and `status`. Guilds: `/data/wow/guild/{realmSlug}/{nameSlug}`
with `roster`, `achievements` and `activity`.

Some useful examples:

| Want to show | Endpoint | Namespace |
|---|---|---|
| The WoW Token price | `/data/wow/token/index` (the price in copper – divide by 10,000 for gold) | `dynamic` |
| A character | `/profile/wow/character/{realmSlug}/{name}` | `profile` |
| Equipment and item level | `.../{name}/equipment` | `profile` |
| Mythic+ rating | `.../{name}/mythic-keystone-profile` | `profile` |
| Portrait and images | `.../{name}/character-media` | `profile` |
| The guild's members | `/data/wow/guild/{realmSlug}/{guildSlug}/roster` | `profile` |
| Realms | `/data/wow/realm/index` | `dynamic` |
| An item and its icon | `/data/wow/item/{id}` and `/data/wow/media/item/{id}` | `static` |

- **Realm slug**: the realm's name in lower case, spaces as hyphens and without
  apostrophes, e.g. "Argent Dawn" → `argent-dawn`, "Kel'Thuzad" → `kelthuzad`. The safest
  is to look up the slug in the realm list.
- **Character names** in lower case, and encoded for addresses if they have letters such
  as å, ö or é.
- Every answer has links (`href`) to related data. Follow them instead of building
  addresses yourself when possible.

## Blizzard's terms in brief

A summary in our own words of the "Blizzard Developer API Terms of Use". The user accepts
them themselves; give no legal advice.

| Rule | Means in practice |
|---|---|
| No paid features | Nothing that costs money, no premium version, no donation demands before something works, no ad video before a feature |
| No marketing with the data | The data may not be used in advertising, sold or handed to ad networks or data brokers |
| Blizzard is the source | State clearly that the data comes from Blizzard, without it looking as if Blizzard is behind it |
| No Blizzard trademarks in the name | Not "WoW", "Warcraft", "Blizzard" or similar in the app's name or address |
| At most 30 days | Data may be kept at most 30 days. For WoW you can instead check that the character still exists (`status`), and delete it if not. |
| Privacy policy | The app must have a privacy policy about how the data is used |
| Protect the data and the key | The key is secret and shared with no one. If data leaks: notify Blizzard within 24 hours. |
| Suitable content | No offensive content, within ESRB "T". Not aimed at children under 13. |
| Benefit the players | Nothing that harms Blizzard's games, services or players, or gives unfair advantages |
| No scraping | Fetch data only through the API, not from Blizzard's web pages |
| Players can opt out | If someone asks for their data to be removed: stop using it and delete it at once |
| Blizzard can turn it off | The API can be changed or closed at any time |
