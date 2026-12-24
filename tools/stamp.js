// Stamps a release. GitHub Pages lets browsers and its CDN keep a file for ten minutes, so just after a release a phone can
// load an old index.html with new scripts, or new and old scripts together, and the game breaks. This gives every script,
// the stylesheet and the map art a version taken from its contents (js/main.js?v=1a2b3c4d), so a page always loads the files
// it was made with, and names the release in index.html and version.json, which the page checks to reload itself when the
// site has moved on.
// It also numbers the releases, for the version shown in Settings: a build that differs from the last committed one
// (version.json at git HEAD) gets the next number and today's date; the same build keeps its number and date, so running it
// again, or --check in CI, changes nothing.
// The service worker (sw.js) gets the build and the list of img/fx pictures, so each release changes it: browsers only
// install a worker again when its file changes, and installing is when it keeps the release's files for offline play.
// Run it before every commit that changes the game:   node tools/stamp.js   (or --check to fail if index.html is out of date)
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), IDX = path.join(ROOT, 'index.html');
const sha = function (s) { return crypto.createHash('sha1').update(s).digest('hex').slice(0, 8); };
const hash = function (f) { return sha(fs.readFileSync(path.join(ROOT, f))); };

// The release for a build, given the last committed one (prev: { version, build, date }), the number of commits so far (to
// start the count when no release had a number yet) and today's date (YYYY-MM-DD).
function release(prev, build, commits, today) {
  prev = prev || {};
  if (prev.build === build && prev.version) return { version: prev.version, build: build, date: prev.date };
  return { version: (prev.version || commits || 0) + 1, build: build, date: today };
}
module.exports = { release: release };
if (require.main !== module) return;

const git = function (a) { try { return cp.execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return null; } };
const VJ = path.join(ROOT, 'version.json');
const json = function (s) { try { return JSON.parse(s); } catch (e) { return null; } };
const prev = json(git(['show', 'HEAD:version.json'])) || (fs.existsSync(VJ) && json(fs.readFileSync(VJ, 'utf8'))) || {};

const before = fs.readFileSync(IDX, 'utf8'), SW = path.join(ROOT, 'sw.js'), swBefore = fs.readFileSync(SW, 'utf8');
const SWB = /^const BUILD = '[0-9a-f]*', FX = \[[^\]\n]*\];$/m;
if (!SWB.test(swBefore)) throw new Error('sw.js needs a line: const BUILD = \'\', FX = [];');
let html = before.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=")((?:js|css)\/[^"?]+)(?:\?v=[0-9a-f]*)?"/g, function (m, a, f) { return a + f + '?v=' + hash(f) + '"'; });
const rev = {};
// (only the pictures something in the page names: the service worker keeps every one listed for offline play)
const src = before.replace(/<script id="build">[^<]*<\/script>/, '') + fs.readdirSync(path.join(ROOT, 'js')).concat(['../css/style.css']).filter(function (f) { return /\.(js|css)$/.test(f); }).map(function (f) { return fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'); }).join('\n');
fs.readdirSync(path.join(ROOT, 'img')).concat(fs.readdirSync(path.join(ROOT, 'img', 'pfx')).map(function (f) { return 'pfx/' + f; })).filter(function (f) { return /\.(png|webp)$/.test(f) && src.includes(f); }).sort().forEach(function (f) { rev[f] = hash('img/' + f); });
const STAMP = /<script id="build">[^<]*<\/script>/;
if (!STAMP.test(html)) throw new Error('index.html needs a <script id="build"></script> in its head');
const fx = fs.readdirSync(path.join(ROOT, 'img', 'fx')).filter(function (f) { return /\.(png|webp|gif)$/.test(f); }).sort();
const build = sha(html.replace(STAMP, '') + JSON.stringify(rev) + swBefore.replace(SWB, '') + JSON.stringify(fx));
const R = release(prev, build, +(git(['rev-list', '--count', 'HEAD']) || 0), new Date().toISOString().slice(0, 10));
html = html.replace(STAMP, '<script id="build">var PR_BUILD = \'' + build + '\', PR_VERSION = ' + R.version + ', PR_DATE = \'' + R.date + '\', PR_REV = ' + JSON.stringify(rev) + ';</script>');
const sw = swBefore.replace(SWB, function () { return 'const BUILD = \'' + build + '\', FX = ' + JSON.stringify(fx) + ';'; });
const ver = JSON.stringify(R) + '\n';
const same = html === before && sw === swBefore && fs.existsSync(VJ) && fs.readFileSync(VJ, 'utf8') === ver;
if (process.argv[2] === '--check') { console.log(same ? 'stamped version ' + R.version + ' (' + build + ')' : 'out of date: run node tools/stamp.js'); process.exit(same ? 0 : 1); }
fs.writeFileSync(IDX, html); fs.writeFileSync(SW, sw); fs.writeFileSync(VJ, ver);
console.log((same ? 'unchanged' : 'stamped') + ' version ' + R.version + ' (' + build + ', ' + R.date + ')');
