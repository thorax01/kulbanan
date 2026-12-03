// Himmel, stjärnor, moln och partiklar.
import * as THREE from "three";

// En mjuk rund prick som textur för alla partiklar (ritas på en canvas).
let prickTextur = null;
export function prick() {
  if (prickTextur) return prickTextur;
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.8)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  prickTextur = new THREE.CanvasTexture(c);
  return prickTextur;
}

// Himlen: en stor sfär med färgtoning och ett mjukt sken runt solen.
export function skapaHimmel(tema) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      topp: { value: new THREE.Color(tema.himmelTopp) },
      horisont: { value: new THREE.Color(tema.himmelHorisont) },
      botten: { value: new THREE.Color(tema.himmelBotten) },
      solFarg: { value: new THREE.Color(tema.solHimmel) },
      solRikt: { value: new THREE.Vector3(...tema.solRiktning).normalize() }
    },
    vertexShader: `
      varying vec3 vRikt;
      void main() {
        vRikt = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: `
      uniform vec3 topp, horisont, botten, solFarg, solRikt;
      varying vec3 vRikt;
      void main() {
        vec3 r = normalize(vRikt);
        float h = r.y;
        vec3 c = h > 0.0 ? mix(horisont, topp, pow(h, 0.55)) : mix(horisont, botten, pow(-h, 0.45));
        float s = max(dot(r, solRikt), 0.0);
        c += solFarg * (pow(s, 900.0) * 3.0 + pow(s, 40.0) * 0.35 + pow(s, 6.0) * 0.18);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), mat);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return mesh;
}

// Stjärnor för skymning och natt.
export function skapaStjarnor(styrka, rng) {
  const n = 700, pos = new Float32Array(n * 3), farg = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = rng() * Math.PI * 2, y = 0.05 + rng() * 0.95, r = Math.sqrt(1 - y * y);
    pos[i * 3] = Math.cos(u) * r * 380; pos[i * 3 + 1] = y * 380; pos[i * 3 + 2] = Math.sin(u) * r * 380;
    const k = (0.4 + rng() * 0.9) * styrka * 1.6;
    farg[i * 3] = k * (0.85 + rng() * 0.15); farg[i * 3 + 1] = k * 0.92; farg[i * 3 + 2] = k;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(farg, 3));
  const m = new THREE.PointsMaterial({
    size: 2.2, map: prick(), vertexColors: true, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, fog: false, sizeAttenuation: true
  });
  const p = new THREE.Points(g, m);
  p.renderOrder = -9; p.frustumCulled = false;
  return p;
}

// Lowpoly-moln: klasar av små ikosaedrar som driver sakta.
export function skapaMoln(tema, granser, rng) {
  const grupp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: tema.moln, flatShading: true, roughness: 1, emissive: tema.moln, emissiveIntensity: 0.06
  });
  const geo = new THREE.IcosahedronGeometry(1, 0);
  const mx = (granser.minX + granser.maxX) / 2, mz = (granser.minZ + granser.maxZ) / 2;
  const storlek = Math.max(granser.maxX - granser.minX, granser.maxZ - granser.minZ) / 2 + 20;
  for (let i = 0; i < 30; i++) {
    const klase = new THREE.Group();
    const delar = 3 + Math.floor(rng() * 4);
    for (let j = 0; j < delar; j++) {
      const m = new THREE.Mesh(geo, mat);
      const s = 1.2 + rng() * 1.8;
      m.scale.set(s * 1.3, s * 0.75, s);
      m.position.set((j - delar / 2) * 1.6 + rng(), rng() * 0.8, (rng() - 0.5) * 1.5);
      m.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      klase.add(m);
    }
    // Hälften av molnen under banan (ett molnhav), resten runt omkring på avstånd
    const under = i < 12;
    const vinkel = rng() * Math.PI * 2;
    const avst = under ? rng() * storlek : storlek + 10 + rng() * 60;
    klase.position.set(mx + Math.cos(vinkel) * avst, under ? -16 - rng() * 10 : -8 + rng() * 14, mz + Math.sin(vinkel) * avst);
    klase.scale.setScalar(under ? 1.2 + rng() * 0.8 : 1 + rng() * 1.5);
    klase.userData.fart = 0.2 + rng() * 0.4;
    grupp.add(klase);
  }
  grupp.userData.mitt = [mx, mz]; grupp.userData.storlek = storlek + 70;
  return grupp;
}

export function driv(moln, dt) {
  const [mx] = moln.userData.mitt, s = moln.userData.storlek;
  for (const k of moln.children) {
    k.position.x += k.userData.fart * dt;
    if (k.position.x > mx + s) k.position.x -= 2 * s;
  }
}

// Ett partikelsystem: glödande prickar som flyger, faller och tonar bort.
export class Partiklar {
  constructor(antal, storlek) {
    this.n = antal;
    this.pos = new Float32Array(antal * 3);
    this.farg = new Float32Array(antal * 3);
    this.v = new Float32Array(antal * 3);
    this.bas = new Float32Array(antal * 3);
    this.liv = new Float32Array(antal);
    this.maxLiv = new Float32Array(antal);
    this.tyngd = new Float32Array(antal);
    this.nasta = 0;
    for (let i = 0; i < antal; i++) this.pos[i * 3 + 1] = -9999;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(this.farg, 3));
    this.mesh = new THREE.Points(g, new THREE.PointsMaterial({
      size: storlek, map: prick(), vertexColors: true, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, sizeAttenuation: true
    }));
    this.mesh.frustumCulled = false;
  }

  // Skjut ut "antal" partiklar från punkten p.
  spruta(p, antal, farg, { fart = 2, upp = 1, liv = 0.8, tyngd = 3, spridning = 0.1, ljus = 1.5 } = {}) {
    for (let k = 0; k < antal; k++) {
      const i = this.nasta; this.nasta = (this.nasta + 1) % this.n;
      const u = Math.random() * Math.PI * 2, w = Math.random() * 2 - 1, r = Math.sqrt(1 - w * w);
      const f = fart * (0.4 + Math.random() * 0.6);
      this.pos[i * 3] = p.x + (Math.random() - 0.5) * spridning;
      this.pos[i * 3 + 1] = p.y + (Math.random() - 0.5) * spridning;
      this.pos[i * 3 + 2] = p.z + (Math.random() - 0.5) * spridning;
      this.v[i * 3] = Math.cos(u) * r * f;
      this.v[i * 3 + 1] = Math.abs(w) * f * 0.6 + upp;
      this.v[i * 3 + 2] = Math.sin(u) * r * f;
      this.bas[i * 3] = farg.r * ljus; this.bas[i * 3 + 1] = farg.g * ljus; this.bas[i * 3 + 2] = farg.b * ljus;
      this.liv[i] = this.maxLiv[i] = liv * (0.6 + Math.random() * 0.4);
      this.tyngd[i] = tyngd;
    }
  }

  uppdatera(dt) {
    const broms = Math.exp(-1.5 * dt);
    for (let i = 0; i < this.n; i++) {
      if (this.liv[i] <= 0) continue;
      this.liv[i] -= dt;
      if (this.liv[i] <= 0) { this.pos[i * 3 + 1] = -9999; this.farg[i * 3] = this.farg[i * 3 + 1] = this.farg[i * 3 + 2] = 0; continue; }
      this.v[i * 3 + 1] -= this.tyngd[i] * dt;
      for (let j = 0; j < 3; j++) { this.v[i * 3 + j] *= broms; this.pos[i * 3 + j] += this.v[i * 3 + j] * dt; }
      const t = this.liv[i] / this.maxLiv[i], k = t * t * (3 - 2 * t);
      for (let j = 0; j < 3; j++) this.farg[i * 3 + j] = this.bas[i * 3 + j] * k;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.color.needsUpdate = true;
  }
}

// Svävande damm/pollen runt kameran som glimmar svagt.
export class Damm {
  constructor(antal, farg) {
    this.n = antal;
    this.pos = new Float32Array(antal * 3);
    this.farg = new Float32Array(antal * 3);
    this.fas = new Float32Array(antal);
    this.bas = new THREE.Color(farg);
    for (let i = 0; i < antal; i++) {
      this.pos[i * 3] = (Math.random() - 0.5) * 30;
      this.pos[i * 3 + 1] = (Math.random() - 0.5) * 12;
      this.pos[i * 3 + 2] = (Math.random() - 0.5) * 30;
      this.fas[i] = Math.random() * 100;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(this.farg, 3));
    this.mesh = new THREE.Points(g, new THREE.PointsMaterial({
      size: 0.14, map: prick(), vertexColors: true, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, sizeAttenuation: true
    }));
    this.mesh.frustumCulled = false;
  }

  uppdatera(dt, tid, mitt, styrka) {
    for (let i = 0; i < this.n; i++) {
      const f = this.fas[i];
      let x = this.pos[i * 3] + Math.sin(tid * 0.3 + f) * 0.3 * dt + 0.15 * dt;
      let y = this.pos[i * 3 + 1] + Math.cos(tid * 0.25 + f * 1.3) * 0.25 * dt;
      let z = this.pos[i * 3 + 2] + Math.sin(tid * 0.2 + f * 0.7) * 0.3 * dt;
      // Håll dammet i en låda runt kulan
      if (x - mitt.x > 15) x -= 30; else if (x - mitt.x < -15) x += 30;
      if (y - mitt.y > 6) y -= 12; else if (y - mitt.y < -6) y += 12;
      if (z - mitt.z > 15) z -= 30; else if (z - mitt.z < -15) z += 30;
      this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
      const k = (0.5 + 0.5 * Math.sin(tid * 1.7 + f * 3)) * styrka;
      this.farg[i * 3] = this.bas.r * k; this.farg[i * 3 + 1] = this.bas.g * k; this.farg[i * 3 + 2] = this.bas.b * k;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.color.needsUpdate = true;
  }
}
