// The crossover fighters (js/cross.js, built by tools/cross/build.py from tools/cross/cross.json): they join the roster
// only where js/cross.js is loaded, play like any Pokémon line, and have their art in cross/.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { load, ROOT } = require('./load');
const WITH = ['js/data.js', 'js/cross.js', 'js/abilities.js', 'js/maps.js', 'js/game.js'];
const ANIMS = ['Walk', 'Idle', 'Attack', 'Shoot', 'Charge', 'Hurt'];
const MAN = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/cross/cross.json'), 'utf8'));

test('cross: js/cross.js is the manifest\'s roster, and the page loads it after data.js and before game.js', function () {
  const G = load(WITH), rows = G.get('CROSS_MONS'), CROSS = G.get('CROSS');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(rows)), MAN.fighters.map(function (f) { return f.row; }), 'run python3 tools/cross/build.py --js js/cross.js');
  MAN.fighters.forEach(function (f) { assert.strictEqual(CROSS[f.row[0]].name, f.row[1]); assert.ok(CROSS[f.row[0]].credit && CROSS[f.row[0]].tag); });
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), at = function (f) { return html.search(new RegExp('<script[^>]* src="' + f.replace(/\./g, '\\.') + '[?"]')); }; // with defer or without
  assert.ok(at('js/data.js') >= 0 && at('js/data.js') < at('js/cross.js') && at('js/cross.js') < at('js/game.js'));
});

test('cross: without js/cross.js the roster is Pokémon only (the golden matches and tools/sim.js stay as they were)', function () {
  const G = load();
  assert.ok(!G.get('BYDEX')[20001]);
  assert.ok(G.get('BASES').every(function (b) { return b.dex < 20000; }));
});

test('cross: every crossover fighter is a pickable line of one, with a class, an ability and a kit of its own moves', function () {
  const G = load(WITH), BYDEX = G.get('BYDEX'), MOVES = G.get('MOVES'), BASES = G.get('BASES'), AB_OF = G.get('AB_OF');
  MAN.fighters.forEach(function (f) {
    const dex = f.row[0], m = BYDEX[dex];
    assert.ok(m && m.name === f.row[1], dex + ' in the roster');
    assert.ok(BASES.some(function (b) { return b.dex === dex; }), m.name + ' can be picked');
    const paths = G.linePaths(dex);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(paths)), [[[dex, 1]]], m.name + ' does not evolve');
    assert.ok(G.get('CLS')[G.classOf(paths[0])], m.name + ' has a class');
    assert.ok(AB_OF[dex] && AB_OF[dex].n, m.name + ' has an ability');
    const kit = G.makeKit(paths[0]);
    // a Supporter that knows a healing move gets the team heal as its Ultimate here, as a Pokémon line does
    const heal = G.classOf(paths[0]) === 'Supporter' ? f.row[4].filter(function (i) { return MOVES[i].k === 'heal'; }).sort(function (a, b) { return a - b; }).pop() : undefined;
    assert.strictEqual(kit.ult.n, MOVES[heal === undefined ? f.row[7] : heal].n, m.name + '\'s Ultimate is the one its row names (the strongest of its own types), or its team heal');
    assert.ok(m.ty.indexOf(MOVES[kit.a].t) >= 0, m.name + ' starts with a move of its own type');
  });
  // names are what the pick screen's search and the scoreboard show, so no two fighters may share one
  // (Street Fighter's Sakura is "Sakura Kasugano" beside Naruto's Sakura)
  const seen = {};
  G.get('MONS').forEach(function (m) { assert.ok(!seen[m.name], m.name + ' is named once'); seen[m.name] = 1; });
});

test('cross: their art is in cross/: six sheets with a column per frame and eight direction rows, a portrait and credits', function () {
  MAN.fighters.forEach(function (f) {
    const id = String(f.row[0]), dir = path.join(ROOT, 'cross/sprite', id), xml = fs.readFileSync(path.join(dir, 'AnimData.xml'), 'utf8');
    ANIMS.forEach(function (n) {
      const r = new RegExp('<Name>' + n + '</Name>[\\s\\S]*?<FrameWidth>(\\d+)</FrameWidth>\\s*<FrameHeight>(\\d+)</FrameHeight>[\\s\\S]*?</Durations>').exec(xml);
      assert.ok(r, id + ' ' + n + ' in AnimData.xml');
      const b = fs.readFileSync(path.join(dir, n + '-Anim.png')), w = b.readUInt32BE(16), h = b.readUInt32BE(20), fw = +r[1], fh = +r[2];
      const frames = (r[0].match(/<Duration>/g) || []).length;
      assert.strictEqual(h, fh * 8, id + ' ' + n + ': eight direction rows');
      assert.strictEqual(w, fw * frames, id + ' ' + n + ': one column per frame');
      assert.strictEqual(frames, f.anims[n].filter(function (x) { return typeof x === 'number'; }).length, id + ' ' + n + ': the manifest\'s frames');
    });
    const p = fs.readFileSync(path.join(ROOT, 'cross/portrait', id, 'Normal.png'));
    assert.deepStrictEqual([p.readUInt32BE(16), p.readUInt32BE(20)], [40, 40], id + ' portrait');
    assert.ok(fs.readFileSync(path.join(dir, 'credits.txt'), 'utf8').trim(), id + ' credits');
  });
});

test('cross: crossover fighters play whole CPU matches, against each other and against Pokémon', function () {
  const G = load(WITH), ids = MAN.fighters.map(function (f) { return f.row[0]; }), BASES = G.get('BASES');
  const pk = function (dex) { return { base: dex, path: 0 }; };
  const jump = ids.filter(function (d) { return d > 20013; });
  [[ids.slice(0, 3), ids.slice(3, 6)], [ids.slice(6, 9), ids.slice(9, 12)], [[ids[12], BASES[0].dex], [BASES[3].dex, ids[0]]],
    [jump.slice(0, 3), jump.slice(-3)], [jump.slice(20, 23), jump.slice(40, 43)], [[jump[30], ids[7], BASES[9].dex], [ids[10], BASES[40].dex, jump[50]]]].forEach(function (c, k) {
    const S = G.newMatch({ blue: c[0].map(pk), red: c[1].map(pk), human: -1, minutes: 3, seed: 7 + k });
    const n = {};
    while (!S.over) { G.step(S, {}); S.ev.forEach(function (e) { n[e.t] = (n[e.t] || 0) + 1; }); S.ev.length = 0; }
    assert.ok(S.over, 'match ' + k + ' ends');
    assert.ok(n.cast > 0 && n.impact > 0, 'match ' + k + ': the fighters used their moves and landed them');
  });
});

test('cross: the pick screen\'s series row has a chip per franchise, and CPU drafts take a crossover fighter about one pick in ten', function () {
  const G = load(WITH), XO = G.get('XO');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(G.get('XSETS'))), ['Jump Ultimate', 'SEGA', 'Capcom']);
  MAN.fighters.forEach(function (f) { assert.strictEqual(XO[f.row[0]].set, f.set || MAN.sets[f.game], f.row[1] + '\'s franchise chip'); });
  let seed = 1; const rand = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let x = 0, n = 0;
  for (let k = 0; k < 300; k++) G.get('draftPicks')(5, new Set(), k % 2 ? null : ['top', 'jungle', 'mid', 'bot', 'support'], rand).forEach(function (p) { n++; if (XO[p.base]) x++; });
  assert.ok(x / n > 0.05 && x / n < 0.16, 'crossover share ' + (x / n).toFixed(3));
});
