# Køkkenstige-generator

Generator til køkkenstiger (biblioteksstiger) med to vanger, der skråner indad mod toppen. Du taster mål og træsort ind og får:

- en 3D-model, som du kan dreje og zoome på
- en A3-arbejdstegning (forfra, fra siden, vangen med lommer, trinprofil og en tabel med alle lommemål)
- en stykliste med m³, beslag og pris

Lavet af Ole Brogaard til [FusionTech.dk](https://fusiontech.dk/).

## Konstruktion

- Trinene er halvrunde for og bag (radius = halv trintykkelse) og får kun et vinkelret kapsnit.
- Hele trinenden går ind i en skrå, aflang lomme i vangen (min. 12 mm dyb), så al den skrå bearbejdning ligger på vangerne.
- Bund, top og sidevinkel hænger sammen: du styrer to af dem, og den tredje bliver regnet ud.
- Top: rullevogn (Kirchner) eller krog (Häfele) på en Ø25-stang med vægbeslag.

## Filer

| Fil | Hvad den gør |
| --- | --- |
| `index.html` | Siden |
| `geom.js` | Alle beregninger: vanger, trin, lommer, vinkler, gods |
| `draw.js` | A3-arbejdstegningen som SVG |
| `app.js` | Betjening, 3D (three.js), stykliste, priser, download af PDF/SVG/CSV |
| `lib/` | three.js r128, jsPDF 2.5.1 og svg2pdf.js 2.2.3 (MIT-licens, se `lib/LICENSE-*`) |
| `cad/byg_stige.py` | Laver en STEP-fil med standardmålene (kræver `pip install cadquery`) |
| `docs/arbejdstegning_eksempel.pdf` | Eksempel på tegningen, lavet af siden |

## Læg den på fusiontech.dk

Der er ingen server-del. Alt bliver regnet ud i browseren.

1. Lav en mappe `koekkenstige` på webhotellet.
2. Læg `index.html`, `app.js`, `geom.js`, `draw.js` og mappen `lib` i den, fx med FileZilla.
3. Siden ligger så på `https://fusiontech.dk/koekkenstige/`.

Siden bruger ingen scripts fra andre sider og ingen scripts skrevet direkte i HTML, så den virker med fusiontech.dk's sikkerhedsregel (CSP: `script-src 'self'`). Skrifttyperne hentes fra `../fonts/` på fusiontech.dk.

Den kan også køre direkte fra GitHub Pages: Settings → Pages → Deploy from branch → `main` / root.

## Ret standardværdier

- Mål: `let P = { ... }` øverst i `app.js`
- Træsorter og eksempelpriser pr. m³: `const TRAE = { ... }` i `app.js`
- Andre priser (beslag, timer, moms): `let PR = { ... }` i `app.js`
- Farver: `:root` øverst i `index.html`

Træpriserne er eksempler. Beslag står til 0 kr, indtil man skriver en pris.
