// Bakes img/towers-px.webp, the towers and cores as the game draws them, from the pre-rendered 3D art in img/towers.webp
// (cut from its pack by tools/build-art.py). Until v137 the page did this itself as each match began: it downloaded the big
// soft picture (220 KB, where this is a seventh of that) and shrank it, a few tens of ms a team on a phone.
//   node tools/build-towers.cjs
// Each tower is shrunk once to the size it is drawn at (js/main.js towerLook), then given hard edges (every pixel solid or
// empty) and a dark outline, so it sits in the pixel-art map like everything else. A row a tower: the blue team's outer and
// inner towers and core, then the red team's, six frames each, as js/main.js towerPx reads them (TWF).
// Needs Playwright (any Chromium it can launch), and Python with Pillow to pack it.
const fs = require('fs'), path = require('path'), os = require('os'), ROOT = path.join(__dirname, '..');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
(async () => {
  const b = await pw.chromium.launch({ args: ['--no-sandbox'] }), p = await b.newPage();
  const png = await p.evaluate(async src => {
    const im = new Image(); im.src = src; await im.decode(); const TWF = { w: 196, h: 214 };
    // the 32 colours the full-size art uses most
    const palette = function (row) {
      const c = document.createElement('canvas'); c.width = TWF.w * 6; c.height = TWF.h; const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(im, 0, row * TWF.h, TWF.w * 6, TWF.h, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data, n = new Map();
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] >= 200) { const k = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3); n.set(k, (n.get(k) || 0) + 1); }
      const out = []; Array.from(n.entries()).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 32).forEach(function (e) { out.push((e[0] >> 10 & 31) * 8 + 4, (e[0] >> 5 & 31) * 8 + 4, (e[0] & 31) * 8 + 4); });
      return out;
    };
    const tower = function (row, k) {
      const s = k / 2, w = Math.round(TWF.w * s), h = Math.round(TWF.h * s), W = w + 2, HH = h + 2, hw = Math.ceil(TWF.w / 2), hh = Math.ceil(TWF.h / 2);
      const m = document.createElement('canvas'); m.width = hw * 6; m.height = hh; const mg2 = m.getContext('2d'); mg2.imageSmoothingQuality = 'high';
      mg2.drawImage(im, 0, row * TWF.h, TWF.w * 6, TWF.h, 0, 0, m.width, m.height); // halve first: one big step would skip pixels
      const c = document.createElement('canvas'); c.width = W * 6; c.height = HH; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high';
      for (let f = 0; f < 6; f++) g.drawImage(m, f * hw, 0, hw, hh, f * W + 1, 1, w, h);
      const D = g.getImageData(0, 0, c.width, c.height), d = D.data, CW = c.width, N = CW * HH, solid = new Uint8Array(N);
      for (let i = 0; i < N; i++) solid[i] = d[i * 4 + 3] >= 120 ? 1 : 0;
      // sharpen (each pixel pushed away from the average of its solid neighbours), then fewer shades: shrinking left it soft
      const src = d.slice();
      for (let i = 0; i < N; i++) { if (!solid[i]) continue; const x = i % CW;
        const l = x > 0 && solid[i - 1], r = x < CW - 1 && solid[i + 1], u = i >= CW && solid[i - CW], b = i + CW < N && solid[i + CW], n = (l ? 1 : 0) + (r ? 1 : 0) + (u ? 1 : 0) + (b ? 1 : 0);
        for (let ch = 0; ch < 3; ch++) { const j = i * 4 + ch, sum = (l ? src[j - 4] : 0) + (r ? src[j + 4] : 0) + (u ? src[j - CW * 4] : 0) + (b ? src[j + CW * 4] : 0);
          const v = src[i * 4 + ch], sh = n ? v + (v - sum / n) * 0.7 : v; d[i * 4 + ch] = Math.max(0, Math.min(255, Math.round(sh / 12) * 12)); } }
      // then the art's own colours: each pixel snaps to the nearest of the 32 colours the full-size art uses most, so the
      // shrunk tower is flat-shaded pixel art rather than a smooth ramp (v115; steps of 12 per channel still left ~20 shades)
      const pal = palette(row);
      for (let i = 0; i < N; i++) { if (!solid[i]) continue; const o = i * 4; let best = 0, bd = 1e9;
        for (let j = 0; j < pal.length; j += 3) { const dr = d[o] - pal[j], dg = d[o + 1] - pal[j + 1], db = d[o + 2] - pal[j + 2], e = dr * dr * 3 + dg * dg * 4 + db * db * 2; if (e < bd) { bd = e; best = j; } }
        d[o] = pal[best]; d[o + 1] = pal[best + 1]; d[o + 2] = pal[best + 2]; }
      for (let i = 0; i < N; i++) {
        const o = i * 4; if (solid[i]) { d[o + 3] = 255; continue; }
        const x = i % CW, y = (i / CW) | 0;
        if ((x > 0 && solid[i - 1]) || (x < CW - 1 && solid[i + 1]) || (y > 0 && solid[i - CW]) || (y < HH - 1 && solid[i + CW])) { d[o] = 18; d[o + 1] = 20; d[o + 2] = 34; d[o + 3] = 255; } else d[o + 3] = 0;
      }
      g.putImageData(D, 0, 0); return c;
    };
    const rows = [0, 1, 2, 3, 4, 5].map(function (r) { return tower(r, r % 3 === 2 ? 1.06 : 0.9); }), o = document.createElement('canvas');
    o.width = Math.max.apply(null, rows.map(function (c) { return c.width; })); o.height = rows.reduce(function (a, c) { return a + c.height; }, 0);
    let y = 0; rows.forEach(function (c) { o.getContext('2d').drawImage(c, 0, y); y += c.height; }); return o.toDataURL('image/png');
  }, 'data:image/webp;base64,' + fs.readFileSync(path.join(ROOT, 'img/towers.webp')).toString('base64'));
  await b.close(); const t = path.join(os.tmpdir(), 'towers-px-' + process.pid + '.png'), f = path.join(ROOT, 'img/towers-px.webp'); fs.writeFileSync(t, Buffer.from(png.split(',')[1], 'base64'));
  require('child_process').execFileSync('python3', ['-I', '-c', "import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).convert('RGBA').save(sys.argv[2], 'WEBP', lossless=True, method=6, quality=100)", t, f]); fs.unlinkSync(t);
  console.log('towers-px.webp', Math.round(fs.statSync(f).size / 1024) + ' KB');
})();
