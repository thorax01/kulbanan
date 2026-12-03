// Banorna i Kulbanan. Lägg till en ny bana genom att lägga till ett objekt i listan.
//
// Koordinater: x åt höger, z mot spelaren (framåt på skärmen = minskande z),
// y uppåt. En ruta i rutnätet = 1 meter. Kulan har radien 0,4.
//
// Fält i en bana:
//   id, namn  : unikt id (används när framsteg sparas) och namnet som visas
//   tema      : ett av temana i js/teman.js (morgon, dag, solnedgang, skymning, natt)
//   start     : [x, z] där kulan börjar
//   mal       : [x, z] där målet står
//   bitar     : marken, se nedan. Bitar som ska hänga ihop bör överlappa lite.
//   kristaller: [[x, z], ...] samlarföremål (valfritt tredje tal = markhöjd där marken saknas,
//               t.ex. över en rörlig bit)
//   pynt      : [[typ, x, z], ...] med typ "trad", "lykta" eller "sten" (sten tar
//               även radie och höjd: ["sten", x, z, r, h]). Pynt där det inte finns
//               mark får en egen liten svävande ö.
//
// Typer av bitar:
//   { typ: "platta", x, z, b, d, y }       gräsö med bredd b (längs x) och djup d (längs z),
//                                         ovansidan på höjden y
//   { typ: "bro", x, z, b, d, y }          samma sak men en träbro
//   { typ: "rund", x, z, r, y }            rund gräsö med radien r
//   { typ: "ramp", x, z, b, d, y0, y1, axel: "z" | "x", yta: "tra" | "gras" }
//                                         lutande bit. axel "z": höjden är y0 vid z - d/2
//                                         och y1 vid z + d/2. axel "x": y0 vid x - b/2, y1 vid x + b/2
//   ror: { dx, dz, dy, tid }              (valfritt på platta/bro/rund) biten glider fram och
//                                         tillbaka sträckan (dx, dz, dy) på tid sekunder per varv

export const BANOR = [
  {
    id: "morgonstigen", namn: "Morgonstigen", tema: "morgon",
    start: [0, 1], mal: [10.5, -34.5],
    bitar: [
      { typ: "platta", x: 0, z: 0, b: 6, d: 6, y: 0 },
      { typ: "platta", x: 0, z: -7, b: 2.5, d: 8.4, y: 0 },
      { typ: "ramp", x: 0, z: -14, b: 2.5, d: 6, y0: 1.5, y1: 0, axel: "z", yta: "gras" },
      { typ: "rund", x: 0, z: -20.6, r: 4, y: 1.5 },
      { typ: "platta", x: 5.5, z: -20.6, b: 5, d: 2.2, y: 1.5 },
      { typ: "rund", x: 10.5, z: -20.6, r: 3, y: 1.5 },
      { typ: "bro", x: 10.5, z: -27.5, b: 2, d: 8, y: 1.5 },
      { typ: "rund", x: 10.5, z: -34, r: 3, y: 1.5 }
    ],
    kristaller: [[0, -6], [0, -14], [-1.5, -21.5], [5.5, -20.6], [10.5, -27.5], [12, -33]],
    pynt: [
      ["trad", -2.2, 2.2], ["trad", 2.3, 1.8], ["trad", -2.6, -21], ["trad", 1.8, -23.6],
      ["trad", 11.6, -18.6], ["trad", 8.6, -35.6], ["sten", 2.2, -1.6, 0.45, 0.6],
      ["trad", -5.5, -8], ["trad", 15, -27]
    ]
  },
  {
    id: "oarna", namn: "Öarna", tema: "dag",
    start: [0, 1], mal: [0, -35],
    bitar: [
      { typ: "rund", x: 0, z: 0, r: 3.5, y: 0 },
      { typ: "bro", x: 0, z: -5.5, b: 1.4, d: 5, y: 0 },
      { typ: "rund", x: 0, z: -11, r: 3.5, y: 0 },
      { typ: "bro", x: 5.5, z: -11, b: 5, d: 1.4, y: 0 },
      { typ: "rund", x: 11, z: -11, r: 3.5, y: 0 },
      { typ: "ramp", x: 11, z: -17.3, b: 1.6, d: 6, y0: 2, y1: 0, axel: "z", yta: "tra" },
      { typ: "rund", x: 11, z: -23.5, r: 3.5, y: 2 },
      { typ: "bro", x: 5.5, z: -23.5, b: 5, d: 1.4, y: 2 },
      { typ: "rund", x: 0, z: -23.5, r: 3.5, y: 2 },
      { typ: "bro", x: 0, z: -29.1, b: 1.4, d: 5.2, y: 2 },
      { typ: "rund", x: 0, z: -34.5, r: 3, y: 2 }
    ],
    kristaller: [[0, -5.5], [-1.5, -11.5], [5.5, -11], [11, -17.3], [12.5, -24], [5.5, -23.5], [0, -29]],
    pynt: [
      ["trad", -2, 1.5], ["trad", 1.8, -12.6], ["trad", 13, -9.5], ["trad", 9.4, -25],
      ["trad", -2, -22.4], ["trad", 1.6, -36], ["sten", -2.2, -10, 0.5, 0.7], ["sten", 12.6, -12.2, 0.5, 0.6],
      ["trad", -6, -16], ["trad", 17, -18]
    ]
  },
  {
    id: "solnedgangstrappan", namn: "Solnedgångstrappan", tema: "solnedgang",
    start: [0, 1], mal: [0, -33],
    bitar: [
      { typ: "platta", x: 0, z: 0, b: 6, d: 6, y: 0 },
      { typ: "ramp", x: 0, z: -6, b: 3, d: 6, y0: 1.5, y1: 0, axel: "z", yta: "gras" },
      { typ: "platta", x: 0, z: -11, b: 8, d: 4, y: 1.5 },
      { typ: "ramp", x: 7, z: -11, b: 6, d: 2.5, y0: 1.5, y1: 3, axel: "x", yta: "tra" },
      { typ: "platta", x: 12, z: -11, b: 4, d: 4, y: 3 },
      { typ: "ramp", x: 12, z: -16, b: 2.5, d: 6, y0: 4.5, y1: 3, axel: "z", yta: "tra" },
      { typ: "platta", x: 12, z: -21, b: 4, d: 4, y: 4.5 },
      { typ: "ramp", x: 7, z: -21, b: 6, d: 2.5, y0: 6, y1: 4.5, axel: "x", yta: "tra" },
      { typ: "platta", x: 0, z: -21, b: 8, d: 6, y: 6 },
      { typ: "bro", x: 0, z: -27, b: 1.6, d: 6, y: 6 },
      { typ: "rund", x: 0, z: -32.5, r: 3, y: 6 }
    ],
    kristaller: [[0, -6], [-3, -11], [7, -11], [12, -16], [13, -22], [7, -21], [2, -19.5], [0, -27]],
    pynt: [
      ["trad", -2.3, 2.3], ["trad", 2.4, 2.0], ["trad", 13.3, -9.7], ["trad", -3.3, -23.3],
      ["sten", -1.5, -20, 0.6, 0.9], ["sten", 1.8, -22.6, 0.7, 1], ["sten", -2.6, -10, 0.5, 0.7],
      ["lykta", 3.6, -12.6], ["lykta", 10.4, -22.6], ["lykta", -1.8, -34.2], ["lykta", 1.8, -34.2],
      ["trad", -7, -16], ["trad", 18, -16]
    ]
  },
  {
    id: "svavande-flak", namn: "Svävande flak", tema: "skymning",
    start: [0, 1], mal: [1, -27.5],
    bitar: [
      { typ: "rund", x: 0, z: 0, r: 3.5, y: 0 },
      { typ: "platta", x: 0, z: -4.6, b: 2.6, d: 2.6, y: 0, ror: { dz: -7, tid: 6 } },
      { typ: "rund", x: 0, z: -15, r: 3, y: 0 },
      { typ: "platta", x: 3.9, z: -15, b: 2.6, d: 2.6, y: 0, ror: { dx: 7, tid: 7 } },
      { typ: "rund", x: 14.5, z: -15, r: 2.8, y: 0 },
      { typ: "platta", x: 14.5, z: -19.6, b: 2.6, d: 4, y: 0, ror: { dy: 3, tid: 7 } },
      { typ: "platta", x: 14.5, z: -25, b: 4, d: 7, y: 3 },
      { typ: "bro", x: 8.5, z: -27, b: 8.2, d: 1.6, y: 3 },
      { typ: "rund", x: 1.5, z: -27, r: 3.2, y: 3 }
    ],
    kristaller: [[0, -8, 0], [-1.5, -15.5], [7.5, -15, 0], [14.5, -14], [14.5, -19.6], [14.5, -26], [8.5, -27], [1.5, -29]],
    pynt: [
      ["lykta", -2.4, -2.4], ["lykta", 2, -16.8], ["lykta", 16.2, -13.6], ["lykta", 16, -23], ["lykta", 3, -29.2],
      ["trad", 2.2, 1.8], ["trad", -1.8, -16.6], ["trad", 15.8, -27.6], ["trad", -0.6, -25.2],
      ["trad", -6, -9], ["trad", 9, -8], ["trad", 21, -21]
    ]
  },
  {
    id: "stjarnstigen", namn: "Stjärnstigen", tema: "natt",
    start: [0, 1], mal: [-3, -30],
    bitar: [
      { typ: "platta", x: 0, z: 0, b: 5, d: 5, y: 0 },
      { typ: "platta", x: 0, z: -6, b: 1.6, d: 7.5, y: 0 },
      { typ: "platta", x: 2.5, z: -10.5, b: 6.6, d: 1.6, y: 0 },
      { typ: "platta", x: 5, z: -15, b: 1.6, d: 8, y: 0 },
      { typ: "platta", x: 1, z: -19.7, b: 9.6, d: 1.6, y: 0 },
      { typ: "ramp", x: -3, z: -23.4, b: 1.8, d: 6, y0: 2, y1: 0, axel: "z", yta: "tra" },
      { typ: "rund", x: -3, z: -29.4, r: 3.2, y: 2 }
    ],
    kristaller: [[0, -5], [3, -10.5], [5, -15], [1, -19.7], [-3, -23.4], [-4.6, -29.4], [-1.4, -30.8]],
    pynt: [
      ["lykta", -1.8, -1.8], ["lykta", 1.8, -1.8], ["lykta", -1.6, -8], ["lykta", 6.8, -9.2],
      ["lykta", 3.4, -17], ["lykta", -4.8, -18.4], ["lykta", -1, -24], ["lykta", -5, -27.6],
      ["trad", -1.8, 1.8], ["trad", 1.9, 1.6], ["trad", -0.8, -31.6], ["trad", 7, -19],
      ["trad", -6, -12], ["trad", 9, -4]
    ]
  }
];
