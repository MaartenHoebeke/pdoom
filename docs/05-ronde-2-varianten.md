# Ronde 2: varianten voor de pers

Doel van deze ronde: de site moet een redactie in drie seconden raken en een kop opleveren die ze letterlijk kunnen overnemen. In plaats van een keuze op te leggen, is elk idee als werkende variant gebouwd. Op [vergelijk.html](../massimoDeNittis/vergelijk.html) staan ze naast elkaar met live voorbeelden, punten van 1 tot 5 en een berekende conclusie.

## Hoe je een variant opent

De site leest zijn instelling uit het adres. Zo kan je elke variant los delen.

| Adres | Wat je ziet |
| --- | --- |
| `index.html#cfg-klok-auto` | Opening met de klok, motorkap als film (standaard) |
| `index.html#cfg-kans-auto` | Opening met "1 op 4" |
| `index.html#cfg-seconden-auto` | Opening met een teller in seconden |
| `index.html#cfg-volk-auto` | Opening met het volk tegenover het nieuws |
| `index.html#cfg-klok-scroll-motorkap` | Motorkap als scrollverhaal, springt meteen naar die sectie |
| `index.html#cfg-klok-lab-motorkap` | Motorkap als "Speel zelf redacteur" |

Het laatste deel (`-motorkap`, `-nieuws`, `-stem`, `-scenarios`) is optioneel en scrolt naar die sectie. Het oude `?hero=kans&motor=lab` werkt ook nog.

## Wat er nieuw is

### Opening (vier varianten)
- **De klok:** het getal in jaren met een tikkende teller tot de maand.
- **1 op 4:** de kans op een AI-einde, met de bron in dezelfde zin. Zo kan een journalist de kop niet inkorten zonder de bron te verliezen.
- **Seconden:** het kantelpunt als een teller die zichtbaar wegloopt.
- **Volk tegen nieuws:** wat de bezoekers stemmen naast wat het model zegt.

Alle vier tonen de **momentumlijn**: hoeveel jaar regie er verloren ging sinds maart 2023 (nu 3,1 jaar).

### Motorkap (drie varianten)
- **Film:** de zeven stappen spelen vanzelf af.
- **Scrollverhaal:** elke stap is een kaart, het model rekent mee terwijl je scrolt.
- **Speel zelf redacteur:** je geeft zelf punten aan een nieuwsfeit, ziet de mediaan werken en kan proberen te manipuleren.

Nieuw in alle varianten: stap 6 "Nieuws veroudert" (halfwaardetijd van 30 dagen), de echte prompt en ruwe JSON in stap 4, en een knop "Nieuws van vandaag" die live koppen ophaalt.

### Nieuws
Elke gebeurtenis heeft een knop "Waarom bewoog de klok". Die speelt precies dat feit af in de motorkap.

### Voor de pers
- **[Persmap](../massimoDeNittis/pers.html):** vier koppen met kopieerknop, kerncijfers met bron, uitleg, grenzen en contact.
- **Deelkaarten:** drie beelden van 1200 bij 630, elke dag getekend met de cijfers van die dag.
- **[Widget](../massimoDeNittis/widget.html):** een kleine live klok die nieuwssites kunnen insluiten. De insluitcode in de persmap werkt pas als de site op p-doom.be staat.
- **[Klasbord](../massimoDeNittis/klasbord.html):** vijf dia's voor een groot scherm met een QR-code om te stemmen. Pijltjestoetsen en spatie werken.

### Geluid
Een tik en een doffe slag, standaard uit. Mijn advies is om dit te schrappen.

## Mijn advies

| Onderdeel | Advies | Waarom |
| --- | --- | --- |
| Opening op de site | De klok, met de momentumlijn | Geloofwaardig en in een seconde te snappen |
| Kop voor de pers | "1 op 4", altijd met de bron | De sterkste kop, maar alleen met bron |
| Motorkap | Scroll op de site, lab in de klas | Lezer bepaalt het tempo, de klas leert door te doen |
| Meeste momentum | De widget | Elke site die hem plaatst, toont elke dag de nieuwe stand |
| Schrappen | Geluid | Leidt af, redacties zitten met het geluid uit |
| Twijfel | Nieuws van vandaag | Hangt af van een externe bron |

## Nog te doen voor een lancering
- Contactpersoon en telefoonnummer invullen in de persmap.
- Echte data in plaats van voorbeelddata. Alle cijfers op deze pagina's komen uit de voorbeeldset.
- De widget op een eigen pad zetten (`/widget`) zodra de site live staat.
- Stemmen op de server bewaren in plaats van in de browser (zie de audit).
