// Takes the menu's pictures of the maps from the game itself (v132): img/stage-skirmish.webp, stage-rift.webp and
// stage-arena.webp, which your Pokémon walks through on the menu (js/stage.js), and img/maps.webp, the map buttons' three
// small ones. Run it again when a map's look changes, and check the walks in js/stage.js still keep to open ground.
//   node tools/build-stage.cjs [url of the game, served locally]
// The game draws each map with nobody on it, a pixel to an art pixel; Chromium writes them as lossless WebP, and Pillow, if
// Python has it, packs them to half that size without changing a pixel.
// Needs Playwright (any Chromium it can launch).
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const URL_ = process.argv[2] || 'http://127.0.0.1:8788/';
// [file, what to choose on the menu, the part kept (left, top, width, height in art pixels)]
const CUTS = [['skirmish', {}, [0, 40, 1060, 320]], ['rift', { map: 'rift' }, [528, 480, 684, 660]], ['arena', { smode: 'hill' }, [130, 60, 740, 300]]];
// The buttons' pictures, side by side: the map it is from, and the part shown
const PIC = [248, 140], PICS = [['skirmish', [560, 30, 680, 384]], ['rift', [330, 480, 1140, 644]], ['skirmish', [1120, 60, 680, 384]]];
(async () => {
  const b = await pw.chromium.launch({ args: ['--no-sandbox'] }), full = {}, put = (f, u) => { const d = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(path.join(ROOT, 'img', f), d); console.log('img/' + f, Math.round(d.length / 1024) + ' KB'); };
  await Promise.all(CUTS.map(async ([k, set, r]) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, serviceWorkers: 'block' }), p = await c.newPage(); p.on('pageerror', e => { throw e; });
    await p.addInitScript(s => localStorage.setItem('pokerift-v1', JSON.stringify(Object.assign({ seen: true, seenRift: true, grassTip: true, map: 'skirmish', role: 'mid' }, s))), set);
    await p.goto(URL_); await p.waitForTimeout(2500); await p.evaluate(() => document.getElementById('go').click());
    await p.waitForFunction(() => S && bg && document.getElementById('vs').classList.contains('hid'), null, { timeout: 60000 }); await p.waitForTimeout(2500);
    const o = await p.evaluate(({ r }) => {
      dismissCoach(); paused = true; cancelAnimationFrame(raf); const no = () => { };
      ['drawUnit', 'drawBars', 'drawMyBar', 'drawTexts', 'drawCampTimers', 'drawCrest', 'drawFog', 'drawWeather', 'drawClouds', 'drawMotes', 'drawFlocks', 'drawBflies', 'drawAim', 'drawParts', 'drawSprites', 'drawVfx', 'drawOrbs', 'drawLoot', 'drawShafts', 'drawMini', 'drawPing', 'drawGlints', 'drawReflect', 'drawTethers', 'drawPads', 'drawDais'].forEach(f => { window[f] = no; });
      S.proj = []; S.zones = []; S.units = S.units.filter(isStruct);
      const H = S.human, W = MAP.W / 2, T = MAP.H / 2, c = document.createElement('canvas'), g = c.getContext('2d'), w = Math.floor(scW / PXN), h = Math.floor(scH / PXN); c.width = W; c.height = T;
      for (let y = 0; y < T; y += h - 60) for (let x = 0; x < W; x += w - 60) { // the view is moved over the map; its middle is kept
        camX = Math.min(W - w / 2 + 40, x + w / 2 - 30) * 2; camY = Math.min(T - h / 2 + 40, y + h / 2 - 30) * 2; H.dead = true; H.x = H.y = -9999; leadX = leadY = trauma = 0; render();
        g.drawImage(wv, 30, 30, w - 60, h - 60, Math.floor(camX / 2 - scW / PXN / 2) + 30, Math.floor(camY / 2 - scH / PXN / 2) + 30, w - 60, h - 60); }
      const q = document.createElement('canvas'); q.width = r[2]; q.height = r[3]; q.getContext('2d').drawImage(c, -r[0], -r[1]); return { full: c.toDataURL('image/png'), cut: q.toDataURL('image/webp', 1) };
    }, { r }); full[k] = o.full; put('stage-' + k + '.webp', o.cut); await c.close(); }));
  const p = await b.newPage(), u = await p.evaluate(async ({ full, PIC, PICS }) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = PIC[0] * PICS.length; c.height = PIC[1]; g.imageSmoothingQuality = 'high';
    for (let i = 0; i < PICS.length; i++) { const im = new Image(); im.src = full[PICS[i][0]]; await im.decode(); const r = PICS[i][1]; g.drawImage(im, r[0], r[1], r[2], r[3], i * PIC[0], 0, PIC[0], PIC[1]); }
    return c.toDataURL('image/webp', 0.86); }, { full, PIC, PICS });
  put('maps.webp', u); await b.close();
  const py = "import sys\nfrom PIL import Image\nfor f in sys.argv[1:]:\n    im = Image.open(f).convert('RGB'); im.save(f, 'WEBP', lossless=True, method=6, quality=100)";
  try { require('child_process').execFileSync('python3', ['-c', py].concat(CUTS.map(q => path.join(ROOT, 'img', 'stage-' + q[0] + '.webp')))); CUTS.forEach(q => console.log('packed', q[0], Math.round(fs.statSync(path.join(ROOT, 'img', 'stage-' + q[0] + '.webp')).size / 1024) + ' KB')); } catch (e) { console.log('not packed: Pillow is missing'); }
})();
