// Xihe-class digital twin
// Three.js scene + real-coordinate star map + approximate planetary ephemeris
// + mission/telemetry simulation.  All dimensions in metres unless noted.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import {
  PLANETS, DESTINATIONS, AU_M, LY_M, C_M_S,
  planetPosition, allPlanetPositions, distanceAU,
  raDecToThree, skyDirection, formatDate, formatDuration,
} from "./ephemeris.js";

// ---------------------------------------------------------------- constants
const SCALE_AU = 30;          // scene units per AU
const SCALE_LY = 45;          // scene units per light-year
const INITIAL_DATE = new Date("2026-12-12T00:00:00Z");
const SHIP = {
  dry: 1.5e8, prop: 1.5e8, thrust: 2.0e5, ve: 1.0e6,
  vmax: 6.93e5, power: 240, heat: 120, crew: 240,
};
const TORCH = {
  dry: 1.5e8, prop: 1.5e8, thrust: 2.0e7, ve: 1.5e7,
  vmax: 0.05 * C_M_S, power: 2400, heat: 1200, crew: 240,
};
const PHASES = ["accelerate", "coast", "decelerate", "arrived"];
const PHASE_LABEL = { accelerate: "加速", coast: "巡航", decelerate: "减速", arrived: "抵达" };

const state = {
  mode: "ship",
  destination: "Mars",
  propulsion: "fusion",
  throttle: 1.0,
  timeWarp: 86400,
  running: false,
  simTime: 0,
  date: new Date(INITIAL_DATE),
  departureDate: new Date(INITIAL_DATE),
  mission: null,
  labels: true,
  cutaway: false,
  explode: 0,
  realScale: true,
  selectedSection: "bridge",
  lastPhase: null,
  lastPlanetUpdate: 0,
};

const els = {};
const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------- renderer
const canvas = $("scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
function viewportSize() {
  const r = $("viewport").getBoundingClientRect();
  return { w: Math.max(1, r.width), h: Math.max(1, r.height) };
}
const vp0 = viewportSize();
renderer.setSize(vp0.w, vp0.h);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x03060c);

const camera = new THREE.PerspectiveCamera(42, vp0.w / vp0.h, 0.5, 200000);
camera.position.set(1750, 520, 1250);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 20, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.rotateSpeed = 0.55;
controls.zoomSpeed = 0.9;
controls.minDistance = 40;
controls.maxDistance = 60000;

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(vp0.w, vp0.h);
labelRenderer.domElement.style.position = "absolute";
labelRenderer.domElement.style.top = "0";
labelRenderer.domElement.style.left = "0";
labelRenderer.domElement.style.pointerEvents = "none";
$("labels").appendChild(labelRenderer.domElement);

// ---------------------------------------------------------------- lights
scene.add(new THREE.AmbientLight(0x516c88, 0.85));
const hemi = new THREE.HemisphereLight(0x8ec9dd, 0x071018, 0.65);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff0d8, 2.0);
key.position.set(2600, 2100, 1900);
scene.add(key);
const rim = new THREE.DirectionalLight(0x4fd1e0, 1.7);
rim.position.set(-2300, 900, -1700);
scene.add(rim);
const fill = new THREE.DirectionalLight(0x2a5c7a, 0.8);
fill.position.set(-900, -1500, 1200);
scene.add(fill);

// ---------------------------------------------------------------- groups
const shipGroup = new THREE.Group();
scene.add(shipGroup);
const mapGroup = new THREE.Group();
mapGroup.visible = false;
scene.add(mapGroup);
const solarGroup = new THREE.Group();
mapGroup.add(solarGroup);
const skyGroup = new THREE.Group();
mapGroup.add(skyGroup);
const localGroup = new THREE.Group();
mapGroup.add(localGroup);
const trajectoryGroup = new THREE.Group();
trajectoryGroup.visible = false;
scene.add(trajectoryGroup);

// ---------------------------------------------------------------- background stars
function makeBackgroundStars() {
  const count = 4200;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const rng = mulberry32(20261212);
  for (let i = 0; i < count; i++) {
    const u = rng() * 2 - 1;
    const th = rng() * Math.PI * 2;
    const r = 7000 + rng() * 9000;
    const s = Math.sqrt(1 - u * u);
    pos[i * 3] = r * s * Math.cos(th);
    pos[i * 3 + 1] = r * u;
    pos[i * 3 + 2] = r * s * Math.sin(th);
    const c = 0.45 + rng() * 0.55;
    col[i * 3] = c * (0.8 + rng() * 0.2);
    col[i * 3 + 1] = c * (0.85 + rng() * 0.15);
    col[i * 3 + 2] = c;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({
    size: 2.6, vertexColors: true, transparent: true, opacity: 0.9,
    depthWrite: false, sizeAttenuation: true,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  scene.add(p);

  // A faint galactic band.
  const n2 = 1400;
  const p2 = new Float32Array(n2 * 3);
  const c2 = new Float32Array(n2 * 3);
  for (let i = 0; i < n2; i++) {
    const theta = rng() * Math.PI * 2;
    const r = 8000 + rng() * 6000;
    const lat = (rng() - 0.5) * 0.28;
    p2[i * 3] = r * Math.cos(theta) * Math.cos(lat);
    p2[i * 3 + 1] = r * Math.sin(lat);
    p2[i * 3 + 2] = r * Math.sin(theta) * Math.cos(lat);
    const c = 0.18 + rng() * 0.25;
    c2[i * 3] = c * 0.8; c2[i * 3 + 1] = c * 0.9; c2[i * 3 + 2] = c;
  }
  const g2 = new THREE.BufferGeometry();
  g2.setAttribute("position", new THREE.BufferAttribute(p2, 3));
  g2.setAttribute("color", new THREE.BufferAttribute(c2, 3));
  scene.add(new THREE.Points(g2, new THREE.PointsMaterial({
    size: 2.2, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false,
  })));
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
makeBackgroundStars();

// ---------------------------------------------------------------- helpers
function makeLabel(text, className, position, parent, onClick) {
  const el = document.createElement("div");
  el.className = `label ${className}`;
  el.innerHTML = `<span class="lbl-dot"></span><span>${text}</span>`;
  if (onClick) {
    el.addEventListener("click", (e) => { e.stopPropagation(); onClick(); });
  }
  const obj = new CSS2DObject(el);
  obj.position.copy(position);
  obj.center.set(0.5, 0.5);
  parent.add(obj);
  return { obj, el };
}

function glowTexture(inner = "rgba(255,240,210,1)", outer = "rgba(255,180,80,0)") {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.2, "rgba(255,210,140,0.8)");
  g.addColorStop(0.5, "rgba(255,150,70,0.22)");
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const WARM_GLOW = glowTexture();
const CYAN_GLOW = glowTexture("rgba(210,255,255,1)", "rgba(40,160,190,0)");

function disposeGroup(g) {
  while (g.children.length) {
    const c = g.children.pop();
    if (c.geometry) c.geometry.dispose();
    if (c.material) {
      if (Array.isArray(c.material)) c.material.forEach((m) => m.dispose());
      else c.material.dispose();
    }
  }
}

// ---------------------------------------------------------------- ship
let ship = null;
let shipMeshes = [];
let sectionLabels = [];
let sectionsData = null;
let selectedEmissive = [];

const SECTION_SPECS = {
  bridge: [["质量", "2,400 t"], ["局部屏蔽", "5 t/m²"], ["编制", "指挥 / 导航"]],
  reactor: [["热功率", "240 GW"], ["比功率", "10 kW/kg"], ["燃料", "D-He3 / D-D"]],
  radiator: [["面积", "1.13 km²"], ["温度", "1200 K"], ["废热", "120 GW"]],
  engine: [["推力", "200 kN"], ["排气速度", "1,000 km/s"], ["加速度", "0.07 mg"]],
  habitat: [["乘员", "240 人"], ["增压容积", "800,000 m³"], ["续航", "10 年"]],
  dock: [["机库", "2 × 30 m 级"], ["用途", "在轨维修 / 对接"], ["机械臂", "2 套"]],
  sensor: [["指向", "0.001°"], ["阵列", "星敏 / 相控阵"], ["边界", "无进攻性武器"]],
  armor: [["质量", "24,000 t"], ["结构", "Whipple + 局部屏蔽"], ["面密度", "104 kg/m²"]],
  tank: [["推进剂", "150,000 t"], ["工质", "液氢 / 氘"], ["管理", "零蒸发"]],
  bow: [["导航", "星敏 / 光学"], ["接口", "对接 / 牵引"], ["装甲", "倾斜首部"]],
};

function buildShip(gltf) {
  ship = gltf.scene;
  shipGroup.add(ship);
  ship.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    const name = o.name || "misc";
    o.userData.prefix = name.split("__")[0] || "misc";
    o.userData.basePosition = o.position.clone();
    o.material = o.material.clone();
    if (o.material.transparent === undefined) o.material.transparent = false;
    o.userData.baseEmissive = o.material.emissive ? o.material.emissive.clone() : new THREE.Color(0x000000);
    o.userData.baseEmissiveIntensity = o.material.emissiveIntensity ?? 0;
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(o.geometry, 38),
      new THREE.LineBasicMaterial({ color: 0x2b8ba3, transparent: true, opacity: 0.22, depthWrite: false })
    );
    edges.userData.isEdge = true;
    o.add(edges);
    shipMeshes.push(o);
  });

  // section labels
  if (sectionsData) {
    const offsets = {
      engine: [-90, 110, 0], reactor: [-10, 70, 0], bridge: [0, 26, 0],
      armor: [0, -30, 70], dock: [0, 0, 90], sensor: [0, 45, 0],
      habitat: [0, 34, 0], radiator: [0, 26, 26], tank: [0, 50, 0], bow: [0, 20, 0],
    };
    for (const s of sectionsData.sections) {
      const o = offsets[s.id] || [0, 20, 0];
      const p = new THREE.Vector3(s.position[0] + o[0], s.position[1] + o[1], s.position[2] + o[2]);
      const lab = makeLabel(s.name, s.id === "radiator" ? "gold" : "", p, shipGroup, () => selectSection(s.id));
      lab.obj.userData.sectionId = s.id;
      lab.obj.userData.basePosition = p.clone();
      sectionLabels.push(lab);
    }
  }

  // holographic base ring
  const ringGeo = new THREE.RingGeometry(760, 764, 128);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x2c8aa2, transparent: true, opacity: 0.20, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -150;
  shipGroup.add(ring);

  selectSection("bridge");
  setCutaway(state.cutaway);
  window.shipReady = true;
}

function setCutaway(on) {
  state.cutaway = on;
  for (const m of shipMeshes) {
    const p = m.userData.prefix;
    if (p === "hull" || p === "armor") m.visible = !on;
    else m.visible = true;
  }
  // show tanks / habitat in cutaway
  if (on) {
    for (const m of shipMeshes) {
      if (["tank", "habitat", "engine", "reactor"].includes(m.userData.prefix)) m.visible = true;
    }
  }
}

function explodeOffset(prefix, base) {
  const zSign = Math.sign(base.z) || 1;
  switch (prefix) {
    case "bridge": return new THREE.Vector3(0, 170, 0);
    case "superstructure": return new THREE.Vector3(0, 90, 0);
    case "radiator": return new THREE.Vector3(0, 70, zSign * 180);
    case "engine": return new THREE.Vector3(-220, 0, 0);
    case "habitat": return new THREE.Vector3(0, 220, 0);
    case "dock": return new THREE.Vector3(0, 0, zSign * 120);
    case "armor": return new THREE.Vector3(0, 0, zSign * 90);
    case "sensor": return new THREE.Vector3(0, 110, 0);
    case "tank": return new THREE.Vector3(-90, 0, 0);
    default: return new THREE.Vector3(0, 0, 0);
  }
}

function applyExplode(v) {
  state.explode = v;
  for (const m of shipMeshes) {
    const base = m.userData.basePosition;
    m.position.copy(base).add(explodeOffset(m.userData.prefix, base).multiplyScalar(v));
  }
  for (const lab of sectionLabels) {
    const base = lab.obj.userData.basePosition;
    const prefix = sectionsData.sections.find((s) => s.id === lab.obj.userData.sectionId)?.id;
    lab.obj.position.copy(base).add(explodeOffset(prefix, base).multiplyScalar(v));
  }
}

function selectSection(id) {
  state.selectedSection = id;
  const s = sectionsData.sections.find((x) => x.id === id);
  if (!s) return;
  $("section-name").textContent = s.name;
  $("section-desc").textContent = s.description;
  const specs = SECTION_SPECS[id] || [];
  $("section-specs").innerHTML = specs.map(([k, v]) => `<span class="spec-pill">${k} <strong>${v}</strong></span>`).join("");
  for (const lab of sectionLabels) lab.el.classList.toggle("active", lab.obj.userData.sectionId === id);

  // restore previous highlight
  for (const m of selectedEmissive) {
    if (m.material && m.material.emissive) {
      m.material.emissive.copy(m.userData.baseEmissive);
      m.material.emissiveIntensity = m.userData.baseEmissiveIntensity;
    }
  }
  selectedEmissive = [];
  const targets = shipMeshes.filter((m) => m.userData.prefix === id || (id === "reactor" && m.userData.prefix === "engine"));
  for (const m of targets) {
    if (!m.material.emissive) continue;
    m.material.emissive.setHex(0x0b5f70);
    m.material.emissiveIntensity = 0.45;
    selectedEmissive.push(m);
  }
}

// ---------------------------------------------------------------- stars
let starData = null;
let localStars = {};
let localStarLabels = [];
let mapStarLabels = [];
let planetMeshes = {};
let planetLabels = [];
let trappistMarker = null;
let trappistLabel = null;

const STAR_LABEL_NAMES = new Set([
  "南门二 A α Cen A", "比邻星 Proxima", "天狼星 Sirius", "巴纳德星 Barnard's Star",
  "沃夫 359 Wolf 359",
]);

function buildStars(data) {
  starData = data;
  const stars = data.stars;
  const groups = { bright: [], medium: [], faint: [] };
  for (const s of stars) {
    const d = skyDirection(s.ra, s.dec, 2200);
    const v = new THREE.Vector3(d.x, d.y, d.z);
    if (s.mag < 1.5) groups.bright.push([v, s]);
    else if (s.mag < 3.0) groups.medium.push([v, s]);
    else groups.faint.push([v, s]);
    if (s.dist <= 20) {
      const p = raDecToThree(s.ra, s.dec, s.dist, SCALE_LY);
      localStars[s.name] = { ...s, pos: new THREE.Vector3(p.x, p.y, p.z) };
    }
  }
  const sizes = { bright: 6.5, medium: 4.2, faint: 2.4 };
  for (const [key, list] of Object.entries(groups)) {
    const pos = new Float32Array(list.length * 3);
    const col = new Float32Array(list.length * 3);
    list.forEach(([v, s], i) => {
      pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
      const c = new THREE.Color(s.color);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    skyGroup.add(new THREE.Points(g, new THREE.PointsMaterial({
      size: sizes[key], vertexColors: true, transparent: true, opacity: 0.95,
      depthWrite: false, sizeAttenuation: true,
    })));
  }

  // constellation lines
  for (const c of data.constellations || []) {
    const pts = [];
    for (const name of c.line) {
      const s = stars.find((x) => x.name === name);
      if (!s) continue;
      const d = skyDirection(s.ra, s.dec, 2200);
      pts.push(new THREE.Vector3(d.x, d.y, d.z));
    }
    if (pts.length > 1) {
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      skyGroup.add(new THREE.Line(g, new THREE.LineBasicMaterial({
        color: 0x2b7c96, transparent: true, opacity: 0.28, depthWrite: false,
      })));
    }
  }

  // nearby stars in 3D
  for (const [name, s] of Object.entries(localStars)) {
    const isAlpha = name.includes("α Cen");
    const mat = new THREE.SpriteMaterial({
      map: isAlpha ? WARM_GLOW : null,
      color: isAlpha ? 0xffffff : new THREE.Color(s.color),
      transparent: true, opacity: 0.95, depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.copy(s.pos);
    sp.scale.setScalar(isAlpha ? 24 : 14);
    localGroup.add(sp);
    if (isAlpha) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(16, 19, 40),
        new THREE.MeshBasicMaterial({ color: 0xc9a15a, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
      );
      ring.position.copy(s.pos);
      ring.lookAt(0, 0, 0);
      localGroup.add(ring);
    }
    if (STAR_LABEL_NAMES.has(name)) {
      const offs = {
        "南门二 A α Cen A": [-72, 34, 0],
        "比邻星 Proxima": [58, -50, 0],
        "天狼星 Sirius": [52, 26, 0],
        "巴纳德星 Barnard's Star": [-62, -42, 0],
        "沃夫 359 Wolf 359": [62, -30, 0],
      };
      const o = offs[name] || [0, 12, 0];
      const p = s.pos.clone().add(new THREE.Vector3(o[0], o[1], o[2]));
      const leader = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([s.pos, p]),
        new THREE.LineBasicMaterial({ color: 0x2b7c96, transparent: true, opacity: 0.38, depthWrite: false })
      );
      localGroup.add(leader);
      const lab = makeLabel(`${name.replace(" α Cen A", "")} · ${s.dist.toFixed(2)} ly`, "star", p, localGroup);
      localStarLabels.push(lab);
    }
  }

  // TRAPPIST-1 marker (not in the bright-star catalogue)
  const tr = raDecToThree(346.62, -5.04, 40.7, SCALE_LY);
  trappistMarker = new THREE.Sprite(new THREE.SpriteMaterial({ map: CYAN_GLOW, color: 0x4fd1e0, transparent: true }));
  trappistMarker.position.set(tr.x, tr.y, tr.z);
  trappistMarker.scale.setScalar(22);
  localGroup.add(trappistMarker);
  const trLabel = makeLabel("TRAPPIST-1 · 40.7 ly（示意）", "star dest", new THREE.Vector3(tr.x, tr.y + 18, tr.z), localGroup);
  trLabel.obj.userData.isTrappist = true;
  trappistLabel = trLabel;
  localStarLabels.push(trLabel);

  // Sun
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(12, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0xffd27a })
  );
  localGroup.add(sun);
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: WARM_GLOW, color: 0xffd27a, transparent: true }));
  sunGlow.scale.setScalar(55);
  localGroup.add(sunGlow);

  // radial distance grid (2/5/10/20 ly) for the local bubble view
  for (const ly of [2, 5, 10, 20]) {
    const pts = [];
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * ly * SCALE_LY, 0, Math.sin(a) * ly * SCALE_LY));
    }
    localGroup.add(new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x1b4965, transparent: true, opacity: 0.22, depthWrite: false })
    ));
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = 21 * SCALE_LY;
    const g = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r),
    ]);
    localGroup.add(new THREE.Line(g, new THREE.LineBasicMaterial({
      color: 0x1b4965, transparent: true, opacity: 0.10, depthWrite: false,
    })));
  }
}

// ---------------------------------------------------------------- solar system
function buildSolarSystem() {
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(16, 32, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd27a })
  );
  solarGroup.add(sun);
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: WARM_GLOW, color: 0xffb45a, transparent: true }));
  sunGlow.scale.setScalar(58);
  solarGroup.add(sunGlow);

  for (const [name, p] of Object.entries(PLANETS)) {
    const r = Math.max(2.2, Math.log10(p.radius) * 1.55);
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(r, 24, 16),
      new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.7, metalness: 0.15 })
    );
    mesh.userData.planet = name;
    solarGroup.add(mesh);
    planetMeshes[name] = mesh;

    const pts = [];
    const n = 160;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * p.orbit * SCALE_AU, 0, Math.sin(a) * p.orbit * SCALE_AU));
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    solarGroup.add(new THREE.Line(g, new THREE.LineBasicMaterial({
      color: 0x1a4a5c, transparent: true, opacity: 0.45, depthWrite: false,
    })));

    const lab = makeLabel(p.name, "planet", new THREE.Vector3(0, 20, 0), solarGroup);
    lab.obj.userData.planet = name;
    planetLabels.push(lab);
  }
  updateSolarSystem(state.date);
}

function updateSolarSystem(date) {
  const pos = allPlanetPositions(date, SCALE_AU);
  for (const [name, p] of Object.entries(pos)) {
    const mesh = planetMeshes[name];
    if (mesh) mesh.position.set(p.x, p.y, p.z);
    const lab = planetLabels.find((l) => l.obj.userData.planet === name);
    if (lab) lab.obj.position.set(p.x, p.y + 12, p.z);
  }
}

// ---------------------------------------------------------------- missions
function missionConfig() {
  return state.propulsion === "torch" ? TORCH : SHIP;
}

function buildMission() {
  clearTimeout(toastTimer);
  $("toast").classList.remove("show");
  const departure = new Date(state.date);
  const dest = DESTINATIONS[state.destination];
  let start = new THREE.Vector3(0, 0, 0);
  let end = new THREE.Vector3(1, 0, 0);
  let distanceM = 0;
  let distanceText = "";
  let kind = dest.kind;

  if (dest.kind === "planet") {
    const earth = planetPosition("Earth", departure, SCALE_AU);
    const target = planetPosition(dest.body, departure, SCALE_AU);
    start.set(earth.x, earth.y, earth.z);
    end.set(target.x, target.y, target.z);
    const au = distanceAU(earth, target);
    distanceM = au * AU_M;
    distanceText = `${au.toFixed(2)} AU`;
  } else {
    start.set(0, 0, 0);
    if (state.destination === "AlphaCentauri") {
      const s = localStars["南门二 A α Cen A"];
      end.copy(s ? s.pos : new THREE.Vector3(131, 0, 0));
      end.multiplyScalar(state.realScale ? 1 : 0.35);
      distanceM = 4.37 * LY_M;
      distanceText = "4.37 ly";
    } else {
      end.set(1221 * Math.cos(-5.04 * Math.PI / 180) * Math.cos(346.62 * Math.PI / 180),
        1221 * Math.sin(-5.04 * Math.PI / 180),
        1221 * Math.cos(-5.04 * Math.PI / 180) * Math.sin(346.62 * Math.PI / 180));
      end.multiplyScalar(state.realScale ? 1 : 0.35);
      distanceM = 40.7 * LY_M;
      distanceText = "40.7 ly（示意）";
    }
  }

  const cfg = missionConfig();
  const a = (cfg.thrust / (cfg.dry + cfg.prop)) * state.throttle;
  const d = distanceM;
  let tAcc = Math.sqrt(d / a);
  let vPeak = a * tAcc;
  let tCoast = 0;
  let dAcc = 0.5 * a * tAcc * tAcc;
  if (vPeak > cfg.vmax) {
    tAcc = cfg.vmax / a;
    dAcc = 0.5 * a * tAcc * tAcc;
    if (2 * dAcc < d) {
      tCoast = (d - 2 * dAcc) / cfg.vmax;
      vPeak = cfg.vmax;
    } else {
      tAcc = Math.sqrt(d / a);
      dAcc = d / 2;
      vPeak = a * tAcc;
      tCoast = 0;
    }
  } else {
    vPeak = a * tAcc;
    dAcc = d / 2;
    tCoast = 0;
  }
  const tTotal = 2 * tAcc + tCoast;
  const mdot = cfg.thrust / cfg.ve;
  const propUsed = mdot * 2 * tAcc * state.throttle;
  const feasible = state.propulsion === "torch" || propUsed <= cfg.prop;
  const m0 = cfg.dry + cfg.prop;

  const mission = {
    dest, departure, distanceM, distanceText, kind,
    start: start.clone(), end: end.clone(), a, vmax: cfg.vmax, vPeak,
    tAcc, tCoast, tTotal, dAcc, propUsed, feasible, m0, mdot, cfg,
    tBurnMax: cfg.prop / mdot,
    routeLength: start.distanceTo(end),
    phaseAt(t) {
      if (t >= this.tTotal) return "arrived";
      if (t < this.tAcc) return "accelerate";
      if (this.tCoast > 0 && t < this.tAcc + this.tCoast) return "coast";
      return "decelerate";
    },
    distanceAt(t) {
      const tt = Math.max(0, Math.min(t, this.tTotal));
      if (tt <= this.tAcc) return 0.5 * this.a * tt * tt;
      if (this.tCoast > 0 && tt <= this.tAcc + this.tCoast) {
        return this.dAcc + this.vPeak * (tt - this.tAcc);
      }
      const td = this.tTotal - tt;
      return Math.max(0, this.distanceM - 0.5 * this.a * td * td);
    },
    velocityAt(t) {
      const tt = Math.max(0, Math.min(t, this.tTotal));
      if (tt <= this.tAcc) return this.a * tt;
      if (this.tCoast > 0 && tt <= this.tAcc + this.tCoast) return this.vPeak;
      return Math.max(0, this.a * (this.tTotal - tt));
    },
    positionAt(t) {
      const f = Math.max(0, Math.min(1, this.distanceAt(t) / this.distanceM));
      return this.start.clone().lerp(this.end, f);
    },
  };

  state.mission = mission;
  state.simTime = 0;
  state.date = new Date(departure);
  state.lastPhase = null;
  state.lastPlanetUpdate = 0;
  buildTrajectory(mission);
  updateSolarSystem(state.date);
  updateMapVisibility();
  updateHUD();
  updateDestinationHint();
  if (state.mode === "map") setCamera("map");
  addLog(`任务初始化：${dest.label} · ${distanceText}`, "init");
  if (!feasible) {
    addLog("警告：参考设计推进剂不足以完成该任务", "warn");
    showToast("推进剂不足：请切换“概念火炬”或增加在轨加注");
  }
}

function buildTrajectory(m) {
  disposeGroup(trajectoryGroup);
  trajectoryGroup.visible = state.mode === "map";

  const mid = m.start.clone().lerp(m.end, 0.5);
  const lift = Math.max(12, m.routeLength * 0.08);
  mid.y += lift;
  const curve = new THREE.QuadraticBezierCurve3(m.start, mid, m.end);
  const pts = curve.getPoints(120);
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 100, 0.85, 6, false),
    new THREE.MeshBasicMaterial({ color: 0x4fd1e0, transparent: true, opacity: 0.42, depthWrite: false })
  );
  trajectoryGroup.add(tube);
  const g = new THREE.BufferGeometry().setFromPoints(pts);
  const line = new THREE.Line(g, new THREE.LineDashedMaterial({
    color: 0x7ce7f2, dashSize: 7, gapSize: 5, transparent: true, opacity: 0.95,
  }));
  line.computeLineDistances();
  trajectoryGroup.add(line);

  const startRing = new THREE.Mesh(
    new THREE.RingGeometry(10, 13, 32),
    new THREE.MeshBasicMaterial({ color: 0x66d1a0, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
  );
  startRing.position.copy(m.start);
  trajectoryGroup.add(startRing);

  const destRing = new THREE.Mesh(
    new THREE.RingGeometry(15, 19, 32),
    new THREE.MeshBasicMaterial({ color: 0xc9a15a, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
  );
  destRing.position.copy(m.end);
  trajectoryGroup.add(destRing);

  const shipMarker = new THREE.Mesh(
    new THREE.OctahedronGeometry(11, 0),
    new THREE.MeshBasicMaterial({ color: 0xffd27a })
  );
  shipMarker.position.copy(m.start);
  trajectoryGroup.add(shipMarker);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: WARM_GLOW, color: 0xffd27a, transparent: true }));
  glow.scale.setScalar(46);
  shipMarker.add(glow);

  const shipLab = makeLabel("羲和级", "dest", m.start.clone().add(new THREE.Vector3(0, 34, 0)), trajectoryGroup);
  shipLab.obj.visible = false;
  m.marker = shipMarker;
  m.markerLabel = shipLab;
  m.destMarker = destRing;
}

function updateMission(dt) {
  const m = state.mission;
  if (!m) return;
  if (state.running) {
    state.simTime = Math.min(m.tTotal, state.simTime + dt * state.timeWarp);
    state.date = new Date(m.departure.getTime() + state.simTime * 1000);
    if (Math.abs(state.simTime - state.lastPlanetUpdate) > 86400) {
      updateSolarSystem(state.date);
      state.lastPlanetUpdate = state.simTime;
    }
    const phase = m.phaseAt(state.simTime);
    if (phase !== state.lastPhase) {
      if (state.lastPhase) addLog(`${PHASE_LABEL[phase]}段开始 · ${formatDate(state.date)}`, "phase");
      state.lastPhase = phase;
      if (phase === "arrived") {
        state.running = false;
        $("play-btn").textContent = "任务完成";
        addLog(`抵达 ${m.dest.label} · 任务时间 ${formatDuration(m.tTotal)}`, "ok");
        showToast(`抵达 ${m.dest.label}：${formatDuration(m.tTotal)}`);
      }
    }
    if (m.marker) {
      const p = m.positionAt(state.simTime);
      m.marker.position.copy(p);
      if (m.markerLabel) {
        m.markerLabel.obj.position.copy(p).add(new THREE.Vector3(0, 34, 0));
        m.markerLabel.obj.visible = state.simTime > 1;
      }
    }
  }
  updateHUD();
}

function resetMission() {
  state.running = false;
  state.date = new Date(INITIAL_DATE);
  state.departureDate = new Date(INITIAL_DATE);
  $("play-btn").textContent = "启动任务";
  buildMission();
  setPhaseUI("accelerate");
  addLog("任务重置", "init");
}

function skipToArrival() {
  if (!state.mission) buildMission();
  state.simTime = state.mission.tTotal;
  state.date = new Date(state.mission.departure.getTime() + state.simTime * 1000);
  state.running = false;
  updateSolarSystem(state.date);
  const p = state.mission.positionAt(state.simTime);
  if (state.mission.marker) state.mission.marker.position.copy(p);
  updateHUD();
  addLog("已跳转到抵达时刻", "ok");
}

// ---------------------------------------------------------------- HUD
function setText(id, v) {
  const el = document.getElementById(id);
  if (el) el.textContent = v;
}

function updateHUD() {
  const m = state.mission;
  if (!m) return;
  const t = state.simTime;
  const s = m.distanceAt(t);
  const v = m.velocityAt(t);
  const progress = Math.max(0, Math.min(1, s / m.distanceM));
  const phase = m.phaseAt(t);
  const remaining = Math.max(0, m.distanceM - s);
  const burnTime = Math.min(t, m.tAcc) + Math.max(0, t - (m.tTotal - m.tAcc));
  const propFrac = state.propulsion === "torch" ? Math.max(0, 1 - progress * 0.6) : Math.max(0, 1 - (m.mdot * burnTime * state.throttle) / m.cfg.prop);
  const heatLoad = m.cfg.heat * state.throttle;
  const heatFrac = Math.min(1, heatLoad / 140);
  const radSv = 0.5 * (t / (365.25 * 86400));
  const lifeFrac = Math.max(0, 1 - (t / (365.25 * 86400)) / 10);

  setText("tel-velocity", (v / 1000).toFixed(2));
  setText("tel-accel", ((m.a / 9.80665) * 1000).toFixed(3));
  setText("tel-dv", (v / 1000).toFixed(1));
  setText("tel-prop", (propFrac * 100).toFixed(1));
  setText("tel-power", (m.cfg.power * state.throttle).toFixed(0));
  setText("tel-heat", heatLoad.toFixed(0));
  setText("tel-mission", (t / 86400).toFixed(1));
  setText("tel-remaining", m.kind === "planet" ? (remaining / AU_M).toFixed(2) : (remaining / LY_M).toFixed(2));
  document.querySelector("#tel-remaining + em").textContent = m.kind === "planet" ? "AU" : "ly";

  setText("bar-prop-v", `${(propFrac * 100).toFixed(0)}%`);
  setText("bar-heat-v", `${(heatFrac * 100).toFixed(0)}%`);
  setText("bar-rad-v", `${radSv.toFixed(1)} Sv`);
  setText("bar-life-v", `${(lifeFrac * 100).toFixed(0)}%`);
  setBar("bar-prop", propFrac * 100, propFrac < 0.15);
  setBar("bar-heat", heatFrac * 100, heatFrac > 0.9);
  setBar("bar-rad", Math.min(100, (radSv / 5) * 100), radSv > 3.5);
  setBar("bar-life", lifeFrac * 100, lifeFrac < 0.2);

  setText("mission-clock", `T+ ${formatClock(t)}`);
  setText("timeline-date", formatDate(state.date));
  setText("eta-value", formatDate(new Date(m.departure.getTime() + m.tTotal * 1000)));
  setText("progress-value", `${(progress * 100).toFixed(1)}%`);
  $("timeline-progress").style.width = `${progress * 100}%`;
  $("timeline-marker").style.left = `${progress * 100}%`;
  $("phase-progress").style.transform = `scaleX(${progress})`;
  setPhaseUI(phase);

  const status = !m.feasible ? "critical" : (heatLoad > 130 ? "warning" : "nominal");
  setStatus(status, m);
  updateMapHUD(m, remaining);

  // map marker label distance
  if (m.markerLabel) {
    m.markerLabel.el.querySelector("span:last-child").textContent = `羲和级 · ${formatDuration(t)}`;
  }
}

function setBar(id, pct, bad) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  el.classList.toggle("critical", !!bad);
}

function setPhaseUI(phase) {
  const order = ["accelerate", "coast", "decelerate", "arrived"];
  const idx = order.indexOf(phase);
  document.querySelectorAll(".phase").forEach((el) => {
    const p = el.dataset.phase;
    el.classList.toggle("active", p === phase);
    el.classList.toggle("done", order.indexOf(p) < idx);
  });
}

function setStatus(level, m) {
  const dot = $("status-dot");
  const title = $("status-title");
  const sub = $("status-sub");
  const pill = $("sim-status");
  dot.className = `status-dot ${level}`;
  title.className = `status-title ${level}`;
  pill.className = `pill ${level}`;
  if (level === "critical") {
    title.textContent = "CRITICAL / 推进剂不足";
    sub.textContent = "参考设计无法完成该任务；请切换概念火炬或加注";
    pill.innerHTML = "<i></i> SIM CRITICAL";
  } else if (level === "warning") {
    title.textContent = "WARNING / 热负荷偏高";
    sub.textContent = "散热器接近包线，建议降低节流";
    pill.innerHTML = "<i></i> SIM WARNING";
  } else {
    const phase = m.phaseAt(state.simTime);
    title.textContent = phase === "arrived" ? "ARRIVED / 已抵达" : "NOMINAL / 正常";
    sub.textContent = phase === "arrived" ? "任务完成，系统进入安全模式" : "全系统在包线内";
    pill.innerHTML = "<i></i> SIM ONLINE";
  }
}

function updateMapHUD(m, remaining) {
  if (state.mode !== "map") return;
  setText("map-target", m.dest.label);
  setText("map-distance", m.kind === "planet" ? `${(remaining / AU_M).toFixed(2)} AU` : `${(remaining / LY_M).toFixed(2)} ly`);
  setText("map-lighttime", formatDuration(remaining / C_M_S));
}

function formatClock(sec) {
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return `${String(d).padStart(3, "0")}:${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function updateDestinationHint() {
  const d = DESTINATIONS[state.destination];
  let hint = "";
  const modeLabel = state.propulsion === "torch" ? "概念火炬" : "参考设计";
  if (d.kind === "planet") {
    const p = PLANETS[d.body];
    hint = `${p.name} · 当前窗口距离见星图；${modeLabel}约 ${Math.round(state.mission ? state.mission.tTotal / 86400 : 0)} 天`;
  } else {
    hint = `${d.label} · ${d.distance_ly} ly · ${modeLabel}约 ${state.mission ? Math.round(state.mission.tTotal / (365.25 * 86400)) : "—"} 年`;
  }
  $("destination-hint").textContent = hint;
  const ph = state.propulsion === "fusion"
    ? "参考设计：6 × 磁喷嘴，200 kN，Isp ≈ 1.0×10^5 s"
    : "概念火炬：仅用于可视化，非参考设计";
  $("propulsion-hint").textContent = ph;
}

function addLog(text, type = "") {
  const log = $("event-log");
  const item = document.createElement("div");
  item.className = `log-item ${type}`;
  item.innerHTML = `<time>${formatDate(state.date)}</time><strong>${text}</strong>`;
  log.prepend(item);
  while (log.children.length > 8) log.removeChild(log.lastChild);
  setText("log-count", String(log.children.length).padStart(2, "0"));
}

let toastTimer = null;
function showToast(text) {
  const el = $("toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3600);
}

// ---------------------------------------------------------------- modes/camera
function updateMapVisibility() {
  const isMap = state.mode === "map";
  mapGroup.visible = isMap;
  trajectoryGroup.visible = isMap;
  shipGroup.visible = !isMap;
  const starDest = state.mission && state.mission.kind === "star";
  solarGroup.visible = isMap && !starDest;
  localGroup.visible = isMap && !!starDest;
  skyGroup.visible = isMap;
  $("map-hud").classList.toggle("hidden", !isMap);
  $("status-overlay").classList.toggle("hidden", state.mode !== "status");
  if (state.mode === "status") {
    // keep ship visible in status mode
    shipGroup.visible = true;
    mapGroup.visible = false;
    trajectoryGroup.visible = false;
  }
  // labels
  for (const l of sectionLabels) l.obj.visible = state.labels && state.mode === "ship";
  const visiblePlanets = state.mission && state.mission.kind === "planet" ? [state.mission.dest.body] : [];
  for (const l of planetLabels) {
    l.obj.visible = state.labels && state.mode === "map" && solarGroup.visible && visiblePlanets.includes(l.obj.userData.planet);
  }
  for (const l of localStarLabels) l.obj.visible = state.labels && state.mode === "map" && localGroup.visible;
  if (trappistMarker) trappistMarker.visible = state.destination === "TRAPPIST1";
  if (trappistLabel) trappistLabel.obj.visible = state.destination === "TRAPPIST1" && state.labels && state.mode === "map";
}

function setMode(mode) {
  state.mode = mode;
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.mode === mode));
  $("viewport-title").textContent = mode === "ship" ? "SHIP INSPECTION / 舰体剖视" : mode === "map" ? "MISSION MAP / 任务星图" : "SYSTEM STATUS / 系统状态";
  $("viewport-sub").textContent = mode === "map"
    ? "恒星坐标 J2000 · 行星近似星历 · 星图径向压缩"
    : mode === "status"
      ? "8 个一级分系统 · 240 人 · 10 年任务"
      : "1 unit = 1 m · 舰长 1,600 m · 干质量 150,000 t";
  updateMapVisibility();
  if (mode === "map") {
    setCamera("map");
    updateSolarSystem(state.date);
  } else {
    setCamera("hero");
  }
  if (mode === "status") {
    addLog("进入系统状态总览", "init");
  }
}

function setCamera(preset) {
  if (state.mode === "map") {
    const m = state.mission;
    if (m && m.kind === "star" && state.destination === "TRAPPIST1") {
      camera.position.set(0, 1200, 3000);
      controls.target.set(0, 0, 0);
    } else if (m && m.kind === "star") {
      camera.position.set(0, 560, 1150);
      controls.target.set(0, 0, 0);
    } else {
      const d = m ? Math.max(380, Math.min(4000, m.end.length() * 4.0)) : 1200;
      const mid = m ? m.start.clone().lerp(m.end, 0.5) : new THREE.Vector3(0, 0, 0);
      camera.position.set(mid.x, mid.y + d * 0.55, mid.z + d);
      controls.target.copy(mid);
    }
    controls.minDistance = 80; controls.maxDistance = 60000;
  } else {
    const p = {
      hero: [[1580, 430, 1120], [40, 10, 0]],
      bow: [[1450, 230, 480], [160, 10, 0]],
      bridge: [[-300, 390, 460], [-500, 150, 0]],
      radiator: [[-180, 420, 820], [-300, 60, 320]],
      engine: [[-1320, 300, 680], [-800, 0, 0]],
      top: [[0, 2350, 1], [0, 0, 0]],
    }[preset] || [[1750, 520, 1250], [0, 20, 0]];
    camera.position.set(...p[0]);
    controls.target.set(...p[1]);
    controls.minDistance = 30; controls.maxDistance = 9000;
  }
  controls.update();
}

// ---------------------------------------------------------------- UI
function bindUI() {
  document.querySelectorAll(".tab").forEach((t) => {
    t.addEventListener("click", () => setMode(t.dataset.mode));
  });
  $("destination").addEventListener("change", (e) => {
    state.destination = e.target.value;
    state.date = new Date(INITIAL_DATE);
    state.running = false;
    $("play-btn").textContent = "启动任务";
    buildMission();
    if (state.mode === "map") setCamera("map");
  });
  $("propulsion").addEventListener("change", (e) => {
    state.propulsion = e.target.value;
    state.running = false;
    $("play-btn").textContent = "启动任务";
    buildMission();
  });
  $("throttle").addEventListener("input", (e) => {
    state.throttle = Number(e.target.value) / 100;
    $("throttle-value").textContent = `${e.target.value}%`;
  });
  $("throttle").addEventListener("change", () => {
    state.running = false;
    $("play-btn").textContent = "启动任务";
    buildMission();
  });
  document.querySelectorAll("#time-warp button").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("#time-warp button").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      state.timeWarp = Number(b.dataset.warp);
      showToast(`时间压缩：${b.textContent}`);
    });
  });
  $("play-btn").addEventListener("click", () => {
    if (!state.mission) buildMission();
    if (state.mission.phaseAt(state.simTime) === "arrived") {
      resetMission();
      return;
    }
    state.running = !state.running;
    $("play-btn").textContent = state.running ? "暂停任务" : "继续任务";
    if (state.running) addLog("主推进点火 / 任务开始", "ok");
  });
  $("reset-btn").addEventListener("click", resetMission);
  $("skip-btn").addEventListener("click", skipToArrival);
  document.querySelectorAll("#camera-buttons .chip").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("#camera-buttons .chip").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      if (state.mode === "map") setMode("ship");
      setCamera(b.dataset.cam);
    });
  });
  $("toggle-labels").addEventListener("click", (e) => {
    state.labels = !state.labels;
    e.currentTarget.classList.toggle("active", state.labels);
    updateMapVisibility();
  });
  $("toggle-cutaway").addEventListener("click", (e) => {
    setCutaway(!state.cutaway);
    e.currentTarget.classList.toggle("active", state.cutaway);
    showToast(state.cutaway ? "剖视：隐藏外壳，显示内部舱段" : "剖视：恢复外壳");
  });
  $("toggle-scale").addEventListener("click", (e) => {
    state.realScale = !state.realScale;
    e.currentTarget.classList.toggle("active", state.realScale);
    localGroup.scale.setScalar(state.realScale ? 1 : 0.35);
    $("viewport-sub").textContent = state.realScale
      ? "近邻星 3D · 1 ly = 30 场景单位"
      : "星图压缩 · 径向 ×0.35 · 角度真实";
    showToast(state.realScale ? "真实距离：1 ly = 30 单位" : "压缩视图：径向 ×0.35");
  });
  $("explode").addEventListener("input", (e) => {
    const v = Number(e.target.value) / 100;
    $("explode-value").textContent = `${e.target.value}%`;
    applyExplode(v);
  });
  $("data-btn").addEventListener("click", () => $("modal").classList.remove("hidden"));
  $("modal-close").addEventListener("click", () => $("modal").classList.add("hidden"));
  $("modal").addEventListener("click", (e) => { if (e.target.id === "modal") $("modal").classList.add("hidden"); });
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space") { e.preventDefault(); $("play-btn").click(); }
    if (e.key === "r" || e.key === "R") resetMission();
    if (e.key === "l" || e.key === "L") $("toggle-labels").click();
  });
  window.addEventListener("resize", onResize);
}

function onResize() {
  const vp = viewportSize();
  camera.aspect = vp.w / vp.h;
  camera.updateProjectionMatrix();
  renderer.setSize(vp.w, vp.h);
  labelRenderer.setSize(vp.w, vp.h);
}

// ---------------------------------------------------------------- init/load
function updateLoader(p) {
  $("loader-bar").style.width = `${Math.max(8, Math.min(100, p * 100))}%`;
}

async function init() {
  // DOM refs for frequently-updated items
  els.viewport = $("viewport");

  bindUI();
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_url, loaded, total) => updateLoader(loaded / total * 0.65);

  const [stars, sections] = await Promise.all([
    fetch("./data/stars.json").then((r) => r.json()),
    fetch("./data/ship_sections.json").then((r) => r.json()),
    new Promise((res) => setTimeout(res, 120)),
  ]);
  sectionsData = sections;
  updateLoader(0.7);

  buildStars(stars);
  localGroup.scale.setScalar(0.35);
  buildSolarSystem();
  updateLoader(0.8);

  const loader = new GLTFLoader(manager);
  loader.load("./assets/models/xihe_ship.glb", (gltf) => {
    buildShip(gltf);
    updateLoader(1.0);
    setTimeout(() => {
      $("loading").classList.add("hide");
      window.appReady = true;
    }, 350);
  }, undefined, (err) => {
    console.error("GLB load failed", err);
    $("loader-sub").textContent = "舰体模型加载失败；请检查 assets/models/xihe_ship.glb";
  });

  buildMission();
  setMode("ship");
  updateLoader(0.9);

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.1, clock.getDelta());
    updateMission(dt);
    controls.update();
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
    updateUTC();
  }
  animate();
}

function updateUTC() {
  const now = new Date();
  const h = String(now.getUTCHours()).padStart(2, "0");
  const m = String(now.getUTCMinutes()).padStart(2, "0");
  const s = String(now.getUTCSeconds()).padStart(2, "0");
  $("utc-clock").textContent = `${h}:${m}:${s} UTC`;
}

window.app = {
  state, camera, controls, setMode, setCamera, buildMission, resetMission, skipToArrival,
  selectSection, setCutaway, applyExplode,
};

init().catch((e) => {
  console.error(e);
  $("loader-sub").textContent = `初始化失败：${e.message}`;
});











