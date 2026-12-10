// PokeRift HD-2D renderer: a 2.5D Three.js scene that stands alongside the 2D canvas and takes over the view when
// ?hd2d=1 is in the URL (or localStorage['pokerift-hd2d'] === '1'). This phase renders real map geometry (trees from
// the map's wall mask, towers, bases, river water, tall grass) and syncs billboard sprites for every live unit, so you
// can see the match happening in 3D. Still loads Three.js from the CDN as an ES module; still keeps the full 2D
// pipeline available (hidden by the body.hd2d CSS). URL helpers for PMDCollab walk sheets, PokeAPI item icons and
// Showdown trainer portraits are kept for Phase 3+ integration.
import * as THREE from 'three';

const HD2D = { THREE: THREE, version: '0.187.0' };

// ----- enable flag -----
function readEnabled() {
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('hd2d')) { const v = q.get('hd2d'); try { localStorage.setItem('pokerift-hd2d', v === '0' ? '0' : '1'); } catch (e) { } return v !== '0'; }
    return localStorage.getItem('pokerift-hd2d') === '1';
  } catch (e) { return false; }
}
HD2D.enabled = readEnabled();
if (HD2D.enabled) document.body.classList.add('hd2d');

// ----- canvas key-out helper -----
// Read pixel (0, 0). If it is fully opaque, strip every pixel of that exact RGB to alpha 0; otherwise return the image
// untouched. Tainted sources (CORS-blocked getImageData) come back as plain canvas copies so callers never have to branch.
function keyoutCanvas(src) {
  const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  g.drawImage(src, 0, 0);
  let data;
  try { data = g.getImageData(0, 0, w, h); } catch (e) { return c; }
  const p = data.data, kr = p[0], kg = p[1], kb = p[2], ka = p[3];
  if (ka < 255) return c;
  for (let i = 0; i < p.length; i += 4) if (p[i + 3] === 255 && p[i] === kr && p[i + 1] === kg && p[i + 2] === kb) p[i + 3] = 0;
  g.putImageData(data, 0, 0);
  return c;
}
HD2D.keyoutCanvas = keyoutCanvas;

function loadImage(url, cors) {
  return new Promise(function (resolve, reject) {
    const im = new Image();
    if (cors) im.crossOrigin = 'anonymous';
    im.onload = function () { resolve(im); };
    im.onerror = function () { reject(new Error('could not load ' + url)); };
    im.src = url;
  });
}

// Load an image URL, run key-out, return a Promise for a THREE.CanvasTexture set up for crisp pixel art with alphaTest.
function loadPixelTexture(url, opts) {
  return loadImage(url, true).then(function (im) {
    const c = (opts && opts.keyout !== false) ? keyoutCanvas(im) : im;
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  });
}
HD2D.loadPixelTexture = loadPixelTexture;

// ----- Phase 2-5 URL helpers -----
function pad4(n) { return ('0000' + (n | 0)).slice(-4); }
function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9-]/g, ''); }
HD2D.showdownPortraitURL = function (name) { return 'https://play.pokemonshowdown.com/sprites/trainers/' + slug(String(name).replace(/\s+/g, '')) + '.png'; };
HD2D.pmdSheetURL = function (dex) { return 'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/sprite/' + pad4(dex) + '/Walk-Anim.png'; };
HD2D.pmdAnimDataURL = function (dex) { return 'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/sprite/' + pad4(dex) + '/AnimData.xml'; };
HD2D.itemIconURL = function (s) { return 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/' + slug(s) + '.png'; };

HD2D.showdownTrainerSprite = function (name, worldHeight) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffffff, transparent: true, alphaTest: 0.5, depthWrite: false }));
  loadPixelTexture(HD2D.showdownPortraitURL(name)).then(function (tex) {
    sp.material.map = tex;
    const w = tex.image.width, h = tex.image.height, ar = w / h, hh = worldHeight || 56;
    sp.scale.set(hh * ar, hh, 1);
    sp.material.needsUpdate = true;
  }, function () { });
  return sp;
};

// ----- deterministic pixel textures -----
function mulberry32(seed) {
  let s = seed >>> 0;
  return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function pixelTexture(size, paint, repeat) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  paint(g, size);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.repeat.set(repeat, repeat);
  return t;
}
HD2D.pixelTexture = pixelTexture;

function paintGrass(g, n) {
  const r = mulberry32(1);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = r();
    g.fillStyle = 'hsl(' + (96 + v * 14) + ',' + (52 + v * 12) + '%,' + (28 + v * 10) + '%)';
    g.fillRect(x, y, 1, 1);
  }
  g.fillStyle = 'rgba(16,36,16,0.35)'; for (let k = 0; k < 6; k++) g.fillRect((r() * n) | 0, (r() * n) | 0, 2, 1);
  g.fillStyle = 'rgba(190,230,150,0.4)'; for (let k = 0; k < 3; k++) g.fillRect((r() * n) | 0, (r() * n) | 0, 1, 1);
}
function paintDirt(g, n) {
  const r = mulberry32(7);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = r();
    g.fillStyle = 'hsl(' + (28 + v * 10) + ',' + (40 + v * 18) + '%,' + (36 + v * 14) + '%)';
    g.fillRect(x, y, 1, 1);
  }
  g.fillStyle = 'rgba(0,0,0,0.28)'; for (let k = 0; k < 10; k++) g.fillRect((r() * n) | 0, (r() * n) | 0, 1, 1);
  g.fillStyle = 'rgba(255,255,255,0.22)'; for (let k = 0; k < 6; k++) g.fillRect((r() * n) | 0, (r() * n) | 0, 1, 1);
}
function paintSand(g, n) {
  const r = mulberry32(31);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = r();
    g.fillStyle = 'hsl(' + (44 + v * 8) + ',' + (55 + v * 15) + '%,' + (62 + v * 14) + '%)';
    g.fillRect(x, y, 1, 1);
  }
  g.fillStyle = 'rgba(255,255,255,0.3)'; for (let k = 0; k < 4; k++) g.fillRect((r() * n) | 0, (r() * n) | 0, 1, 1);
}
function paintTallGrass(g, n) {
  const r = mulberry32(13); g.clearRect(0, 0, n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x / (n - 1) * 2 - 1, dy = y / (n - 1) * 2 - 1;
    if (Math.hypot(dx, dy) > 0.95) continue;
    const v = r();
    g.fillStyle = v > 0.55 ? '#3f8e40' : v > 0.25 ? '#2c6a30' : '#1e4a24';
    g.fillRect(x, y, 1, 1);
  }
  g.fillStyle = '#7fcf5a';
  for (let k = 0; k < n; k += 2) { const h = 1 + ((r() * 3) | 0), y = n - 2 - ((r() * 4) | 0); g.fillRect(k, y, 1, h); }
}
function paintTree(g, n) {
  g.clearRect(0, 0, n, n);
  const r = mulberry32(21);
  const trunkW = Math.max(3, (n / 8) | 0), trunkH = (n * 0.3) | 0;
  g.fillStyle = '#6b3b1b'; g.fillRect((n - trunkW) >> 1, n - trunkH, trunkW, trunkH);
  g.fillStyle = '#4e2a12'; g.fillRect((n - trunkW) >> 1, n - trunkH, 1, trunkH);
  const cx = n / 2, cy = n * 0.44, rad = n * 0.44;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x - cx, dy = (y - cy) * 1.05, d = Math.hypot(dx, dy);
    if (d > rad) continue;
    const t = d / rad, v = r();
    g.fillStyle = v < 0.08 ? '#1e4a24' : t < 0.55 ? '#3f8e40' : t < 0.85 ? '#2d6a2d' : '#1f4a22';
    g.fillRect(x, y, 1, 1);
  }
  g.fillStyle = '#86e068';
  for (let k = 0; k < 10; k++) { const a = r() * Math.PI * 2, rr = r() * rad * 0.7; g.fillRect((cx + Math.cos(a) * rr) | 0, (cy + Math.sin(a) * rr) | 0, 1, 1); }
}
function paintTowerTex(roofHex) {
  return pixelTexture(32, function (g, n) {
    g.fillStyle = '#9aa0ae'; g.fillRect(0, 0, n, n);
    // brick courses
    for (let y = 0; y < n; y++) {
      const dark = y % 4 === 3; g.fillStyle = dark ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.05)'; g.fillRect(0, y, n, 1);
    }
    // vertical mortar offset per row
    for (let y = 0; y < n; y += 4) for (let x = (y / 4 % 2 === 0 ? 4 : 0); x < n; x += 8) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x, y, 1, 4); }
    // top band of team colour
    g.fillStyle = roofHex; g.fillRect(0, 0, n, Math.max(2, (n * 0.12) | 0));
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, (n * 0.12) | 0, n, 1);
  }, 1);
}
function paintCore(team) {
  return pixelTexture(32, function (g, n) {
    const center = team === 0 ? '#5aa8ff' : '#ff6a6a';
    const inner = team === 0 ? '#c8e8ff' : '#ffcfcf';
    g.fillStyle = '#2a3250'; g.fillRect(0, 0, n, n);
    // concentric diamond
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const d = Math.abs(x - n / 2) + Math.abs(y - n / 2);
      if (d < n * 0.22) g.fillStyle = inner;
      else if (d < n * 0.38) g.fillStyle = center;
      else continue;
      g.fillRect(x, y, 1, 1);
    }
  }, 1);
}
function paintBuilding(roofHex) {
  return pixelTexture(32, function (g, n) {
    const rh = (n * 0.42) | 0;
    g.fillStyle = '#efdcae'; g.fillRect(0, rh, n, n - rh);
    g.fillStyle = roofHex; g.fillRect(0, 0, n, rh);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, rh - 1, n, 1);
    g.fillStyle = 'rgba(0,0,0,0.1)'; for (let y = rh + 3; y < n; y += 4) g.fillRect(0, y, n, 1);
    g.fillStyle = '#6b3b1b'; g.fillRect((n * 0.44) | 0, (n * 0.72) | 0, (n * 0.12) | 0, (n * 0.28) | 0);
    g.fillStyle = '#5ab8ff'; g.fillRect((n * 0.14) | 0, (n * 0.55) | 0, (n * 0.14) | 0, (n * 0.14) | 0);
    g.fillRect((n * 0.72) | 0, (n * 0.55) | 0, (n * 0.14) | 0, (n * 0.14) | 0);
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect((n * 0.14) | 0, (n * 0.55) | 0, (n * 0.07) | 0, 1); g.fillRect((n * 0.72) | 0, (n * 0.55) | 0, (n * 0.07) | 0, 1);
  }, 1);
}
// contact shadow texture: a radial falloff disc, white on alpha
function paintShadow(size) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
  return t;
}

// water surface: two layered animated textures for a classic HD-2D rippling look
function paintWater(g, n, seed, bright) {
  const r = mulberry32(seed);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = r();
    const l = bright ? 52 + v * 18 : 38 + v * 14;
    g.fillStyle = 'hsl(' + (200 + v * 14) + ',' + (60 + v * 10) + '%,' + l + '%)';
    g.fillRect(x, y, 1, 1);
  }
  // scattered highlight dashes
  g.fillStyle = bright ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.35)';
  for (let k = 0; k < n / 2; k++) { const x = (r() * n) | 0, y = (r() * n) | 0, w = 1 + ((r() * 2) | 0); g.fillRect(x, y, w, 1); }
}

// ----- scene state -----
let renderer = null, scene = null, camera = null, canvas = null;
let sun = null, hemi = null;
let groundMesh = null, pathMesh = null, waterA = null, waterB = null, skyDome = null;
let currentMap = null, mapObj = null;
let teamBaseGroup = null, structGroup = null, treeGroup = null, grassGroup = null, decorGroup = null, unitsGroup = null, projGroup = null;
const unitObjs = new Map();
const unitPortraits = new Map();
const projObjs = new Map();
const projLast = new Map();
const hpCanvases = new WeakMap();
const particles = [];
let particlesGroup = null, driftGroup = null;
const driftParts = [];
let composer = null, bloomPass = null;
let _baseFov = 42;
let shadowTex = null;
let treeTexCache = null, grassTexCache = null, groundTexCache = null, dirtTexCache = null, sandTexCache = null;

// Type palette (matches js/fx.js TCOL for drops that read a type id from the sim).
const TYPE_HEX = [0x9a9c7a, 0xc8442c, 0x8a9af0, 0xa044a8, 0xd8b050, 0xb09a40, 0x98b020, 0x6a58a0, 0xa8a8c0, 0xf07828, 0x4a8cf0, 0x58b848, 0xe8b818, 0xf05088, 0x70c8d8, 0x6840e8, 0x5a4a40, 0xe888b0];
function typeColor(ty) { if (ty === undefined || ty === null || ty < 0) return 0xd0d8ff; return TYPE_HEX[ty % TYPE_HEX.length]; }

// Structure meshes keyed by their (x, y) rounded, so we can tint them as the sim damages them.
const structByXY = new Map();
function structKey(x, y) { return (x | 0) + ':' + (y | 0); }
// Tall-grass meshes, so a per-frame sway can nudge their rotations.
const swayMeshes = [];
// Player marker group (selection ring + attack-range disc), re-parented beneath the player's unit sprite each frame.
let playerMark = null, playerRing = null, playerRange = null;
// Current weather (one of '', rain, sun, sand, fog, payday). Lives across scene rebuilds.
let currentWeather = '';
// Match intro cinematic timer: a smooth pan from map centre, high + wide, down to the follow target.
let introT = 0;
const INTRO_DUR = 2.4;
// Weather-particle state, created on demand.
let rainSys = null, rainGeom = null, rainPos = null;
let sandSys = null, sandGeom = null, sandPos = null;
// Per-unit last position + last HP, for dash trails and hit flashes.
const unitPrev = new Map();

function ensureRenderer() {
  if (renderer) return;
  canvas = document.getElementById('hd2d-cv');
  if (!canvas) { canvas = document.createElement('canvas'); canvas.id = 'hd2d-cv'; (document.getElementById('battle') || document.body).appendChild(canvas); }
  renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  // PCFSoftShadowMap was removed in r187; fall back to PCFShadowMap if not available
  renderer.shadowMap.type = THREE.PCFSoftShadowMap || THREE.PCFShadowMap;
  if ('SRGBColorSpace' in THREE) renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.setClearColor(0x6fa4c8, 1);
  shadowTex = paintShadow(64);
}

function disposeNode(o) {
  if (!o) return;
  o.traverse && o.traverse(function (c) {
    if (c.geometry && c.geometry.dispose) c.geometry.dispose();
    if (c.material) (Array.isArray(c.material) ? c.material : [c.material]).forEach(function (m) { if (m.map && m.map.dispose) m.map.dispose(); if (m.dispose) m.dispose(); });
  });
}
function clearScene() {
  if (!scene) return;
  while (scene.children.length) { const o = scene.children[0]; scene.remove(o); disposeNode(o); }
  teamBaseGroup = structGroup = treeGroup = grassGroup = decorGroup = unitsGroup = projGroup = skyDome = null;
  groundMesh = pathMesh = waterA = waterB = sun = hemi = null;
  particlesGroup = driftGroup = null;
  particleSys = particleGeom = particleMat = particlePositions = particleColors = particleSizes = null;
  particles.length = 0; driftParts.length = 0;
  playerMark = playerRing = playerRange = null;
  structByXY.clear(); swayMeshes.length = 0;
  rainSys = rainGeom = rainPos = null;
  sandSys = sandGeom = sandPos = null;
  unitObjs.clear(); projObjs.clear(); projLast.clear(); unitPrev.clear();
  // keep composer across rebuilds but swap its RenderPass to the new scene/camera
  if (composer) { composer = null; bloomPass = null; }
}

// Sample whether (x, y) is inside a thicket. Falls back to a procedural mask if the game's map has no wall grid.
function thicketAt(MAP, x, y) {
  if (MAP && MAP.walls) {
    if (typeof window !== 'undefined' && typeof window.blockedAt === 'function') return window.blockedAt(MAP, x, y);
    const W = MAP.walls, cx = Math.floor(x / W.C), cy = Math.floor(y / W.C);
    if (cx < 0 || cy < 0 || cx >= W.cols || cy >= W.rows) return true;
    return !!W.g[cy * W.cols + cx];
  }
  return false;
}
function inRiver(MAP, x, y) {
  if (!MAP) return false;
  if (typeof window !== 'undefined' && typeof window.waterAt === 'function') return window.waterAt(MAP, x, y);
  if (MAP.river) {
    const d = Math.abs(x - y) * Math.SQRT1_2;
    return d < MAP.riverW / 2 - 6;
  }
  return Math.abs(x - MAP.RX) < (MAP.deep ? MAP.deep.w : 60) && (!MAP.deep || y > MAP.deep.s || y < MAP.deep.n);
}

// ----- scene builders -----
function buildTerrain(MAP) {
  // ground plane extends well beyond the map so the camera never catches the horizon seam
  const over = 3; // extend 1.5x the map on each side
  const W = MAP.W * over, H = MAP.H * over;
  groundTexCache = pixelTexture(16, paintGrass); groundTexCache.repeat.set(W / 48, H / 48);
  groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H, 1, 1), new THREE.MeshLambertMaterial({ map: groundTexCache }));
  groundMesh.rotation.x = -Math.PI / 2; groundMesh.position.set(MAP.W / 2, 0, MAP.H / 2); groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // paths along each lane: a thin dirt strip under the lane centre
  dirtTexCache = pixelTexture(16, paintDirt); dirtTexCache.repeat.set(MAP.W / 48, 1);
  const pathMat = new THREE.MeshLambertMaterial({ map: dirtTexCache, transparent: true, alphaTest: 0.1 });
  const laneW = Math.max(40, (MAP.laneW || MAP.LH || 60) * 1.1);
  (MAP.lanes || []).forEach(function (L) {
    for (let i = 0; i < L.pts.length - 1; i++) {
      const a = L.pts[i], b = L.pts[i + 1];
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      const seg = new THREE.Mesh(new THREE.PlaneGeometry(len, laneW), pathMat);
      seg.rotation.x = -Math.PI / 2;
      seg.rotation.z = -Math.atan2(dz, dx);
      seg.position.set(mx, 0.08, mz);
      seg.receiveShadow = true;
      scene.add(seg);
    }
  });
  pathMesh = pathMat; // kept for disposal via scene walk
}

function buildWater(MAP) {
  // Two textures, offset against each other and drifted over time to suggest flow. Only on Rift; Skirmish has a thin
  // straight band down the middle that we draw the same way.
  const texA = pixelTexture(16, function (g, n) { paintWater(g, n, 55, false); }); texA.repeat.set(5, 5);
  const texB = pixelTexture(16, function (g, n) { paintWater(g, n, 77, true); }); texB.repeat.set(7, 7);
  const matA = new THREE.MeshLambertMaterial({ map: texA, transparent: true, opacity: 0.95 });
  const matB = new THREE.MeshLambertMaterial({ map: texB, transparent: true, opacity: 0.55, depthWrite: false });
  if (MAP.river) {
    // diagonal river from top-left to bottom-right
    const len = Math.hypot(MAP.W, MAP.H) + 400;
    const w = MAP.riverW;
    waterA = new THREE.Mesh(new THREE.PlaneGeometry(len, w), matA);
    waterA.rotation.x = -Math.PI / 2;
    waterA.rotation.z = -Math.atan2(MAP.H, MAP.W);
    waterA.position.set(MAP.W / 2, 0.12, MAP.H / 2);
    waterA.receiveShadow = true;
    scene.add(waterA);
    waterB = new THREE.Mesh(new THREE.PlaneGeometry(len, w * 0.9), matB);
    waterB.rotation.x = -Math.PI / 2;
    waterB.rotation.z = waterA.rotation.z;
    waterB.position.set(MAP.W / 2, 0.14, MAP.H / 2);
    scene.add(waterB);
  } else if (MAP.deep) {
    // skirmish straight river
    const w = MAP.deep.w * 2;
    const h = MAP.H;
    waterA = new THREE.Mesh(new THREE.PlaneGeometry(w, h), matA);
    waterA.rotation.x = -Math.PI / 2;
    waterA.position.set(MAP.RX, 0.12, MAP.H / 2);
    waterA.receiveShadow = true;
    scene.add(waterA);
    waterB = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, h), matB);
    waterB.rotation.x = -Math.PI / 2;
    waterB.position.set(MAP.RX, 0.14, MAP.H / 2);
    scene.add(waterB);
  }
}

function buildTrees(MAP) {
  treeGroup = new THREE.Group(); scene.add(treeGroup);
  treeTexCache = pixelTexture(32, paintTree);
  // three material variants with gentle tints so the forest doesn't read as a flat clone army
  const tints = [0xffffff, 0xd8ebc8, 0xc0d8b0];
  const treeMats = tints.map(function (tc) { return new THREE.MeshLambertMaterial({ map: treeTexCache, color: tc, transparent: false, alphaTest: 0.5, side: THREE.DoubleSide }); });
  const step = Math.max(48, Math.min(MAP.W, MAP.H) / 48);
  const rnd = mulberry32(MAP.id === 'rift' ? 7 : 3);
  const count = { v: 0 };
  // Jitter + sample thicket mask so trees cluster where the map forests are
  for (let y = step * 0.5; y < MAP.H; y += step) {
    for (let x = step * 0.5; x < MAP.W; x += step) {
      const jx = x + (rnd() - 0.5) * step * 0.5, jz = y + (rnd() - 0.5) * step * 0.5;
      if (!thicketAt(MAP, jx, jz)) continue;
      if (rnd() < 0.12) continue; // a few gaps so you can see between trunks
      const s = 55 + rnd() * 70; // more variety in trunk size
      const mat = treeMats[(rnd() * treeMats.length) | 0];
      const g1 = new THREE.PlaneGeometry(s, s), g2 = new THREE.PlaneGeometry(s, s);
      const m1 = new THREE.Mesh(g1, mat), m2 = new THREE.Mesh(g2, mat);
      m2.rotation.y = Math.PI / 2;
      m1.castShadow = m2.castShadow = true;
      const g = new THREE.Group(); g.add(m1); g.add(m2);
      g.position.set(jx, s / 2, jz);
      g.rotation.y = rnd() * Math.PI;
      treeGroup.add(g);
      // contact shadow blob under each tree
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(s * 1.1, s * 0.6), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(jx, 0.2, jz + s * 0.1);
      treeGroup.add(sh);
      count.v++;
      if (count.v > 700) return; // safety cap for very dense maps
    }
  }
}

function buildTallGrass(MAP) {
  grassGroup = new THREE.Group(); scene.add(grassGroup); swayMeshes.length = 0;
  if (!MAP.brush || !MAP.brush.length) return;
  grassTexCache = pixelTexture(16, paintTallGrass);
  const mat = new THREE.MeshLambertMaterial({ map: grassTexCache, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, depthWrite: false });
  MAP.brush.forEach(function (b) {
    const rx = b.rx * 2, ry = b.ry * 2;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(rx, ry), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(b.x, 0.25, b.y);
    m.receiveShadow = true;
    grassGroup.add(m);
    swayMeshes.push({ mesh: m, phase: Math.random() * Math.PI * 2, baseY: 0.25 });
  });
}

const baseShafts = [];
const baseOrbs = [];
function buildBases(MAP) {
  teamBaseGroup = new THREE.Group(); scene.add(teamBaseGroup); baseShafts.length = 0; baseOrbs.length = 0;
  sandTexCache = pixelTexture(16, paintSand); sandTexCache.repeat.set(4, 4);
  MAP.bases.forEach(function (b, t) {
    // a circular platform of sand, slightly raised, with a team-tinted halo ring on top
    const r = MAP.baseR * 1.1;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshLambertMaterial({ map: sandTexCache }));
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(b.x, 0.3, b.y);
    disc.receiveShadow = true;
    teamBaseGroup.add(disc);
    // team colored ring
    const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.78, r * 0.86, 48), new THREE.MeshBasicMaterial({ color: t === 0 ? 0x4aa8ff : 0xff5a5a, transparent: true, opacity: 0.9, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(b.x, 0.5, b.y);
    teamBaseGroup.add(ring);
    // low central pedestal, stepped
    const pedCol = t === 0 ? 0x5a84d0 : 0xd05a5a;
    const stone = new THREE.MeshLambertMaterial({ color: 0xcfd4dc });
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.5, 8, 24), stone);
    base1.position.set(b.x, 4, b.y); base1.castShadow = true; base1.receiveShadow = true;
    teamBaseGroup.add(base1);
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.38, r * 0.42, 8, 24), new THREE.MeshLambertMaterial({ color: 0xa8b0bc }));
    base2.position.set(b.x, 12, b.y); base2.castShadow = true;
    teamBaseGroup.add(base2);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.34, 14, 24), new THREE.MeshLambertMaterial({ color: pedCol }));
    ped.position.set(b.x, 23, b.y); ped.castShadow = true;
    teamBaseGroup.add(ped);
    // four decorative pillars around the pedestal to read as a shrine / Pokemon Centre podium
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const px = b.x + Math.cos(a) * r * 0.55, pz = b.y + Math.sin(a) * r * 0.55;
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(6, 28, 6), stone);
      pillar.position.set(px, 14, pz); pillar.castShadow = true;
      teamBaseGroup.add(pillar);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(10, 4, 10), new THREE.MeshLambertMaterial({ color: pedCol }));
      cap.position.set(px, 30, pz); cap.castShadow = true;
      teamBaseGroup.add(cap);
    }
    // a glowing team-coloured orb above the pedestal, spinning gently
    const orbMat = new THREE.MeshStandardMaterial({ color: pedCol, emissive: pedCol, emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.2 });
    const orbGeom = THREE.IcosahedronGeometry ? new THREE.IcosahedronGeometry(7, 1) : new THREE.SphereGeometry(7, 20, 16);
    const orb = new THREE.Mesh(orbGeom, orbMat);
    orb.position.set(b.x, 38, b.y); orb.castShadow = true;
    teamBaseGroup.add(orb);
    baseOrbs.push(orb);
    // outer ring of 8 banner flags around the base perimeter
    const bannerMat = new THREE.MeshBasicMaterial({ color: pedCol, transparent: true, opacity: 0.95, side: THREE.DoubleSide });
    const poleMat = new THREE.MeshLambertMaterial({ color: 0x4a3a2a });
    for (let i = 0; i < 8; i++) {
      const aa = (i / 8) * Math.PI * 2;
      const px = b.x + Math.cos(aa) * r * 0.95, pz = b.y + Math.sin(aa) * r * 0.95;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 36, 8), poleMat);
      pole.position.set(px, 18, pz); pole.castShadow = true;
      teamBaseGroup.add(pole);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(12, 16), bannerMat);
      cloth.position.set(px + 6, 26, pz);
      if (cloth.rotation && cloth.rotation.y !== undefined) cloth.rotation.y = aa + Math.PI / 2;
      teamBaseGroup.add(cloth);
    }
    // a soft volumetric light shaft rising from the orb into the sky (thin cylinder with additive blending)
    const shaftMat = new THREE.MeshBasicMaterial({ color: pedCol, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(8, 3, 220, 16, 1, true), shaftMat);
    shaft.position.set(b.x, 150, b.y);
    teamBaseGroup.add(shaft);
    baseShafts.push({ mesh: shaft, mat: shaftMat, phase: Math.random() * Math.PI * 2 });
    // point light so the orb actually lights the nearby ground
    const pl = new THREE.PointLight(pedCol, 1.1, 260, 2);
    pl.position.set(b.x, 36, b.y);
    teamBaseGroup.add(pl);
  });
}

function buildStructures(MAP) {
  structGroup = new THREE.Group(); scene.add(structGroup); structByXY.clear();
  const towerTex0 = paintTowerTex('#4aa8ff'), towerTex1 = paintTowerTex('#ff5a5a');
  const coreTex0 = paintCore(0), coreTex1 = paintCore(1);
  const teamHex = ['#4aa8ff', '#ff5a5a'];
  MAP.structDefs.forEach(function (defs, team) {
    defs.forEach(function (d) {
      const sh = d.k === 'core' ? 76 : d.k === 'inhib' ? 64 : 58;
      const rad = d.k === 'core' ? 38 : d.k === 'inhib' ? 28 : 26;
      const tex = d.k === 'core' ? (team === 0 ? coreTex0 : coreTex1) : (team === 0 ? towerTex0 : towerTex1);
      const mat = new THREE.MeshLambertMaterial({ map: tex });
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.7, rad, sh, 16), mat);
      cyl.position.set(d.x, sh / 2, d.y);
      cyl.castShadow = true; cyl.receiveShadow = true;
      structGroup.add(cyl);
      const capMat = new THREE.MeshStandardMaterial({ color: teamHex[team], emissive: teamHex[team], emissiveIntensity: 0.4, metalness: 0.1, roughness: 0.4 });
      const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.82, sh * 0.35, 12), capMat);
      cap.position.set(d.x, sh + sh * 0.15, d.y);
      cap.castShadow = true;
      structGroup.add(cap);
      const shadow = new THREE.Mesh(new THREE.CircleGeometry(rad * 1.3, 24), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(d.x, 0.18, d.y);
      structGroup.add(shadow);
      structByXY.set(structKey(d.x, d.y), { cyl: cyl, cap: cap, cylMat: mat, capMat: capMat, shadow: shadow, baseHeight: sh, cylBaseY: sh / 2, team: team, k: d.k, fall: 0 });
    });
  });
}

function syncStructures(units) {
  if (!structByXY.size) return;
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (!u || (u.k !== 'tow' && u.k !== 'inhib' && u.k !== 'core')) continue;
    const rec = structByXY.get(structKey(u.x, u.y));
    if (!rec) continue;
    if (u.dead) {
      // death fall: tip over slowly, sink into the ground, fade the cap glow
      if (rec.fall === undefined) rec.fall = 0;
      const wasZero = rec.fall === 0;
      rec.fall = Math.min(1, rec.fall + 0.02);
      const f = rec.fall;
      // first-moment dust cloud burst: 10 greyish particles rising from the base
      if (wasZero) {
        for (let k = 0; k < 12; k++) {
          spawnBurst(u.x + (Math.random() - 0.5) * 30, u.y + (Math.random() - 0.5) * 30, -1, 14, false);
        }
      }
      if (rec.cyl.rotation) rec.cyl.rotation.z = f * 0.9;
      if (rec.cyl.position) rec.cyl.position.y = (rec.cylBaseY || 0) - f * (rec.baseHeight || 40) * 0.4;
      if (rec.cap.position && rec.cylBaseY !== undefined) rec.cap.position.y = (rec.cylBaseY || 0) + (rec.baseHeight * 1.15 || 50) - f * (rec.baseHeight * 1.2 || 50);
      rec.capMat.emissiveIntensity = Math.max(0, (rec.capMat.emissiveIntensity || 0.4) * (1 - f * 0.3));
      if (f >= 1) { rec.cyl.visible = false; rec.cap.visible = false; rec.shadow.visible = false; }
      continue;
    }
    if (rec.fall === undefined) rec.fall = 0;
    rec.cyl.visible = rec.cap.visible = rec.shadow.visible = true;
    const r = u.mhp > 0 ? Math.max(0, u.hp / u.mhp) : 1;
    // darken + desaturate as HP drops; glow fades too
    const shade = 0.5 + 0.5 * r;
    if (rec.cylMat.color && rec.cylMat.color.setRGB) rec.cylMat.color.setRGB(shade, shade * 0.98, shade * 0.95);
    rec.capMat.emissiveIntensity = 0.1 + 0.5 * r;
    // light wobble as it is getting hit (r small + heat high)
    const heat = r < 0.6 ? (1 - r) : 0;
    rec.cap.position.y = rec.baseHeight + rec.baseHeight * 0.15 + Math.sin(Date.now() * 0.01) * heat * 1.5;
  }
}

function buildBerriesAndPads(MAP) {
  // ripe berry bushes: a small green bush with a pulsing red orb that fades when consumed. Sim respawns them.
  const berryGrp = new THREE.Group(); scene.add(berryGrp);
  const berryMat = new THREE.MeshLambertMaterial({ color: 0x2d6a2d });
  const fruitMat = new THREE.MeshStandardMaterial({ color: 0xe84a3a, emissive: 0xe84a3a, emissiveIntensity: 0.6, metalness: 0.2, roughness: 0.4 });
  (MAP.berries || []).forEach(function (b) {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(16, 10, 8), berryMat);
    bush.position.set(b.x, 12, b.y); bush.castShadow = true;
    berryGrp.add(bush);
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(5, 8, 6), fruitMat);
    fruit.position.set(b.x, 24, b.y);
    berryGrp.add(fruit);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(20, 16), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.set(b.x, 0.3, b.y);
    berryGrp.add(shadow);
  });

  // launch pads: a glowing disc with a soft upward light. Team-tinted.
  const padGrp = new THREE.Group(); scene.add(padGrp);
  (MAP.pads || []).forEach(function (p) {
    const col = p.team === 0 ? 0x5ab8ff : 0xff7a7a;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(28, 24), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    disc.rotation.x = -Math.PI / 2; disc.position.set(p.x, 0.5, p.y);
    padGrp.add(disc);
    const ring = new THREE.Mesh(new THREE.RingGeometry(26, 32, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, 0.7, p.y);
    padGrp.add(ring);
    const col3 = new THREE.PointLight(col, 0.5, 220, 2);
    col3.position.set(p.x, 20, p.y);
    padGrp.add(col3);
  });
}
const baseAuras = [];
function buildBaseAuras(MAP) {
  baseAuras.length = 0;
  MAP.bases.forEach(function (b, t) {
    const col = t === 0 ? 0x66c8ff : 0xff6a6a;
    const aura = new THREE.Mesh(new THREE.RingGeometry(MAP.baseR * 0.55, MAP.baseR * 1.05, 48), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }));
    aura.rotation.x = -Math.PI / 2; aura.position.set(b.x, 0.6, b.y);
    scene.add(aura);
    baseAuras.push(aura);
  });
}
// A gentle sun arc across the match: shifts the directional-light colour and warmth from dawn → noon → dusk.
// t is the sim's tick counter (60 ticks a second). A full arc is treated as 36000 ticks (~10 min), capped at the end.
function updateSunArc(t) {
  if (!sun || !hemi) return;
  const matchTicks = 36000;
  const p = Math.max(0, Math.min(1, (t | 0) / matchTicks));
  // dawn → noon → dusk colours
  function lerp(a, b, k) { return a + (b - a) * k; }
  function hex(r, g, b) { return (Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255); }
  // palette anchors
  const dawn = { r: 1.0, g: 0.86, b: 0.58, i: 1.1 };
  const noon = { r: 1.0, g: 0.95, b: 0.82, i: 1.35 };
  const dusk = { r: 1.0, g: 0.68, b: 0.50, i: 1.0 };
  let c;
  if (p < 0.5) { const k = p * 2; c = { r: lerp(dawn.r, noon.r, k), g: lerp(dawn.g, noon.g, k), b: lerp(dawn.b, noon.b, k), i: lerp(dawn.i, noon.i, k) }; }
  else { const k = (p - 0.5) * 2; c = { r: lerp(noon.r, dusk.r, k), g: lerp(noon.g, dusk.g, k), b: lerp(noon.b, dusk.b, k), i: lerp(noon.i, dusk.i, k) }; }
  // Respect any weather-driven set in setWeather by only bumping the base when no weather is active
  if (!currentWeather) {
    if (sun.color && sun.color.setHex) sun.color.setHex(hex(c.r, c.g, c.b));
    sun.intensity = c.i;
    hemi.intensity = 0.4 + (1 - p) * 0.2 + p * 0.1; // slightly warmer-hemi at dusk
  }
}
function updateBaseAuras(t) {
  for (let i = 0; i < baseAuras.length; i++) {
    const a = baseAuras[i];
    const sc = 1 + Math.sin(t * 0.06 + i * 1.7) * 0.06;
    if (a.scale && a.scale.set) a.scale.set(sc, sc, 1);
    if (a.material) a.material.opacity = 0.18 + Math.sin(t * 0.06 + i * 1.7) * 0.06;
  }
  // gentle breath on the base light shafts
  for (let i = 0; i < baseShafts.length; i++) {
    const s = baseShafts[i];
    if (s.mat && s.mat.opacity !== undefined) s.mat.opacity = 0.14 + Math.sin(t * 0.03 + s.phase) * 0.06;
  }
  // slowly rotate each team orb and gently bob it
  for (let i = 0; i < baseOrbs.length; i++) {
    const o = baseOrbs[i];
    if (!o) continue;
    if (o.rotation && o.rotation.y !== undefined) { o.rotation.y = (t * 0.02) % (Math.PI * 2); }
    if (o.position && o.position.y !== undefined) { o.position.y = 38 + Math.sin(t * 0.05 + i * 1.3) * 1.5; }
  }
}

function buildDecor(MAP) {
  decorGroup = new THREE.Group(); scene.add(decorGroup);
  // totems: a slim coloured column; banners: a flat sprite; lanterns: a small emissive sphere
  (MAP.decor || []).forEach(function (d) {
    if (d.dec === 'tot') {
      const h = 68, mat = new THREE.MeshStandardMaterial({ color: d.team === 0 ? 0x6ab8ff : 0xff7a7a, emissive: d.team === 0 ? 0x1e4a74 : 0x742020, emissiveIntensity: 0.35, metalness: 0.2, roughness: 0.6 });
      const c = new THREE.Mesh(new THREE.CylinderGeometry(6, 8, h, 10), mat);
      c.position.set(d.x, h / 2, d.y); c.castShadow = true;
      decorGroup.add(c);
    } else if (d.dec === 'ban') {
      const h = 52;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, h, 6), new THREE.MeshLambertMaterial({ color: 0x3a2a1a }));
      pole.position.set(d.x, h / 2, d.y); pole.castShadow = true;
      decorGroup.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(22, 18), new THREE.MeshLambertMaterial({ color: d.team === 0 ? 0x4aa8ff : 0xff5a5a, side: THREE.DoubleSide }));
      flag.position.set(d.x + 11, h - 10, d.y); flag.castShadow = true;
      decorGroup.add(flag);
    } else if (d.dec === 'lan') {
      const b = new THREE.Mesh(new THREE.SphereGeometry(6, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffcf6a, emissive: 0xffa040, emissiveIntensity: 0.9 }));
      b.position.set(d.x, 14, d.y);
      decorGroup.add(b);
      const l = new THREE.PointLight(0xffb060, 0.6, 180, 2);
      l.position.set(d.x, 20, d.y);
      decorGroup.add(l);
    } else if (d.dec === 'rune') {
      const h = 46, c = new THREE.Mesh(new THREE.BoxGeometry(14, h, 10), new THREE.MeshLambertMaterial({ color: 0x8a909c }));
      c.position.set(d.x, h / 2, d.y); c.castShadow = true;
      decorGroup.add(c);
    }
  });
  unitsGroup = new THREE.Group(); scene.add(unitsGroup);
}

let sunFlare = null;
function buildLights(MAP) {
  const diag = Math.hypot(MAP.W, MAP.H);
  sun = new THREE.DirectionalLight(0xffe7b8, 1.3);
  sun.position.set(MAP.W * 0.3, diag * 0.75, -MAP.H * 0.15);
  // a lens-flare billboard at the sun's direction (giant additive radial sprite, no fog)
  const fc = document.createElement('canvas'); fc.width = fc.height = 128;
  const fg = fc.getContext('2d');
  if (fg.createRadialGradient) {
    const fgr = fg.createRadialGradient(64, 64, 2, 64, 64, 64);
    fgr.addColorStop(0, 'rgba(255,248,220,0.95)');
    fgr.addColorStop(0.3, 'rgba(255,220,150,0.5)');
    fgr.addColorStop(1, 'rgba(255,200,120,0)');
    fg.fillStyle = fgr; fg.fillRect(0, 0, 128, 128);
  }
  const flareTex = new THREE.CanvasTexture(fc);
  flareTex.magFilter = THREE.LinearFilter; flareTex.minFilter = THREE.LinearFilter;
  const flareMat = new THREE.SpriteMaterial({ map: flareTex, transparent: true, opacity: 0.35, depthWrite: false, depthTest: false, fog: false, blending: THREE.AdditiveBlending });
  sunFlare = new THREE.Sprite(flareMat);
  if (sunFlare.scale && sunFlare.scale.set) sunFlare.scale.set(diag * 0.12, diag * 0.12, 1);
  if (sunFlare.position && sunFlare.position.set) sunFlare.position.set(sun.position.x, sun.position.y, sun.position.z);
  scene.add(sunFlare);
  sun.target.position.set(MAP.W / 2, 0, MAP.H / 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sd = diag * 0.55;
  sun.shadow.camera.left = -sd; sun.shadow.camera.right = sd;
  sun.shadow.camera.top = sd; sun.shadow.camera.bottom = -sd;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = diag * 2.2;
  sun.shadow.bias = -0.0005;
  scene.add(sun); scene.add(sun.target);

  hemi = new THREE.HemisphereLight(0xcfe8ff, 0x3a4a30, 0.6);
  scene.add(hemi);

  const warm = new THREE.AmbientLight(0xffe8c8, 0.18);
  scene.add(warm);
}

function buildSky(MAP) {
  // a painted gradient sphere far behind everything, inside out, so the horizon reads with atmosphere
  const n = 64, c = document.createElement('canvas'); c.width = 4; c.height = n;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, n);
  // a slightly cinematic HD-2D sky: cool indigo zenith into soft teal mid into muted peach horizon
  gr.addColorStop(0, '#3a4e7a'); gr.addColorStop(0.4, '#6a8ec0'); gr.addColorStop(0.72, '#a7c2d8'); gr.addColorStop(0.9, '#d9c4b0'); gr.addColorStop(1, '#c69a84');
  g.fillStyle = gr; g.fillRect(0, 0, 4, n);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter;
  const diag = Math.hypot(MAP.W, MAP.H);
  skyDome = new THREE.Mesh(new THREE.SphereGeometry(diag * 1.4, 24, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false }));
  skyDome.position.set(MAP.W / 2, 0, MAP.H / 2);
  scene.add(skyDome);
}

function buildBossDens(MAP) {
  // a raised stone dais under every boss camp, with four short standing stones around it
  if (!MAP.camps || !MAP.camps.length) return;
  const grp = new THREE.Group(); scene.add(grp);
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x4b5260 });
  const topMat = new THREE.MeshLambertMaterial({ color: 0x6a7382 });
  MAP.camps.forEach(function (c) {
    if (c.sz !== 'boss') return;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(70, 80, 10, 24), stoneMat);
    base.position.set(c.x, 5, c.y); base.receiveShadow = true;
    grp.add(base);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(58, 70, 4, 24), topMat);
    top.position.set(c.x, 12, c.y); top.receiveShadow = true;
    grp.add(top);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.3;
      const px = c.x + Math.cos(a) * 90, pz = c.y + Math.sin(a) * 90;
      const stone = new THREE.Mesh(new THREE.BoxGeometry(14, 32 + (i & 1) * 10, 10), stoneMat);
      stone.position.set(px, 16, pz); stone.castShadow = true;
      grp.add(stone);
    }
    // ambient glow ring
    const halo = new THREE.Mesh(new THREE.RingGeometry(90, 100, 48), new THREE.MeshBasicMaterial({ color: 0xffc98a, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.rotation.x = -Math.PI / 2; halo.position.set(c.x, 0.5, c.y);
    grp.add(halo);
  });
}

const clouds = [];
let cloudTex = null;
function buildClouds(MAP) {
  clouds.length = 0;
  // soft radial puff: white core, falls off to zero alpha at the rim, baked once and shared.
  if (!cloudTex) {
    const n = 128, c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d');
    if (g.createRadialGradient) {
      const gr = g.createRadialGradient(n / 2, n / 2, 4, n / 2, n / 2, n / 2);
      gr.addColorStop(0, 'rgba(255,255,255,0.95)');
      gr.addColorStop(0.5, 'rgba(255,255,255,0.4)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, n, n);
    }
    cloudTex = new THREE.CanvasTexture(c);
    cloudTex.magFilter = THREE.LinearFilter; cloudTex.minFilter = THREE.LinearFilter;
  }
  const r = mulberry32(0xC10D5);
  const span = Math.max(MAP.W, MAP.H);
  const count = 18;
  for (let i = 0; i < count; i++) {
    const w = 300 + r() * 500;
    const h = w * (0.45 + r() * 0.2);
    const mat = new THREE.SpriteMaterial({ map: cloudTex, color: 0xffffff, transparent: true, opacity: 0.55 + r() * 0.25, depthWrite: false, fog: false });
    const sp = new THREE.Sprite(mat);
    const x = r() * span * 2 - span * 0.5;
    const z = r() * span * 2 - span * 0.5;
    const y = 520 + r() * 180;
    sp.position.set(x, y, z);
    if (sp.scale && sp.scale.set) sp.scale.set(w, h, 1);
    const drift = 6 + r() * 10;
    scene.add(sp);
    clouds.push({ s: sp, drift: drift, y0: y, phase: r() * Math.PI * 2 });
  }
}
function updateClouds(dt, t) {
  if (!currentMap) return;
  const span = Math.max(currentMap.W, currentMap.H);
  for (let i = 0; i < clouds.length; i++) {
    const c = clouds[i];
    if (!c.s || !c.s.position) continue;
    c.s.position.x += c.drift * dt;
    if (c.s.position.x > span * 1.5) c.s.position.x = -span * 0.5;
    c.s.position.y = c.y0 + Math.sin(t * 0.004 + c.phase) * 6;
  }
}

// Distant mountains: four large billboarded plane silhouettes surrounding the map, far beyond the tree line.
// Painted canvas with soft-edged teal/blue silhouettes gives the horizon a Hollow Knight / Octopath depth.
function buildMountains(MAP) {
  const n = 512, h = 128;
  const c = document.createElement('canvas'); c.width = n; c.height = h;
  const g = c.getContext('2d');
  if (g.createLinearGradient) {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(100,120,150,0)');
    gr.addColorStop(0.3, 'rgba(70,90,130,0.5)');
    gr.addColorStop(1, 'rgba(50,70,110,0.85)');
    g.fillStyle = gr;
    // paint a series of overlapping triangular peaks
    const rnd = mulberry32(13);
    const peaks = [];
    let x = 0;
    while (x < n) {
      const pw = 30 + rnd() * 90;
      const ph = 20 + rnd() * (h - 30);
      peaks.push({ x: x, w: pw, h: ph });
      x += pw * 0.6;
    }
    peaks.forEach(function (p) {
      g.beginPath && g.beginPath();
      if (g.moveTo) {
        g.moveTo(p.x, h);
        g.lineTo(p.x + p.w / 2, h - p.h);
        g.lineTo(p.x + p.w, h);
        g.closePath();
        g.fill();
      } else {
        // mock fallback: fill a tall rect
        g.fillRect(p.x, h - p.h, p.w, p.h);
      }
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide });
  const far = Math.max(MAP.W, MAP.H) * 0.95;
  const mw = far * 2.2, mh = far * 0.28;
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), mat);
    const a = i * Math.PI / 2 + Math.PI / 4;
    const cx = MAP.W / 2 + Math.cos(a) * far;
    const cz = MAP.H / 2 + Math.sin(a) * far;
    m.position.set(cx, mh / 2, cz);
    if (typeof m.lookAt === 'function') m.lookAt(MAP.W / 2, mh / 2, MAP.H / 2);
    scene.add(m);
  }
}

function buildPlayerMark() {
  // selection pulsing ring + attack-range soft disc; sizes are updated per frame from the player sprite
  playerMark = new THREE.Group();
  const ringGeom = new THREE.RingGeometry(30, 34, 48);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe28a, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
  playerRing = new THREE.Mesh(ringGeom, ringMat);
  playerRing.rotation.x = -Math.PI / 2;
  playerRing.position.y = 1.2;
  playerMark.add(playerRing);
  const rangeGeom = new THREE.RingGeometry(200, 210, 64);
  const rangeMat = new THREE.MeshBasicMaterial({ color: 0xffd86a, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending });
  playerRange = new THREE.Mesh(rangeGeom, rangeMat);
  playerRange.rotation.x = -Math.PI / 2;
  playerRange.position.y = 1.0;
  playerMark.add(playerRange);
  playerMark.visible = false;
  scene.add(playerMark);
}

function buildScene(MAP) {
  scene = new THREE.Scene();
  const bg = new THREE.Color(0x6a8ec0);
  scene.background = bg;
  const diag = Math.hypot(MAP.W, MAP.H);
  scene.fog = new THREE.Fog(bg, diag * 0.65, diag * 1.3);
  buildSky(MAP);
  buildMountains(MAP);
  buildClouds(MAP);
  buildTerrain(MAP);
  buildWater(MAP);
  buildBases(MAP);
  buildStructures(MAP);
  buildTrees(MAP);
  buildTallGrass(MAP);
  buildDecor(MAP);
  buildBerriesAndPads(MAP);
  buildBossDens(MAP);
  buildBaseAuras(MAP);
  buildLights(MAP);
  buildPlayerMark();
  const asp = Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight);
  camera = new THREE.PerspectiveCamera(42, asp, 1, diag * 3);
  _baseFov = 42;
  const tilt = 40 * Math.PI / 180, dist = Math.min(MAP.W, MAP.H) * 0.45;
  camera.position.set(MAP.W / 2, Math.sin(tilt) * dist, MAP.H / 2 + Math.cos(tilt) * dist);
  camera.lookAt(MAP.W / 2, 0, MAP.H / 2);
  currentMap = { W: MAP.W, H: MAP.H, id: MAP.id };
  mapObj = MAP;
}

// ----- unit sprites -----
// Portraits come from the game's own sc/ folder (via window.portrait, declared in assets.js). They are small square
// pixel art, so NearestFilter + no mipmaps keeps them crisp. A single portrait is loaded per dex and reused.
// Load the first row (south-facing walk) of a PMD Walk-Anim sheet as an array of per-frame textures.
const walkCache = new Map();
function loadWalkFrameTex(dex) {
  if (!dex) return Promise.resolve(null);
  if (walkCache.has(dex)) return Promise.resolve(walkCache.get(dex));
  const d4 = ('0000' + (dex | 0)).slice(-4);
  const url = 'sc/sprite/' + d4 + '/Walk-Anim.png';
  return loadImage(url, true).then(function (im) {
    const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
    const cols = w >= 192 ? 8 : 4;
    const rows = h >= 200 ? 8 : h >= 100 ? 5 : 4;
    const cw = Math.floor(w / cols), ch = Math.floor(h / rows);
    const framesN = Math.min(4, cols);
    const texs = [];
    for (let f = 0; f < framesN; f++) {
      const c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(im, f * cw, 0, cw, ch, 0, 0, cw, ch);
      const t = new THREE.CanvasTexture(c);
      t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
      if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      texs.push(t);
    }
    const out = texs.length ? texs : null;
    walkCache.set(dex, out);
    return out;
  }, function () { walkCache.set(dex, null); return null; });
}

// Load the first row (south-facing idle) of a PMD Idle-Anim sheet as an array of per-frame textures.
// Sheet layout is typically a grid of N columns x M rows; one cell is one frame, and a row is a direction.
// By default we take the full first row (south face), up to 4 frames. If only one frame is useful, that's fine too.
function loadIdleFrameTex(dex) {
  if (!dex) return Promise.resolve(null);
  const d4 = ('0000' + (dex | 0)).slice(-4);
  const url = 'sc/sprite/' + d4 + '/Idle-Anim.png';
  return loadImage(url, true).then(function (im) {
    const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
    const cols = w >= 192 ? 8 : 4;
    const rows = h >= 200 ? 8 : h >= 100 ? 5 : 4;
    const cw = Math.floor(w / cols), ch = Math.floor(h / rows);
    const framesN = Math.min(4, cols); // most Idle anims use the first 1-4 cells
    const texs = [];
    for (let f = 0; f < framesN; f++) {
      const c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(im, f * cw, 0, cw, ch, 0, 0, cw, ch);
      const t = new THREE.CanvasTexture(c);
      t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
      if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      texs.push(t);
    }
    return texs.length ? texs : null;
  });
}

// Returns either an array of CanvasTextures (animated idle) or a single CanvasTexture (fallback portrait),
// whichever is cached for this dex. Returns null until the fetch completes.
function getPortraitTex(dex) {
  if (!dex) return null;
  let p = unitPortraits.get(dex);
  if (p !== undefined) return p;
  unitPortraits.set(dex, null);
  loadIdleFrameTex(dex).then(function (tex) {
    if (tex) { unitPortraits.set(dex, tex); loadWalkFrameTex(dex); return; }
    const url = (typeof window !== 'undefined' && typeof window.portrait === 'function') ? window.portrait(dex) : null;
    if (!url) return;
    loadPixelTexture(url, { keyout: true }).then(function (t2) { unitPortraits.set(dex, t2); }, function () { });
  }, function () {
    const url = (typeof window !== 'undefined' && typeof window.portrait === 'function') ? window.portrait(dex) : null;
    if (!url) return;
    loadPixelTexture(url, { keyout: true }).then(function (t2) { unitPortraits.set(dex, t2); }, function () { });
  });
  return null;
}
// pick a single frame from a portrait result (texture or array of textures), cycled by time + unit id
function pickFrame(tex, t, id) {
  if (!tex) return null;
  if (Array.isArray(tex)) {
    if (tex.length === 1) return tex[0];
    const idx = (Math.floor(t * 0.08) + ((id || 0) * 7)) % tex.length;
    return tex[idx < 0 ? idx + tex.length : idx];
  }
  return tex;
}

// A health-bar sprite: a canvas we re-paint every frame when the HP ratio changes, wrapped as a tiny texture.
function makeHpBar(width, height) {
  const c = document.createElement('canvas'); c.width = Math.max(32, width | 0); c.height = Math.max(6, height | 0);
  const tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
  const sp = new THREE.Sprite(mat);
  hpCanvases.set(sp, { canvas: c, tex: tex, last: -1 });
  return sp;
}
function paintHp(sp, ratio, team) {
  const rec = hpCanvases.get(sp); if (!rec) return;
  // rounded
  const r = Math.max(0, Math.min(1, ratio));
  if (Math.abs(r - rec.last) < 0.005) return;
  rec.last = r;
  const c = rec.canvas, g = c.getContext('2d'), w = c.width, h = c.height;
  g.clearRect(0, 0, w, h);
  // outer dark border
  g.fillStyle = 'rgba(0,0,0,0.85)'; g.fillRect(0, 0, w, h);
  // background
  g.fillStyle = 'rgba(60,70,100,0.9)'; g.fillRect(1, 1, w - 2, h - 2);
  // fill
  const fw = Math.max(0, Math.round((w - 2) * r));
  const grad = g.createLinearGradient(0, 0, 0, h);
  if (team === 0) { grad.addColorStop(0, '#9ad6ff'); grad.addColorStop(1, '#3a8ef0'); }
  else if (team === 1) { grad.addColorStop(0, '#ffb0b0'); grad.addColorStop(1, '#e04040'); }
  else { grad.addColorStop(0, '#d8e0ff'); grad.addColorStop(1, '#9aa4c8'); }
  g.fillStyle = grad; g.fillRect(1, 1, fw, h - 2);
  // thin highlight at the top for readability over dark terrain
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(1, 1, fw, 1);
  rec.tex.needsUpdate = true;
}

const labelTexCache = new Map();
function makeLabelTex(name, team) {
  const key = (team | 0) + '|' + name;
  if (labelTexCache.has(key)) return labelTexCache.get(key);
  const c = document.createElement('canvas'); c.width = 128; c.height = 32;
  const g = c.getContext('2d');
  if (g.fillStyle !== undefined) {
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.fillRect(0, 0, 128, 32);
    if (g.font !== undefined) g.font = 'bold 14px sans-serif';
    if (g.textAlign !== undefined) g.textAlign = 'center';
    if (g.textBaseline !== undefined) g.textBaseline = 'middle';
    g.fillStyle = team === 0 ? '#a8d8ff' : team === 1 ? '#ffb0b0' : '#e8e8e8';
    if (g.fillText) g.fillText(String(name).slice(0, 14), 64, 16);
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
  if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
  labelTexCache.set(key, t);
  return t;
}

function makeUnitObj(u) {
  const team = u.team | 0;
  const col = team === 0 ? 0x4aa8ff : team === 1 ? 0xff5a5a : 0xcfcfd4;
  const group = new THREE.Group();
  const size = u.k === 'mon' ? 56 : u.k === 'min' ? 36 : u.k === 'wild' ? (u.boss ? 72 : 46) : 50;

  // rim glow: a soft team-tinted additive halo behind the outline, so Pokemon pop against dark terrain
  let rimMat = null, rimSp = null;
  if (u.k === 'mon' || (u.k === 'wild' && u.boss)) {
    const rimCol = team === 0 ? 0x80c8ff : team === 1 ? 0xff9898 : 0xffd98a;
    rimMat = new THREE.SpriteMaterial({ color: rimCol, transparent: true, opacity: 0.45, alphaTest: 0.5, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
    rimSp = new THREE.Sprite(rimMat);
    if (rimSp.scale && rimSp.scale.set) rimSp.scale.set(size * 1.35, size * 1.35, 1);
    rimSp.position.y = size / 2;
    rimSp.renderOrder = -1;
    group.add(rimSp);
  }

  // outline: a dark silhouette sprite scaled slightly larger, drawn first; the portrait sits on top for the HD-2D pop
  const outMat = new THREE.SpriteMaterial({ color: 0x0a0e1a, transparent: true, alphaTest: 0.5, depthWrite: false, depthTest: false });
  const outSp = new THREE.Sprite(outMat);
  const outScale = size * 1.08;
  outSp.scale.set(outScale, outScale, 1);
  outSp.position.y = size / 2;
  outSp.renderOrder = 0;
  group.add(outSp);

  // main portrait billboard (placeholder-tinted until the texture arrives)
  const mat = new THREE.SpriteMaterial({ color: col, transparent: true, alphaTest: 0.5, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(size, size, 1);
  sp.position.y = size / 2;
  sp.renderOrder = 1;
  group.add(sp);

  // contact shadow
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.95, size * 0.52), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.4;
  group.add(sh);

  // team ring on the ground
  const ringC = team === 0 ? 0x5ab8ff : team === 1 ? 0xff7a7a : 0xaaaaaa;
  const ring = new THREE.Mesh(new THREE.RingGeometry(size * 0.38, size * 0.44, 24), new THREE.MeshBasicMaterial({ color: ringC, transparent: true, opacity: 0.85, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.6;
  group.add(ring);

  // HP bar sprite above the head
  const hp = makeHpBar(64, 10);
  hp.scale.set(size * 0.95, size * 0.16, 1);
  hp.position.y = size + 10;
  hp.renderOrder = 2;
  group.add(hp);

  // name label (only for Pokemon units; wilds/minions keep the layout clean)
  let label = null, labelMat = null;
  if (u.k === 'mon' && u.M && u.M.name) {
    labelMat = new THREE.SpriteMaterial({ map: makeLabelTex(u.M.name, team), transparent: true, depthWrite: false, depthTest: false });
    label = new THREE.Sprite(labelMat);
    label.scale.set(size * 1.3, size * 0.32, 1);
    label.position.y = size + 22;
    label.renderOrder = 3;
    group.add(label);
  }

  return { group: group, sprite: sp, mat: mat, outline: outSp, outMat: outMat, rim: rimSp, rimMat: rimMat, ring: ring, shadow: sh, hp: hp, label: label, labelMat: labelMat, dex: 0, size: size, labelName: u.M && u.M.name ? u.M.name : '' };
}

function syncUnits(units, t, dt, humanTeam) {
  if (!unitsGroup) return;
  const seen = new Set();
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (!u || u.k === 'tow' || u.k === 'core' || u.k === 'inhib') continue;
    if (u.dead) continue;
    // fog of war: skip enemies the human's team can't currently see (Rift mode uses u.vis[team])
    if (humanTeam !== undefined && u.team !== humanTeam && u.vis && !u.vis[humanTeam]) continue;
    seen.add(u.id);
    let rec = unitObjs.get(u.id);
    if (!rec) { rec = makeUnitObj(u); unitObjs.set(u.id, rec); unitsGroup.add(rec.group); }
    const dex = u.M && u.M.dex ? u.M.dex : 0;
    if (dex && dex !== rec.dex) {
      const tex0 = getPortraitTex(dex);
      if (tex0) { rec.tex = tex0; rec.dex = dex; }
    } else if (!rec.tex) {
      const tex0 = getPortraitTex(dex);
      if (tex0) { rec.tex = tex0; rec.dex = dex; }
    }
    // decide idle vs walk: if the unit moved meaningfully since the last frame, prefer the walk cycle if loaded;
    // otherwise show the idle cycle. We check unitPrev to detect motion.
    let srcTex = rec.tex;
    const mv = unitPrev.get(u.id);
    if (mv && dex) {
      const md = Math.hypot(u.x - mv.x, u.y - mv.y);
      if (md > 0.6) {
        const wc = walkCache.get(dex);
        if (wc) srcTex = wc;
      }
    }
    if (srcTex) {
      const fr = pickFrame(srcTex, t, u.id);
      if (fr && rec.mat.map !== fr) {
        rec.mat.map = fr; rec.mat.color.setHex(0xffffff); rec.mat.needsUpdate = true;
        rec.outMat.map = fr; rec.outMat.needsUpdate = true;
        if (rec.rimMat) { rec.rimMat.map = fr; rec.rimMat.needsUpdate = true; }
      }
    }
    // rim pulse so the glow breathes gently (reads as premium polish)
    if (rec.rimMat && rec.rimMat.opacity !== undefined) {
      rec.rimMat.opacity = 0.32 + Math.sin(t * 0.06 + (u.id || 0) * 0.5) * 0.12;
    }
    rec.group.position.x = u.x;
    rec.group.position.z = u.y;
    if (u.k === 'mon') rec.sprite.position.y = rec.size / 2 + Math.sin((t * 0.1 + (u.id || 0) * 0.37)) * 2;
    rec.outline.position.y = rec.sprite.position.y;
    // ring pulse: subtle scale + opacity sinusoid so each Pokemon's team ring breathes
    if (rec.ring && rec.ring.scale && rec.ring.scale.set) {
      const rp = 1 + Math.sin(t * 0.12 + (u.id || 0) * 0.5) * 0.06;
      rec.ring.scale.set(rp, rp, 1);
    }
    if (rec.ring && rec.ring.material && rec.ring.material.opacity !== undefined) {
      rec.ring.material.opacity = 0.75 + Math.sin(t * 0.12 + (u.id || 0) * 0.5) * 0.12;
    }
    if (u.k === 'min' || !u.mhp) { rec.hp.visible = false; }
    else {
      const r = Math.max(0, Math.min(1, u.hp / u.mhp));
      rec.hp.visible = r < 0.999;
      if (rec.hp.visible) paintHp(rec.hp, r, u.team);
    }
    // Hit flash + dash trail driven off previous snapshot
    const prev = unitPrev.get(u.id);
    if (prev) {
      // Hit flash: HP just dropped meaningfully → brighten the sprite for a few frames
      if (u.hp < prev.hp - 0.5 && !u.dead) rec.flash = 6;
      // Dash trail: moved far since last frame → spawn a ground-hugging soft particle behind
      const mx = u.x - prev.x, mz = u.y - prev.y, md = Math.hypot(mx, mz);
      if (md > 2.5 && u.k === 'mon') spawnTrail(u.x - mx * 0.5, u.y - mz * 0.5, u.team);
    } else if (u.hp !== undefined && !u.dead) {
      // first sighting; seed snapshot
    }
    unitPrev.set(u.id, { x: u.x, y: u.y, hp: u.hp });
    // Apply the flash tint if active
    if (rec.flash && rec.flash > 0) {
      rec.flash -= 1;
      if (rec.mat.color && rec.mat.color.setRGB) rec.mat.color.setRGB(1.7, 1.7, 1.7);
    } else if (rec.mat.map && rec.mat.color && rec.mat.color.setHex) {
      rec.mat.color.setHex(0xffffff);
    }
  }
  unitObjs.forEach(function (rec, id) {
    if (!seen.has(id)) {
      // dramatic KO: a big central burst plus 3 secondary bursts offset so the death reads clearly
      const p = unitPrev.get(id);
      if (p) {
        spawnBurst(p.x, p.y, -1, 18, false);
        spawnBurst(p.x + 10, p.y - 6, -1, 8, true);
        spawnBurst(p.x - 8, p.y + 8, -1, 8, true);
        spawnBurst(p.x + 4, p.y + 10, -1, 8, true);
      }
      unitPrev.delete(id);
      unitsGroup.remove(rec.group); disposeNode(rec.group); unitObjs.delete(id);
    }
  });
}

// Dash trail: a short-lived low ground sparkle in the unit's team colour.
function spawnTrail(x, z, team) {
  if (!particleSys) ensureParticleSystem();
  if (particles.length >= PARTICLE_CAP) particles.shift();
  const col = team === 0 ? 0x5ab8ff : team === 1 ? 0xff7a7a : 0xcfcfd4;
  const cr = ((col >> 16) & 0xff) / 255, cg = ((col >> 8) & 0xff) / 255, cb = (col & 0xff) / 255;
  particles.push({ x: x, y: 6, z: z, vx: (Math.random() - 0.5) * 20, vy: 10 + Math.random() * 15, vz: (Math.random() - 0.5) * 20, life: 0.25, maxLife: 0.3, r: cr, g: cg, b: cb, size: 4 + Math.random() * 3 });
}

// ----- weather -----
function setWeather(k) {
  if (currentWeather === k) return;
  currentWeather = k || '';
  // reset fog near/far for the current map
  if (scene && scene.fog && currentMap) {
    const diag = Math.hypot(currentMap.W, currentMap.H);
    if (k === 'fog') scene.fog.near = diag * 0.22, scene.fog.far = diag * 0.55;
    else scene.fog.near = diag * 0.55, scene.fog.far = diag * 1.1;
  }
  if (sun && hemi) {
    const set = function (hex, sI, hI) { if (sun.color && sun.color.setHex) sun.color.setHex(hex); sun.intensity = sI; hemi.intensity = hI; };
    if (k === 'sun') set(0xffd870, 1.55, 0.4);
    else if (k === 'rain') set(0xa8c0d8, 0.55, 0.75);
    else if (k === 'sand') set(0xd8a860, 0.85, 0.55);
    else if (k === 'fog') set(0xd8dce4, 0.5, 0.95);
    else set(0xffe7b8, 1.3, 0.6);
  }
}
HD2D.setWeather = setWeather;

function ensureRain() {
  if (rainSys || !scene || !currentMap) return;
  const N = 400;
  rainGeom = new THREE.BufferGeometry();
  rainPos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    rainPos[i * 3] = Math.random() * currentMap.W;
    rainPos[i * 3 + 1] = 100 + Math.random() * 280;
    rainPos[i * 3 + 2] = Math.random() * currentMap.H;
  }
  rainGeom.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const mat = new THREE.PointsMaterial({ size: 2.4, color: 0xc8dcff, transparent: true, opacity: 0.75, depthWrite: false, sizeAttenuation: true });
  rainSys = new THREE.Points(rainGeom, mat); rainSys.frustumCulled = false; scene.add(rainSys);
}
function ensureSand() {
  if (sandSys || !scene || !currentMap) return;
  const N = 300;
  sandGeom = new THREE.BufferGeometry();
  sandPos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    sandPos[i * 3] = Math.random() * currentMap.W;
    sandPos[i * 3 + 1] = 10 + Math.random() * 120;
    sandPos[i * 3 + 2] = Math.random() * currentMap.H;
  }
  sandGeom.setAttribute('position', new THREE.BufferAttribute(sandPos, 3));
  const mat = new THREE.PointsMaterial({ size: 3.5, color: 0xd8b070, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true, blending: THREE.AdditiveBlending });
  sandSys = new THREE.Points(sandGeom, mat); sandSys.frustumCulled = false; scene.add(sandSys);
}
function updateWeather(dt) {
  if (currentWeather === 'rain') {
    ensureRain();
    if (rainSys) { rainSys.visible = true;
      for (let i = 0; i < rainPos.length; i += 3) { rainPos[i + 1] -= 420 * dt; rainPos[i] += 60 * dt;
        if (rainPos[i + 1] < 0) { rainPos[i + 1] = 380; rainPos[i] = Math.random() * currentMap.W; rainPos[i + 2] = Math.random() * currentMap.H; }
      }
      rainGeom.attributes.position.needsUpdate = true;
    }
    if (sandSys) sandSys.visible = false;
  } else if (currentWeather === 'sand') {
    ensureSand();
    if (sandSys) { sandSys.visible = true;
      for (let i = 0; i < sandPos.length; i += 3) { sandPos[i] += 160 * dt; sandPos[i + 1] += Math.sin(sandPos[i + 2] * 0.01 + Date.now() * 0.001) * 6 * dt;
        if (sandPos[i] > currentMap.W) sandPos[i] = 0; }
      sandGeom.attributes.position.needsUpdate = true;
    }
    if (rainSys) rainSys.visible = false;
  } else {
    if (rainSys) rainSys.visible = false;
    if (sandSys) sandSys.visible = false;
  }
}

// ----- projectiles: glowing emissive orbs; bursts spawn where they disappear ----
function syncProjectiles(projs) {
  if (!projGroup) { projGroup = new THREE.Group(); scene.add(projGroup); }
  const seen = new Set();
  for (let i = 0; i < projs.length; i++) {
    const p = projs[i]; if (!p) continue;
    const key = p.id || ('_' + i);
    seen.add(key);
    projLast.set(key, { x: p.x, y: p.y, ty: p.ty, basic: !!p.basic, tower: !!p.tower, r: p.r || 6 });
    let rec = projObjs.get(key);
    if (!rec) {
      const r = Math.max(4, p.r || 6);
      const col = typeColor(p.ty);
      const core = new THREE.Mesh(new THREE.SphereGeometry(r * 0.9, 10, 8), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.2, metalness: 0.0, roughness: 0.3 }));
      const halo = new THREE.Mesh(new THREE.SphereGeometry(r * 1.6, 10, 8), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(r * 3, r * 1.4), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.6 }));
      sh.rotation.x = -Math.PI / 2;
      rec = { core: core, halo: halo, shadow: sh };
      const g = new THREE.Group(); g.add(core); g.add(halo); g.add(sh); rec.group = g;
      projGroup.add(g);
      projObjs.set(key, rec);
    }
    const y = p.basic ? 18 : 24;
    rec.group.position.set(p.x, y, p.y);
    rec.shadow.position.y = -y + 0.6;
  }
  projObjs.forEach(function (rec, id) {
    if (!seen.has(id)) {
      const last = projLast.get(id);
      if (last && !last.tower) spawnBurst(last.x, last.y, last.ty, last.r, last.basic);
      projLast.delete(id);
      projGroup.remove(rec.group); disposeNode(rec.group); projObjs.delete(id);
    }
  });
}

// ----- particle bursts: a short-lived shower of additive sparks + a ground scorch disc -----
let particleGeom = null, particleMat = null, particleSys = null, particlePositions = null, particleColors = null, particleSizes = null;
const PARTICLE_CAP = 240;
function ensureParticleSystem() {
  if (particleSys) return;
  particleGeom = new THREE.BufferGeometry();
  particlePositions = new Float32Array(PARTICLE_CAP * 3);
  particleColors = new Float32Array(PARTICLE_CAP * 3);
  particleSizes = new Float32Array(PARTICLE_CAP);
  particleGeom.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  particleGeom.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));
  particleGeom.setAttribute('size', new THREE.BufferAttribute(particleSizes, 1));
  particleMat = new THREE.PointsMaterial({ size: 10, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: paintShadow(32), alphaTest: 0.02 });
  particleMat.sizeAttenuation = true;
  particleSys = new THREE.Points(particleGeom, particleMat);
  particleSys.frustumCulled = false;
  scene.add(particleSys);
}
function spawnBurst(x, y, ty, r, small) {
  ensureParticleSystem();
  const col = typeColor(ty), cr = ((col >> 16) & 0xff) / 255, cg = ((col >> 8) & 0xff) / 255, cb = (col & 0xff) / 255;
  const n = small ? 8 : 16;
  for (let i = 0; i < n; i++) {
    if (particles.length >= PARTICLE_CAP) particles.shift();
    const ang = Math.random() * Math.PI * 2;
    const spd = 40 + Math.random() * 120;
    particles.push({
      x: x, y: 14 + Math.random() * 8, z: y,
      vx: Math.cos(ang) * spd,
      vy: 50 + Math.random() * 90,
      vz: Math.sin(ang) * spd,
      life: 0.5 + Math.random() * 0.4,
      maxLife: 0.9,
      r: cr, g: cg, b: cb,
      size: (r || 6) * (small ? 0.7 : 1.1) * (1 + Math.random() * 0.4)
    });
  }
}
HD2D.spawnBurst = spawnBurst;

function updateParticles(dt) {
  if (!particleSys || !particles.length) { if (particleSys) particleSys.visible = false; return; }
  particleSys.visible = true;
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.vy -= 320 * dt; // gravity
    p.y += p.vy * dt;
    if (p.y < 1) { p.y = 1; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; } // small bounce
  }
  const n = Math.min(particles.length, PARTICLE_CAP);
  for (let i = 0; i < n; i++) {
    const p = particles[i], k = Math.max(0, p.life / p.maxLife);
    particlePositions[i * 3] = p.x;
    particlePositions[i * 3 + 1] = p.y;
    particlePositions[i * 3 + 2] = p.z;
    particleColors[i * 3] = p.r * k;
    particleColors[i * 3 + 1] = p.g * k;
    particleColors[i * 3 + 2] = p.b * k;
    particleSizes[i] = p.size * (0.6 + 0.4 * k);
  }
  particleGeom.setDrawRange(0, n);
  particleGeom.attributes.position.needsUpdate = true;
  particleGeom.attributes.color.needsUpdate = true;
  particleGeom.attributes.size.needsUpdate = true;
}

// ----- ambient drift particles: a few drifting motes at eye level, for atmosphere -----
function ensureDriftSystem() {
  if (driftGroup) return;
  driftGroup = new THREE.Group(); scene.add(driftGroup);
  const geom = new THREE.BufferGeometry();
  const N = 90;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const x = Math.random() * currentMap.W, z = Math.random() * currentMap.H, y = 20 + Math.random() * 180;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    driftParts.push({ x: x, y: y, z: z, vx: (Math.random() - 0.5) * 10, vy: (Math.random() - 0.5) * 4, vz: (Math.random() - 0.5) * 10, phase: Math.random() * Math.PI * 2 });
  }
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ size: 5, color: 0xfff2d0, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const pts = new THREE.Points(geom, mat); pts.frustumCulled = false;
  driftGroup.add(pts);
  driftGroup._pts = pts; driftGroup._geom = geom;
}
function updateDrift(dt, t) {
  if (!driftGroup) return;
  const pos = driftGroup._geom.attributes.position.array;
  const N = driftParts.length;
  for (let i = 0; i < N; i++) {
    const d = driftParts[i];
    d.x += d.vx * dt + Math.sin(t * 0.03 + d.phase) * 6 * dt;
    d.y += d.vy * dt + Math.cos(t * 0.04 + d.phase) * 4 * dt;
    d.z += d.vz * dt + Math.sin(t * 0.025 + d.phase * 1.3) * 6 * dt;
    // wrap into the map bounds so motes never leave the view
    if (d.x < 0) d.x += currentMap.W; else if (d.x > currentMap.W) d.x -= currentMap.W;
    if (d.z < 0) d.z += currentMap.H; else if (d.z > currentMap.H) d.z -= currentMap.H;
    if (d.y < 10) d.y = 200; else if (d.y > 200) d.y = 10;
    pos[i * 3] = d.x; pos[i * 3 + 1] = d.y; pos[i * 3 + 2] = d.z;
  }
  driftGroup._geom.attributes.position.needsUpdate = true;
}

// ----- animation -----
function updateWater(dt) {
  if (waterA && waterA.material && waterA.material.map) { const tx = waterA.material.map; tx.offset.x = (tx.offset.x + dt * 0.02) % 1; tx.offset.y = (tx.offset.y + dt * 0.015) % 1; }
  if (waterB && waterB.material && waterB.material.map) {
    const tx = waterB.material.map; tx.offset.x = (tx.offset.x - dt * 0.03) % 1; tx.offset.y = (tx.offset.y + dt * 0.02) % 1;
    // pulse opacity of the top water plane so sunlit glitter ripples across it
    if (waterB.material.opacity !== undefined) {
      const now = (typeof performance !== 'undefined') ? performance.now() : Date.now();
      waterB.material.opacity = 0.55 + Math.sin(now * 0.0015) * 0.12;
    }
  }
}
// subtle wind sway: a tiny rotation around the vertical axis plus a breathing scale, so each patch reads as blades
// catching the breeze. Zero allocations per frame.
function updateSway(dt, t) {
  for (let i = 0; i < swayMeshes.length; i++) {
    const s = swayMeshes[i]; if (!s.mesh) continue;
    const ph = s.phase;
    s.mesh.rotation.z = Math.sin(t * 0.04 + ph) * 0.06;
    if (s.mesh.scale && s.mesh.scale.set) {
      const sc = 1 + Math.sin(t * 0.05 + ph) * 0.03;
      s.mesh.scale.set(sc, 1 + Math.cos(t * 0.045 + ph) * 0.02, sc);
    }
  }
}
// Player marker: a pulsing additive ring under the player's Pokémon plus a soft attack-range disc, both anchored to
// the player's (x, y). If the sim did not pass a human reference the marker hides.
function syncPlayerMark(opts) {
  if (!playerMark) return;
  const H = opts && opts.human;
  if (!H || H.dead) { playerMark.visible = false; return; }
  playerMark.visible = true;
  playerMark.position.set(H.x, 0, H.y);
  const t = opts.t || 0;
  const pulse = 0.85 + 0.15 * Math.sin(t * 0.12);
  playerRing.scale.set(pulse, pulse, 1);
  // attack range disc: fades in only while the player is holding a target
  const rng = H.range || 180;
  playerRange.scale.set(rng / 200, rng / 200, 1);
  playerRange.material.opacity = opts.aim ? 0.5 : 0.25;
}

// ----- public API -----
HD2D.init = function (mapW, mapH) {
  if (!HD2D.enabled) return;
  ensureRenderer();
  if (!scene) {
    // minimal placeholder scene so init() by itself gives something to look at
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x88bcdc);
    const g = new THREE.PlaneGeometry(mapW, mapH);
    const m = new THREE.MeshLambertMaterial({ color: 0x3a8a3a });
    const mesh = new THREE.Mesh(g, m); mesh.rotation.x = -Math.PI / 2; mesh.position.set(mapW / 2, 0, mapH / 2); scene.add(mesh);
    scene.add(new THREE.DirectionalLight(0xffffff, 1));
    scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x3a4a30, 0.5));
    camera = new THREE.PerspectiveCamera(42, 1, 1, Math.max(mapW, mapH) * 3);
    camera.position.set(mapW / 2, Math.min(mapW, mapH) * 0.5, mapH * 0.8);
    camera.lookAt(mapW / 2, 0, mapH / 2);
    currentMap = { W: mapW, H: mapH, id: 'proc' };
  }
  onResize();
};

HD2D.initMatch = function (MAP) {
  if (!HD2D.enabled || !MAP) return;
  ensureRenderer();
  if (currentMap && currentMap.id === MAP.id) { introT = INTRO_DUR; return; }
  if (scene) clearScene();
  buildScene(MAP);
  onResize();
  setupBloom();
  introT = INTRO_DUR;
};

let _lastRenderT = 0;
HD2D.renderFrame = function (opts) {
  if (!HD2D.enabled || !scene || !camera || !renderer) return;
  const camX = opts && isFinite(opts.camX) ? opts.camX : currentMap.W / 2;
  const camZ = opts && isFinite(opts.camY) ? opts.camY : currentMap.H / 2;
  const t = opts && isFinite(opts.t) ? opts.t : 0;
  const now = (typeof performance !== 'undefined') ? performance.now() : Date.now();
  const dt = _lastRenderT ? Math.min(0.1, (now - _lastRenderT) / 1000) : 0.016;
  _lastRenderT = now;
  if (opts && opts.weather !== undefined) setWeather(opts.weather || '');
  const humanTeam = opts && opts.human && (opts.human.team | 0) >= 0 ? (opts.human.team | 0) : undefined;
  if (opts && opts.units) { syncUnits(opts.units, t, dt, humanTeam); syncStructures(opts.units); syncPlayerMark(opts); }
  // low-HP vignette: toggle a class on #battle when the human's HP ratio drops under 30%
  if (opts && opts.human) {
    const h = opts.human;
    const r = h.mhp > 0 && !h.dead ? (h.hp / h.mhp) : 1;
    const bEl = (typeof document !== 'undefined') ? document.getElementById('battle') : null;
    if (bEl && bEl.classList) {
      if (r < 0.3 && !h.dead) bEl.classList.add('lowhp'); else bEl.classList.remove('lowhp');
    }
  }
  if (opts && opts.proj) syncProjectiles(opts.proj);
  updateWater(dt);
  updateParticles(dt);
  updateWeather(dt);
  updateSway(dt, t);
  updateBaseAuras(t);
  updateClouds(dt, t);
  updateSunArc(t);
  ensureDriftSystem();
  updateDrift(dt, t);
  // camera: tilt fixed, target follows the player smoothly in XZ
  const baseTilt = 40 * Math.PI / 180;
  const baseDist = Math.min(currentMap.W, currentMap.H) * 0.42;
  // match intro cinematic: start from a wide high angle at map centre, ease down to the follow target. Easing is a
  // smootherstep in both position and tilt so the handoff into the gameplay camera is seamless.
  if (introT > 0) {
    introT = Math.max(0, introT - dt);
    const p = 1 - introT / INTRO_DUR;
    const s = p * p * p * (p * (p * 6 - 15) + 10); // smootherstep
    const wideDist = Math.max(currentMap.W, currentMap.H) * 0.78;
    const wideTilt = 70 * Math.PI / 180;
    const tilt = wideTilt + (baseTilt - wideTilt) * s;
    const dist = wideDist + (baseDist - wideDist) * s;
    const tx = currentMap.W / 2 + (camX - currentMap.W / 2) * s;
    const tz = currentMap.H / 2 + (camZ - currentMap.H / 2) * s;
    camera.position.set(tx, Math.sin(tilt) * dist, tz + Math.cos(tilt) * dist);
    camera.lookAt(tx, 0, tz);
    if (composer) composer.render(); else renderer.render(scene, camera);
    return;
  }
  const targetY = Math.sin(baseTilt) * baseDist;
  const targetZ = camZ + Math.cos(baseTilt) * baseDist;
  const k = opts && opts.snap ? 1 : 0.18;
  camera.position.x += (camX - camera.position.x) * k;
  camera.position.y += (targetY - camera.position.y) * k;
  camera.position.z += (targetZ - camera.position.z) * k;
  // trauma shake: an extra offset read from the sim's trauma value (main.js hands it to us)
  const trauma = opts && isFinite(opts.trauma) ? opts.trauma : 0;
  const sh = trauma * trauma * 14;
  const ox = (Math.random() - 0.5) * sh;
  const oz = (Math.random() - 0.5) * sh;
  camera.position.x += ox;
  camera.position.z += oz;
  camera.lookAt(camX + ox * 0.35, 0, camZ + oz * 0.35);
  // gentle cinematic camera FOV breath - 0.3 degrees peak-to-peak at ~0.1 Hz
  if (camera.fov !== undefined && !isNaN(camera.fov)) {
    const breath = 0.3 * Math.sin(t * 0.0025);
    const targetFov = _baseFov + breath;
    if (Math.abs(camera.fov - targetFov) > 0.001) {
      camera.fov = targetFov;
      if (camera.updateProjectionMatrix) camera.updateProjectionMatrix();
    }
  }
  if (composer) composer.render(); else renderer.render(scene, camera);
};

// ----- post-processing: a gentle Unreal-style bloom over the whole frame -----
// Loaded lazily from the CDN addon path (resolved via the import map in index.html). If anything goes wrong
// (offline on first run, CDN down), the renderer falls back to plain .render() — no visual regression beyond
// losing the glow.
async function setupBloom() {
  if (composer || !renderer || !scene || !camera) return;
  try {
    const [ec, rp, bp] = await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'),
      import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/UnrealBloomPass.js')
    ]);
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    composer = new ec.EffectComposer(renderer);
    composer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    composer.setSize(w, h);
    composer.addPass(new rp.RenderPass(scene, camera));
    // tuned for HD-2D: subtle highlight bloom. strength, radius, threshold. Higher threshold keeps the sky from blooming.
    bloomPass = new bp.UnrealBloomPass(new THREE.Vector2(w, h), 0.22, 0.5, 0.92);
    composer.addPass(bloomPass);
  } catch (e) {
    composer = null; bloomPass = null; // fall back to plain renderer silently
  }
}

function onResize() {
  if (!renderer || !camera) return;
  const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
  renderer.setSize(w, h, true);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (composer && composer.setSize) composer.setSize(w, h);
  if (bloomPass && bloomPass.setSize) bloomPass.setSize(w, h);
}
HD2D.resize = onResize;
window.addEventListener('resize', onResize);
document.addEventListener('visibilitychange', function () { if (!document.hidden) onResize(); });

window.HD2D = HD2D;
