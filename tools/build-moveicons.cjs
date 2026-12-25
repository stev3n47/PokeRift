// Bakes img/moveicons.webp, the move buttons' icons, and the list of them in js/icons.js.
//   node tools/build-moveicons.cjs [url of the game, served locally]
// One icon for each effect a move's look can name (js/movefx.js, js/crossmoves.js), cut from the effect's own picture
// (img/pfx/): its brightest frame, or the one in PICK, its light added, what flies or fires turned to point up
// and to the right, cropped to the part worth seeing and brought down to ICO pixels. An effect from a grey picture stays
// grey here (js/icons.js paints it in the move's colours); one in colour is kept as it is.
// Needs Playwright (any Chromium it can launch); the game itself does the reading and the cutting.
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
(async () => {
  const b = await pw.chromium.launch({ args: ['--no-sandbox'] }), p = await b.newPage();
  await p.goto(process.argv[2] || 'http://127.0.0.1:8788/'); await p.waitForFunction(() => typeof MOVES !== 'undefined' && typeof PFX_IMG !== 'undefined' && typeof ART !== 'undefined');
  const out = await p.evaluate(async () => {
    artLoad(); const all = PFX_IMG.map((x, i) => i); while (all.some(i => !pfxSheet(i).ok)) await new Promise(r => setTimeout(r, 50));
    const ICO = 32, W = 420, OX = 210, OY = 260;
    const TURN = { orb: 1, fire: 1, disc: 1, bolt: 1, lance: 1, beam: 1, breath: 1, fbreath: 1, flame: 1, jet: 1, frost: 1, thrust: 1, sweep: 1, hit: 0 };
    // [frame, zoom, dx, dy]: a frame by hand (-1: the brightest), how tight the crop is (under 1 closer in) and a nudge
    const PICK = { shatter: [6, 0.9], wave: [5, 0.95], gas: [7, 0.9], punch: [3, 0.9], slam: [3, 0.72, 0, -6], hammer: [4, 0.75], sweep: [3, 0.8], quake: [6, 0.6], dirt: [4, 0.75], cleave: [3, 0.8], fring: [7, 0.62], stars: [-1, 0.6], charge: [-1, 0.8], pop: [-1, 0.75], burst: [-1, 0.9], leaves: [-1, 0.62] };
    const used = {}; const add = (k) => { if (k && PFX[k]) used[k] = 1; };
    MOVES.forEach(m => { const X = XLOOK[m.n]; if (X) return add(X.k); const L = mLook(m.n); if (L) for (const r in L) if (r !== 'pal') add(L[r].k); });
    Object.keys(XLOOK).forEach(n => add(XLOOK[n].k));
    const keys = Object.keys(PFX).filter(k => used[k]), COLS = 10, at = document.createElement('canvas'); at.width = COLS * ICO; at.height = Math.ceil(keys.length / COLS) * ICO; const ag = at.getContext('2d');
    const c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d', { willReadFrequently: true });
    const layer = (k, y, f, lt) => { const d = PFX[k], q = d[y]; if (!q || (q[4] === undefined)) return; const w = lt ? q[2] / 2 : q[2], h = lt ? q[3] / 2 : q[3];
      g.imageSmoothingEnabled = !!lt; g.drawImage(pfxSheet(d.s), q[0] + (f % q[4]) * (lt ? w + 1 : w), q[1] + Math.floor(f / q[4]) * (lt ? h + 1 : h), w, h, OX - q[5], OY - q[6], q[2], q[3]); };
    const pic = (k, f, light) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, W);
      if (TURN[k]) { const q = PFX[k].f || PFX[k].l, mx = OX - q[5] + q[2] / 2, my = OY - q[6] + q[3] / 2; g.translate(OX, OX); g.rotate(-Math.PI / 4); g.translate(-mx, -my); }
      layer(k, 'b', f); layer(k, 'f', f); if (light) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7; layer(k, 'l', f, true); g.globalAlpha = 1; } };
    // a punch's own effect is a ring of dust, which says little at this size: a clenched fist drawn over it, in the same greys
    const fist = function (x) {
      const box = (l, t, w, h, r, dim) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const cx = Math.min(i, w - 1 - i), cy = Math.min(j, h - 1 - j); if (cx + cy < r) continue; const ed = cx === 0 || cy === 0 || cx + cy === r; let v = 214; if (ed) v = 14; else if (j === 1 || j === 2 && i < w - 3) v = 255; else if (i >= w - 2 || j >= h - 3) v = 122; else if (i === 1) v = 240; if (dim && !ed) v = v > 230 ? 226 : v > 150 ? 176 : 96; x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.fillRect(l + i, t + j, 1, 1); } };
      const im = x.getImageData(0, 0, ICO, ICO), a = im.data; for (let i = 0; i < a.length; i += 4) for (let j = 0; j < 3; j++) a[i + j] *= 0.62; x.putImageData(im, 0, 0);
box(11, 20, 13, 12, 1); box(3, 7, 7, 13, 2); box(9, 5, 8, 15, 2); box(16, 5, 7, 15, 2); box(22, 8, 6, 12, 2); box(4, 15, 7, 11, 2); box(7, 17, 14, 7, 2, 1); };
    const list = [];
    keys.forEach((k, n) => { const d = PFX[k], P = PICK[k] || [-1, 1]; let best = null, bs = -1;
      for (let f = 0; f < d.n; f++) { if (P[0] >= 0 && f !== Math.min(P[0], d.n - 1)) continue; pic(k, f, false); const D = g.getImageData(0, 0, W, W).data; let s = 0, m = 0, x0 = W, x1 = -1, y0 = W, y1 = -1, sx = 0, sy = 0;
        for (let i = 0, p = 0; p < W * W; p++, i += 4) if (D[i + 3] > 60) { const l = Math.max(D[i], D[i + 1], D[i + 2]) / 255, w = l * l * l + 0.02; s += w; const x = p % W, y = p / W | 0; sx += x * w; sy += y * w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (s > bs && x1 > x0) { bs = s; best = { f, x0, x1, y0, y1, cx: sx / s, cy: sy / s }; } }
      if (!best) return; const bw = best.x1 - best.x0 + 1, bh = best.y1 - best.y0 + 1; let side = Math.max(ICO, Math.min(Math.max(bw, bh), Math.min(bw, bh) * 1.3) * P[1]); if (TURN[k]) side = Math.max(ICO, Math.min(bw, bh) * 0.62);
      const lim = (c, a, b) => b - a + 1 <= side ? (a + b + 1) / 2 : Math.min(Math.max(c, a + side / 2), b + 1 - side / 2), cx = lim(best.cx, best.x0, best.x1) + (P[2] || 0), cy = lim(best.cy, best.y0, best.y1) + (P[3] || 0);
      pic(k, best.f, true); const o = document.createElement('canvas'); o.width = o.height = ICO; const og = o.getContext('2d'); og.imageSmoothingEnabled = true; og.imageSmoothingQuality = 'high'; og.drawImage(c, cx - side / 2, cy - side / 2, side, side, 0, 0, ICO, ICO);
      // brought up to full brightness, and its edges made whole pixels again
      const im = og.getImageData(0, 0, ICO, ICO), a = im.data, vs = []; for (let i = 0; i < a.length; i += 4) if (a[i + 3] > 60) vs.push(Math.max(a[i], a[i + 1], a[i + 2])); vs.sort((x, y) => x - y); const top = vs[Math.floor(vs.length * 0.97)] || 255, gain = Math.min(2.4, 255 / Math.max(60, top));
      for (let i = 0; i < a.length; i += 4) { for (let j = 0; j < 3; j++) a[i + j] = Math.min(255, a[i + j] * gain); const v = Math.max(a[i], a[i + 1], a[i + 2]); a[i + 3] = v < 26 ? 0 : a[i + 3] > 150 ? 255 : a[i + 3] > 70 ? 170 : a[i + 3] > 25 ? 85 : 0; }
      og.putImageData(im, 0, 0); if (k === 'punch') fist(og); ag.drawImage(o, (list.length % COLS) * ICO, Math.floor(list.length / COLS) * ICO); list.push(k); });
    return { png: at.toDataURL('image/png'), list };
  });
  const t = path.join(require('os').tmpdir(), 'moveicons-' + process.pid + '.png'); fs.writeFileSync(t, Buffer.from(out.png.split(',')[1], 'base64')); // packed losslessly by Pillow, 44% smaller than the PNG (v137)
  require('child_process').execFileSync('python3', ['-I', '-c', "import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).convert('RGBA').save(sys.argv[2], 'WEBP', lossless=True, method=6, quality=100)", t, path.join(ROOT, 'img/moveicons.webp')]); fs.unlinkSync(t);
  const js = path.join(ROOT, 'js/icons.js'); if (fs.existsSync(js)) { const s = fs.readFileSync(js, 'utf8'); fs.writeFileSync(js, s.replace(/const ICO_K = '[^']*'/, "const ICO_K = '" + out.list.join(' ') + "'")); }
  console.log(out.list.length + ' icons: ' + out.list.join(' ')); await b.close();
})();
