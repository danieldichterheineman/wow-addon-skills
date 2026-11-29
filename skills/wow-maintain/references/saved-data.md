# Saved data and migration

The players' settings are saved in SavedVariables files and remain when the addon is
updated. So the new code must handle the data the old version saved. Otherwise settings
can disappear, be reset or give Lua errors.

## Where the data is

| Saved | File |
|---|---|
| Per account (`## SavedVariables`) | `WTF\Account\<ACCOUNT>\SavedVariables\<AddonName>.lua` |
| Per character (`## SavedVariablesPerCharacter`) | `WTF\Account\<ACCOUNT>\<Realm>\<Character>\SavedVariables\<AddonName>.lua` |

The `WTF` folder is in the game folder, e.g. `_retail_/WTF`. The game reads the files at
login and `/reload` and writes them at logout, `/reload` and disconnect. So a file changed
while the game is running is overwritten – close the game first.

In the game `/dump <DB name>` shows the content, and `/tinspect <DB name>` opens it in a
window to browse.

## Is a migration needed?

| The change | Migration? |
|---|---|
| A new setting with a new name | No – add it to `ns.defaults`, and `applyDefaults` fills it in |
| A setting is renamed | Yes |
| A setting changes type, e.g. `true`/`false` → `"small"`/`"large"` | Yes |
| A setting changes meaning or unit, e.g. seconds → minutes | Yes |
| Data moves, e.g. from per account to per character | Yes |
| A setting is removed | Recommended – clean up the old key |

## How the migration in the template works

`Core.lua` from `wow-new-addon` saves `dataVersion` in the database and has a table
`migrations`. At `ADDON_LOADED`, `migrate` runs before `applyDefaults`:

- A new installation gets the latest version at once – nothing needs to be upgraded.
- Saved data with a lower version is upgraded one step at a time: `migrations[2]` takes
  version 1 to 2, `migrations[3]` takes 2 to 3, and so on.
- Data without `dataVersion` (from a version before the template had it) counts as
  version 1.

If the addon lacks this part (e.g. an older addon): first add it from
`../../wow-new-addon/assets/Core.lua.template`, with `DATA_VERSION = 1` and an empty
`migrations`.

## Adding a migration

1. Raise `DATA_VERSION` by one.
2. Add a step in `migrations` with the same number.
3. Write the step so that it:
   - copes with missing data (`nil`) – not all players have all keys
   - never overwrites a value that already exists in the new key
   - removes old keys last
   - does not use APIs that need the player to be logged in – it runs at `ADDON_LOADED`
4. Update `ns.defaults`, `Options.lua` and all code that reads the key.
5. Write in `AGENTS.md` under Saved data: "Version N: <what changed>, <date>".
6. If the player notices the change, write it in the changelog.

Never change a step that has already been released – players who have already run it must
not run another variant. Fix it with a new step instead.

```lua
local DATA_VERSION = 3

local migrations = {
    -- Version 2: the setting "show" was renamed to "enabled".
    [2] = function(database)
        if database.show ~= nil and database.enabled == nil then
            database.enabled = database.show
        end
        database.show = nil
    end,
    -- Version 3: "bigFont" (true/false) became "fontSize" ("small"/"large").
    [3] = function(database)
        if database.bigFont ~= nil and database.fontSize == nil then
            database.fontSize = database.bigFont and "large" or "small"
        end
        database.bigFont = nil
    end,
}
```

Per-character data often has another structure. Then give it its own version and its own
steps (e.g. `CHAR_DATA_VERSION` and `charMigrations`) and run them on `ns.charDb`.

## Testing the migration

Do this before the version is released, together with the user:

1. **Save old data**: with the old version installed, `/reload` in the game and then close
   the game completely.
2. **Back up** the SavedVariables file (the table above). If the game is on this computer
   you can make the copy yourself after a yes – otherwise explain where the file is.
3. **Install the new version**, start the game and check with `/dump <DB name>` that
   `dataVersion` has the new number and that the settings remain in their new form.
4. **Try again if needed**: close the game and put the backup back.
5. **Try a fresh install**: close the game, move the SavedVariables file away and start
   again. The addon should start with the defaults.

Going back to an older version of the addon is not supported, since the old code does not
know the new data. Say so in the changelog for big changes.
