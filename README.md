# Kulbanan

Ett lugnt 3D-spel i webbläsaren: luta telefonen och rulla en glänsande kula över
små svävande öar i lowpoly-stil. Samla kristaller och nå ljuspelaren i målet,
utan att trilla av. Ingen brådska – trillar man av kommer kulan tillbaka.

Spelas på mobilen eller datorn, kan installeras som app (PWA) och fungerar utan
uppkoppling.

## Styrning

- **Mobil:** luta telefonen. På iPhone frågar webbläsaren om lov första gången
  man trycker på Spela (eller väljer *Luta* under Inställningar). Lutningen
  nollställs när en bana börjar, och med ⟲ uppe till höger.
- **Dra:** dra med fingret (eller musen) var som helst på skärmen. Fungerar alltid,
  även när lutning är påslagen.
- **Dator:** piltangenterna eller WASD. Esc eller P pausar.

## Banor

1. **Morgonstigen** – mjukt morgonljus, en gräsramp och en träbro.
2. **Öarna** – runda öar och smala broar i dagsljus.
3. **Solnedgångstrappan** – ramper upp i terrasser mot solnedgången.
4. **Svävande flak** – öar som glider fram och tillbaka och en hiss, i skymningen.
5. **Stjärnstigen** – smala stigar under stjärnhimlen med lyktor.

Klarade banor, bästa tid och flest kristaller sparas i webbläsaren (localStorage).
En bana låses upp när den före är klar.

## Grafik

Allt ritas med kod – inga nedladdade modeller eller bilder:

- [Three.js](https://threejs.org) med mjuka skuggor (PCF), ACES-tonmappning och
  himlen som miljöljus (den speglas i kulan).
- Bloom (glöd) på kristaller, mål, lyktor och kulans band.
- Himmel med färgtoning och solsken, dimma, lowpoly-moln, stjärnor på natten och
  små svävande öar runt banan.
- Varje bana har ett eget färgtema (`js/teman.js`): morgon, dag, solnedgång,
  skymning och natt.
- "Juice": kulan trycks ihop när den landar, gnistor och damm, ett glödande spår
  i fart, mjuk kamera, ljud som skapas direkt i webbläsaren.
- Inställningen *Grafik: Snabb* stänger av bloom och kantutjämning och sänker
  upplösningen, för äldre telefoner.

## Lägga till en bana

Banorna är data i [`js/banor.js`](js/banor.js). Överst i filen står hur
koordinaterna fungerar och vilka typer av bitar som finns (platta, bro, rund öar,
ramp, rörliga bitar, träd, lyktor och stenar). Lägg till ett nytt objekt i listan
`BANOR` – det syns direkt i menyn. Bitar som ska hänga ihop bör överlappa lite.

För felsökning finns `kulbanan.simulera(sekunder, x, z)` i webbläsarens konsol,
som kör spelet framåt med en given styrning (x åt höger, z negativt = framåt).

## Filer

| Fil | Innehåll |
| --- | --- |
| `index.html` | Sidan, menyer och stil |
| `js/spel.js` | Huvudfilen: ljus, kamera, spelloop, menyer, sparade framsteg |
| `js/banor.js` | Banorna som data |
| `js/teman.js` | Färgteman |
| `js/varld.js` | Bygger 3D-världen för en bana |
| `js/fysik.js` | Kulans fysik (egen, enkel) |
| `js/effekter.js` | Himmel, moln, stjärnor och partiklar |
| `js/styrning.js` | Lutning, drag och tangenter |
| `js/ljud.js` | Ljud med Web Audio |
| `lib/three/` | Three.js, se nedan |
| `sw.js`, `manifest.webmanifest` | Gör spelet installerbart och spelbart utan nät |
| `scripts/ikoner.py` | Ritar ikonerna (`python scripts/ikoner.py`, kräver Pillow) |

## Three.js

Three.js **r170 (npm-paketet `three@0.170.0`)** ligger lokalt i `lib/three/`,
hämtat från unpkg (npm). Med finns `three.module.js`, licensen (MIT) och de
tillägg som behövs för bloom: `EffectComposer`, `RenderPass`, `UnrealBloomPass`,
`OutputPass`, `ShaderPass`, `MaskPass`, `Pass` och deras shaders. Filerna laddas
med en import map i `index.html`, så inget byggsteg behövs.

## Köra lokalt

```
python -m http.server 8770
```

Öppna sedan http://localhost:8770. (Spelet måste köras via en webbserver,
inte som fil, eftersom det använder JavaScript-moduler.)
