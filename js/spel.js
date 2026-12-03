// Kulbanan – huvudfilen: ljus, kamera, spelloop, menyer och sparade framsteg.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { BANOR } from "./banor.js";
import { TEMAN } from "./teman.js";
import { byggBana, slump } from "./varld.js";
import { stegaKula, avstandTillKant, RADIE } from "./fysik.js";
import { skapaHimmel, skapaStjarnor, skapaMoln, driv, Partiklar, Damm } from "./effekter.js";
import { Styrning } from "./styrning.js";
import * as ljud from "./ljud.js";

const $ = id => document.getElementById(id);
function las(namn, std) { try { return JSON.parse(localStorage.getItem(namn)) || std; } catch (e) { return std; } }
function spara(namn, v) { try { localStorage.setItem(namn, JSON.stringify(v)); } catch (e) { /* privat läge */ } }

const PEK = matchMedia("(pointer: coarse)").matches;
const inst = Object.assign({ styrning: PEK ? "luta" : "dra", ljud: true, kvalitet: "hog", lage: "auto" },
  las("kulbanan-installningar", {}));
let framsteg = las("kulbanan-framsteg", {});
ljud.ljudPa(inst.ljud);

// ---------- Renderare, scen och efterbehandling ----------
const duk = $("duk");
const renderare = new THREE.WebGLRenderer({ canvas: duk, antialias: false, powerPreference: "high-performance" });
renderare.shadowMap.enabled = true;
renderare.shadowMap.type = THREE.PCFSoftShadowMap;
renderare.toneMapping = THREE.ACESFilmicToneMapping;

const scen = new THREE.Scene();
const kamera = new THREE.PerspectiveCamera(50, 1, 0.1, 700);
const pmrem = new THREE.PMREMGenerator(renderare);

const hemi = new THREE.HemisphereLight("#ffffff", "#888888", 0.6);
scen.add(hemi);
const sol = new THREE.DirectionalLight("#ffffff", 2.5);
sol.castShadow = true;
sol.shadow.camera.left = sol.shadow.camera.bottom = -13;
sol.shadow.camera.right = sol.shadow.camera.top = 13;
sol.shadow.camera.near = 1; sol.shadow.camera.far = 90;
sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03;
scen.add(sol, sol.target);
const solRikt = new THREE.Vector3(0, 1, 0);

let komp = null, bloom = null;
function byggKomp() {
  if (komp) { komp.renderTarget1.dispose(); komp.renderTarget2.dispose(); }
  const hog = inst.kvalitet === "hog";
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: hog ? 4 : 0 });
  komp = new EffectComposer(renderare, rt);
  komp.addPass(new RenderPass(scen, kamera));
  bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.55, 0.9);
  bloom.enabled = hog;
  komp.addPass(bloom);
  komp.addPass(new OutputPass());
}

function tillampaKvalitet() {
  const hog = inst.kvalitet === "hog";
  const pr = hog ? Math.min(devicePixelRatio, PEK ? 1.75 : 2) : Math.min(devicePixelRatio, 1);
  renderare.setPixelRatio(pr);
  const storlek = hog ? 2048 : 1024;
  if (sol.shadow.mapSize.x !== storlek) {
    sol.shadow.mapSize.set(storlek, storlek);
    if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; }
  }
  byggKomp();
  if (aktuellTema) bloom.strength = aktuellTema.bloom;
  storleksandra();
}

function storleksandra() {
  const b = innerWidth, h = innerHeight;
  renderare.setSize(b, h);
  komp.setPixelRatio(renderare.getPixelRatio());
  komp.setSize(b, h);
  kamera.aspect = b / h;
  kamera.fov = kamera.aspect < 0.8 ? 62 : 50;
  kamera.updateProjectionMatrix();
}
addEventListener("resize", storleksandra);

// ---------- Kulan ----------
function kulTexturer() {
  const bas = document.createElement("canvas"), glod = document.createElement("canvas");
  bas.width = glod.width = 256; bas.height = glod.height = 128;
  const a = bas.getContext("2d"), g = glod.getContext("2d");
  a.fillStyle = "#ffffff"; a.fillRect(0, 0, 256, 128);
  g.fillStyle = "#000000"; g.fillRect(0, 0, 256, 128);
  // Ett band runt kulan och några prickar, så att man ser att den rullar
  a.fillStyle = "#b9c6dd"; a.fillRect(0, 58, 256, 12);
  g.fillStyle = "#ffffff"; g.fillRect(0, 60, 256, 8);
  for (const [x, y] of [[32, 26], [96, 30], [160, 24], [224, 28], [64, 100], [128, 98], [192, 102]]) {
    a.fillStyle = "#c9d3e6"; a.beginPath(); a.arc(x, y, 7, 0, 7); a.fill();
    g.fillStyle = "#9aa"; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
  }
  const tb = new THREE.CanvasTexture(bas); tb.colorSpace = THREE.SRGBColorSpace;
  const tg = new THREE.CanvasTexture(glod); tg.colorSpace = THREE.SRGBColorSpace;
  return [tb, tg];
}
const [kulBas, kulGlod] = kulTexturer();
const kulMat = new THREE.MeshPhysicalMaterial({
  map: kulBas, roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08,
  emissiveMap: kulGlod, emissive: "#ffffff", emissiveIntensity: 0.5
});
const kulGrupp = new THREE.Group();
const kulSkal = new THREE.Group();
const kulMesh = new THREE.Mesh(new THREE.SphereGeometry(RADIE, 40, 24), kulMat);
kulMesh.castShadow = true;
kulSkal.add(kulMesh); kulGrupp.add(kulSkal);
const kulLjus = new THREE.PointLight("#ffffff", 0, 4.5, 1.5);
kulGrupp.add(kulLjus);
scen.add(kulGrupp);

const kula = { p: new THREE.Vector3(), v: new THREE.Vector3(), paMark: false, markBit: null, stot: 0 };
const snurr = new THREE.Vector3();          // kulans rotationshastighet
let squash = 0, squashV = 0, skak = 0;

// ---------- Effekter ----------
const gnistor = new Partiklar(500, 0.22);
const spar = new Partiklar(160, 0.16);
scen.add(gnistor.mesh, spar.mesh);
let damm = null, himmel = null, stjarnor = null, moln = null, miljo = null;
let aktuellTema = null;
const farg = { kristall: new THREE.Color(), partikel: new THREE.Color(), kulaGlod: new THREE.Color(), mal: new THREE.Color() };

function tillampaTema(tema, granser) {
  aktuellTema = tema;
  for (const o of [himmel, stjarnor, moln, damm && damm.mesh]) if (o) { scen.remove(o); o.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); }
  const rng = slump(7);
  himmel = skapaHimmel(tema); scen.add(himmel);
  stjarnor = tema.stjarnor > 0 ? skapaStjarnor(tema.stjarnor, rng) : null;
  if (stjarnor) scen.add(stjarnor);
  moln = skapaMoln(tema, granser, rng); scen.add(moln);
  damm = new Damm(PEK ? 90 : 140, tema.partikel); scen.add(damm.mesh);

  scen.fog = new THREE.Fog(tema.dimma, tema.dimmaNara, tema.dimmaFjarran);
  hemi.color.set(tema.hemiHimmel); hemi.groundColor.set(tema.hemiMark); hemi.intensity = tema.hemiIntensitet;
  sol.color.set(tema.sol); sol.intensity = tema.solIntensitet;
  solRikt.set(...tema.solRiktning).normalize();
  renderare.toneMappingExposure = tema.exponering;
  if (bloom) bloom.strength = tema.bloom;

  // Himlen speglas i kulan och ger mjukt ljus åt allt
  const miljoScen = new THREE.Scene();
  const h2 = skapaHimmel(tema); miljoScen.add(h2);
  if (miljo) miljo.dispose();
  miljo = pmrem.fromScene(miljoScen, 0.02, 0.1, 1000).texture;
  h2.geometry.dispose(); h2.material.dispose();
  scen.environment = miljo;
  scen.environmentIntensity = tema.miljo;

  kulMat.color.set(tema.kula);
  kulMat.emissive.set(tema.kulaGlod);
  kulMat.emissiveIntensity = 0.35 * tema.glod;
  kulLjus.color.set(tema.kulaGlod);
  kulLjus.intensity = tema.glod > 1.2 ? tema.glod * 0.9 : 0;
  farg.kristall.set(tema.kristall); farg.partikel.set(tema.partikel);
  farg.kulaGlod.set(tema.kulaGlod); farg.mal.set(tema.mal);
  document.querySelector('meta[name="theme-color"]').content = tema.himmelTopp;
}

// ---------- Spelets tillstånd ----------
const styrning = new Styrning(duk, $("spak"));
if (inst.styrning === "luta" && !Styrning.behoverFraga()) styrning.slaPaLutning();

let lage = "meny";            // meny, spelar, paus, faller, mal, klar
let banIndex = 0, varld = null;
let tid = 0, banTid = 0, antalKristaller = 0;
let fallTid = 0, malTid = 0, klarVisad = false, sparTimer = 0, malTimer = 0;
const sakerPlats = new THREE.Vector3();
const kamPos = new THREE.Vector3(0, 8, 10), kamBlick = new THREE.Vector3();

function laddaBana(i) {
  if (varld) { scen.remove(varld.grupp); varld.stada(); }
  banIndex = i;
  const bana = BANOR[i];
  const tema = TEMAN[bana.tema];
  varld = byggBana(bana, tema, inst.kvalitet);
  scen.add(varld.grupp);
  tillampaTema(tema, varld.granser);
  placeraVidStart();
}

function placeraVidStart() {
  kula.p.copy(varld.start); kula.p.y += RADIE;
  kula.v.set(0, 0, 0); kula.paMark = true; kula.markBit = null;
  snurr.set(0, 0, 0);
  sakerPlats.copy(kula.p);
}

function startaBana(i) {
  laddaBana(i); // byggs om varje gång, så att kristallerna kommer tillbaka
  banTid = 0; antalKristaller = 0; klarVisad = false;
  lage = "spelar";
  styrning.aktiv = true;
  styrning.nollstall();
  visaPanel(null);
  $("hud").hidden = false;
  $("hudNamn").textContent = `${i + 1}. ${BANOR[i].namn}`;
  $("knappNoll").hidden = !styrning.harLutning;
  uppdateraHud();
  const tips = styrning.harLutning ? "Luta telefonen för att rulla kulan"
    : PEK ? "Dra med fingret för att rulla kulan" : "Rulla med piltangenterna eller WASD";
  visaTips(tips);
}

function uppdateraHud() {
  const k = varld ? varld.kristaller.length : 0;
  $("hudKristaller").textContent = `✦ ${antalKristaller}/${k}`;
  $("hudTid").textContent = tidText(banTid);
}

function tidText(s) {
  const m = Math.floor(s / 60), r = s - m * 60;
  return `${m}:${r < 10 ? "0" : ""}${r.toFixed(1)}`;
}

let tipsTimer = null;
function visaTips(text, ms = 3200) {
  const t = $("tips");
  t.textContent = text; t.classList.add("syns");
  clearTimeout(tipsTimer);
  tipsTimer = setTimeout(() => t.classList.remove("syns"), ms);
}

// ---------- Spelets steg ----------
const ingenStyr = { x: 0, z: 0 };

function fysikSteg(dt, styr) {
  // Följ med en rörlig bit (en gång per bildruta)
  const mb = kula.markBit;
  if (kula.paMark && mb && mb.ror) { kula.p.x += mb.dx; kula.p.y += mb.dy; kula.p.z += mb.dz; }
  const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
  let landning = 0;
  for (let i = 0; i < n; i++) landning = Math.max(landning, stegaKula(kula, varld.bitar, styr, h));
  return landning;
}

function spelSteg(dt) {
  banTid += dt;
  const landning = fysikSteg(dt, styrning);
  const p = kula.p;
  if (landning > 0) landa(landning);
  if (kula.stot > 2) { ljud.stotLjud(kula.stot); squash = Math.max(squash, -0.12); }
  kula.stot = 0;

  // Spara en säker plats att komma tillbaka till om kulan trillar av
  const mb = kula.markBit;
  if (kula.paMark && mb && !mb.ror && mb.typ !== "hinder" && avstandTillKant(mb, p.x, p.z) > 0.8) sakerPlats.copy(p);

  // Kristaller
  for (const k of varld.kristaller) {
    if (k.tagen) continue;
    const kp = k.mesh.position;
    if ((kp.x - p.x) ** 2 + (kp.z - p.z) ** 2 < 0.55 && Math.abs(kp.y - p.y) < 0.8) {
      k.tagen = true;
      ljud.kristallLjud(antalKristaller);
      antalKristaller++;
      gnistor.spruta(k.mesh.position, 30, farg.kristall, { fart: 3.5, upp: 1.2, liv: 0.9, tyngd: 2.5, ljus: 2.2 });
      const h = $("hudKristaller"); h.classList.remove("studs"); void h.offsetWidth; h.classList.add("studs");
    }
  }

  // Mål
  const m = varld.mal;
  if (Math.hypot(p.x - m.x, p.z - m.z) < 0.85 && Math.abs(p.y - RADIE - m.y) < 0.6) borjaMal();

  // Trillade av
  if (p.y < varld.granser.minY - 5) borjaFall();

  // Ljud och spår
  const fart = Math.hypot(kula.v.x, kula.v.z);
  ljud.rullLjud(fart, kula.paMark);
  sparTimer -= dt;
  if (kula.paMark && fart > 2.5 && sparTimer <= 0) {
    sparTimer = 0.025;
    spar.spruta({ x: p.x, y: p.y - RADIE * 0.6, z: p.z }, 1, farg.kulaGlod,
      { fart: 0.3, upp: 0.25, liv: 0.55, tyngd: 0, ljus: 0.35 * Math.max(1, aktuellTema.glod), spridning: 0.3 });
  }
  uppdateraHud();
}

function landa(styrka) {
  squash = Math.min(0.32, styrka * 0.03);
  squashV = 0;
  ljud.landLjud(styrka);
  const p = kula.p;
  gnistor.spruta({ x: p.x, y: p.y - RADIE, z: p.z }, Math.min(18, 4 + Math.round(styrka)), farg.partikel,
    { fart: 1 + styrka * 0.25, upp: 0.4, liv: 0.6, tyngd: 1.5, ljus: 0.8, spridning: 0.4 });
  if (styrka > 8) skak = Math.min(0.25, styrka * 0.015);
}

function borjaFall() {
  lage = "faller"; fallTid = 0;
  ljud.fallLjud(); ljud.pausaLjud();
  $("tona").classList.add("pa");
}

function fallSteg(dt) {
  fallTid += dt;
  fysikSteg(dt, ingenStyr);
  if (fallTid > 0.6) {
    kula.p.copy(sakerPlats); kula.v.set(0, 0, 0); kula.paMark = true; kula.markBit = null;
    snurr.set(0, 0, 0);
    kamPos.set(kula.p.x, kula.p.y + 6, kula.p.z + 7.5);
    $("tona").classList.remove("pa");
    gnistor.spruta(kula.p, 20, farg.kulaGlod, { fart: 2, upp: 1, liv: 0.8, tyngd: 1, ljus: 1.5 });
    ljud.tillbakaLjud();
    lage = "spelar";
  }
}

function borjaMal() {
  lage = "mal"; malTid = 0;
  ljud.malLjud(); ljud.pausaLjud();
  styrning.aktiv = false;
  gnistor.spruta(kula.p, 60, farg.mal, { fart: 5, upp: 2, liv: 1.3, tyngd: 2.5, ljus: 2 });
  // Spara resultatet
  const id = BANOR[banIndex].id;
  const f = framsteg[id] || {};
  const nyttRekord = !f.basta || banTid < f.basta;
  const tidigare = f.basta;
  f.klar = true;
  f.basta = Math.min(f.basta || Infinity, banTid);
  f.kristaller = Math.max(f.kristaller || 0, antalKristaller);
  framsteg[id] = f;
  spara("kulbanan-framsteg", framsteg);
  // Fyll i rutan som visas när banan är klar
  {
    const alla = varld.kristaller.length;
    let html = `<div class="rad"><span>Tid</span><b>${tidText(banTid)}</b></div>`;
    html += `<div class="rad"><span>Kristaller</span><b>✦ ${antalKristaller} av ${alla}</b></div>`;
    html += `<div class="rad"><span>Bästa tid</span><b>${tidText(f.basta)}</b></div>`;
    if (nyttRekord && tidigare) html += `<p class="rekord">Nytt rekord!</p>`;
    if (antalKristaller === alla && alla > 0) html += `<p class="rekord">Alla kristaller!</p>`;
    $("klarInfo").innerHTML = html;
    const sista = banIndex === BANOR.length - 1;
    $("knappNasta").hidden = sista;
    $("klarRubrik").textContent = sista ? "Alla banor klara!" : "Bana klar!";
  }
}

function malSteg(dt) {
  malTid += dt;
  const m = varld.mal;
  const mal = new THREE.Vector3(m.x, m.y + RADIE + Math.min(malTid, 1.6) * 1.1, m.z);
  kula.p.lerp(mal, 1 - Math.exp(-5 * dt));
  kula.v.set(0, 0, 0);
  snurr.set(0, 14, 0);
  if (Math.random() < 0.6) gnistor.spruta(kula.p, 1, farg.mal, { fart: 1.5, upp: 1, liv: 0.9, tyngd: -0.5, ljus: 1.6, spridning: 0.6 });
  if (malTid > 1.7 && !klarVisad) {
    klarVisad = true; lage = "klar";
    $("hud").hidden = true;
    visaPanel("klar");
  }
}

// ---------- Kamera ----------
const tmp = new THREE.Vector3(), q = new THREE.Quaternion(), axel = new THREE.Vector3();

function kameraSteg(dt) {
  if (lage === "meny" && varld) {
    // Sakta runt banan i menyn
    const g = varld.granser;
    const cx = (g.minX + g.maxX) / 2, cz = (g.minZ + g.maxZ) / 2, cy = (g.minY + g.maxY) / 2;
    const r = (Math.max(g.maxX - g.minX, g.maxZ - g.minZ) * 0.55 + 10) * (kamera.aspect < 0.8 ? 1.5 : 1);
    const u = tid * 0.07;
    tmp.set(cx + Math.sin(u) * r, cy + r * 0.55, cz + Math.cos(u) * r);
    kamPos.lerp(tmp, 1 - Math.exp(-1.5 * dt));
    tmp.set(cx, cy, cz);
    kamBlick.lerp(tmp, 1 - Math.exp(-1.5 * dt));
  } else {
    const p = kula.p, v = kula.v;
    const skala = kamera.aspect < 0.8 ? 1.3 : 1;
    const y = lage === "faller" ? Math.max(p.y, sakerPlats.y - 1) : p.y;
    tmp.set(p.x + v.x * 0.2, y + 6.2 * skala, p.z + 7.4 * skala + v.z * 0.15);
    if (lage === "mal" || lage === "klar") tmp.set(p.x + Math.sin(tid * 0.3) * 7.5, p.y + 5, p.z + Math.cos(tid * 0.3) * 7.5);
    kamPos.lerp(tmp, 1 - Math.exp(-3.2 * dt));
    tmp.set(p.x + v.x * 0.3, y, p.z - 1.6 + v.z * 0.3);
    kamBlick.lerp(tmp, 1 - Math.exp(-6 * dt));
  }
  kamera.position.copy(kamPos);
  if (skak > 0.001) {
    kamera.position.x += (Math.random() - 0.5) * skak;
    kamera.position.y += (Math.random() - 0.5) * skak;
    skak *= Math.exp(-9 * dt);
  }
  kamera.lookAt(kamBlick);
  // Solen och skuggan följer kulan
  sol.target.position.copy(kamBlick);
  sol.position.copy(kamBlick).addScaledVector(solRikt, 45);
  if (himmel) himmel.position.copy(kamera.position);
  if (stjarnor) stjarnor.position.copy(kamera.position);
}

// ---------- Huvudloopen ----------
const klocka = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  ram(Math.min(klocka.getDelta(), 1 / 20));
}

function ram(dt) {
  if (lage !== "paus") tid += dt;
  styrning.uppdatera(dt);
  if (varld && lage !== "paus") varld.uppdatera(tid, dt);

  if (lage === "spelar") spelSteg(dt);
  else if (lage === "faller") fallSteg(dt);
  else if (lage === "mal" || lage === "klar") malSteg(dt);

  if (lage !== "paus") {
    // Kulans rullning: rotationsaxeln är vinkelrät mot farten
    if (kula.paMark && lage === "spelar") snurr.set(kula.v.z, 0, -kula.v.x).divideScalar(RADIE);
    else snurr.multiplyScalar(Math.exp(-0.5 * dt));
    const w = snurr.length();
    if (w > 0.0001) { axel.copy(snurr).divideScalar(w); q.setFromAxisAngle(axel, w * dt); kulMesh.quaternion.premultiply(q); }
    // Studs (squash) med en fjäder
    squashV += (-squash * 220 - squashV * 13) * dt;
    squash += squashV * dt;
    kulSkal.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5);
    kulSkal.position.y = -squash * RADIE;
    kulGrupp.position.copy(kula.p);

    // Glödande partiklar som stiger från målet
    malTimer -= dt;
    if (varld && malTimer <= 0) {
      malTimer = 0.09;
      const u = Math.random() * Math.PI * 2, m = varld.mal;
      gnistor.spruta({ x: m.x + Math.cos(u) * 0.75, y: m.y + 0.1, z: m.z + Math.sin(u) * 0.75 }, 1, farg.mal,
        { fart: 0.1, upp: 1.1, liv: 2.2, tyngd: -0.2, ljus: 1.3, spridning: 0.05 });
    }
    gnistor.uppdatera(dt);
    spar.uppdatera(dt);
    if (moln) driv(moln, dt);
    if (damm) damm.uppdatera(dt, tid, kamBlick, aktuellTema ? 0.5 + aktuellTema.glod * 0.35 : 1);
  }
  kameraSteg(dt);
  komp.render();
}

// För felsökning i webbläsarens konsol: kör spelet framåt med fast tidssteg och
// en given styrning, t.ex. kulbanan.simulera(2, 0, -1) = rulla framåt i 2 sekunder.
window.kulbanan = {
  simulera(sek, x = 0, z = 0) {
    styrning.test = { x, z };
    for (let t = 0; t < sek; t += 1 / 60) ram(1 / 60);
    styrning.test = null;
    return this.tillstand();
  },
  tillstand() {
    const r = v => Math.round(v * 100) / 100;
    return { lage, bana: banIndex, p: [r(kula.p.x), r(kula.p.y), r(kula.p.z)], v: [r(kula.v.x), r(kula.v.z)], paMark: kula.paMark, kristaller: antalKristaller, tid: r(banTid) };
  },
  get varld() { return varld; },
  flytta(x, z) { kula.p.set(x, kula.p.y + 0.2, z); kula.v.set(0, 0, 0); }
};

// ---------- Menyer ----------
const paneler = ["meny", "banval", "inst", "paus", "klar"];
function visaPanel(namn) {
  for (const p of paneler) $(p).hidden = p !== namn;
}

function forstaOklarade() {
  for (let i = 0; i < BANOR.length; i++) if (!(framsteg[BANOR[i].id] || {}).klar) return i;
  return 0;
}

function upplast(i) { return i === 0 || !!(framsteg[BANOR[i - 1].id] || {}).klar; }

function ritaBanlista() {
  const lista = $("banlista");
  lista.innerHTML = "";
  BANOR.forEach((b, i) => {
    const f = framsteg[b.id] || {};
    const knapp = document.createElement("button");
    knapp.className = "bankort" + (f.klar ? " klar" : "");
    const oppen = upplast(i);
    knapp.disabled = !oppen;
    knapp.innerHTML = `<span class="nr">${i + 1}</span><span class="namn">${b.namn}</span>` +
      (oppen ? `<span class="info">${f.klar ? `✦ ${f.kristaller || 0}/${b.kristaller.length} · ${tidText(f.basta)}` : "Ny"}</span>`
             : `<span class="info">Låst</span>`);
    knapp.onclick = () => { ljud.klickLjud(); spela(i); };
    lista.appendChild(knapp);
  });
}

async function spela(i) {
  ljud.startaLjud();
  if (inst.styrning === "luta" && PEK && !styrning.lutningPa) {
    const ok = await styrning.slaPaLutning();
    if (!ok) { inst.styrning = "dra"; spara("kulbanan-installningar", inst); ritaInst(); }
  }
  startaBana(i);
}

function tillMenyn() {
  lage = "meny";
  styrning.aktiv = false;
  ljud.pausaLjud();
  $("hud").hidden = true;
  $("tona").classList.remove("pa");
  visaPanel("meny");
  uppdateraMeny();
}

function uppdateraMeny() {
  const i = forstaOklarade();
  const allaKlara = BANOR.every(b => (framsteg[b.id] || {}).klar);
  $("knappSpela").textContent = allaKlara ? "Spela igen" : i === 0 && !(framsteg[BANOR[0].id] || {}).klar ? "Spela" : `Fortsätt – bana ${i + 1}`;
}

function pausa() {
  if (lage !== "spelar") return;
  lage = "paus";
  styrning.aktiv = false;
  ljud.pausaLjud();
  $("knappPausNoll").hidden = !styrning.harLutning;
  visaPanel("paus");
}

function fortsatt() {
  lage = "spelar";
  styrning.aktiv = true;
  styrning.nollstall();
  visaPanel(null);
}

$("knappSpela").onclick = () => { ljud.klickLjud(); spela(forstaOklarade()); };
$("knappBanor").onclick = () => { ljud.startaLjud(); ljud.klickLjud(); ritaBanlista(); visaPanel("banval"); };
$("knappInst").onclick = () => { ljud.startaLjud(); ljud.klickLjud(); ritaInst(); visaPanel("inst"); };
for (const k of document.querySelectorAll("[data-tillbaka]")) k.onclick = () => { ljud.klickLjud(); visaPanel("meny"); uppdateraMeny(); };
$("knappPaus").onclick = () => { ljud.klickLjud(); pausa(); };
$("knappFortsatt").onclick = () => { ljud.klickLjud(); fortsatt(); };
$("knappOmstart").onclick = () => { ljud.klickLjud(); startaBana(banIndex); };
$("knappMeny").onclick = () => { ljud.klickLjud(); tillMenyn(); };
$("knappPausNoll").onclick = () => { styrning.nollstall(); fortsatt(); visaTips("Lutningen är nollställd"); };
$("knappNoll").onclick = () => { styrning.nollstall(); visaTips("Lutningen är nollställd", 1500); };
$("knappNasta").onclick = () => { ljud.klickLjud(); startaBana(Math.min(banIndex + 1, BANOR.length - 1)); };
$("knappIgen").onclick = () => { ljud.klickLjud(); startaBana(banIndex); };
$("knappKlarMeny").onclick = () => { ljud.klickLjud(); tillMenyn(); };

addEventListener("keydown", e => {
  if (e.key === "Escape" || e.key.toLowerCase() === "p") { if (lage === "spelar") pausa(); else if (lage === "paus") fortsatt(); }
  if (e.key === "Enter" && lage === "klar") $("knappNasta").hidden ? startaBana(banIndex) : startaBana(banIndex + 1);
});
document.addEventListener("visibilitychange", () => { if (document.hidden) pausa(); });

// ---------- Inställningar ----------
function ritaInst() {
  $("radStyrning").hidden = !PEK;
  $("styrTips").textContent = PEK
    ? (Styrning.behoverFraga() ? "På iPhone frågar webbläsaren om lov att läsa lutningen." : "Håll telefonen som du vill, lutningen nollställs när banan börjar.")
    : "Piltangenter eller WASD. Du kan också dra med musen. Esc pausar.";
  for (const knapp of document.querySelectorAll("[data-inst]")) {
    const namn = knapp.dataset.inst, varde = knapp.dataset.varde;
    const nu = String(inst[namn]);
    knapp.classList.toggle("vald", nu === varde);
  }
}

for (const knapp of document.querySelectorAll("[data-inst]")) {
  knapp.onclick = async () => {
    const namn = knapp.dataset.inst, varde = knapp.dataset.varde;
    ljud.startaLjud(); ljud.klickLjud();
    if (namn === "styrning") {
      if (varde === "luta") {
        const ok = await styrning.slaPaLutning();
        if (!ok) { visaTips("Lutning är inte tillåten – dra med fingret istället"); return; }
      } else styrning.slaAvLutning();
      inst.styrning = varde;
    } else if (namn === "ljud") {
      inst.ljud = varde === "true"; ljud.ljudPa(inst.ljud);
    } else if (namn === "kvalitet") {
      inst.kvalitet = varde; tillampaKvalitet(); laddaBana(banIndex);
    } else if (namn === "lage") {
      inst.lage = varde; satLage();
    }
    spara("kulbanan-installningar", inst);
    ritaInst();
  };
}

function satLage() {
  let l = inst.lage;
  if (l === "auto") l = matchMedia("(prefers-color-scheme: dark)").matches ? "morkt" : "ljust";
  document.documentElement.dataset.lage = l;
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", satLage);

// ---------- Start ----------
satLage();
tillampaKvalitet();
laddaBana(Math.min(forstaOklarade(), BANOR.length - 1));
kameraSteg(1);
uppdateraMeny();
visaPanel("meny");
loop();

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
