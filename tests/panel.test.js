'use strict';
// Where the new-move panel goes on a phone (js/main.js upgSpot, v131): clear of every button, under your Pokémon, on real
// phone sizes with the buttons where the browser puts them (measured there, with 7 px round each: left, top, right, bottom).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'main.js'), 'utf8'), at = src.indexOf('function upgSpot('), upgSpot = new Function(src.slice(at, src.indexOf('\n}\n', at) + 3) + 'return upgSpot;')();
[
  ['held sideways', [[653,245,743,335],[584,256,652,324],[607,199,675,267],[662,171,734,243],[530,113,588,171],[530,167,588,225],[530,275,588,333],[530,221,588,279],[1,73,59,131],[1,125,76,183],[7,189,153,335]], 750, 342, 330],
  ['held sideways, left-handed', [[7,245,97,335],[98,256,166,324],[75,199,143,267],[16,171,88,243],[162,113,220,171],[162,167,220,225],[162,275,220,333],[162,221,220,279],[1,73,59,131],[1,125,76,183],[597,189,743,335]], 750, 342, 330],
  ['held sideways, bigger buttons', [[643,235,743,335],[566,248,640,322],[592,184,666,258],[654,153,732,231],[510,107,570,167],[510,161,570,221],[510,269,570,329],[510,215,570,275],[1,73,59,131],[1,125,76,183],[7,189,153,335]], 750, 342, 330],
  ['held upright', [[285,559,383,657],[209,571,283,645],[235,509,309,583],[294,476,374,556],[228,445,286,503],[305,424,363,482],[150,579,208,637],[171,502,229,560],[1,73,59,131],[1,125,76,183],[7,511,153,657]], 390, 664, 200],
  ['held upright, left-handed, bigger buttons', [[7,553,111,657],[114,566,192,644],[86,500,164,578],[17,465,101,549],[111,433,171,493],[29,411,89,471],[193,575,253,635],[171,493,231,553],[1,73,59,131],[1,125,76,183],[237,511,383,657]], 390, 664, 200],
  ['a small old phone', [[471,223,561,313],[402,234,470,302],[425,177,493,245],[480,149,552,221],[348,91,406,149],[348,145,406,203],[348,253,406,311],[348,199,406,257],[1,73,59,131],[53,73,128,131],[7,167,153,313]], 568, 320, 180]
].forEach(function (c) {
  test('the new-move panel keeps clear: ' + c[0], function () {
    const s = upgSpot(c[1], c[2], c[3], 0, 0), top = s[2] - 121; // as tall as it is with four buttons
    c[1].forEach(function (o) { assert.ok(!(o[0] < s[1] && o[2] > s[0] && o[1] < s[2] && o[3] > top), 'over a button at ' + o + ': ' + s); });
    assert.ok(s[0] >= 0 && s[1] <= c[2] && s[2] <= c[3], 'on the screen: ' + s); assert.ok(s[1] - s[0] >= c[4], 'wide enough: ' + s); assert.ok(top >= c[3] / 2 + 18, 'under your Pokémon: ' + top); });
});
test('with no clear space it still gets a place on the screen', function () { const s = upgSpot([[0, 0, 400, 300]], 400, 300, 0, 0); assert.ok(s[0] >= 0 && s[1] <= 400 && s[1] > s[0] && s[2] <= 300); });
