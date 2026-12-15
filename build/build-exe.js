// Buduje tracker.exe dla Windows (Node Single Executable Application).
// Wymaga: Node 24 i jednorazowo narzędzia postject (npx pobierze je z npm).
// Użycie (w folderze projektu):  node build/build-exe.js
// Wynik: dist/tracker.exe — jeden plik; dane zapisuje w folderze "tracker-dane" obok siebie.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist');
const WORK = path.join(OUT, 'build-tmp');
fs.rmSync(WORK, { recursive: true, force: true });
fs.mkdirSync(WORK, { recursive: true });

// 1. Sklejenie modułów w jeden plik (SEA umie wczytać tylko jeden skrypt).
const MODULES = ['server.js', 'lib/db.js', 'lib/threemf.js', 'lib/match.js', 'public/materials.js'];
const body = MODULES.map((m) => {
  const src = fs.readFileSync(path.join(ROOT, m), 'utf8').replace(/^#!.*\n/, '');
  return `${JSON.stringify(m)}: function (module, exports, require, __filename, __dirname) {\n${src}\n}`;
}).join(',\n');
const bundle = `'use strict';
const __path = require('node:path');
const __defs = {
${body}
};
const __cache = {};
function __load(name) {
  if (__cache[name]) return __cache[name].exports;
  const module = { exports: {} };
  __cache[name] = module;
  const dir = __path.posix.dirname(name);
  const req = (spec) => {
    if (!spec.startsWith('.')) return require(spec);
    let target = __path.posix.normalize(__path.posix.join(dir, spec));
    if (!target.endsWith('.js')) target += '.js';
    if (!__defs[target]) throw new Error('Brak modułu w paczce: ' + target);
    return __load(target);
  };
  __defs[name].call(module.exports, module, module.exports, req, name, dir);
  return module.exports;
}

// start: serwer + otwarcie przeglądarki
const say = (pl, en) => console.log(pl + '\\n' + en + '\\n');
// okno ma nie znikać od razu po błędzie, żeby dało się go przeczytać
const stop = (e) => {
  console.error(e);
  say('Tracker nie uruchomił się. Zrób zdjęcie tego okna i naciśnij Enter, żeby zamknąć.', 'The tracker did not start. Take a picture of this window and press Enter to close it.');
  process.stdin.resume();
  process.stdin.once('data', () => process.exit(1));
  process.stdin.once('end', () => process.exit(1));
};
const openBrowser = (port) => { if (!process.env.NO_BROWSER) require('node:child_process').exec('start "" "http://localhost:' + port + '"'); };
// czy na tym porcie odpowiada tracker (a nie inny program)?
const isTracker = async (port) => {
  try {
    const r = await fetch('http://127.0.0.1:' + port + '/api/me', { signal: AbortSignal.timeout(3000) });
    return 'needs_setup' in await r.json();
  } catch { return false; }
};
try {
  const { server, PORT, DATA_DIR } = __load('server.js');
  let port = PORT;
  server.on('listening', () => {
    say('Tracker druku działa: http://localhost:' + port, '3D print tracker is running.');
    say('Dane: ' + DATA_DIR, 'Your data is in the folder above.');
    say('Nie zamykaj tego okna, dopóki używasz trackera.', 'Keep this window open while you use the tracker.');
    openBrowser(port);
  });
  server.on('error', async (e) => {
    if (e.code !== 'EADDRINUSE' && e.code !== 'EACCES') return stop(e);
    if (await isTracker(port)) {
      say('Tracker już działa. Otwieram przeglądarkę.', 'The tracker is already running. Opening the browser.');
      openBrowser(port);
      return setTimeout(() => process.exit(0), 1500);
    }
    // port zajęty przez inny program: spróbuj następnego
    if (port >= PORT + 10) return stop(e);
    server.listen(++port, '127.0.0.1');
  });
  server.listen(port, '127.0.0.1');
} catch (e) { stop(e); }
`;
fs.writeFileSync(path.join(WORK, 'bundle.js'), bundle);
if (process.env.BUNDLE_ONLY) { console.log('Paczka: ' + path.join(WORK, 'bundle.js')); process.exit(0); }

// 2. Pliki strony jako zasoby wewnątrz .exe
const assets = {};
for (const f of fs.readdirSync(path.join(ROOT, 'public'))) assets['public/' + f] = '../../public/' + f;
// ścieżki względne: nie trafi do .exe ścieżka z Twojego dysku
const config = { main: 'bundle.js', output: 'sea-prep.blob', disableExperimentalSEAWarning: true, useCodeCache: false, useSnapshot: false, assets };
fs.writeFileSync(path.join(WORK, 'sea-config.json'), JSON.stringify(config, null, 2));
execFileSync(process.execPath, ['--experimental-sea-config', 'sea-config.json'], { cwd: WORK, stdio: 'inherit' });

// 3. Kopia node.exe + wstrzyknięcie paczki
const exe = path.join(OUT, 'tracker.exe');
fs.copyFileSync(process.execPath, exe);
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
execFileSync(npx, ['--yes', 'postject@1.0.0-alpha.6', 'tracker.exe', 'NODE_SEA_BLOB', 'build-tmp/sea-prep.blob',
  '--sentinel-fuse', 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2', '--overwrite'], { cwd: OUT, stdio: 'inherit', shell: process.platform === 'win32' });
fs.rmSync(WORK, { recursive: true, force: true });
console.log('Gotowe: ' + exe + ' (' + Math.round(fs.statSync(exe).size / 1048576) + ' MB)');
