# Locus 1 — wereld op tafel

De vijf kleurgebieden vormen één rustig speelbord op een donkerblauwe tafel.
De bestaande spelregels, levels, kaarten, punten, munten en bonussen blijven
in `index.html`. De nieuwe weergave gebruikt dezelfde spelelementen en handlers.

[Alle kleuren staand](docs/tablet-overzicht-staand.png) · [Alle kleuren liggend](docs/tablet-alle.png) · [Duo](docs/tablet-duo.png) · [Zet aanpassen staand](docs/tablet-staand.png) · [Zet aanpassen liggend](docs/tablet-liggend.png)

## Indeling en bediening

- Desktop: compacte score links, speelwereld centraal en hand rechts.
- Op een tablet staan je totaalscore en munten bovenaan. De kaarten, knoppen
  en bonussen staan rechts van het bord in liggende stand en in een balk
  onderaan in staande stand. De balk boven het bord laat je kiezen hoeveel
  velden je tegelijk ziet. **Alle** toont alle beschikbare kleuren. Tik op
  **Duo** en daarna op twee kleuren om ze te combineren. Tik nogmaals op
  **Duo** tijdens het kiezen om de keuze af te breken. Tik rechtstreeks op
  één kleur om dat veld te vergroten. Je handkaart blijft geselecteerd.
  Bij een nieuw bord begin je weer met alle beschikbare velden.
- Sleep op de tablet een handkaart naar het bord of tik eerst de kaart en
  daarna een vakje aan. De gemarkeerde vorm is een voorbeeld. Versleep die
  vorm of tik een ander vakje aan. Tik op de ronde pijl om te draaien of op
  de twee driehoekjes om te spiegelen. Strepen geven aan dat de zet niet kan.
  Alleen **Plaats** speelt de kaart. Tik op het kruisje om te annuleren.
  Bonusblokjes behouden hun eigen bediening.
- Telefoon: één kleurgebied tegelijk, kleurknoppen boven het bord, hand en status
  binnen handbereik. Liggend staan hand en status naast het bord.
- Grote kaarten verschuiven met één vinger, muissleep, trackpad, muiswiel of
  pijltjestoetsen op het speelgebied. Randknoppen verschuiven 36% van het venster.
  Fades en pijlen verschijnen alleen waar nog kaart buiten beeld ligt.
- Op de telefoon selecteer je een kaart, draai of spiegel je met de handknoppen en tik je op een geldige cel.
  Slepen om het gebied te bekijken plaatst geen kaart. De knop op de plek van Undo annuleert
  een selectie. Undo draait de laatste plaatsing terug.
- Het menu biedt de klassieke weergave. De wissel hergebruikt het bestaande bord.

Op de tablet volgen de randen van de kleurgebieden het rechte raster.
Op desktop en telefoon heeft alleen de achtergrond een subtiel perspectief.

## Correcties celmaat en uitlijning

Op desktop delen de kleurgebieden één celmaat. Op telefoon en tablet krijgt
elk veld een eigen maat, doorgaans minimaal 22 px (27 px in de Citadel).
In **Alle** kan een tablet 19 tot 21 px gebruiken als het hele kleurgebied
daardoor past. Blauw behoudt minimaal 22 px. In **Duo** zijn de vakjes minimaal
26 px en in een vergroot veld 32 tot 36 px. Bij groen telt alleen het speelbare deel.
Sleepblokken gebruiken diezelfde maat. Groene startcellen behouden hun donkere
rand; eindcellen hebben weer een herkenbare donkergroene vulling. Symbolen en
portalen staan in het midden en muntjes schalen mee (58% van de celbreedte).
Het menu volgt de rechterrand van de menuknop.

De browsertests controleren deze maten, markeringen, uitlijning en menupositie
in zestien combinaties van venster en invoer.

## Bestanden

- `index.html`: spel en gerichte integratiepunten voor de tafellayout.
- `world-table.js`: indeling, kleurfocus, panherkenning en randindicatoren.
- `world-table.css`: de nieuwe, op `body.table-ui` begrensde stijllaag.
- `responsive.css`: bestaande stijlen, onder meer voor klassieke weergave.
- `editor.html`, `editor.js`, `editor.css`: bestaande leveleditor.
- `tests/world-table.cjs`: browsercontroles tegen de echte game.
- `TEST_MATRIX.md`: uitgebreide handmatige acceptatiematrix.

De actieve bestanden staan in de hoofdmap. De oudere versies onder `js/` en `styles/` worden niet ingeladen.

Zie [Speltest](SPELTEST.md) voor de balansmetingen en de commando's om deze te herhalen.

De site is statisch en vereist geen build. Serveer de map met een lokale
webserver of GitHub Pages. Nieuwe layoutcorrecties horen in de aparte CSS/JS,
niet als extra mobiele uitzonderingen in de inline stijlen.

## Controles uitvoeren

```sh
npm install
npx playwright install chromium
npm test
```

Voor een reeds geïnstalleerde Chromium kan `CHROMIUM_EXECUTABLE` het pad aangeven.
Met `SCREENSHOT_DIR=test-results` bewaart de test screenshots.

De automatische controle omvat zestien combinaties van venster en invoer (320×568 tot 1920×1080),
paneelgrenzen en overlap, primaire knoppen van minimaal 44 px, touchselectie,
rotatie, spiegelen, kleurvalidatie, pan zonder plaatsing, randindicatoren,
oriëntatiewissels, plaatsing en Undo, schone editor-export, wereldvarianten,
save/load, klassieke weergave en muispan. In wereld 1–3 begint een opgeslagen level bij herladen opnieuw met hetzelfde
doel, dezelfde bordindeling en dezelfde openingshand bij gelijk deck. Oude saves krijgen bij de eerste keer laden een startwaarde. De Citadel hervat de opgeslagen beurt.

Chromium met touch-emulatie is automatisch getest. De overige browsers en echte
apparaten uit `TEST_MATRIX.md` blijven handmatige controles; de volledige matrix
is geen claim dat al die scenario's automatisch zijn afgedekt.
