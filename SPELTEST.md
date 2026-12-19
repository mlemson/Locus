# Locus · Speltest van 19 december 2026

## Wat de openingshand toelaat

Op elk van de 40 levels is één bord getest met twee soorten decks en twintig verschillende trekkingen per deck. Elk deck bestaat uit zes standaardkaarten en een selectie voor negen munten. Bij de Citadel blijven kaarten voor nog gesloten gebieden in reserve. De test gebruikt de plaatsingsregels uit het spel, inclusief draaien en spiegelen.

| Startkaarten | Handen | Handen zonder geldige zet | Speelbare kaarten |
| --- | ---: | ---: | ---: |
| 2 + 3 + 4 blokjes | 800 | 0 | 2.388 van 2.400 |
| 4 + 5 blokjes | 800 | 0 | 2.381 van 2.400 |

In level 4.1 zat er in drie van de veertig handen geen speelbare groene kaart. De introductie vraagt juist om een groene zet. Het spel haalt nu een geschikte kaart uit de trekstapel naar voren als de openingshand er geen bevat. In dezelfde steekproef hadden daarna alle veertig handen een groene start. Het spel voegt geen kaarten toe.

## Level 1.1 uitgespeeld

De twee decks speelden ieder twintig partijen op dezelfde twintig borden met dezelfde kaartaanbiedingen. De bot geeft voorrang aan de doelkleur, eindvakken, omlijnde vakjes en munten. Hij speelt hoogstens één gewone kaart per hand, kijkt niet vooruit en besteedt geen bonussen of munten. Elk doel kwam per deck vier keer voor.

| Doel | 2 + 3 + 4 | 4 + 5 |
| --- | ---: | ---: |
| 12 punten totaal | 2/4 | 2/4 |
| 6 punten in blauw | 4/4 | 4/4 |
| Eén gele kolom | 0/4 | 0/4 |
| 8 punten in groen | 2/4 | 0/4 |
| 8 punten in paars | 3/4 | 3/4 |
| **Gehaald** | **11/20** | **9/20** |
| Gemiddelde eindscore | 9,2 | 11,0 |
| Gemiddeld aantal munten na scorebeloning | 2,55 | 2,90 |

De eerste blauwe rij levert 6 punten op, de tweede verhoogt het totaal naar 14. Het oude doel van 8 vroeg dus twee rijen. Bij herhaling van dezelfde veertig partijen met een doel van 6 veranderde alleen de uitkomst van de acht blauwe partijen, van nul naar acht overwinningen. Het blauwe doel in volgende levels is ongewijzigd.

**Geel vraagt extra aandacht.** De bot maakte geen kolom af. Een afzonderlijke plaatsingstest bevestigde dat een verticale I en een Domino samen de zes vakjes van de linkerkolom kunnen vullen en het doel activeren. De bot houdt geen rekening met de vorm die hij later nodig heeft en gebruikt geen bonusblokken. De doeltekst verschijnt nu al tijdens de kaartkeuze. Een test met spelers moet uitwijzen of deze uitleg voldoende helpt.

## Grenzen van de meting

Dit zijn uitkomsten van één eenvoudige speelstrategie. Ze geven geen betrouwbaar winstpercentage voor mensen. De openingsproef meet alleen het begin van de levels. Vanaf 1.2 zijn geen complete campagnes met opgebouwde upgrades en aankopen gesimuleerd. De prijzen en de scorebeloningen zijn daarom gelijk gebleven. De tests controleren onder meer de prijs van Muntmeester, beloningsgrenzen en de beschikbaarheid van Startsleutel.

## Herhalen

- `npm test` controleert de tafellayout, de Citadel, de kaartkiezer, plaatsingen, Undo, herladen en de rondeafsluiting. De eindschermtest gebruikt een nagebootste overwinning.
- `npm run --silent balance` geeft de openingsproef als CSV.
- `npm run --silent playtest` geeft de veertig partijen op level 1.1 als CSV.

De browsercontroles gebruiken Chromium met muis en gesimuleerde aanraking. Safari, Firefox en fysieke telefoons en tablets zijn nog niet afzonderlijk getest.
