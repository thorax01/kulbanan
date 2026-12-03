// Enkel egen fysik för kulan. Marken består av "bitar" (se js/banor.js):
// plattor, runda öar, ramper och hinder (stenar, träd, lyktor).
//
// Varje steg: lutningen ger en acceleration, rampernas lutning drar kulan nedåt,
// gravitationen drar ned, och sedan rättas kulan mot marken och mot kanterna
// på bitar som är högre än kulan (så att den studsar mot väggar).

export const RADIE = 0.4;
const G = 22;             // gravitation (m/s²)
const ACC = 13;           // acceleration vid full lutning
const MAXFART = 9;
const STEG_UPP = 0.35;    // hur högt kulan kan "kliva" upp på en kant
const TJOCKLEK = 0.6;     // hur tjock en bro eller ramp räknas vara när kulan studsar mot sidan
const OBOTTEN = 3;        // öar har en klippa under sig, så de räknas som djupare

// Höjden på bitens ovansida i punkten (x, z), eller null om punkten är utanför.
export function hojdVid(bit, x, z) {
  const dx = x - bit.x, dz = z - bit.z;
  switch (bit.typ) {
    case "platta": case "bro":
      return (Math.abs(dx) <= bit.b / 2 && Math.abs(dz) <= bit.d / 2) ? bit.y : null;
    case "rund":
      return (dx * dx + dz * dz <= bit.r * bit.r) ? bit.y : null;
    case "hinder":
      return (dx * dx + dz * dz <= bit.r * bit.r) ? bit.y + bit.h : null;
    case "ramp": {
      if (Math.abs(dx) > bit.b / 2 || Math.abs(dz) > bit.d / 2) return null;
      const t = bit.axel === "x" ? (dx / bit.b + 0.5) : (dz / bit.d + 0.5);
      return bit.y0 + (bit.y1 - bit.y0) * t;
    }
  }
  return null;
}

// Den punkt i bitens fotavtryck (sett uppifrån) som ligger närmast (x, z).
function narmastePunkt(bit, x, z, ut) {
  const dx = x - bit.x, dz = z - bit.z;
  if (bit.typ === "rund" || bit.typ === "hinder") {
    const l = Math.hypot(dx, dz);
    if (l <= bit.r) { ut.x = x; ut.z = z; }
    else { ut.x = bit.x + dx / l * bit.r; ut.z = bit.z + dz / l * bit.r; }
  } else {
    ut.x = bit.x + Math.max(-bit.b / 2, Math.min(bit.b / 2, dx));
    ut.z = bit.z + Math.max(-bit.d / 2, Math.min(bit.d / 2, dz));
  }
  return ut;
}

// Hur långt in från kanten punkten ligger (används för att spara en säker plats).
export function avstandTillKant(bit, x, z) {
  const dx = x - bit.x, dz = z - bit.z;
  if (bit.typ === "rund") return bit.r - Math.hypot(dx, dz);
  if (bit.typ === "platta" || bit.typ === "bro") return Math.min(bit.b / 2 - Math.abs(dx), bit.d / 2 - Math.abs(dz));
  return 0;
}

// Högsta markhöjden under punkten (för att placera saker), eller null.
export function markHojd(bitar, x, z) {
  let h = null;
  for (const bit of bitar) {
    if (bit.typ === "hinder") continue;
    const y = hojdVid(bit, x, z);
    if (y !== null && (h === null || y > h)) h = y;
  }
  return h;
}

const np = { x: 0, z: 0 };

// Flyttar kulan ett tidssteg. styr = { x, z } i intervallet -1..1.
// Returnerar landningsfarten (> 0) om kulan slog i marken hårt, annars 0.
// (Att kulan följer med en rörlig bit sköts en gång per bildruta i js/spel.js.)
export function stegaKula(kula, bitar, styr, dt) {
  const p = kula.p, v = kula.v;
  let landning = 0;

  // Styrning och rampens lutning
  const kontroll = kula.paMark ? 1 : 0.35;
  v.x += styr.x * ACC * kontroll * dt;
  v.z += styr.z * ACC * kontroll * dt;
  if (kula.paMark && kula.markBit && kula.markBit.typ === "ramp") {
    const b = kula.markBit;
    const s = b.axel === "x" ? (b.y1 - b.y0) / b.b : (b.y1 - b.y0) / b.d;
    const a = -G * s / (1 + s * s);
    if (b.axel === "x") v.x += a * dt; else v.z += a * dt;
  }

  // Rullmotstånd och fartgräns
  const broms = Math.exp(-(kula.paMark ? 0.55 : 0.1) * dt);
  v.x *= broms; v.z *= broms;
  const fart = Math.hypot(v.x, v.z);
  if (fart > MAXFART) { v.x *= MAXFART / fart; v.z *= MAXFART / fart; }

  v.y -= G * dt;
  p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;

  // Studsa mot sidorna på bitar som är högre än kulan
  for (const bit of bitar) {
    narmastePunkt(bit, p.x, p.z, np);
    const ex = p.x - np.x, ez = p.z - np.z;
    const l2 = ex * ex + ez * ez;
    if (l2 === 0 || l2 >= RADIE * RADIE) continue;
    const topp = hojdVid(bit, np.x, np.z);
    if (topp === null) continue;
    const botten = bit.typ === "hinder" ? bit.y
      : topp - ((bit.typ === "platta" || bit.typ === "rund") ? OBOTTEN : TJOCKLEK);
    const fot = p.y - RADIE;
    if (fot < topp - STEG_UPP && p.y + RADIE > botten) {
      const l = Math.sqrt(l2), nx = ex / l, nz = ez / l;
      p.x += nx * (RADIE - l); p.z += nz * (RADIE - l);
      const vn = v.x * nx + v.z * nz;
      if (vn < 0) { v.x -= 1.45 * vn * nx; v.z -= 1.45 * vn * nz; kula.stot = Math.max(kula.stot || 0, -vn); }
    }
  }

  // Marken under kulan
  const fot = p.y - RADIE;
  let basta = null, bastaBit = null;
  for (const bit of bitar) {
    const h = hojdVid(bit, p.x, p.z);
    if (h !== null && h <= fot + STEG_UPP && (basta === null || h > basta)) { basta = h; bastaBit = bit; }
  }
  const varPaMark = kula.paMark;
  kula.paMark = false; kula.markBit = null;
  if (basta !== null) {
    const glapp = fot - basta;
    if (glapp <= 0 || (varPaMark && glapp < 0.12 && v.y < 1)) {
      p.y = basta + RADIE;
      if (v.y < -3) landning = -v.y;
      v.y = v.y < -7 ? -v.y * 0.25 : 0;
      kula.paMark = v.y === 0;
      kula.markBit = bastaBit;
      if (!kula.paMark) kula.markBit = null;
    }
  }
  return landning;
}
