// Stamps a release. GitHub Pages lets browsers and its CDN keep a file for ten minutes, so just after a release a phone can
// load an old index.html with new scripts, or new and old scripts together, and the game breaks. This gives every script,
// the stylesheet and the map art a version taken from its contents (js/main.js?v=1a2b3c4d), so a page always loads the files
// it was made with, and names the release in index.html and version.json, which the page checks to reload itself when the
// site has moved on.
// Run it before every commit that changes the game:   node tools/stamp.js   (or --check to fail if index.html is out of date)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), IDX = path.join(ROOT, 'index.html');
const sha = function (s) { return crypto.createHash('sha1').update(s).digest('hex').slice(0, 8); };
const hash = function (f) { return sha(fs.readFileSync(path.join(ROOT, f))); };

const before = fs.readFileSync(IDX, 'utf8');
let html = before.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=")((?:js|css)\/[^"?]+)(?:\?v=[0-9a-f]*)?"/g, function (m, a, f) { return a + f + '?v=' + hash(f) + '"'; });
const rev = {};
fs.readdirSync(path.join(ROOT, 'img')).filter(function (f) { return /\.(png|webp)$/.test(f); }).sort().forEach(function (f) { rev[f] = hash('img/' + f); });
const STAMP = /<script id="build">[^<]*<\/script>/;
if (!STAMP.test(html)) throw new Error('index.html needs a <script id="build"></script> in its head');
const build = sha(html.replace(STAMP, '') + JSON.stringify(rev));
html = html.replace(STAMP, '<script id="build">var PR_BUILD = \'' + build + '\', PR_REV = ' + JSON.stringify(rev) + ';</script>');
const ver = JSON.stringify({ build: build }) + '\n', VJ = path.join(ROOT, 'version.json');
const same = html === before && fs.existsSync(VJ) && fs.readFileSync(VJ, 'utf8') === ver;
if (process.argv[2] === '--check') { console.log(same ? 'stamped ' + build : 'out of date: run node tools/stamp.js'); process.exit(same ? 0 : 1); }
fs.writeFileSync(IDX, html); fs.writeFileSync(VJ, ver);
console.log((same ? 'unchanged ' : 'stamped ') + build);
