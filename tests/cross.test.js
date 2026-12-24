// The crossover fighters (js/cross.js, built by tools/cross/build.py from tools/cross/cross.json): they join the roster
// only where js/cross.js is loaded, play like any Pokémon line, and have their art in cross/.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { load, ROOT } = require('./load');
const WITH = ['js/data.js', 'js/learn.js', 'js/cross.js', 'js/abilities.js', 'js/maps.js', 'js/game.js'];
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

// js/crossmoves.js: each fighter's own moves (Kamehameha, Hadouken...) in place of the Pokémon moves its row stands in with.
const WITHX = ['js/data.js', 'js/learn.js', 'js/cross.js', 'js/crossmoves.js', 'js/abilities.js', 'js/maps.js', 'js/game.js'];
test('cross: with js/crossmoves.js every fighter fights with its own moves and Ultimate, in the class its row gave it', function () {
  const G = load(WITHX), B = load(WITH), BYDEX = G.get('BYDEX'), MOVES = G.get('MOVES'), XKIT = G.get('XKIT'), XMOVES = G.get('XMOVES'), types = G.get('DATA').types;
  const used = new Set();
  MAN.fighters.forEach(function (f) {
    const dex = f.row[0], m = BYDEX[dex], k = XKIT[dex], name = m.name, path = G.linePaths(dex)[0];
    assert.ok(k && k.length === 5, name + ' has four moves and an Ultimate');
    k.forEach(function (n) { assert.ok(XMOVES[n], name + ': ' + n + ' is in XMOVES'); used.add(n); });
    assert.deepStrictEqual(m.mv.map(function (i) { return MOVES[i].n; }), k.slice(0, 4), name + ' knows them');
    assert.strictEqual(G.classOf(path), B.classOf(B.linePaths(dex)[0]), name + ' keeps its class');
    const kit = G.makeKit(path);
    assert.strictEqual(kit.ult.n, k[4], name + '\'s Ultimate');
    assert.ok(k.slice(0, 4).indexOf(MOVES[kit.a].n) >= 0 && m.ty.indexOf(MOVES[kit.a].t) >= 0, name + ' starts with one of its own moves, of its own type');
  });
  Object.keys(XMOVES).forEach(function (n) { assert.ok(used.has(n), n + ' is in some fighter\'s kit'); assert.ok(types.indexOf(XMOVES[n][0]) >= 0, n + '\'s type'); });
  // a Pokémon move of the same name would take its animation and sound, and be drawn with the fighter's effect
  const pk = new Set(G.get('DATA').moves.map(function (r) { return r[0]; })); Object.keys(XMOVES).forEach(function (n) { assert.ok(!pk.has(n), n + ' is not also a Pokémon move'); });
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), at = function (f) { return html.search(new RegExp('<script[^>]* src="' + f.replace(/\./g, '\\.') + '[?"]')); };
  assert.ok(at('js/cross.js') < at('js/crossmoves.js') && at('js/crossmoves.js') < at('js/game.js'), 'the page loads it after cross.js and before game.js');
});
test('cross: each signature move has a look main.js can draw: a grey effect and an 8-step ramp', function () {
  const vm = require('vm'), c = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/pixelfx.js'), 'utf8') + ';' + fs.readFileSync(path.join(ROOT, 'js/crossmoves.js'), 'utf8') + ';this.PFX = PFX; this.GREY = PFX_GREY; this.XMOVES = XMOVES; this.XPAL = XPAL;', c);
  Object.keys(c.XPAL).forEach(function (p) { assert.ok(c.XPAL[p].length === 8 && c.XPAL[p].every(function (h) { return /^#[0-9a-f]{6}$/.test(h); }), p); });
  Object.keys(c.XMOVES).forEach(function (n) { const l = c.XMOVES[n][4].split(':'); assert.ok(c.PFX[l[0]] && c.GREY[c.PFX[l[0]].s], n + ': ' + l[0] + ' is drawn in greys'); assert.ok(c.XPAL[l[1]], n + ': ramp ' + l[1]); });
});
test('cross: with their own moves, crossover fighters play whole CPU matches and use every kind of move they have', function () {
  const G = load(WITHX), ids = MAN.fighters.map(function (f) { return f.row[0]; }), XMOVES = G.get('XMOVES'), seen = {};
  const pk = function (dex) { return { base: dex, path: 0 }; };
  for (let k = 0; k * 6 < ids.length; k++) { // every fighter once, three a side
    const six = ids.slice(k * 6, k * 6 + 6); while (six.length < 6) six.push(ids[six.length]);
    const S = G.newMatch({ blue: six.slice(0, 3).map(pk), red: six.slice(3).map(pk), human: -1, minutes: 2, seed: 70 + k });
    while (!S.over) { G.step(S, {}); S.ev.forEach(function (e) { if (e.t === 'cast' && XMOVES[e.mn]) seen[e.k] = 1; }); S.ev.length = 0; }
    assert.ok(S.over, 'match ' + k + ' ends');
  }
  ['shot', 'beam', 'melee', 'flurry', 'dash', 'cone', 'nova', 'power'].forEach(function (k) { assert.ok(seen[k], 'a fighter cast a ' + k + ' of its own'); });
});
