# Sparad data och migrering

Spelarnas inställningar sparas i SavedVariables-filer och finns kvar när addonet
uppdateras. Den nya koden måste därför klara den data som den gamla versionen sparade.
Annars kan inställningar försvinna, återställas eller ge Lua-fel.

## Var datan finns

| Sparas | Fil |
|---|---|
| Per konto (`## SavedVariables`) | `WTF\Account\<KONTO>\SavedVariables\<AddonName>.lua` |
| Per karaktär (`## SavedVariablesPerCharacter`) | `WTF\Account\<KONTO>\<Server>\<Karaktär>\SavedVariables\<AddonName>.lua` |

Mappen `WTF` ligger i spelmappen, t.ex. `_retail_/WTF`. Spelet läser filerna vid
inloggning och `/reload` och skriver dem vid utloggning, `/reload` och frånkoppling. En
fil som ändras medan spelet är igång skrivs alltså över – stäng spelet först.

I spelet visar `/dump <DB-namn>` innehållet, och `/tinspect <DB-namn>` öppnar det i ett
fönster att bläddra i.

## Behövs en migrering?

| Ändringen | Migrering? |
|---|---|
| Ny inställning med ett nytt namn | Nej – lägg till den i `ns.defaults`, så fyller `applyDefaults` i den |
| En inställning byter namn | Ja |
| En inställning byter typ, t.ex. `true`/`false` → `"small"`/`"large"` | Ja |
| En inställning byter betydelse eller enhet, t.ex. sekunder → minuter | Ja |
| Data flyttas, t.ex. från per konto till per karaktär | Ja |
| En inställning tas bort | Rekommenderas – städa bort den gamla nyckeln |

## Så fungerar migreringen i mallen

`Core.lua` från `wow-new-addon` sparar `dataVersion` i databasen och har en tabell
`migrations`. Vid `ADDON_LOADED` körs `migrate` före `applyDefaults`:

- En ny installation får direkt den senaste versionen – inget behöver uppgraderas.
- Sparad data med en lägre version uppgraderas ett steg i taget: `migrations[2]` tar
  version 1 till 2, `migrations[3]` tar 2 till 3, och så vidare.
- Data utan `dataVersion` (från en version innan mallen hade det) räknas som version 1.

Saknar addonet den här delen (t.ex. ett äldre addon): lägg till den från
`../wow-new-addon/assets/Core.lua.template` först, med `DATA_VERSION = 1` och en tom
`migrations`.

## Lägga till en migrering

1. Höj `DATA_VERSION` med ett.
2. Lägg till ett steg i `migrations` med samma nummer.
3. Skriv steget så att det:
   - klarar att data saknas (`nil`) – alla spelare har inte alla nycklar
   - aldrig skriver över ett värde som redan finns i den nya nyckeln
   - tar bort gamla nycklar sist
   - inte använder API:er som kräver att spelaren är inloggad – det körs vid
     `ADDON_LOADED`
4. Uppdatera `ns.defaults`, `Options.lua` och all kod som läser nyckeln.
5. Skriv i `AGENTS.md` under Sparad data: "Version N: <vad som ändrades>, <datum>".
6. Märks ändringen för spelaren, skriv det i ändringsloggen.

Ändra aldrig ett steg som redan har släppts – spelare som redan har kört det får inte
köra en annan variant. Rätta i stället med ett nytt steg.

```lua
local DATA_VERSION = 3

local migrations = {
    -- Version 2: inställningen "show" bytte namn till "enabled".
    [2] = function(database)
        if database.show ~= nil and database.enabled == nil then
            database.enabled = database.show
        end
        database.show = nil
    end,
    -- Version 3: "bigFont" (true/false) blev "fontSize" ("small"/"large").
    [3] = function(database)
        if database.bigFont ~= nil and database.fontSize == nil then
            database.fontSize = database.bigFont and "large" or "small"
        end
        database.bigFont = nil
    end,
}
```

Per-karaktärsdata har ofta en annan uppbyggnad. Ge den i så fall en egen version och egna
steg (t.ex. `CHAR_DATA_VERSION` och `charMigrations`) och kör dem på `ns.charDb`.

## Testa migreringen

Gör det här innan versionen släpps, tillsammans med användaren:

1. **Spara gamla data**: med den gamla versionen installerad, gör `/reload` i spelet och
   stäng sedan spelet helt.
2. **Säkerhetskopiera** SavedVariables-filen (tabellen ovan). Finns spelet på den här
   datorn kan du göra kopian själv efter ett ja – annars förklara var filen ligger.
3. **Installera den nya versionen**, starta spelet och kontrollera med `/dump <DB-namn>`
   att `dataVersion` har det nya numret och att inställningarna finns kvar i sin nya form.
4. **Prova igen vid behov**: stäng spelet och lägg tillbaka säkerhetskopian.
5. **Prova en ny installation**: stäng spelet, flytta bort SavedVariables-filen och
   starta igen. Addonet ska starta med standardvärdena.

Att gå tillbaka till en äldre version av addonet stöds inte, eftersom den gamla koden
inte känner till den nya datan. Säg det i ändringsloggen vid stora ändringar.
