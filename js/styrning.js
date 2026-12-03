// Styrning: luta telefonen, dra med fingret/musen, eller piltangenter/WASD.
// Resultatet är en vektor (x, z) där varje del ligger mellan -1 och 1.
// x > 0 = åt höger, z < 0 = framåt (bort från spelaren).

const DODZON = 0.05;      // ignorera små skakningar i lutningen
const FULL_LUTNING = 20;  // grader lutning som ger full fart
const DRAG_LANGD = 70;    // pixlar drag som ger full fart

export class Styrning {
  constructor(yta, spak) {
    this.x = 0; this.z = 0;
    this.tangenter = new Set();
    this.kx = 0; this.kz = 0;               // mjukad tangentstyrning
    this.lutning = null;                     // senaste { beta, gamma } från telefonen
    this.noll = null;                        // nollpunkt (hur telefonen hölls vid start)
    this.lutningPa = false;                  // spelaren har valt lutning
    this.drag = null;                        // { id, x0, y0, x, y }
    this.spak = spak;
    this.aktiv = false;                      // tar bara emot drag när spelet är igång

    addEventListener("keydown", e => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(k)) {
        this.tangenter.add(k); e.preventDefault();
      }
    });
    addEventListener("keyup", e => this.tangenter.delete(e.key.toLowerCase()));
    addEventListener("blur", () => this.tangenter.clear());

    yta.addEventListener("pointerdown", e => {
      if (!this.aktiv || this.drag) return;
      this.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
      yta.setPointerCapture(e.pointerId);
      this.visaSpak();
    });
    yta.addEventListener("pointermove", e => {
      if (this.drag && e.pointerId === this.drag.id) { this.drag.x = e.clientX; this.drag.y = e.clientY; this.visaSpak(); }
    });
    const slut = e => { if (this.drag && e.pointerId === this.drag.id) { this.drag = null; this.visaSpak(); } };
    yta.addEventListener("pointerup", slut);
    yta.addEventListener("pointercancel", slut);

    addEventListener("deviceorientation", e => {
      if (e.beta === null || e.gamma === null) return;
      this.lutning = { beta: e.beta, gamma: e.gamma };
      if (this.lutningPa && !this.noll) this.nollstall();
    });
  }

  // Finns lutning i den här webbläsaren? (iPhone kräver att man frågar först)
  static kanLuta() { return typeof DeviceOrientationEvent !== "undefined"; }
  static behoverFraga() { return typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function"; }

  // Måste anropas direkt från ett knapptryck på iPhone.
  async slaPaLutning() {
    if (Styrning.behoverFraga()) {
      try {
        const svar = await DeviceOrientationEvent.requestPermission();
        if (svar !== "granted") return false;
      } catch (e) { return false; }
    }
    this.lutningPa = true;
    this.noll = null;
    return true;
  }

  slaAvLutning() { this.lutningPa = false; this.noll = null; }

  // Den nuvarande vinkeln på telefonen blir "plan".
  nollstall() { if (this.lutning) this.noll = { ...this.lutning }; }

  get harLutning() { return this.lutningPa && this.lutning !== null; }

  visaSpak() {
    const s = this.spak;
    if (!s) return;
    if (!this.drag) { s.style.opacity = 0; return; }
    const { x0, y0 } = this.drag;
    let dx = this.drag.x - x0, dy = this.drag.y - y0;
    const l = Math.hypot(dx, dy);
    if (l > DRAG_LANGD) { dx *= DRAG_LANGD / l; dy *= DRAG_LANGD / l; }
    s.style.opacity = 1;
    s.style.transform = `translate(${x0}px, ${y0}px)`;
    s.firstElementChild.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  uppdatera(dt) {
    // Tangenter, mjukt upp och ned i fart
    const t = this.tangenter;
    const mx = (t.has("arrowright") || t.has("d") ? 1 : 0) - (t.has("arrowleft") || t.has("a") ? 1 : 0);
    const mz = (t.has("arrowdown") || t.has("s") ? 1 : 0) - (t.has("arrowup") || t.has("w") ? 1 : 0);
    const k = Math.min(1, dt * 7);
    this.kx += (mx - this.kx) * k; this.kz += (mz - this.kz) * k;

    let x = 0, z = 0;
    if (this.drag) {
      x = (this.drag.x - this.drag.x0) / DRAG_LANGD;
      z = (this.drag.y - this.drag.y0) / DRAG_LANGD;
    } else if (Math.abs(this.kx) > 0.01 || Math.abs(this.kz) > 0.01) {
      x = this.kx; z = this.kz;
    } else if (this.harLutning && this.noll) {
      let db = this.lutning.beta - this.noll.beta, dg = this.lutning.gamma - this.noll.gamma;
      if (dg > 90) dg -= 180; if (dg < -90) dg += 180;
      // Ta hänsyn till om telefonen hålls på tvären
      const vinkel = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
      let lx = dg, lz = db;
      if (vinkel === 90) { lx = db; lz = -dg; }
      else if (vinkel === -90 || vinkel === 270) { lx = -db; lz = dg; }
      x = lx / FULL_LUTNING; z = lz / FULL_LUTNING;
      const l = Math.hypot(x, z);
      if (l < DODZON) { x = 0; z = 0; }
      else { const s = (l - DODZON) / (1 - DODZON) / l; x *= s; z *= s; }
    }
    if (this.test) { x = this.test.x; z = this.test.z; }   // används av kulbanan.simulera
    const l = Math.hypot(x, z);
    if (l > 1) { x /= l; z /= l; }
    this.x = x; this.z = z;
  }
}
