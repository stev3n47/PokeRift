// Makes the game's music files (music/*.mp3) from the "16-bit Fantasy & Adventure" pack by Marllon Silva (xDeviruchi),
// https://xdeviruchi.itch.io/16-bit-fantasy-adventure-music-pack. The pack itself is not in this repository: download it
// and point this at its "Loopable + one shots/wav" folder (the .ogg folder works too: the same audio, compressed). Needs ffmpeg.
//   node tools/music.js "<pack>/Loopable + one shots/wav"
// Each track named in js/music.js (TRACKS) becomes its intro and loop, then the loop's first half second again
// (MUSIC_PAD), all at one loudness (-14 LUFS), as a 128 kbit/s MP3, which every browser can decode. js/music.js explains
// why the half second is there.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'music'), LUFS = -14;
// The track list and the numbers, read from js/music.js so there is one copy of them.
const ctx = {}; vm.createContext(ctx);
const src = fs.readFileSync(path.join(ROOT, 'js/music.js'), 'utf8');
vm.runInContext(/const MUSIC_V[^\n]*\n/.exec(src)[0].replace('const ', 'var ') + /const TRACKS = \{[\s\S]*?\n\};\n/.exec(src)[0].replace('const ', 'var '), ctx);
const dir = process.argv[2];
if (!dir || !fs.existsSync(dir)) { console.error('usage: node tools/music.js "<pack>/Loopable + one shots/wav"'); process.exit(1); }
const samples = function (file) { return +cp.execFileSync('ffprobe', ['-v', 'error', '-count_packets', '-show_entries', 'stream=duration_ts', '-of', 'csv=p=0', file], { encoding: 'utf8' }).trim(); };
fs.mkdirSync(OUT, { recursive: true });
const run = function (args) { return cp.execFileSync('ffmpeg', ['-hide_banner', '-nostdin', '-y'].concat(args), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); };
const loud = function (file, filter) {
  const r = cp.spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-filter_complex', filter + ',ebur128', '-f', 'null', '-'], { encoding: 'utf8' });
  const m = /Summary:[\s\S]*?I:\s*(-?[\d.]+) LUFS/.exec(r.stderr); if (!m) throw new Error('no loudness for ' + file); return +m[1];
};
Object.keys(ctx.TRACKS).forEach(function (k) {
  const T = ctx.TRACKS[k], to = path.join(OUT, k + '.mp3'), file = ['.wav', '.ogg'].map(function (e) { return path.join(dir, T.f + e); }).filter(fs.existsSync)[0];
  if (!file) throw new Error('missing ' + T.f);
  const n = samples(file); if (T.s + T.l > n) throw new Error(T.f + ': the loop ends at ' + (T.s + T.l) + ', after the file (' + n + ' samples)');
  // the intro and loop, then (for a loop) its first MUSIC_PAD samples again; one-shots play as they are
  const cut = T.l ? '[0:a]atrim=end_sample=' + (T.s + T.l) + ',asetpts=N/SR/TB[a];[0:a]atrim=start_sample=' + T.s + ':end_sample=' + (T.s + ctx.MUSIC_PAD) + ',asetpts=N/SR/TB[b];[a][b]concat=n=2:v=0:a=1' : '[0:a]anull';
  const gain = LUFS - loud(file, cut);
  run(['-i', file, '-filter_complex', cut + ',volume=' + gain.toFixed(2) + 'dB', '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '128k', '-map_metadata', '-1', to]);
  console.log(k + '.mp3', (fs.statSync(to).size / 1024).toFixed(0) + ' KB', (gain >= 0 ? '+' : '') + gain.toFixed(1) + ' dB');
});
