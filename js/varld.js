// Bygger 3D-världen för en bana: öar, broar, ramper, träd, lyktor, kristaller och målet.
// Allt ritas med kod i lowpoly-stil: varje triangel får en egen, lätt varierad färg.
import * as THREE from "three";
import { markHojd } from "./fysik.js";

// Enkel slumpgenerator med frö, så att samma bana alltid ser likadan ut.
export function slump(fro) {
  let a = fro >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function frö(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

// Färgar varje triangel för sig (blandning av två färger + lite ljusvariation).
function farga(geom, farg, farg2, variation, rng) {
  const g = geom.index ? geom.toNonIndexed() : geom;
  const n = g.attributes.position.count, f = new Float32Array(n * 3);
  const a = new THREE.Color(farg), b = new THREE.Color(farg2 || farg), c = new THREE.Color();
  for (let i = 0; i < n; i += 3) {
    c.copy(a).lerp(b, rng());
    const k = 1 + (rng() - 0.5) * variation;
    for (let j = 0; j < 3; j++) { f[(i + j) * 3] = c.r * k; f[(i + j) * 3 + 1] = c.g * k; f[(i + j) * 3 + 2] = c.b * k; }
  }
  g.setAttribute("color", new THREE.BufferAttribute(f, 3));
  g.computeVertexNormals();
  return g;
}

// Rubbar hörnen lite slumpvis. Hörn på samma plats flyttas lika, så att inga glipor uppstår.
function skaka(geom, mangd, rng, skydda) {
  const p = geom.attributes.position, m = new Map();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (skydda && skydda(x, y, z)) continue;
    const k = x.toFixed(3) + "," + y.toFixed(3) + "," + z.toFixed(3);
    let o = m.get(k);
    if (!o) { o = [(rng() - 0.5) * mangd, (rng() - 0.5) * mangd, (rng() - 0.5) * mangd]; m.set(k, o); }
    p.setXYZ(i, x + o[0], y + o[1], z + o[2]);
  }
  return geom;
}

export function byggBana(bana, tema, kvalitet) {
  const rng = slump(frö(bana.id));
  const grupp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.88, metalness: 0 });
  const lyktMat = new THREE.MeshStandardMaterial({ color: tema.lykta, emissive: tema.lykta, emissiveIntensity: 2.2 * tema.glod, flatShading: true });
  const rorliga = [];
  let lampor = 0;

  function mesh(geom, skugga = true, m = mat) {
    const me = new THREE.Mesh(geom, m);
    me.castShadow = skugga; me.receiveShadow = true;
    return me;
  }

  // Klippa som hänger under en ö (en kon med spetsen nedåt).
  function klippa(rx, rz, djup) {
    const g = new THREE.ConeGeometry(1, 1, 7, 3);
    g.rotateX(Math.PI); g.translate(0, -0.5, 0);
    skaka(g, 0.22, rng, (x, y) => y > -0.01);
    g.scale(rx, djup, rz);
    return mesh(farga(g, tema.sten, tema.stenMork, 0.25, rng), false);
  }

  // Träplankor i en egen ram: längden längs x, ovansidan vid y = 0.
  function plankor(langd, bredd) {
    const g = new THREE.Group();
    const n = Math.max(2, Math.round(langd / 0.42)), steg = langd / n;
    for (let i = 0; i < n; i++) {
      const pg = new THREE.BoxGeometry(steg - 0.05, 0.12, bredd * (0.96 + rng() * 0.06));
      const p = mesh(farga(pg, tema.tra, tema.stam, 0.2, rng));
      p.position.set(-langd / 2 + steg * (i + 0.5), -0.06 - rng() * 0.015, (rng() - 0.5) * 0.06);
      p.rotation.y = (rng() - 0.5) * 0.04;
      g.add(p);
    }
    for (const s of [-1, 1]) {
      const b = mesh(farga(new THREE.BoxGeometry(langd, 0.16, 0.14), tema.stam, tema.stam, 0.1, rng));
      b.position.set(0, -0.18, s * (bredd / 2 - 0.1));
      g.add(b);
    }
    return g;
  }

  // Gräsyta med jord under, i en egen ram (längd längs x, ovansidan vid y = 0).
  function grasRamp(langd, bredd) {
    const g = new THREE.Group();
    const topp = mesh(farga(new THREE.BoxGeometry(langd, 0.22, bredd, Math.ceil(langd), 1, Math.ceil(bredd)), tema.gras, tema.gras2, 0.12, rng));
    topp.position.y = -0.11;
    const jord = mesh(farga(new THREE.BoxGeometry(langd * 0.98, 0.4, bredd * 0.92), tema.jord, tema.stenMork, 0.2, rng));
    jord.position.y = -0.4;
    g.add(topp, jord);
    return g;
  }

  function trad(x, y, z, skala = 1) {
    const g = new THREE.Group();
    const stam = mesh(farga(new THREE.CylinderGeometry(0.1, 0.15, 0.9, 5), tema.stam, tema.stam, 0.2, rng));
    stam.position.y = 0.45; g.add(stam);
    if (rng() < 0.5) { // gran
      for (let i = 0; i < 3; i++) {
        const r = 0.75 - i * 0.18, k = new THREE.ConeGeometry(r, 0.9, 6);
        skaka(k, 0.08, rng);
        const m = mesh(farga(k, tema.lov, tema.lov2, 0.2, rng));
        m.position.y = 1.0 + i * 0.5; m.rotation.y = rng() * 3; g.add(m);
      }
    } else { // lövträd
      for (let i = 0; i < 3; i++) {
        const k = new THREE.IcosahedronGeometry(0.45 + rng() * 0.25, 0);
        skaka(k, 0.12, rng);
        const m = mesh(farga(k, tema.lov, tema.lov2, 0.25, rng));
        m.position.set((rng() - 0.5) * 0.5, 1.2 + i * 0.25, (rng() - 0.5) * 0.5); g.add(m);
      }
    }
    g.position.set(x, y, z); g.scale.setScalar(skala * (0.85 + rng() * 0.35)); g.rotation.y = rng() * 6;
    return g;
  }

  function lykta(x, y, z) {
    const g = new THREE.Group();
    const stolpe = mesh(farga(new THREE.CylinderGeometry(0.045, 0.06, 1.1, 5), tema.stam, tema.stenMork, 0.1, rng));
    stolpe.position.y = 0.55; g.add(stolpe);
    const tak = mesh(farga(new THREE.ConeGeometry(0.2, 0.16, 6), tema.stam, tema.stam, 0.1, rng));
    tak.position.y = 1.36; g.add(tak);
    const ljus = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), lyktMat);
    ljus.position.y = 1.18; g.add(ljus);
    if (kvalitet === "hog" && lampor < 6 && tema.glod > 1.2) {
      const l = new THREE.PointLight(tema.lykta, 3 * tema.glod, 6, 1.6);
      l.position.y = 1.2; g.add(l); lampor++;
    }
    g.position.set(x, y, z);
    return g;
  }

  function stenblock(x, y, z, r, h) {
    const g = new THREE.DodecahedronGeometry(1, 0);
    skaka(g, 0.25, rng); g.scale(r * 1.1, h * 0.62, r * 1.1);
    const m = mesh(farga(g, tema.sten, tema.stenMork, 0.25, rng));
    m.position.set(x, y + h * 0.42, z); m.rotation.y = rng() * 6;
    return m;
  }

  // Liten svävande ö (för pynt utan mark och för utsikten runt banan).
  function smaO(x, y, z, r) {
    const g = new THREE.Group();
    const topp = mesh(farga(new THREE.CylinderGeometry(r, r * 0.95, 0.25, 8), tema.gras, tema.gras2, 0.15, rng));
    topp.position.y = -0.125; g.add(topp);
    const k = klippa(r * 0.95, r * 0.95, 0.8 + r * 1.1); k.position.y = -0.25; g.add(k);
    g.position.set(x, y, z);
    return g;
  }

  // ---- Bitarna ----
  const bitar = [];
  for (const d of bana.bitar) {
    const bit = { ...d };
    const g = new THREE.Group();
    if (d.typ === "platta") {
      const topp = mesh(farga(new THREE.BoxGeometry(d.b, 0.25, d.d, Math.ceil(d.b), 1, Math.ceil(d.d)), tema.gras, tema.gras2, 0.12, rng));
      topp.position.y = -0.125; g.add(topp);
      const jord = mesh(farga(new THREE.BoxGeometry(d.b * 0.97, 0.5, d.d * 0.97), tema.jord, tema.stenMork, 0.2, rng));
      jord.position.y = -0.5; g.add(jord);
      // En eller flera klippor under, beroende på hur avlång plattan är
      const lang = Math.max(d.b, d.d), kort = Math.min(d.b, d.d);
      const n = Math.max(1, Math.round(lang / kort / 1.4)), seg = lang / n;
      for (let i = 0; i < n; i++) {
        const djup = (d.ror ? 0.8 : 1.6) + kort * 0.5 + rng() * 1.2;
        const k = d.b >= d.d ? klippa(seg * 0.55, kort * 0.55, djup) : klippa(kort * 0.55, seg * 0.55, djup);
        const off = -lang / 2 + seg * (i + 0.5);
        k.position.set(d.b >= d.d ? off : 0, -0.7, d.b >= d.d ? 0 : off);
        g.add(k);
      }
    } else if (d.typ === "bro") {
      const p = plankor(Math.max(d.b, d.d), Math.min(d.b, d.d));
      if (d.d > d.b) p.rotation.y = Math.PI / 2;
      g.add(p);
    } else if (d.typ === "rund") {
      const seg = Math.round(9 + d.r * 1.5);
      const topp = mesh(farga(new THREE.CylinderGeometry(d.r, d.r, 0.25, seg, 1), tema.gras, tema.gras2, 0.12, rng));
      topp.position.y = -0.125; g.add(topp);
      const jord = mesh(farga(new THREE.CylinderGeometry(d.r * 0.97, d.r * 0.9, 0.5, seg), tema.jord, tema.stenMork, 0.2, rng));
      jord.position.y = -0.5; g.add(jord);
      const k = klippa(d.r * 0.88, d.r * 0.88, 1.8 + d.r * 0.8 + rng());
      k.position.y = -0.7; g.add(k);
    } else if (d.typ === "ramp") {
      const lang = d.axel === "x" ? d.b : d.d, bredd = d.axel === "x" ? d.d : d.b;
      const dh = d.y1 - d.y0, L = Math.hypot(lang, dh);
      const inre = d.yta === "gras" ? grasRamp(L + 0.1, bredd) : plankor(L, bredd);
      inre.rotation.z = Math.atan2(dh, lang);
      const yttre = new THREE.Group(); yttre.add(inre);
      if (d.axel === "z") yttre.rotation.y = -Math.PI / 2;
      g.add(yttre);
    }
    g.position.set(d.x, d.typ === "ramp" ? (d.y0 + d.y1) / 2 : d.y, d.z);
    grupp.add(g);
    bit.grupp = g;
    if (d.ror) {
      bit.ox = d.x; bit.oy = d.y; bit.oz = d.z;
      bit.dx = bit.dy = bit.dz = 0;
      rorliga.push(bit);
    }
    bitar.push(bit);
  }

  // Gräs och blommor på de fasta gräsöarna (många kopior av samma lilla form = billigt).
  const tuvor = [], blommor = [];
  for (const b of bitar) {
    if (b.ror || !(b.typ === "platta" || b.typ === "rund")) continue;
    const yta = b.typ === "rund" ? Math.PI * b.r * b.r : b.b * b.d;
    const antal = Math.min(60, Math.round(yta * (kvalitet === "hog" ? 1.1 : 0.5)));
    for (let i = 0; i < antal; i++) {
      let x, z;
      if (b.typ === "rund") { const u = rng() * 6.283, r = Math.sqrt(rng()) * (b.r - 0.15); x = b.x + Math.cos(u) * r; z = b.z + Math.sin(u) * r; }
      else { x = b.x + (rng() - 0.5) * (b.b - 0.3); z = b.z + (rng() - 0.5) * (b.d - 0.3); }
      (rng() < 0.75 ? tuvor : blommor).push([x, b.y, z]);
    }
  }
  const dummy = new THREE.Object3D();
  if (tuvor.length) {
    const tg = new THREE.ConeGeometry(0.06, 0.28, 3);
    const im = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ color: tema.gras2, flatShading: true, roughness: 1 }), tuvor.length * 3);
    let k = 0;
    for (const [x, y, z] of tuvor) {
      for (let j = 0; j < 3; j++) {
        dummy.position.set(x + (rng() - 0.5) * 0.18, y + 0.1, z + (rng() - 0.5) * 0.18);
        dummy.rotation.set((rng() - 0.5) * 0.5, rng() * 6, (rng() - 0.5) * 0.5);
        dummy.scale.setScalar(0.7 + rng() * 0.7);
        dummy.updateMatrix(); im.setMatrixAt(k++, dummy.matrix);
      }
    }
    im.receiveShadow = true; grupp.add(im);
  }
  if (blommor.length) {
    const bg = new THREE.IcosahedronGeometry(0.075, 0);
    const im = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.7 }), blommor.length);
    const c = new THREE.Color();
    blommor.forEach(([x, y, z], i) => {
      dummy.position.set(x, y + 0.09, z); dummy.rotation.set(0, rng() * 6, 0); dummy.scale.setScalar(0.8 + rng() * 0.6);
      dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
      im.setColorAt(i, c.set(tema.blommor[Math.floor(rng() * tema.blommor.length)]));
    });
    im.receiveShadow = true; grupp.add(im);
  }

  // Pynt: träd, lyktor och stenar. De är också hinder som kulan studsar mot.
  const fasta = bitar.filter(b => !b.ror);
  const svavande = [];
  for (const [typ, x, z, a, b2] of bana.pynt || []) {
    let y = markHojd(fasta, x, z);
    if (y === null) {
      // Ingen mark: ställ pyntet på en egen liten ö i höjd med närmaste bit
      let narm = null, bast = 1e9;
      for (const b of fasta) { const d = Math.hypot(b.x - x, b.z - z); if (d < bast) { bast = d; narm = b; } }
      y = (narm ? (narm.typ === "ramp" ? Math.min(narm.y0, narm.y1) : narm.y) : 0) - 0.3 + rng() * 0.6;
      const o = smaO(x, y, z, typ === "trad" ? 1.1 : 0.6);
      o.userData.fas = rng() * 6; o.userData.y = y;
      svavande.push(o); grupp.add(o);
      if (typ === "trad") o.add(trad(0, 0, 0, 1.1));
      else if (typ === "lykta") o.add(lykta(0, 0, 0));
      else o.add(stenblock(0, 0, 0, a || 0.5, b2 || 0.7));
      continue;
    }
    if (typ === "trad") { grupp.add(trad(x, y, z)); bitar.push({ typ: "hinder", x, z, y, r: 0.28, h: 2.5 }); }
    else if (typ === "lykta") { grupp.add(lykta(x, y, z)); bitar.push({ typ: "hinder", x, z, y, r: 0.14, h: 1.4 }); }
    else if (typ === "sten") { const r = a || 0.5, h = b2 || 0.7; grupp.add(stenblock(x, y, z, r, h)); bitar.push({ typ: "hinder", x, z, y, r, h }); }
  }

  // Gränser för banan (för kamera, moln och utsikt)
  const granser = { minX: 1e9, maxX: -1e9, minZ: 1e9, maxZ: -1e9, minY: 1e9, maxY: -1e9 };
  for (const b of bitar) {
    const ex = b.r || b.b / 2 || 0, ez = b.r || b.d / 2 || 0;
    granser.minX = Math.min(granser.minX, b.x - ex + Math.min(0, b.ror?.dx || 0));
    granser.maxX = Math.max(granser.maxX, b.x + ex + Math.max(0, b.ror?.dx || 0));
    granser.minZ = Math.min(granser.minZ, b.z - ez + Math.min(0, b.ror?.dz || 0));
    granser.maxZ = Math.max(granser.maxZ, b.z + ez);
    const y = b.typ === "ramp" ? Math.min(b.y0, b.y1) : b.y;
    granser.minY = Math.min(granser.minY, y); granser.maxY = Math.max(granser.maxY, y);
  }

  // Utsikt: några små öar med träd som svävar runt banan
  for (let i = 0, forsok = 0; i < (kvalitet === "hog" ? 12 : 6) && forsok < 200; forsok++) {
    const x = granser.minX - 14 + rng() * (granser.maxX - granser.minX + 28);
    const z = granser.minZ - 14 + rng() * (granser.maxZ - granser.minZ + 28);
    let fri = true;
    for (const b of bitar) {
      const ex = (b.r || b.b / 2 || 0) + 4 + Math.abs(b.ror?.dx || 0), ez = (b.r || b.d / 2 || 0) + 4 + Math.abs(b.ror?.dz || 0);
      if (Math.abs(x - b.x) < ex && Math.abs(z - b.z) < ez) { fri = false; break; }
    }
    if (!fri) continue;
    const r = 0.8 + rng() * 1.6, y = granser.minY - 6 + rng() * 10;
    const o = smaO(x, y, z, r);
    if (rng() < 0.7) o.add(trad(0, 0, 0, 0.8 + r * 0.3));
    if (r > 1.6 && rng() < 0.6) o.add(trad(r * 0.5, 0, r * 0.3, 0.7));
    o.userData.fas = rng() * 6; o.userData.y = y;
    svavande.push(o); grupp.add(o);
    i++;
  }

  // ---- Kristaller ----
  const kristallGeo = new THREE.OctahedronGeometry(0.24, 0);
  kristallGeo.scale(1, 1.6, 1);
  const kristallMat = new THREE.MeshStandardMaterial({
    color: tema.kristall, emissive: tema.kristall, emissiveIntensity: 1.1 + 0.45 * tema.glod,
    flatShading: true, roughness: 0.25, metalness: 0.1
  });
  const kristaller = (bana.kristaller || []).map(([x, z, yy], i) => {
    const h = markHojd(fasta, x, z);
    const y = (yy !== undefined ? yy : (h === null ? 0 : h)) + 0.65;
    const m = new THREE.Mesh(kristallGeo, kristallMat);
    m.castShadow = true;
    m.position.set(x, y, z);
    grupp.add(m);
    return { mesh: m, x, y, z, tagen: false, fas: i * 0.9 };
  });

  // ---- Målet: en glödande ring och en ljuspelare ----
  const [mx, mz] = bana.mal;
  const my = markHojd(fasta, mx, mz) ?? 0;
  const malGrupp = new THREE.Group();
  const malMat = new THREE.MeshStandardMaterial({ color: tema.mal, emissive: tema.mal, emissiveIntensity: 2.2 * Math.max(1, tema.glod * 0.8), flatShading: true });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.09, 6, 24), malMat);
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.06; malGrupp.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 5, 18), malMat);
  ring2.position.y = 1.4; malGrupp.add(ring2);
  const sockel = mesh(farga(new THREE.CylinderGeometry(1.05, 1.15, 0.08, 12), tema.sten, tema.stenMork, 0.15, rng), false);
  sockel.position.y = 0.02; malGrupp.add(sockel);
  // Ljuspelare med toning uppåt (canvas-textur)
  const c = document.createElement("canvas"); c.width = 4; c.height = 128;
  const gc = c.getContext("2d"), grad = gc.createLinearGradient(0, 128, 0, 0);
  grad.addColorStop(0, "rgba(255,255,255,0.9)"); grad.addColorStop(0.3, "rgba(255,255,255,0.35)"); grad.addColorStop(1, "rgba(255,255,255,0)");
  gc.fillStyle = grad; gc.fillRect(0, 0, 4, 128);
  const pelare = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.8, 7, 20, 1, true),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: tema.mal, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0.55 })
  );
  pelare.position.y = 3.5; malGrupp.add(pelare);
  malGrupp.position.set(mx, my, mz);
  grupp.add(malGrupp);

  const startY = markHojd(fasta, bana.start[0], bana.start[1]) ?? 0;

  function uppdatera(tid, dt) {
    for (const b of rorliga) {
      const t = 0.5 - 0.5 * Math.cos(tid * Math.PI * 2 / b.ror.tid);
      const nx = b.ox + (b.ror.dx || 0) * t, ny = b.oy + (b.ror.dy || 0) * t, nz = b.oz + (b.ror.dz || 0) * t;
      b.dx = nx - b.x; b.dy = ny - b.y; b.dz = nz - b.z;
      b.x = nx; b.y = ny; b.z = nz;
      b.grupp.position.set(nx, ny, nz);
    }
    for (const o of svavande) o.position.y = o.userData.y + Math.sin(tid * 0.6 + o.userData.fas) * 0.25;
    for (const k of kristaller) {
      if (k.tagen) {
        if (k.mesh.visible) {
          k.pop = (k.pop || 0) + dt * 4;
          k.mesh.scale.setScalar(1 + k.pop * 1.5);
          k.mesh.position.y += dt * 3;
          kristallMat.opacity = 1;
          if (k.pop > 1) k.mesh.visible = false;
        }
        continue;
      }
      k.mesh.rotation.y = tid * 1.4 + k.fas;
      k.mesh.position.y = k.y + Math.sin(tid * 2 + k.fas) * 0.12;
    }
    ring.rotation.z = tid * 0.5;
    ring2.rotation.y = tid * 1.2; ring2.position.y = 1.4 + Math.sin(tid * 1.5) * 0.15;
    pelare.material.opacity = 0.45 + Math.sin(tid * 2) * 0.1;
  }

  function stada() {
    grupp.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    });
  }

  return {
    grupp, bitar, kristaller, rorliga, granser, uppdatera, stada,
    start: new THREE.Vector3(bana.start[0], startY, bana.start[1]),
    mal: new THREE.Vector3(mx, my, mz)
  };
}
