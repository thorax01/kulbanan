// Små ljud som skapas direkt i webbläsaren (Web Audio), inga ljudfiler behövs.

let ctx = null, huvud = null, rullVolym = null, rullFilter = null;
let pa = true;

// Måste anropas från ett knapptryck första gången (webbläsarna kräver det).
export function startaLjud() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  huvud = ctx.createGain();
  huvud.gain.value = pa ? 0.5 : 0;
  huvud.connect(ctx.destination);

  // Mjukt rullbrus: brunt brus genom ett lågpassfilter
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0);
  let sist = 0;
  for (let i = 0; i < d.length; i++) { sist = (sist + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = sist * 3.5; }
  const kalla = ctx.createBufferSource(); kalla.buffer = buf; kalla.loop = true;
  rullFilter = ctx.createBiquadFilter(); rullFilter.type = "lowpass"; rullFilter.frequency.value = 300;
  rullVolym = ctx.createGain(); rullVolym.gain.value = 0;
  kalla.connect(rullFilter).connect(rullVolym).connect(huvud);
  kalla.start();
}

export function ljudPa(varde) {
  pa = varde;
  if (huvud) huvud.gain.setTargetAtTime(pa ? 0.5 : 0, ctx.currentTime, 0.05);
}

function ton(frek, start, langd, typ = "sine", volym = 0.2, slutFrek = null) {
  if (!ctx || !pa) return;
  const t = ctx.currentTime + start;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = typ; o.frequency.setValueAtTime(frek, t);
  if (slutFrek) o.frequency.exponentialRampToValueAtTime(slutFrek, t + langd);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volym, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + langd);
  o.connect(g).connect(huvud);
  o.start(t); o.stop(t + langd + 0.05);
}

// Pentatonisk skala: varje kristall låter en ton högre än förra
const SKALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
export function kristallLjud(n) {
  const f = 587 * Math.pow(2, SKALA[n % SKALA.length] / 12);
  ton(f, 0, 0.7, "sine", 0.22);
  ton(f * 2, 0, 0.35, "triangle", 0.05);
  ton(f * 1.5, 0.07, 0.6, "sine", 0.08);
}

export function landLjud(styrka) {
  const v = Math.min(0.35, styrka * 0.03);
  ton(140, 0, 0.18, "sine", v, 55);
}

export function stotLjud(styrka) {
  ton(320, 0, 0.08, "triangle", Math.min(0.12, styrka * 0.02), 180);
}

export function malLjud() {
  [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => {
    ton(f, i * 0.09, 0.9, "sine", 0.16);
    ton(f * 2, i * 0.09, 0.4, "triangle", 0.03);
  });
}

export function fallLjud() { ton(520, 0, 0.7, "sine", 0.12, 110); }
export function tillbakaLjud() { ton(392, 0, 0.3, "sine", 0.1, 784); }
export function klickLjud() { ton(880, 0, 0.06, "triangle", 0.05); }

// Anropas varje bildruta: rullbruset följer farten.
export function rullLjud(fart, paMark) {
  if (!ctx || !rullVolym) return;
  const mal = paMark ? Math.min(1, fart / 9) * 0.22 : 0;
  rullVolym.gain.setTargetAtTime(mal, ctx.currentTime, 0.08);
  rullFilter.frequency.setTargetAtTime(180 + fart * 80, ctx.currentTime, 0.1);
}

export function pausaLjud() { if (rullVolym) rullVolym.gain.setTargetAtTime(0, ctx.currentTime, 0.05); }
