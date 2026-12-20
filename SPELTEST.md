# Locus · Speltests en balans

## Laatste kans en de moeilijkheid van 1.3

**De manier van spelen maakt veel uit.** Op dezelfde 16 borden van 1.3 won de bot 5 keer zonder losse blokjes en 12 keer met gerichte aankopen van losse blokjes. In beide gevallen bleef Laatste kans uit. Het doel en de prijzen van de bestaande hulpmiddelen op 1.3 zijn gelijk gebleven.

| Opdracht op 1.3 | Zonder losse blokjes | Met gerichte aankopen |
| --- | ---: | ---: |
| Drie kleuren | 0/3 | 1/3 |
| 30 punten totaal | 3/4 | 4/4 |
| Twee gele kolommen | 0/3 | 2/3 |
| 16 in groen | 0/2 | 1/2 |
| 20 in blauw | 2/4 | 4/4 |
| Alle opdrachten | 5/16 | 12/16 |

De bot speelde vanuit dezelfde 30 starts. Daarvan haalden er 16 level 1.3. De kaartkeuzes, gewone zetten en verdiende bonussen bleven gelijk. In de tweede proef mocht de bot op 1.3 voor twee munten per stuk losse blokjes kopen voordat hij de ronde afsloot. Hij zocht de kortste resterende gele kolom of keek hoe dicht een zet bij een relevant scorevak lag. Hij kocht over alle partijen samen 18 blokjes. De scorebeloning van de ronde was toen nog niet beschikbaar.

Dit zegt iets over de strategie van deze bot. Er is geen groep menselijke spelers getest en de bot plant zijn handen niet meerdere beurten vooruit. De eerdere uitslag van 5 op 16 is dus onvoldoende reden om 1.3 eenvoudiger te maken.

### Hoe Laatste kans werkt

- Kies in de campagne **Einde ronde** als je doel nog niet is gehaald. Zodra er geen speelbare handkaart, gewone trekking of bonusbeurt meer is, kun je met minstens drie munten een ongebruikte kaart terughalen. Het aanbod verschijnt alleen als er een geldige plaatsing bestaat.
- Je kunt een eerder afgelegde kaart kiezen of een ongebruikte kaart uit de laatste hand. Gespeelde kaarten en tijdelijke kopieën vallen af. Je kunt ook terug naar het bord om een bonus te gebruiken.
- Kiezen en wisselen zijn gratis. Een geldige plaatsing kost drie munten, ook als je het doel daarmee niet haalt. Ongedaan maken herstelt het saldo, de kaart en de mogelijkheid om opnieuw te kiezen.
- Je krijgt deze mogelijkheid één keer per level. De introductie, klassieke weergave en eigen scenario’s zijn uitgesloten.

### Proef met de betaalde versie

In een aparte reeks kocht de bot geen losse blokjes. Hij koos Laatste kans zodra die mogelijkheid verscheen, ook als de extra zet weinig kans op succes had.

| Level | Gestart | Doel al gehaald | Laatste kans gebruikt | Extra gewonnen | Totaal gewonnen |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1.1 | 30 | 27 | 1 | 0 | 27 |
| 1.2 | 27 | 16 | 10 | 5 | 21 |
| 1.3 | 21 | 10 | 7 | 2 | 12 |

Zeven van de achttien extra zetten leverden alsnog winst op. Doordat de bot op 1.2 vaker won en de aankopen invloed hadden op de volgende ronde, is de groep op 1.3 anders dan in de vergelijking met losse blokjes. De twee uitkomsten van twaalf overwinningen hebben dus verschillende noemers.

### Tests herhalen

- `npm test` test de bediening met muis en gesimuleerde aanraking, wisselen, annuleren, ongeldige zetten, betaling, winst, opgeven, de gebruikslimiet, Ongedaan maken en de Citadel na herladen.
- `npm run --silent singles` herhaalt de proef met losse blokjes op 1.3.
- `npm run --silent chance` herhaalt de proef met Laatste kans in de eerste drie levels.
- In beide CSV-bestanden toont `wonBefore` of het doel al was behaald, `balance` het saldo vóór de extra zetten en `won` de einduitslag. De kolom `used` telt respectievelijk gekochte blokjes en gespeelde Laatste kans-kaarten.

## Eerdere proef met de winkel en de eerste drie levels

### Geel op 1.1

Voor elke van 30 startposities speelde de bot twee keer op hetzelfde bord. Het compacte deck kreeg de eerste kaarten van 2, 3 en 4 blokjes. Het tweede deck gaf voorrang aan gele kaarten met een lange rechte zijde, binnen hetzelfde budget van negen munten. De bot zoekt in beide gevallen de korte linkerkolom en gele bonussymbolen op alle kleuren.

| Startkeuze | Alleen kaarten | Ook gele bonussen | Ook losse blokjes voor twee munten |
| --- | ---: | ---: | ---: |
| Compact | 1/30 | 29/30 | 30/30 |
| Voorrang voor geel | 14/30 | 29/30 | 29/30 |
| Samen | 15/60 | 58/60 | 59/60 |

De kolommen zijn opeenvolgende meetmomenten in dezelfde partijen. De bot kon de rondebeloning tijdens deze proef nog niet besteden. In de ene verloren partij hield hij één munt over. De eerdere proef zonder bonussen gebruikte een andere strategie en andere startposities.

Het doel blijft één kolom. De kaartkeuze noemt de gele bonussen en het doel toont de verhouding tussen gevulde en beschikbare vakjes in de kolom die naar verhouding het verst is. Bij een gelijke verhouding krijgt de kortste kolom voorrang. De teller gaat ook terug bij Ongedaan maken.

### Dertig runs vanaf 1.1

De bot start met zes gewone kaarten, koopt voor 2 + 3 + 4 en neemt na winst de goedkoopste zichtbare vaste kaart als hij die kan betalen. Hij kiest elke hand één geldige zet als dat kan, gebruikt verdiende bonussen en koopt geen losse blokjes. De opdrachten wisselen in een vaste volgorde. Alleen gewonnen partijen gaan door. De simulatie stopt na 1.3.

| Level | Gestart | Gehaald | Aandeel van de gestarte partijen op dit level |
| --- | ---: | ---: | ---: |
| 1.1 | 30 | 27 | 90% |
| 1.2 | 27 | 16 | 59% |
| 1.3 | 16 | 5 | 31% |

Het verschil tussen opdrachten verdient aandacht. Op 1.2 lukten 7 van 8 pogingen voor het totaaldoel en 1 van 5 voor groen met paars. Op 1.3 lukten 3 van 4 pogingen voor het totaaldoel en 2 van 4 voor blauw. Bij drie kleuren, twee gele kolommen en groen samen lukte geen van de acht pogingen. De strategie kijkt één zet vooruit en de groepen zijn klein. De opdrachten op 1.1 en 1.3 komen in vaste paren voor. De uitkomsten zijn daarom geen betrouwbare winstkansen voor spelers.

Bij de eerste proef met één gratis extra kaart na verlies op 1.3 haalde de bot twee van de elf verloren rondes alsnog. De betaalde versie is hierboven afzonderlijk getest.

### Winkel en techniek

- De winkel toont het volgende doel, de betaalbare kaarten en het effect op de deckgrootte. Het aantal handen is gebaseerd op drie kaarten per trekking, vóór extra beurten en de volgende wereldkeuze. In de Citadel telt de winkel ook de reserve mee en laat de handschatting weg.
- Een verrassingskaart gaat direct bij betaling in het deck. De onthulling kan de start van het volgende level niet vertragen. Een tweede klik op dezelfde aanbieding schrijft niets meer af. Bij een keuzepakket wordt de aankoop samen met de afgeronde kaartkeuze opgeslagen.
- De winkel gebruikt de wereld van het komende level. Daardoor kosten Portals bij de overgang naar 2.1 meteen 40 munten, hetzelfde bedrag als tijdens 2.1. De basisprijzen en kansverdeling zijn gelijk gebleven.
- De browserproef controleert acht vensterformaten, van 320 × 568 tot 1920 × 1080. Ook getest zijn een gratis bonus, een betaald bonusblok, een verrassingskaart, herladen, drie minikaarten, een gouden kaart en een multikleurkaart.
- Een aparte proef doorloopt 30 overgangen van 1.1 tot 4.1 met nagebootste overwinningen, aankopen en drie wereldkeuzes. Dit toetst de voortgang en beschikbaarheid van upgrades. De speelbaarheid van alle latere opdrachten vraagt een eigen test.

### Zelf herhalen

- `npm test` voert de browsercontroles uit, inclusief de winkelproeven.
- `npm run --silent yellow` schrijft de 60 gele partijen als CSV. De kolommen `cardsOnly`, `withBonus` en `withCoins` geven per meetmoment aan of het doel is gehaald.
- `npm run --silent journey` schrijft de 73 gespeelde rondes als CSV. `won` is de uitkomst zonder Laatste kans. `rescue` is alleen ingevuld na verlies op 1.3 en meet de eerdere gratis proef.

Getest in Chromium met muis en gesimuleerde aanraking. Fysieke apparaten, Safari en Firefox vallen buiten deze meting.

## Eerdere meting van de openingshand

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

**Geel in de eerste meting.** De bot maakte geen kolom af. Een afzonderlijke plaatsingstest bevestigde dat een verticale I en een Domino samen de zes vakjes van de linkerkolom kunnen vullen en het doel activeren. De bot houdt geen rekening met de vorm die hij later nodig heeft en gebruikt geen bonusblokken. De doeltekst verschijnt nu al tijdens de kaartkeuze. Een test met spelers moet uitwijzen of deze uitleg voldoende helpt.

## Grenzen van de eerdere meting

Dit zijn uitkomsten van één eenvoudige speelstrategie. Ze geven geen betrouwbaar winstpercentage voor mensen. De openingsproef meet alleen het begin van de levels. In deze eerste meting zijn vanaf 1.2 geen complete campagnes met opgebouwde upgrades en aankopen gesimuleerd. De prijzen en de scorebeloningen zijn daarom gelijk gebleven. De tests controleren onder meer de prijs van Muntmeester, beloningsgrenzen en de beschikbaarheid van Startsleutel.

## De eerdere proeven herhalen

- `npm test` controleert de tafellayout, de Citadel, de kaartkiezer, plaatsingen, Undo, herladen en de rondeafsluiting. De eindschermtest gebruikt een nagebootste overwinning.
- `npm run --silent balance` geeft de openingsproef als CSV.
- `npm run --silent playtest` geeft de veertig partijen op level 1.1 als CSV.

De browsercontroles gebruiken Chromium met muis en gesimuleerde aanraking. Safari, Firefox en fysieke telefoons en tablets zijn nog niet afzonderlijk getest.
