# Skisser före bygget

En skiss visar ungefär hur addonet kommer att se ut i spelet, innan någon kod skrivs. Då
kan användaren säga "större", "flytta upp den" eller "visa siffran i grönt" medan det
fortfarande är enkelt att ändra.

## När du gör en skiss

Gör en skiss i designförslaget (steg 4 i `SKILL.md`) när addonet visar något på skärmen:
ett fönster, text eller en ikon, extra rader i tooltips, meddelanden i chatten eller en
större inställningssida. I `wow-maintain` gör du en ny skiss när en ändring påverkar
utseendet. Ett addon som bara har ett slash-kommando eller arbetar osynligt behöver
ingen.

## Så gör du

1. Kopiera `assets/sketch.html.template` till `<addonmapp>/.design/sketch.html`. Mappen
   börjar med en punkt och följer därför aldrig med när addonet paketeras.
2. Ersätt `{{TITLE}}` och `{{ADDON_NAME}}`, och bygg innehållet med klasserna i mallen:

   | Klass | Visar |
   |---|---|
   | `wow-window`, `wow-title`, `wow-close`, `wow-inset` | Ett fönster som `BasicFrameTemplateWithInset` |
   | `normal`, `highlight`, `disabled`, `good`, `bad`, `big` | Spelets textfärger: guld, vit, grå, grön, röd och större text |
   | `row`, `wow-bar`, `wow-button`, `wow-icon` | Rad med text på båda sidor, mätare, knapp och ikon |
   | `wow-tooltip` | En tooltip |
   | `wow-chat` och `addon-name` | Rader i chatten, med addonets namn i färg |
   | `blizz` | Spelets egna delar (minikarta, chatt med mera) för att visa placeringen |
   | `callout` | En förklaring till användaren, t.ex. "går att flytta" |

3. **Använd samma mått som koden ska få.** Skärmen i skissen är 1366 × 768 enheter, som
   spelets gränssnitt vid skala 1 på en bred skärm. Ett fönster som är 260 × 140 i skissen
   blir `SetSize(260, 140)` i koden, och placeringen motsvarar `SetPoint`.
4. **Visa realistiska exempelvärden**, t.ex. "17 lediga platser" i stället för "X". Visa
   flera lägen sida vid sida om det spelar roll, t.ex. med och utan varning.
5. **Skriv under skissen** vad den visar, i punktlistan längst ned.
6. **Visa skissen för användaren.** Har du ett verktyg som visar HTML-sidor (en
   förhandsvisning, en webbläsare eller en publicerad sida), använd det. Annars ber du
   användaren dubbelklicka på filen, så öppnas den i webbläsaren.
7. **Ändra tills användaren är nöjd**, och skriv in de slutliga måtten i designförslaget.

Säg alltid att skissen är ungefärlig: typsnitt och bilder blir annorlunda i spelet,
storleken beror på spelarens gränssnittsskala, och spelaren kan ha flyttat spelets egna
delar. Det slutliga utseendet bestäms i spelet, enligt `test-loop.md`.

## Skissen är ett löfte

Användaren godkänner det skissen visar, i detalj: färg, ram, storlek och plats. Rita därför
bara sådant du tänker bygga, och bygg det skissen visar. Ritade du ett gult kugghjul med ram
och byggde ett grått utan, har du inte byggt det som godkändes. Säger användaren "ta den i
bilden" om något du inte vet hur du bygger: säg det och visa alternativen, i stället för att
välja det närmaste. Skriv också vad som är ritat och vad som är en skärmbild.

När en skiss förklarar hur något fungerar (t.ex. var en meny öppnas), rita från rätt knapp och
skriv vilken meny det är – annars läser användaren in att en annan knapp ska göra det.

## Efter bygget

Behåll `.design/sketch.html` i projektet och uppdatera den när utseendet ändras, så att den
fortsätter att stämma med addonet. Jämför skärmbilder från spelet med skissen när ni
testar.
