// PokeRift HD-2D renderer: a 2.5D Three.js scene that stands alongside the 2D canvas and takes over the view when
// ?hd2d=1 is in the URL (or localStorage['pokerift-hd2d'] === '1'). Phase 1 scaffolding: lights, tilted camera, fog,
// procedural pixel-art ground and props so depth and occlusion can be verified; trainer sprite fix with alpha key-out;
// URL helpers for the Phase 2-5 loaders (PMDCollab walk sheets, PokeAPI item icons, Showdown trainer portraits).
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js';

const HD2D = { THREE: THREE, version: '0.187.0' };

// ----- enable flag: ?hd2d=1, or ?hd2d=0 to force off, or saved preference -----
function enabled() {
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('hd2d')) { const v = q.get('hd2d'); try { localStorage.setItem('pokerift-hd2d', v === '0' ? '0' : '1'); } catch (e) { } return v !== '0'; }
    return localStorage.getItem('pokerift-hd2d') === '1';
  } catch (e) { return false; }
}
HD2D.enabled = enabled();
if (HD2D.enabled) document.body.classList.add('hd2d');

// ----- canvas key-out helper -----
// Reads pixel (0,0) of a loaded image or canvas; if it is fully opaque, every pixel of that exact RGB triple is set to
// alpha 0. Returns a new canvas. A source whose top-left is already transparent is returned untouched, and a tainted
// source (CORS-blocked getImageData) is returned as a plain canvas copy so callers do not have to branch.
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
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] === 255 && p[i] === kr && p[i + 1] === kg && p[i + 2] === kb) p[i + 3] = 0;
  }
  g.putImageData(data, 0, 0);
  return c;
}
HD2D.keyoutCanvas = keyoutCanvas;

// Load an image URL, run key-out, return a Promise for a THREE.CanvasTexture set up for crisp pixel art with alphaTest.
function loadPixelTexture(url) {
  return new Promise(function (resolve, reject) {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = function () {
      const c = keyoutCanvas(im);
      const t = new THREE.CanvasTexture(c);
      t.magFilter = THREE.NearestFilter;
      t.minFilter = THREE.NearestFilter;
      t.generateMipmaps = false;
      if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      resolve(t);
    };
    im.onerror = function () { reject(new Error('could not load ' + url)); };
    im.src = url;
  });
}
HD2D.loadPixelTexture = loadPixelTexture;

// ----- Phase 2-5 URL helpers -----
function pad4(n) { return ('0000' + (n | 0)).slice(-4); }
function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9-]/g, ''); }
HD2D.showdownPortraitURL = function (name) { return 'https://play.pokemonshowdown.com/sprites/trainers/' + slug(String(name).replace(/\s+/g, '')) + '.png'; };
HD2D.pmdSheetURL = function (dex) { return 'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/sprite/' + pad4(dex) + '/Walk-Anim.png'; };
HD2D.pmdAnimDataURL = function (dex) { return 'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/sprite/' + pad4(dex) + '/AnimData.xml'; };
HD2D.itemIconURL = function (slug_) { return 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/' + slug(slug_) + '.png'; };

// Convenience: load a Showdown trainer sprite and return a THREE.Sprite you can drop into the scene. For UI/kill-feed
// hooks, use loadPixelTexture(HD2D.showdownPortraitURL(name)) and bind the texture into your HUD.
HD2D.showdownTrainerSprite = function (name, worldHeight) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffffff, transparent: true, alphaTest: 0.5, depthWrite: false }));
  loadPixelTexture(HD2D.showdownPortraitURL(name)).then(function (tex) {
    sp.material.map = tex;
    const w = tex.image.width, h = tex.image.height;
    const ar = w / h, hh = worldHeight || 56;
    sp.scale.set(hh * ar, hh, 1);
    sp.material.needsUpdate = true;
  }, function () { /* leave the sprite blank; Phase 2 integration will handle fallbacks */ });
  return sp;
};

// ----- deterministic pixel-art textures -----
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
    g.fillStyle = 'hsl(' + (96 + v * 14) + ',' + (52 + v * 12) + '%,' + (28 + v * 12) + '%)';
    g.fillRect(x, y, 1, 1);
  }
  g.fillStyle = 'rgba(16,36,16,0.35)';
  for (let k = 0; k < 5; k++) g.fillRect((r() * n) | 0, (r() * n) | 0, 2, 1);
  g.fillStyle = 'rgba(190,230,150,0.45)';
  for (let k = 0; k < 3; k++) g.fillRect((r() * n) | 0, (r() * n) | 0, 1, 1);
}
function paintDirt(g, n) {
  const r = mulberry32(7);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = r();
    g.fillStyle = 'hsl(' + (24 + v * 10) + ',' + (42 + v * 18) + '%,' + (34 + v * 16) + '%)';
    g.fillRect(x, y, 1, 1);
  }
  g.fillStyle = 'rgba(0,0,0,0.3)'; for (let k = 0; k < 10; k++) g.fillRect((r() * n) | 0, (r() * n) | 0, 1, 1);
  g.fillStyle = 'rgba(255,255,255,0.22)'; for (let k = 0; k < 6; k++) g.fillRect((r() * n) | 0, (r() * n) | 0, 1, 1);
}
function paintTallGrass(g, n) {
  const r = mulberry32(13);
  g.clearRect(0, 0, n, n);
  // a soft outer ring fades to transparent so patches don't look like squares
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x / (n - 1) * 2 - 1, dy = y / (n - 1) * 2 - 1, d = Math.hypot(dx, dy);
    if (d > 0.95) continue;
    const v = r();
    const base = v > 0.55 ? '#3f8e40' : v > 0.25 ? '#2c6a30' : '#1e4a24';
    g.fillStyle = base; g.fillRect(x, y, 1, 1);
  }
  // vertical blade highlights
  g.fillStyle = '#7fcf5a';
  for (let k = 0; k < n; k += 2) { const h = 1 + ((r() * 3) | 0), x = k, y = n - 2 - ((r() * 4) | 0); g.fillRect(x, y, 1, h); }
}
function paintTree(g, n) {
  g.clearRect(0, 0, n, n);
  const r = mulberry32(21);
  const trunkW = Math.max(3, (n / 8) | 0), trunkH = (n * 0.32) | 0;
  g.fillStyle = '#6b3b1b'; g.fillRect((n - trunkW) >> 1, n - trunkH, trunkW, trunkH);
  g.fillStyle = '#4e2a12'; g.fillRect((n - trunkW) >> 1, n - trunkH, 1, trunkH);
  const cx = n / 2, cy = n * 0.42, rad = n * 0.44;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x - cx, dy = (y - cy) * 1.05, d = Math.hypot(dx, dy);
    if (d > rad) continue;
    const t = d / rad, v = r();
    const c = v < 0.08 ? '#1e4a24' : t < 0.55 ? '#3f8e40' : t < 0.85 ? '#2d6a2d' : '#1f4a22';
    g.fillStyle = c; g.fillRect(x, y, 1, 1);
  }
  g.fillStyle = '#86e068';
  for (let k = 0; k < 10; k++) { const a = r() * Math.PI * 2, rr = r() * rad * 0.7; g.fillRect((cx + Math.cos(a) * rr) | 0, (cy + Math.sin(a) * rr) | 0, 1, 1); }
}
function paintBuilding(roofHex) {
  return pixelTexture(32, function (g, n) {
    const rh = (n * 0.42) | 0;
    g.fillStyle = '#efdcae'; g.fillRect(0, rh, n, n - rh);                       // wall
    g.fillStyle = roofHex; g.fillRect(0, 0, n, rh);                              // roof
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, rh - 1, n, 1);                // roof shadow
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = rh + 3; y < n; y += 4) g.fillRect(0, y, n, 1); // siding lines
    g.fillStyle = '#6b3b1b'; g.fillRect((n * 0.44) | 0, (n * 0.72) | 0, (n * 0.12) | 0, (n * 0.28) | 0); // door
    g.fillStyle = '#5ab8ff'; g.fillRect((n * 0.14) | 0, (n * 0.55) | 0, (n * 0.14) | 0, (n * 0.14) | 0); // left window
    g.fillRect((n * 0.72) | 0, (n * 0.55) | 0, (n * 0.14) | 0, (n * 0.14) | 0);                           // right window
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect((n * 0.14) | 0, (n * 0.55) | 0, (n * 0.07) | 0, 1); // window glint
    g.fillRect((n * 0.72) | 0, (n * 0.55) | 0, (n * 0.07) | 0, 1);
  }, 1);
}

// ----- scene state -----
let renderer = null, scene = null, camera = null, canvas = null;
let groundMesh = null, pathMesh = null, grassMats = [];
let sun = null, hemi = null;
let currentMap = null;
const decor = []; // { kind, obj }

function ensureRenderer() {
  if (renderer) return;
  canvas = document.getElementById('hd2d-cv');
  if (!canvas) {
    canvas = document.createElement('canvas'); canvas.id = 'hd2d-cv';
    (document.getElementById('battle') || document.body).appendChild(canvas);
  }
  renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if ('SRGBColorSpace' in THREE) renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x88bcdc, 1);
}

function clearScene() {
  if (!scene) return;
  while (scene.children.length) {
    const o = scene.children[0]; scene.remove(o);
    if (o.geometry) o.geometry.dispose && o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { m.map && m.map.dispose && m.map.dispose(); m.dispose && m.dispose(); });
  }
  decor.length = 0; grassMats.length = 0;
  groundMesh = pathMesh = sun = hemi = null;
}

function buildScene(mapW, mapH) {
  scene = new THREE.Scene();
  const bg = new THREE.Color(0x88bcdc);
  scene.background = bg;
  const diag = Math.hypot(mapW, mapH);
  scene.fog = new THREE.Fog(bg, diag * 0.55, diag * 1.15);

  // ground: horizontal XZ plane, (world_x, world_y) → (x, 0, z)
  const groundTex = pixelTexture(16, paintGrass);
  groundTex.repeat.set(mapW / 48, mapH / 48);
  groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(mapW, mapH), new THREE.MeshLambertMaterial({ map: groundTex }));
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.set(mapW / 2, 0, mapH / 2);
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // dirt-path band across the middle of the map, so camera movement reveals perspective parallax
  const pathTex = pixelTexture(16, paintDirt);
  pathTex.repeat.set(mapW / 48, 1);
  const pathW = Math.max(56, mapH * 0.08);
  pathMesh = new THREE.Mesh(new THREE.PlaneGeometry(mapW, pathW), new THREE.MeshLambertMaterial({ map: pathTex, transparent: true }));
  pathMesh.rotation.x = -Math.PI / 2;
  pathMesh.position.set(mapW / 2, 0.08, mapH / 2);
  pathMesh.receiveShadow = true;
  scene.add(pathMesh);

  // tall-grass patches (placeholder; Phase 3 will key these to MAP.decor)
  const tgTex = pixelTexture(16, paintTallGrass);
  const tgMat = new THREE.MeshLambertMaterial({ map: tgTex, transparent: true, alphaTest: 0.5 }); grassMats.push(tgMat);
  const rnd = mulberry32(99);
  for (let i = 0; i < 24; i++) {
    const w = 64 + rnd() * 112, h = 48 + rnd() * 96;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), tgMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(60 + rnd() * (mapW - 120), 0.15, 60 + rnd() * (mapH - 120));
    m.receiveShadow = true;
    scene.add(m);
    decor.push({ kind: 'tallgrass', obj: m });
  }

  // sun: directional with cast shadows, aimed at the map center
  sun = new THREE.DirectionalLight(0xfff4d6, 1.15);
  sun.position.set(mapW * 0.3, Math.max(mapW, mapH) * 0.85, -mapH * 0.1);
  sun.target.position.set(mapW / 2, 0, mapH / 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sd = Math.max(mapW, mapH) * 0.6;
  sun.shadow.camera.left = -sd; sun.shadow.camera.right = sd;
  sun.shadow.camera.top = sd; sun.shadow.camera.bottom = -sd;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = Math.max(mapW, mapH) * 2.4;
  sun.shadow.bias = -0.0005;
  scene.add(sun); scene.add(sun.target);

  // hemispheric ambient fill so shadowed sides keep some colour
  hemi = new THREE.HemisphereLight(0xcfe8ff, 0x3a4a30, 0.55);
  scene.add(hemi);

  // 3D trees: two crossed planes with alpha-tested foliage texture, so they occlude the player believably
  const treeTex = pixelTexture(32, paintTree);
  const treeMat = new THREE.MeshLambertMaterial({ map: treeTex, transparent: false, alphaTest: 0.5, side: THREE.DoubleSide });
  const trnd = mulberry32(42);
  const treeCount = 44;
  for (let i = 0; i < treeCount; i++) {
    const s = 56 + trnd() * 36;
    // scatter but avoid the central band where the path runs
    let x = 40 + trnd() * (mapW - 80), z = trnd() * mapH;
    if (Math.abs(z - mapH / 2) < pathW * 0.6) z = z < mapH / 2 ? mapH / 2 - pathW * 0.7 - trnd() * 40 : mapH / 2 + pathW * 0.7 + trnd() * 40;
    const p1 = new THREE.PlaneGeometry(s, s), p2 = new THREE.PlaneGeometry(s, s);
    const m1 = new THREE.Mesh(p1, treeMat), m2 = new THREE.Mesh(p2, treeMat);
    m2.rotation.y = Math.PI / 2;
    m1.castShadow = m2.castShadow = true;
    const g = new THREE.Group(); g.add(m1); g.add(m2);
    g.position.set(x, s / 2, z);
    scene.add(g);
    decor.push({ kind: 'tree', obj: g });
  }

  // Kanto-style houses: a wall box + a slightly larger flat roof plate on top. Red and blue to echo team colours.
  function house(wx, wz, roofHex) {
    const w = 88, h = 76, d = 88;
    const wallTex = paintBuilding(roofHex);
    const walls = [
      new THREE.MeshLambertMaterial({ map: wallTex }),
      new THREE.MeshLambertMaterial({ map: wallTex }),
      new THREE.MeshLambertMaterial({ color: '#efdcae' }), // top
      new THREE.MeshLambertMaterial({ color: '#8a6a3a' }), // bottom
      new THREE.MeshLambertMaterial({ map: wallTex }),
      new THREE.MeshLambertMaterial({ map: wallTex })
    ];
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), walls);
    box.castShadow = true; box.receiveShadow = true;
    box.position.set(wx, h / 2, wz);
    scene.add(box);
    const rp = new THREE.Mesh(new THREE.BoxGeometry(w * 1.12, h * 0.1, d * 1.12), new THREE.MeshLambertMaterial({ color: roofHex }));
    rp.position.set(wx, h + h * 0.04, wz);
    rp.castShadow = true;
    scene.add(rp);
    decor.push({ kind: 'house', obj: box });
    decor.push({ kind: 'roof', obj: rp });
  }
  house(mapW * 0.22, mapH * 0.22, '#d64848'); // blue-team-side red roof (Kanto flip)
  house(mapW * 0.78, mapH * 0.22, '#4874d6');
  house(mapW * 0.22, mapH * 0.78, '#4874d6');
  house(mapW * 0.78, mapH * 0.78, '#d64848');

  // a Showdown trainer sprite at map centre lets us read occlusion against the trees and buildings at a glance
  const trainer = HD2D.showdownTrainerSprite('red', 64);
  trainer.position.set(mapW / 2, 32, mapH / 2);
  scene.add(trainer);
  decor.push({ kind: 'trainer', obj: trainer });

  // camera: tilted ~40 degrees down, perspective, following the player
  const asp = Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight);
  camera = new THREE.PerspectiveCamera(40, asp, 1, diag * 3);
  // start centred on the map so the first frame is sensible even before a camera target arrives
  const tilt = 40 * Math.PI / 180, dist = Math.min(mapW, mapH) * 0.55;
  camera.position.set(mapW / 2, Math.sin(tilt) * dist, mapH / 2 + Math.cos(tilt) * dist);
  camera.lookAt(mapW / 2, 0, mapH / 2);
}

// ----- public API -----
HD2D.init = function (mapW, mapH) {
  if (!HD2D.enabled) return;
  ensureRenderer();
  if (currentMap && currentMap.w === mapW && currentMap.h === mapH) return;
  if (scene) clearScene();
  buildScene(mapW, mapH);
  currentMap = { w: mapW, h: mapH };
  onResize();
};

HD2D.initMatch = function (MAP) {
  if (!HD2D.enabled || !MAP) return;
  HD2D.init(MAP.W, MAP.H);
};

HD2D.renderFrame = function (opts) {
  if (!HD2D.enabled || !scene || !camera || !renderer) return;
  const camX = opts && isFinite(opts.camX) ? opts.camX : currentMap.w / 2;
  const camY = opts && isFinite(opts.camY) ? opts.camY : currentMap.h / 2;
  const tilt = 40 * Math.PI / 180;
  const dist = Math.min(currentMap.w, currentMap.h) * 0.55;
  const tx = camX, ty = camY;
  const targetCamY = Math.sin(tilt) * dist;
  const targetCamZ = ty + Math.cos(tilt) * dist;
  const k = 0.18;
  camera.position.x += (tx - camera.position.x) * k;
  camera.position.y += (targetCamY - camera.position.y) * k;
  camera.position.z += (targetCamZ - camera.position.z) * k;
  camera.lookAt(tx, 0, ty);
  renderer.render(scene, camera);
};

function onResize() {
  if (!renderer || !camera) return;
  const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
  renderer.setSize(w, h, true);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
HD2D.resize = onResize;
window.addEventListener('resize', onResize);
document.addEventListener('visibilitychange', function () { if (!document.hidden) onResize(); });

// ----- low-cost demo: a Showdown trainer sprite pinned at map centre, so depth/occlusion against trees reads clearly -----
HD2D.addDemoTrainer = function (name) {
  if (!HD2D.enabled || !scene || !currentMap) return null;
  const sp = HD2D.showdownTrainerSprite(name || 'red', 64);
  sp.position.set(currentMap.w / 2, 32, currentMap.h / 2);
  scene.add(sp);
  decor.push({ kind: 'trainer', obj: sp });
  return sp;
};

window.HD2D = HD2D;
