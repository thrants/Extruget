// Extruget — serwer. Bez zewnętrznych pakietów: Node 24 (http + wbudowany SQLite).
// Uruchomienie: node server.js   (zmienne: PORT, HOST, DATA_DIR, GCODE_DIR)
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { Store, LANGS } = require('./lib/db');
const { parse3mf } = require('./lib/threemf');
const { matchFilament } = require('./lib/match');

// Wersja .exe (Node SEA): pliki strony są zaszyte w programie, dane leżą obok pliku .exe.
const SEA = (() => { try { const s = require('node:sea'); return s.isSea() ? s : null; } catch { return null; } })();
const PORT = +process.env.PORT || 8787;
const HOST = process.env.HOST || '127.0.0.1';
const DATA_DIR = path.resolve(process.env.DATA_DIR || (SEA ? path.join(path.dirname(process.execPath), 'extruget-data') : path.join(__dirname, 'data')));
const GCODE_DIR = process.env.GCODE_DIR ? path.resolve(process.env.GCODE_DIR) : null;
const PUBLIC = path.join(__dirname, 'public');
const THUMBS = path.join(DATA_DIR, 'thumbs');
const MAX_UPLOAD = 300 * 1024 * 1024;
const SESSION_DAYS = 90;

fs.mkdirSync(THUMBS, { recursive: true });
const store = new Store(path.join(DATA_DIR, 'extruget.db'));
// Wersja .exe nie ma okna konsoli, więc wyłącza się sama, gdy żadne okno aplikacji nie jest otwarte (build/build-exe.js).
const desktop = { on: false, open: 0, changed: () => {} };
const uploads = new Map(); // token -> { parsed, expires }

// ---------- hasła i sesje ----------
function hashPass(pass) {
  const salt = crypto.randomBytes(16);
  return `${salt.toString('hex')}:${crypto.scryptSync(pass, salt, 64).toString('hex')}`;
}
function checkPass(pass, stored) {
  const [salt, hash] = String(stored).split(':');
  const a = crypto.scryptSync(pass, Buffer.from(salt, 'hex'), 64);
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function newSession(res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  store.run('INSERT INTO sessions(token, user_id, expires) VALUES (?,?,?)', token, userId, Date.now() + SESSION_DAYS * 86400000);
  res.setHeader('Set-Cookie', `sid=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_DAYS * 86400}`);
}
function currentUser(req) {
  const m = /(?:^|;\s*)sid=([a-f0-9]{64})/.exec(req.headers.cookie || '');
  if (!m) return null;
  const s = store.one('SELECT u.id, u.name, u.admin, u.lang, s.expires FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?', m[1]);
  if (!s || s.expires < Date.now()) return null;
  return { id: s.id, name: s.name, admin: !!s.admin, lang: s.lang || null, token: m[1] };
}

// ---------- pomocnicze ----------
const send = (res, code, obj) => {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
};
class HttpError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const fail = (code, msg) => { throw new HttpError(code, msg); };

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(new HttpError(413, 'Plik jest za duży')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
async function readJson(req) {
  const buf = await readBody(req, 2 * 1024 * 1024);
  if (!buf.length) return {};
  try { return JSON.parse(buf.toString('utf8')); } catch { fail(400, 'Niepoprawne dane'); }
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
function serveStatic(req, res, urlPath) {
  const rel = urlPath === '/' ? 'index.html' : decodeURIComponent(urlPath).replace(/^\/+/, '');
  if (SEA) {
    let name = rel;
    let buf;
    try { buf = SEA.getAsset('public/' + name); } catch { name = 'index.html'; buf = SEA.getAsset('public/index.html'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(name)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    return res.end(Buffer.from(buf));
  }
  const file = path.resolve(PUBLIC, rel);
  if (!file.startsWith(PUBLIC + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    // aplikacja jednostronicowa — nieznane ścieżki dostają index.html
    return serveFile(res, path.join(PUBLIC, 'index.html'));
  }
  return serveFile(res, file);
}
function serveFile(res, file) {
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
}

// ---------- obsługa pliku z Bambu Studio ----------
function analyse(buf, fileName) {
  const parsed = parse3mf(buf, fileName);
  const token = crypto.randomBytes(16).toString('hex');
  const now = Date.now();
  for (const [k, v] of uploads) if (v.expires < now) uploads.delete(k);
  uploads.set(token, { parsed, expires: now + 6 * 3600000 });
  const spools = store.spools();
  const memory = store.memory();
  return {
    token, name: parsed.name, file_name: parsed.file_name, next_id: store.nextId('prints', 'P'), printer: parsed.printer,
    printer_id: guessPrinter(parsed.printer),
    plates: parsed.plates.map((p) => ({
      plate: p.plate, name: p.name, hours: p.hours, weight: p.weight, support: p.support, layer: p.layer, objects: p.objects,
      has_thumb: !!p.thumb, filaments: p.filaments.map((f) => ({ ...f, match: matchFilament(f, spools, memory) })),
    })),
  };
}
// Która z drukarek pasuje do modelu z pliku: ten sam model, przy kilku — ostatnio używana; inaczej domyślna.
function guessPrinter(info) {
  const norm = (x) => String(x || '').toLowerCase().replace(/bambu\s*lab/g, '').replace(/[^a-z0-9]/g, '');
  const list = store.printers().filter((p) => !p.retired);
  const want = norm(info && info.model);
  const same = want ? list.filter((p) => norm(p.model) === want || norm(p.name) === want) : [];
  if (same.length) return same.sort((a, b) => (b.last_used || '').localeCompare(a.last_used || ''))[0].id;
  return store.defaultPrinterId();
}
function uploadThumb(token, plate) {
  const u = uploads.get(token);
  return u && u.parsed.plates.find((p) => p.plate === plate)?.thumb;
}
function gcodeFiles() {
  if (!GCODE_DIR) return [];
  const out = [];
  const walk = (dir, depth) => {
    let list = [];
    try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of list) {
      const full = path.join(dir, e.name);
      if (e.isDirectory() && depth < 3 && !e.name.startsWith('#') && !e.name.startsWith('@')) walk(full, depth + 1);
      else if (e.isFile() && /\.gcode\.3mf$/i.test(e.name)) {
        const st = fs.statSync(full);
        out.push({ path: path.relative(GCODE_DIR, full).split(path.sep).join('/'), name: e.name, size: st.size, modified: st.mtime.toISOString() });
      }
    }
  };
  walk(GCODE_DIR, 0);
  return out.sort((a, b) => b.modified.localeCompare(a.modified)).slice(0, 60);
}

// ---------- API ----------
async function api(req, res, url, user) {
  const p = url.pathname.replace(/^\/api/, '');
  const m = req.method;
  let g;

  if (p === '/me' && m === 'GET') {
    return send(res, 200, { user: user && { id: user.id, name: user.name, admin: user.admin, lang: user.lang }, needs_setup: !store.one('SELECT COUNT(*) n FROM users').n, desktop: desktop.on });
  }
  // otwarte okno aplikacji trzyma to połączenie
  if (p === '/alive' && m === 'GET' && desktop.on) {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
    res.write(': ok\n\n');
    desktop.open++; desktop.changed();
    res.on('close', () => { desktop.open--; desktop.changed(); });
    return;
  }
  if (p === '/setup' && m === 'POST') {
    if (store.one('SELECT COUNT(*) n FROM users').n) fail(403, 'Konto już istnieje — zaloguj się');
    const b = await readJson(req);
    if (!String(b.name || '').trim() || String(b.pass || '').length < 6) fail(400, 'Podaj nazwę i hasło (min. 6 znaków)');
    const lang = store.initialSetup({ lang: b.lang, currency: b.currency });
    const id = Number(store.run('INSERT INTO users(name, pass, created, admin, lang) VALUES (?,?,?,1,?)', b.name.trim(), hashPass(b.pass), new Date().toISOString(), lang).lastInsertRowid);
    newSession(res, id);
    return send(res, 200, { ok: true });
  }
  if (p === '/login' && m === 'POST') {
    const b = await readJson(req);
    const u = store.one('SELECT * FROM users WHERE name = ?', String(b.name || '').trim());
    if (!u || !checkPass(String(b.pass || ''), u.pass)) fail(401, 'Zła nazwa albo hasło');
    newSession(res, u.id);
    return send(res, 200, { ok: true });
  }

  if (!user) fail(401, 'Zaloguj się');
  // zmiany tylko z naszej strony (obrona przed CSRF razem z SameSite=Strict)
  if (m !== 'GET' && req.headers['x-extruget'] !== '1') fail(403, 'Brak nagłówka aplikacji');

  if (p === '/logout' && m === 'POST') {
    store.run('DELETE FROM sessions WHERE token = ?', user.token);
    res.setHeader('Set-Cookie', 'sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
    return send(res, 200, { ok: true });
  }
  if (p === '/users' && m === 'GET') {
    return send(res, 200, store.all('SELECT id, name, created, admin FROM users ORDER BY id').map((u) => ({ ...u, admin: !!u.admin })));
  }
  if (p === '/users' && m === 'POST') {
    if (!user.admin) fail(403, 'Tylko administrator może dodawać konta');
    const b = await readJson(req);
    if (!String(b.name || '').trim() || String(b.pass || '').length < 6) fail(400, 'Podaj nazwę i hasło (min. 6 znaków)');
    if (store.one('SELECT id FROM users WHERE name = ?', b.name.trim())) fail(400, 'Takie konto już jest');
    store.run('INSERT INTO users(name, pass, created, admin, lang) VALUES (?,?,?,?,?)', b.name.trim(), hashPass(b.pass), new Date().toISOString(), b.admin ? 1 : 0,
      LANGS.includes(b.lang) ? b.lang : user.lang);
    return send(res, 200, { ok: true });
  }
  if ((g = /^\/users\/(\d+)$/.exec(p))) {
    if (!user.admin) fail(403, 'Tylko administrator może zmieniać konta');
    const id = +g[1];
    const u = store.one('SELECT * FROM users WHERE id = ?', id) || fail(404, 'Nie ma takiego konta');
    if (m === 'DELETE') {
      if (id === user.id) fail(400, 'Nie możesz usunąć własnego konta');
      store.tx(() => { store.run('DELETE FROM sessions WHERE user_id = ?', id); store.run('DELETE FROM users WHERE id = ?', id); });
      return send(res, 200, { ok: true });
    }
    if (m === 'PUT') {
      const b = await readJson(req);
      if (b.admin !== undefined) {
        if (id === user.id && !b.admin) fail(400, 'Nie możesz odebrać sobie uprawnień administratora');
        store.run('UPDATE users SET admin = ? WHERE id = ?', b.admin ? 1 : 0, id);
      }
      if (b.pass !== undefined) {
        if (String(b.pass).length < 6) fail(400, 'Nowe hasło: min. 6 znaków');
        // nowe hasło = wylogowanie tej osoby ze wszystkich urządzeń
        store.tx(() => { store.run('UPDATE users SET pass = ? WHERE id = ?', hashPass(String(b.pass)), u.id); store.run('DELETE FROM sessions WHERE user_id = ? AND token <> ?', u.id, user.token); });
      }
      return send(res, 200, { ok: true });
    }
  }
  if (p === '/me/lang' && m === 'PUT') {
    const b = await readJson(req);
    if (!LANGS.includes(b.lang)) fail(400, 'Nieznany język');
    store.run('UPDATE users SET lang = ? WHERE id = ?', b.lang, user.id);
    return send(res, 200, { ok: true });
  }
  if (p === '/password' && m === 'POST') {
    const b = await readJson(req);
    const u = store.one('SELECT * FROM users WHERE id = ?', user.id);
    if (!checkPass(String(b.old || ''), u.pass)) fail(400, 'Obecne hasło się nie zgadza');
    if (String(b.pass || '').length < 6) fail(400, 'Nowe hasło: min. 6 znaków');
    store.run('UPDATE users SET pass = ? WHERE id = ?', hashPass(b.pass), user.id);
    return send(res, 200, { ok: true });
  }

  if (p === '/state' && m === 'GET') {
    return send(res, 200, {
      settings: store.settings(), spools: store.spools(), locations: store.locations(), spool_types: store.spoolTypes(), projects: store.projectPicks(),
      recent: store.prints({ limit: 6 }), next_print: store.nextId('prints', 'P'), gcode_dir: !!GCODE_DIR,
      printers: store.printers(), default_printer: store.defaultPrinterId(),
    });
  }

  // drukarki
  if (p === '/printers' && m === 'GET') return send(res, 200, store.printers());
  if (p === '/printers' && m === 'POST') {
    try { return send(res, 200, { id: store.savePrinter(await readJson(req)) }); } catch (e) { fail(400, e.message); }
  }
  if ((g = /^\/printers\/(\d+)$/.exec(p))) {
    try {
      if (m === 'PUT') { store.savePrinter(await readJson(req), +g[1]); return send(res, 200, store.printers()); }
      if (m === 'DELETE') { store.deletePrinter(+g[1]); return send(res, 200, store.printers()); }
    } catch (e) { fail(400, e.message); }
  }
  if ((g = /^\/printers\/(\d+)\/default$/.exec(p)) && m === 'POST') {
    try { store.setDefaultPrinter(+g[1]); return send(res, 200, store.printers()); } catch (e) { fail(400, e.message); }
  }
  if (p === '/rates' && m === 'POST') {
    const b = await readJson(req);
    try { store.setRate(b.from_date, b.rate); return send(res, 200, store.settings()); } catch (e) { fail(400, e.message); }
  }
  if ((g = /^\/rates\/(\d{4}-\d{2}-\d{2})$/.exec(p)) && m === 'DELETE') {
    try { store.deleteRate(g[1]); return send(res, 200, store.settings()); } catch (e) { fail(400, e.message); }
  }
  if (p === '/settings' && m === 'PUT') { store.setSettings(await readJson(req)); return send(res, 200, store.settings()); }

  // wydruki
  if (p === '/prints' && m === 'GET') return send(res, 200, store.prints());
  if ((g = /^\/prints\/(P\d+)$/.exec(p))) {
    if (m === 'GET') return send(res, 200, store.print(g[1]) || fail(404, 'Nie ma takiego wydruku'));
    if (m === 'DELETE') { store.deletePrint(g[1]); fs.rmSync(path.join(THUMBS, `${g[1]}.png`), { force: true }); return send(res, 200, { ok: true }); }
  }
  if (p === '/prints' && m === 'POST') {
    const b = await readJson(req);
    const list = Array.isArray(b.prints) ? b.prints : [b];
    if (!list.length) fail(400, 'Brak danych');
    for (const d of list) {
      if (!String(d.name || '').trim()) fail(400, 'Podaj nazwę wydruku');
      if (d.printer_id && !store.printer(+d.printer_id)) fail(400, 'Nie ma takiej drukarki');
      for (const f of d.filaments || []) {
        if (f.spool_id && !store.one('SELECT id FROM spools WHERE id = ?', f.spool_id)) fail(400, `Nie ma szpuli ${f.spool_id}`);
      }
    }
    for (const d of list) if (d.project_id != null && !store.one('SELECT id FROM projects WHERE id = ?', d.project_id)) fail(400, 'Nie ma takiego projektu');
    let projectId = null;
    if (String(b.new_project || '').trim()) projectId = store.newProject(String(b.new_project).trim(), list[0].file_name);
    else if (list.length > 1 && b.project_name) projectId = store.newProject(String(b.project_name), list[0].file_name);
    const ids = [];
    for (const d of list) {
      const thumb = d.upload_token ? uploadThumb(d.upload_token, d.plate) : null;
      const id = store.savePrint({ ...d, project_id: projectId ?? d.project_id, thumb: !!thumb }, user.id);
      if (thumb) fs.writeFileSync(path.join(THUMBS, `${id}.png`), thumb);
      ids.push(id);
    }
    return send(res, 200, { ids });
  }

  // projekty
  if (p === '/projects' && m === 'GET') return send(res, 200, store.projects().map(({ prints, extras, ...x }) => x));
  if (p === '/projects' && m === 'POST') {
    const b = await readJson(req);
    const name = String(b.name || '').trim();
    if (!name) fail(400, 'Podaj nazwę projektu');
    try { return send(res, 200, { id: store.createProject(name, b.print_ids || []) }); } catch (e) { fail(400, e.message); }
  }
  if ((g = /^\/projects\/(\d+)(?:\/(prints|extras)(?:\/(P?\d+))?)?$/.exec(p))) {
    const [, id, sub, item] = g;
    if (!store.one('SELECT id FROM projects WHERE id = ?', +id)) fail(404, 'Nie ma takiego projektu');
    if (!sub && m === 'GET') return send(res, 200, store.project(id));
    if (!sub && m === 'DELETE') { store.deleteProject(+id); return send(res, 200, { ok: true }); }
    if (!sub && m === 'PATCH') {
      const b = await readJson(req);
      if (b.name !== undefined) {
        if (!String(b.name).trim()) fail(400, 'Podaj nazwę projektu');
        store.run('UPDATE projects SET name = ? WHERE id = ?', String(b.name).trim(), +id);
      }
      if (b.done !== undefined) store.run('UPDATE projects SET done = ? WHERE id = ?', b.done ? 1 : 0, +id);
      return send(res, 200, { ok: true });
    }
    if (sub === 'prints' && !item && m === 'POST') {
      const b = await readJson(req);
      try { store.tx(() => store.assignPrints(+id, b.print_ids || [])); } catch (e) { fail(400, e.message); }
      return send(res, 200, { ok: true });
    }
    if (sub === 'prints' && item && m === 'DELETE') { store.run('UPDATE prints SET project_id = NULL WHERE id = ? AND project_id = ?', item, +id); return send(res, 200, { ok: true }); }
    if (sub === 'extras' && !item && m === 'POST') {
      const b = await readJson(req);
      const label = String(b.label || '').trim(); const amount = +b.amount || 0; const hrs = +b.hours || 0;
      if (!label) fail(400, 'Wpisz, co to było');
      if (amount < 0 || hrs < 0 || !(amount || hrs)) fail(400, 'Podaj kwotę albo czas');
      const date = /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') ? b.date : new Date().toISOString().slice(0, 10);
      store.run('INSERT INTO project_extras(project_id, date, label, amount, hours) VALUES (?,?,?,?,?)', +id, date, label, amount, hrs);
      return send(res, 200, { ok: true });
    }
    if (sub === 'extras' && item && m === 'DELETE') { store.run('DELETE FROM project_extras WHERE id = ? AND project_id = ?', +item, +id); return send(res, 200, { ok: true }); }
  }
  if ((g = /^\/thumb\/(P\d+)$/.exec(p)) && m === 'GET') {
    const f = path.join(THUMBS, `${g[1]}.png`);
    if (!fs.existsSync(f)) fail(404, 'Brak miniatury');
    res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=86400' });
    return fs.createReadStream(f).pipe(res);
  }
  if ((g = /^\/upload-thumb\/([a-f0-9]{32})\/(\d+)$/.exec(p)) && m === 'GET') {
    const t = uploadThumb(g[1], +g[2]);
    if (!t) fail(404, 'Brak miniatury');
    res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=3600' });
    return res.end(t);
  }

  // plik z Bambu Studio
  if (p === '/parse' && m === 'POST') {
    const buf = await readBody(req, MAX_UPLOAD);
    const name = decodeURIComponent(String(req.headers['x-file-name'] || 'wydruk.gcode.3mf'));
    try { return send(res, 200, analyse(buf, path.basename(name))); } catch (e) { fail(400, e.message); }
  }
  if (p === '/gcode-files' && m === 'GET') return send(res, 200, gcodeFiles());
  if (p === '/parse-nas' && m === 'POST') {
    if (!GCODE_DIR) fail(400, 'Folder z plikami nie jest ustawiony');
    const b = await readJson(req);
    const full = path.resolve(GCODE_DIR, String(b.path || ''));
    if (!full.startsWith(GCODE_DIR + path.sep) || !/\.gcode\.3mf$/i.test(full) || !fs.existsSync(full)) fail(400, 'Nie ma takiego pliku');
    try { return send(res, 200, analyse(fs.readFileSync(full), path.basename(full))); } catch (e) { fail(400, e.message); }
  }

  // szpule
  if (p === '/spools' && m === 'GET') return send(res, 200, store.spools());
  if (p === '/spools' && m === 'POST') {
    const b = await readJson(req);
    if (!b.brand || !b.material || !(+b.weight_g > 0) || !(+b.price >= 0)) fail(400, 'Uzupełnij producenta, materiał, wagę i cenę');
    const qty = Math.min(20, Math.max(1, parseInt(b.qty, 10) || 1));
    return send(res, 200, { ids: store.saveSpool(b, qty) });
  }
  if ((g = /^\/spools\/(F\d+)$/.exec(p))) {
    if (m === 'GET') {
      const s = store.spool(g[1]) || fail(404, 'Nie ma takiej szpuli');
      const history = store.all(`SELECT p.id, p.date, p.name, p.status, f.grams FROM print_filaments f JOIN prints p ON p.id = f.print_id
        WHERE f.spool_id = ? ORDER BY p.date DESC, p.id DESC`, g[1]);
      return send(res, 200, { ...s, history });
    }
    if (m === 'PATCH') { store.updateSpool(g[1], await readJson(req)); return send(res, 200, store.spool(g[1])); }
  }
  if ((g = /^\/spools\/(F\d+)\/weigh$/.exec(p)) && m === 'POST') {
    const b = await readJson(req);
    try { return send(res, 200, store.weighSpool(g[1], b)); } catch (e) { fail(400, e.message); }
  }
  if ((g = /^\/spools\/(F\d+)\/again$/.exec(p)) && m === 'POST') {
    const s = store.spool(g[1]) || fail(404, 'Nie ma takiej szpuli');
    const b = await readJson(req);
    return send(res, 200, { ids: store.saveSpool({ ...s, price: b.price ?? s.price, bought: undefined, notes: '' }, 1) });
  }

  // puste szpule (typy i wagi)
  if (p === '/spool-types' && m === 'POST') {
    const b = await readJson(req);
    try { return send(res, 200, store.saveSpoolType(null, b)); } catch (e) { fail(400, e.message); }
  }
  if ((g = /^\/spool-types\/(\d+)$/.exec(p))) {
    if (m === 'PATCH') {
      const b = await readJson(req);
      try { return send(res, 200, store.saveSpoolType(+g[1], b)); } catch (e) { fail(400, e.message); }
    }
    if (m === 'DELETE') { store.deleteSpoolType(+g[1]); return send(res, 200, { ok: true }); }
  }

  // miejsca przechowywania i wilgotność
  if (p === '/locations' && m === 'POST') {
    const b = await readJson(req);
    try { store.saveLocation(null, b); return send(res, 200, store.locations()); } catch (e) { fail(400, e.message); }
  }
  if ((g = /^\/locations\/(\d+)$/.exec(p)) && (m === 'PATCH' || m === 'DELETE')) {
    const b = await readJson(req);
    try {
      if (m === 'PATCH') store.saveLocation(+g[1], b); else store.deleteLocation(+g[1], +b.move_to || null);
      return send(res, 200, store.locations());
    } catch (e) { fail(400, e.message); }
  }
  if ((g = /^\/locations\/(\d+)\/humidity$/.exec(p))) {
    if (m === 'GET') return send(res, 200, store.humidityLog(+g[1]));
    if (m === 'POST') {
      const b = await readJson(req);
      const v = +b.value;
      if (!(v >= 0 && v <= 100)) fail(400, 'Wilgotność 0–100%');
      store.setHumidity(+g[1], v);
      return send(res, 200, store.locations());
    }
  }

  // sprzedaż
  if (p === '/sales' && m === 'GET') return send(res, 200, store.sales());
  if (p === '/sales' && m === 'POST') {
    const b = await readJson(req);
    if (!(b.items || []).length) fail(400, 'Wybierz co najmniej jeden wydruk');
    try { return send(res, 200, { id: store.saveSale(b) }); } catch (e) { fail(400, e.message); }
  }
  if ((g = /^\/sales\/(S\d+)$/.exec(p)) && m === 'DELETE') { store.deleteSale(g[1]); return send(res, 200, { ok: true }); }

  if (p === '/summary' && m === 'GET') return send(res, 200, store.summary({ printer: +url.searchParams.get('printer') || null }));
  if (p === '/export' && m === 'GET') {
    const dump = {};
    for (const t of ['settings', 'energy_rates', 'printers', 'locations', 'humidity_log', 'spools', 'tares', 'spool_types', 'projects', 'project_extras', 'prints', 'print_filaments', 'sales', 'sale_items', 'match_memory']) dump[t] = store.all(`SELECT * FROM ${t}`);
    res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Disposition': `attachment; filename="extruget-${new Date().toISOString().slice(0, 10)}.json"` });
    return res.end(JSON.stringify(dump, null, 1));
  }

  fail(404, 'Nie ma takiej funkcji');
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname.startsWith('/api/')) {
      const user = currentUser(req);
      return await api(req, res, url, user);
    }
    if (req.method !== 'GET') { res.writeHead(405); return res.end(); }
    return serveStatic(req, res, url.pathname);
  } catch (e) {
    if (!(e instanceof HttpError)) console.error(e);
    if (!res.headersSent) send(res, e.code || 500, { error: e instanceof HttpError ? e.message : 'Błąd serwera' });
    else res.end();
  }
});

if (require.main === module) {
  server.listen(PORT, HOST, () => console.log(`Extruget działa: http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`));
}
module.exports = { server, store, desktop, PORT, HOST, DATA_DIR };
