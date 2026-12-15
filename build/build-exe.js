// Buduje extruget.exe dla Windows (Node Single Executable Application).
// Wymaga: Node 24 i jednorazowo narzędzia postject (npx pobierze je z npm).
// Użycie (w folderze projektu):  node build/build-exe.js
// Wynik: dist/extruget.exe — jeden plik; dane zapisuje w folderze "extruget-data" obok siebie.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const VERSION = '1.0.1';
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist');
const WORK = path.join(OUT, 'build-tmp');
fs.rmSync(WORK, { recursive: true, force: true });
fs.mkdirSync(WORK, { recursive: true });

// Ikona i opis programu (bez tego Windows pokazuje ikonę i nazwę Node.js).
function brand(file) {
  // podpis Node.js i tak przestaje być ważny po zmianie pliku, więc go usuwamy
  const b = fs.readFileSync(file);
  const dir = b.readUInt32LE(0x3c) + 24 + 112 + 4 * 8; // PE32+: wpis „Certificate Table”
  const at = b.readUInt32LE(dir);
  const size = b.readUInt32LE(dir + 4);
  b.writeUInt16LE(2, b.readUInt32LE(0x3c) + 24 + 68); // program okienkowy: Windows nie otwiera czarnej konsoli
  const signed = at && at + size === b.length;
  if (signed) { b.writeUInt32LE(0, dir); b.writeUInt32LE(0, dir + 4); }
  fs.writeFileSync(file, signed ? b.subarray(0, at) : b);
  fs.writeFileSync(path.join(WORK, 'version.bin'), versionInfo({
    CompanyName: 'Extruget', FileDescription: 'Extruget', FileVersion: VERSION, InternalName: 'extruget',
    LegalCopyright: 'Extruget contributors, MIT license. Contains Node.js ' + process.versions.node + '.',
    OriginalFilename: 'extruget.exe', ProductName: 'Extruget', ProductVersion: VERSION,
  }));
  execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'set-resources.ps1'),
    '-Exe', file, '-Ico', path.join(__dirname, 'extruget.ico'), '-VersionBin', path.join(WORK, 'version.bin')], { stdio: 'inherit' });
}
// zasób VS_VERSIONINFO (format Windows)
function versionInfo(strings) {
  const pad = (b) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);
  const node = (key, value, text, kids = []) => {
    const head = pad(Buffer.concat([Buffer.alloc(6), Buffer.from(key + '\0', 'utf16le')]));
    const out = Buffer.concat([kids.length ? pad(Buffer.concat([head, value])) : Buffer.concat([head, value]), ...kids.map((k, i) => (i < kids.length - 1 ? pad(k) : k))]);
    out.writeUInt16LE(out.length, 0);
    out.writeUInt16LE(text ? value.length / 2 : value.length, 2);
    out.writeUInt16LE(text ? 1 : 0, 4);
    return out;
  };
  const none = Buffer.alloc(0);
  const [x, y, z] = VERSION.split('.').map(Number);
  const fixed = Buffer.alloc(52);
  [0xfeef04bd, 0x10000, x * 65536 + y, z * 65536, x * 65536 + y, z * 65536, 0x3f, 0, 0x40004, 1].forEach((v, i) => fixed.writeUInt32LE(v, i * 4));
  const table = node('040904b0', none, true, Object.entries(strings).map(([k, v]) => node(k, Buffer.from(v + '\0', 'utf16le'), true)));
  return node('VS_VERSION_INFO', fixed, false, [node('StringFileInfo', none, true, [table]),
    node('VarFileInfo', none, true, [node('Translation', Buffer.from([9, 4, 0xb0, 4]), false)])]);
}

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

// start: serwer + okno aplikacji. Program nie ma konsoli, więc błąd trafia do pliku otwieranego w Notatniku.
const stop = (e) => {
  const fs = require('node:fs');
  const text = 'Extruget nie uruchomił się. Skopiuj ten tekst i zgłoś go na https://github.com/thrants/Extruget/issues\\r\\n'
    + 'Extruget did not start. Copy this text and report it at the address above.\\r\\n\\r\\n' + (e && e.stack || e);
  for (const dir of [__path.dirname(process.execPath), require('node:os').tmpdir()]) {
    const file = __path.join(dir, 'extruget-error.txt');
    try { fs.writeFileSync(file, text); } catch { continue; }
    if (!process.env.NO_BROWSER) require('node:child_process').spawn('notepad.exe', [file], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
    break;
  }
  setTimeout(() => process.exit(1), 500);
};
// Własne okno (Edge w trybie aplikacji, bez paska adresu); bez Edge: domyślna przeglądarka.
const openBrowser = (port) => {
  if (process.env.NO_BROWSER) return;
  const url = 'http://localhost:' + port;
  const cp = require('node:child_process');
  const fallback = () => cp.exec('start "" "' + url + '"', { windowsHide: true });
  const edge = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean)
    .map((d) => __path.join(d, 'Microsoft', 'Edge', 'Application', 'msedge.exe')).find((f) => require('node:fs').existsSync(f));
  if (!edge) return fallback();
  const p = cp.spawn(edge, ['--app=' + url], { detached: true, stdio: 'ignore' });
  p.on('error', fallback);
  p.unref();
};
// czy na tym porcie odpowiada Extruget (a nie inny program)?
const isExtruget = async (port) => {
  try {
    const r = await fetch('http://127.0.0.1:' + port + '/api/me', { signal: AbortSignal.timeout(3000) });
    return 'needs_setup' in await r.json();
  } catch { return false; }
};
try {
  const { server, store, desktop, PORT } = __load('server.js');
  // wyłącz program po zamknięciu ostatniego okna (chwila zapasu na odświeżenie strony); na pierwsze okno czekaj dłużej
  desktop.on = !process.env.NO_BROWSER;
  let quit;
  desktop.changed = (wait = 8000) => {
    clearTimeout(quit);
    if (desktop.on && !desktop.open) quit = setTimeout(() => { try { store.db.close(); } catch {} process.exit(0); }, wait);
  };
  let port = PORT;
  server.on('listening', () => {
    desktop.changed(180000);
    openBrowser(port);
  });
  server.on('error', async (e) => {
    if (e.code !== 'EADDRINUSE' && e.code !== 'EACCES') return stop(e);
    if (await isExtruget(port)) {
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
const exe = path.join(OUT, 'extruget.exe');
fs.copyFileSync(process.execPath, exe);
if (process.platform === 'win32') brand(exe);
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
execFileSync(npx, ['--yes', 'postject@1.0.0-alpha.6', 'extruget.exe', 'NODE_SEA_BLOB', 'build-tmp/sea-prep.blob',
  '--sentinel-fuse', 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2', '--overwrite'], { cwd: OUT, stdio: 'inherit', shell: process.platform === 'win32' });
fs.rmSync(WORK, { recursive: true, force: true });
console.log('Gotowe: ' + exe + ' (' + Math.round(fs.statSync(exe).size / 1048576) + ' MB)');
