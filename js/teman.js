// Färgteman för banorna. Varje bana väljer ett tema i js/banor.js.
// Alla färger skrivs som vanliga hex-färger (sRGB); Three.js räknar om dem.
//
// himmel*  : himlens toning uppifrån och ned
// dimma*   : dimmans färg och avstånd (börjar vid dimmaNara, helt tät vid dimmaFjarran)
// sol*     : solljuset (riktningen pekar MOT solen)
// hemi*    : mjukt ljus från himlen och marken
// miljo    : hur mycket himlen speglas i kulan och lyser upp allt
// gras ... : färger på öarna, träden och sakerna
// glod     : hur mycket kulan, kristallerna och lyktorna lyser (natt = mer)

export const TEMAN = {
  morgon: {
    himmelTopp: "#6fa8e0", himmelHorisont: "#ffd8bd", himmelBotten: "#f1b9a8",
    dimma: "#f4d3c4", dimmaNara: 28, dimmaFjarran: 120,
    sol: "#fff0d8", solIntensitet: 2.8, solRiktning: [-0.6, 0.62, 0.42], solHimmel: "#ffe6b8",
    hemiHimmel: "#cfe2ff", hemiMark: "#d0a58a", hemiIntensitet: 0.35, miljo: 0.4,
    gras: "#93d16c", gras2: "#6db35a", jord: "#9a6a4b", sten: "#94877b", stenMork: "#6e645c",
    tra: "#bf8a58", lov: "#5aa857", lov2: "#8fca68", stam: "#77503a",
    blommor: ["#ffffff", "#ffd36e", "#ff9fb4", "#c0a8ff"],
    moln: "#fff3ec", kula: "#f3f6ff", kulaGlod: "#7fd8ff", kristall: "#4fdcff", mal: "#ffcf5c",
    lykta: "#ffc66b", partikel: "#fff1cf", glod: 1.0, stjarnor: 0, bloom: 0.45, exponering: 1.0
  },
  dag: {
    himmelTopp: "#3f8fe0", himmelHorisont: "#bfe3ff", himmelBotten: "#9cc9ec",
    dimma: "#bcdcf5", dimmaNara: 32, dimmaFjarran: 140,
    sol: "#fff6e6", solIntensitet: 3.0, solRiktning: [0.5, 0.75, 0.35], solHimmel: "#fff4d6",
    hemiHimmel: "#d6ecff", hemiMark: "#a3b77e", hemiIntensitet: 0.4, miljo: 0.45,
    gras: "#7fcf5e", gras2: "#5aae4e", jord: "#8f6447", sten: "#8f8a84", stenMork: "#6a6764",
    tra: "#c39561", lov: "#3f9a4c", lov2: "#78c25a", stam: "#6f4b34",
    blommor: ["#ffffff", "#fff07a", "#ff7f8e", "#8fb7ff"],
    moln: "#ffffff", kula: "#fff7ef", kulaGlod: "#ff9a5c", kristall: "#38e0c8", mal: "#ffd24f",
    lykta: "#ffd27a", partikel: "#ffffff", glod: 0.9, stjarnor: 0, bloom: 0.35, exponering: 1.0
  },
  solnedgang: {
    himmelTopp: "#4b4a8f", himmelHorisont: "#ff9e6b", himmelBotten: "#d9708a",
    dimma: "#f09a86", dimmaNara: 24, dimmaFjarran: 105,
    sol: "#ffb57a", solIntensitet: 2.6, solRiktning: [0.7, 0.28, -0.6], solHimmel: "#ffd08a",
    hemiHimmel: "#9a8fd6", hemiMark: "#c46e5c", hemiIntensitet: 0.45, miljo: 0.5,
    gras: "#b3c75e", gras2: "#86ad52", jord: "#8c5a44", sten: "#9a7e78", stenMork: "#6c5560",
    tra: "#c9875a", lov: "#6f9a46", lov2: "#c2b452", stam: "#6b4234",
    blommor: ["#fff3d6", "#ffcf5c", "#ff7a8a", "#ffb0e0"],
    moln: "#ffd2c0", kula: "#fff2ea", kulaGlod: "#ffb36b", kristall: "#ff6fb8", mal: "#ffe08a",
    lykta: "#ffb35c", partikel: "#ffd9b0", glod: 1.3, stjarnor: 0.15, bloom: 0.55, exponering: 1.0
  },
  skymning: {
    himmelTopp: "#1c2556", himmelHorisont: "#c27aa8", himmelBotten: "#5a3f7a",
    dimma: "#6e5490", dimmaNara: 22, dimmaFjarran: 95,
    sol: "#ffc1d8", solIntensitet: 1.6, solRiktning: [-0.6, 0.22, -0.7], solHimmel: "#ffb0c8",
    hemiHimmel: "#7a7fd0", hemiMark: "#4a3a5a", hemiIntensitet: 0.7, miljo: 0.7,
    gras: "#5fb08a", gras2: "#4a8f7a", jord: "#6a4a5a", sten: "#7a7290", stenMork: "#4f4a66",
    tra: "#a6796a", lov: "#3f8a78", lov2: "#6fb59a", stam: "#5a3f45",
    blommor: ["#f2e9ff", "#9fe7ff", "#ff9ad6", "#b6a2ff"],
    moln: "#c9b4e6", kula: "#f2eaff", kulaGlod: "#b28cff", kristall: "#5fe0ff", mal: "#ffb3e6",
    lykta: "#ffcf8a", partikel: "#e6d6ff", glod: 1.7, stjarnor: 0.5, bloom: 0.75, exponering: 1.05
  },
  natt: {
    himmelTopp: "#060b22", himmelHorisont: "#22306a", himmelBotten: "#141a3a",
    dimma: "#18204a", dimmaNara: 18, dimmaFjarran: 85,
    sol: "#a9c4ff", solIntensitet: 1.1, solRiktning: [0.35, 0.7, -0.45], solHimmel: "#dfe8ff",
    hemiHimmel: "#4a5aa8", hemiMark: "#1e2238", hemiIntensitet: 0.65, miljo: 0.9,
    gras: "#3f8f7a", gras2: "#2f6f6a", jord: "#3f3550", sten: "#5c6080", stenMork: "#3b3e58",
    tra: "#7d6a70", lov: "#2f6f68", lov2: "#4f9a86", stam: "#3d3040",
    blommor: ["#d8f4ff", "#8ff0ff", "#ffd27a", "#c8a6ff"],
    moln: "#5a6aa8", kula: "#e8f0ff", kulaGlod: "#7fdcff", kristall: "#4fe3ff", mal: "#ffe08a",
    lykta: "#ffc46b", partikel: "#bfe8ff", glod: 2.6, stjarnor: 1, bloom: 0.95, exponering: 1.1
  }
};
