---
name: wow-new-addon
description: >-
  Skapar ett nytt World of Warcraft-addon från grunden: mapp, TOC-fil, Core.lua med
  event-hantering, SavedVariables och slash-kommando, plus projektfilerna AGENTS.md och
  CLAUDE.md. Använd den här skillen när användaren vill starta ett nytt WoW-addon,
  "skapa ett addon", "göra ett tillägg till WoW" eller sätta upp ett addonprojekt –
  även om användaren bara beskriver vad addonet ska göra.
---

# Skapa ett nytt WoW-addon

Mallarna ligger i `assets/` i den här skillens mapp. Använd skillen `wow-addon-anatomy`
om du behöver repetera hur ett addon laddas.

## 1. Samla in uppgifter

Fråga bara efter det som saknas, och föreslå rimliga värden så att användaren kan svara
"ja".

- **Addonnamn** i PascalCase utan mellanslag, t.ex. `BagCounter`. Namnet blir mappnamn,
  TOC-namn och prefix för globala namn.
- **Titel** som visas i spelet, och en **kort beskrivning**.
- **Slash-kommando** med gemener, t.ex. `bagcounter` för `/bagcounter`. Undvik
  kommandon som spelet eller vanliga addons redan använder.
- **Målklient**: retail om inget annat sägs.
- **Interface-nummer**: be användaren köra `/dump select(4, GetBuildInfo())` i spelet.
  Går det inte just nu: använd ett tydligt platshållarvärde, skriv det i AGENTS.md och
  påminn användaren.

## 2. Skapa filerna

Ersätt platshållarna i mallarna:

| Platshållare | Exempel |
|---|---|
| `{{ADDON_NAME}}` | `BagCounter` |
| `{{TITLE}}` | `Bag Counter` |
| `{{NOTES}}` | `Räknar lediga platser i väskorna` |
| `{{AUTHOR}}` | användarens namn |
| `{{INTERFACE}}` | värdet från `GetBuildInfo()` |
| `{{SLASH}}` | `bagcounter` |
| `{{SLASH_KEY}}` | `BAGCOUNTER` (bara versaler A–Z och `_`) |
| `{{DB_NAME}}` | `BagCounterDB` |

Resultat:

```
<AddonName>/
├── <AddonName>.toc   ← assets/Addon.toc.template
├── Core.lua          ← assets/Core.lua.template
├── AGENTS.md         ← assets/AGENTS.md.template
└── CLAUDE.md         ← assets/CLAUDE.md.template
```

`AGENTS.md` är projektets minne för båda verktygen: Antigravity läser den direkt och
Claude Code via raden `@AGENTS.md` i `CLAUDE.md`. Skriv in addonets syfte där och
uppdatera filen när viktiga beslut tas.

Bygg sedan det användaren beskrev att addonet ska göra. Verifiera varje API med skillen
`wow-api-lookup` innan du använder det.

## 3. Förklara och testa

Avsluta med en kort, pedagogisk genomgång:

1. Vad varje fil gör, och varför ordningen i TOC-filen spelar roll.
2. Hur addonet kommer in i spelet: länka projektmappen till `Interface/AddOns/`, så syns
   ändringar direkt utan kopiering.
   - Windows (kommandotolken):
     `mklink /J "<WoW>\_retail_\Interface\AddOns\<AddonName>" "<projektmapp>"`
   - macOS:
     `ln -s "<projektmapp>" "/Applications/World of Warcraft/_retail_/Interface/AddOns/<AddonName>"`
3. Starta spelet, kontrollera att addonet är aktiverat i addonlistan och skriv
   `/<slash-kommando>`.
4. Efter varje ändring: `/reload` i spelet.
