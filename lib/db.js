// Baza SQLite (wbudowana w Node 24) i wszystkie obliczenia: stan szpul, koszty, sprzedaż.
'use strict';
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL, pass TEXT NOT NULL, created TEXT NOT NULL, admin INTEGER DEFAULT 0, lang TEXT);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS locations (id INTEGER PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, humidity REAL, humidity_at TEXT);
CREATE TABLE IF NOT EXISTS humidity_log (id INTEGER PRIMARY KEY, location_id INTEGER NOT NULL, value REAL NOT NULL, at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS spools (
  id TEXT PRIMARY KEY, brand TEXT NOT NULL, material TEXT NOT NULL, finish TEXT DEFAULT 'Basic',
  color_name TEXT, color_hex TEXT, weight_g REAL NOT NULL, price REAL NOT NULL, bought TEXT, shop TEXT,
  location_id INTEGER, adjust_g REAL DEFAULT 0, empty INTEGER DEFAULT 0, dried_at TEXT, notes TEXT, created TEXT);
CREATE TABLE IF NOT EXISTS tares (brand TEXT PRIMARY KEY, tare_g REAL NOT NULL);
CREATE TABLE IF NOT EXISTS spool_types (id INTEGER PRIMARY KEY, brand TEXT NOT NULL, kind TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', tare_g REAL NOT NULL, used_at TEXT);
CREATE TABLE IF NOT EXISTS projects (id INTEGER PRIMARY KEY, name TEXT NOT NULL, file_name TEXT, created TEXT);
CREATE TABLE IF NOT EXISTS project_extras (id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL, date TEXT NOT NULL, label TEXT NOT NULL, amount REAL DEFAULT 0, hours REAL DEFAULT 0);
CREATE TABLE IF NOT EXISTS prints (
  id TEXT PRIMARY KEY, date TEXT NOT NULL, name TEXT NOT NULL, hours REAL DEFAULT 0, layer REAL,
  status TEXT NOT NULL DEFAULT 'ok', reason TEXT, progress REAL DEFAULT 1, pieces INTEGER DEFAULT 1,
  project_id INTEGER, plate INTEGER, file_name TEXT, thumb INTEGER DEFAULT 0, other_cost REAL DEFAULT 0,
  notes TEXT, created_by INTEGER, created TEXT);
CREATE TABLE IF NOT EXISTS print_filaments (
  id INTEGER PRIMARY KEY, print_id TEXT NOT NULL, slot INTEGER, spool_id TEXT, grams REAL NOT NULL,
  f_type TEXT, f_color TEXT, f_profile TEXT, f_vendor TEXT);
CREATE INDEX IF NOT EXISTS pf_print ON print_filaments(print_id);
CREATE INDEX IF NOT EXISTS pf_spool ON print_filaments(spool_id);
CREATE TABLE IF NOT EXISTS sales (
  id TEXT PRIMARY KEY, date TEXT NOT NULL, buyer TEXT, channel TEXT, price REAL DEFAULT 0,
  packaging REAL DEFAULT 0, shipping REAL DEFAULT 0, include_failed INTEGER DEFAULT 0, notes TEXT, created TEXT);
CREATE TABLE IF NOT EXISTS sale_items (id INTEGER PRIMARY KEY, sale_id TEXT NOT NULL, print_id TEXT NOT NULL, qty REAL DEFAULT 1, label TEXT);
CREATE TABLE IF NOT EXISTS match_memory (key TEXT PRIMARY KEY, spool_id TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS printers (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, model TEXT, watts REAL NOT NULL DEFAULT 150, ams TEXT DEFAULT 'none',
  retired INTEGER DEFAULT 0, notes TEXT, created TEXT);
CREATE TABLE IF NOT EXISTS energy_rates (from_date TEXT PRIMARY KEY, rate REAL NOT NULL);
`;
// Cena prądu obowiązuje od daty do następnego wpisu; wydruk liczy się po cenie z dnia druku. Pierwszy wpis = „od początku”.
const RATE_START = '0000-01-01';
const LOC_KINDS = ['dryer', 'ams', 'box', 'bag', 'open'];
const SPOOL_KINDS = ['', 'plastic', 'card']; // '' = nie podano
const AMS_KINDS = ['none', 'ams', 'ams_lite', 'ams_2_pro', 'ams_ht', 'other'];

// printer_watts: pobór dla wydruków bez przypisanej drukarki; default_printer: id drukarki wybieranej domyślnie
const DEFAULT_SETTINGS = { electricity_rate: '0.29', printer_watts: '150', low_pct: '20', silica_pct: '30', default_printer: '0', currency: 'GBP' };
const CURRENCIES = ['GBP', 'PLN', 'EUR', 'USD'];
// orientacyjna cena prądu na start, zależnie od waluty (do zmiany w Ustawieniach)
const DEFAULT_RATE = { GBP: 0.27, PLN: 1.1, EUR: 0.3, USD: 0.17 };
const LANGS = ['pl', 'en'];
// miejsca na start, w języku osoby zakładającej bazę
const DEFAULT_LOCATIONS = {
  pl: [['Suszarka', 'dryer'], ['Komora AMS', 'ams'], ['Pojemnik', 'box'], ['Otwarte', 'open']],
  en: [['Dryer', 'dryer'], ['AMS', 'ams'], ['Dry box', 'box'], ['Open shelf', 'open']],
};

// Rodziny materiałów, progi wilgoci i podpowiedzi — wspólne z przeglądarką.
const MAT = require('../public/materials.js');
const { family } = MAT;
const MOISTURE = MAT.FAMILIES;

const now = () => new Date().toISOString();
const today = () => new Date().toISOString().slice(0, 10);
const r2 = (x) => Math.round(x * 100) / 100;

class Store {
  constructor(file) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    const hadTypes = !!this.one("SELECT 1 x FROM sqlite_master WHERE type = 'table' AND name = 'spool_types'");
    this.db.exec(SCHEMA);
    for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
      this.db.prepare('INSERT OR IGNORE INTO settings(key, value) VALUES (?, ?)').run(k, v);
    }
    this.migrate(hadTypes);
  }

  // ---------- ceny prądu ----------
  rates() { return this.all('SELECT from_date, rate FROM energy_rates ORDER BY from_date'); }
  rateOn(date, rates = this.rates()) {
    let r = rates[0]?.rate ?? 0;
    for (const x of rates) if (x.from_date <= date) r = x.rate;
    return r;
  }
  setRate(from, rate) {
    const f = String(from || '');
    const t = Date.parse(f + 'T00:00:00Z');
    if (f !== RATE_START && (!/^\d{4}-\d{2}-\d{2}$/.test(f) || Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== f)) throw new Error('Podaj datę, od której obowiązuje cena');
    if (rate === '' || rate == null || !(+rate >= 0 && +rate < 1000)) throw new Error('Podaj cenę prądu');
    this.run('INSERT INTO energy_rates(from_date, rate) VALUES (?, ?) ON CONFLICT(from_date) DO UPDATE SET rate = excluded.rate', f, +rate);
  }
  deleteRate(from) {
    if (from === RATE_START) throw new Error('Pierwszej ceny nie można usunąć, można ją poprawić');
    this.run('DELETE FROM energy_rates WHERE from_date = ?', from);
  }

  // Starsza baza (jedna drukarka): dodaj kolumnę printer_id i przypisz istniejące wydruki do drukarki domyślnej.
  migrate(hadTypes) {
    if (!this.all('PRAGMA table_info(spools)').some((c) => c.name === 'spool_type_id')) this.db.exec('ALTER TABLE spools ADD COLUMN spool_type_id INTEGER');
    if (!this.all('PRAGMA table_info(projects)').some((c) => c.name === 'done')) this.db.exec('ALTER TABLE projects ADD COLUMN done INTEGER DEFAULT 0');
    // do 1.0.2 waga pustej szpuli była jedna na producenta, teraz to lista typów; zważone już szpule dostają typ swojego producenta
    if (!hadTypes) this.tx(() => {
      this.run('INSERT INTO spool_types(brand, tare_g) SELECT brand, tare_g FROM tares ORDER BY brand');
      this.run('UPDATE spools SET spool_type_id = (SELECT t.id FROM spool_types t WHERE t.brand = spools.brand) WHERE adjust_g <> 0');
    });
    // starsza baza z jedną ceną prądu: ta cena obowiązuje od początku
    if (!this.rates().length) this.setRate(RATE_START, this.one("SELECT value FROM settings WHERE key = 'electricity_rate'").value);
    const ucols = this.all('PRAGMA table_info(users)').map((c) => c.name);
    if (!ucols.includes('admin')) this.db.exec('ALTER TABLE users ADD COLUMN admin INTEGER DEFAULT 0');
    if (!ucols.includes('lang')) this.db.exec('ALTER TABLE users ADD COLUMN lang TEXT');
    // starsza baza bez ról: najstarsze konto zostaje administratorem
    if (this.one('SELECT COUNT(*) n FROM users').n && !this.one('SELECT COUNT(*) n FROM users WHERE admin = 1').n) {
      this.run('UPDATE users SET admin = 1 WHERE id = (SELECT MIN(id) FROM users)');
    }
    // starsza baza: miejsca były zakładane od razu (po polsku)
    if (this.one('SELECT COUNT(*) n FROM users').n && !this.one('SELECT COUNT(*) n FROM locations').n) this.createLocations('pl');
    const cols = this.all('PRAGMA table_info(prints)').map((c) => c.name);
    if (!cols.includes('printer_id')) this.db.exec('ALTER TABLE prints ADD COLUMN printer_id INTEGER');
    this.db.exec('CREATE INDEX IF NOT EXISTS prints_printer ON prints(printer_id)');
    if (this.one('SELECT COUNT(*) n FROM prints WHERE printer_id IS NULL').n) {
      let def = this.defaultPrinterId();
      if (!def) def = this.savePrinter({ name: 'Moja drukarka', model: '', watts: this.settings().printer_watts, ams: 'none' });
      this.run('UPDATE prints SET printer_id = ? WHERE printer_id IS NULL', def);
    }
  }

  // Pierwsze uruchomienie: język, waluta i miejsca przechowywania.
  initialSetup({ lang, currency }) {
    const l = LANGS.includes(lang) ? lang : 'pl';
    if (CURRENCIES.includes(currency)) {
      this.run("UPDATE settings SET value = ? WHERE key = 'currency'", currency);
      this.setRate(RATE_START, DEFAULT_RATE[currency]);
    }
    if (!this.one('SELECT COUNT(*) n FROM locations').n) this.createLocations(l);
    return l;
  }
  createLocations(lang) {
    for (const [name, kind] of DEFAULT_LOCATIONS[lang] || DEFAULT_LOCATIONS.pl) this.run('INSERT INTO locations(name, kind) VALUES (?, ?)', name, kind);
  }

  all(sql, ...a) { return this.db.prepare(sql).all(...a); }
  one(sql, ...a) { return this.db.prepare(sql).get(...a); }
  run(sql, ...a) { return this.db.prepare(sql).run(...a); }
  tx(fn) {
    this.db.exec('BEGIN');
    try { const r = fn(); this.db.exec('COMMIT'); return r; } catch (e) { this.db.exec('ROLLBACK'); throw e; }
  }

  settings() {
    const s = {};
    for (const row of this.all('SELECT key, value FROM settings')) s[row.key] = row.value;
    const rates = this.rates();
    return { electricity_rate: this.rateOn(today(), rates), energy_rates: rates, printer_watts: +s.printer_watts, low_pct: +s.low_pct, silica_pct: +s.silica_pct, default_printer: +s.default_printer || 0,
      currency: CURRENCIES.includes(s.currency) ? s.currency : 'GBP' };
  }
  setSettings(obj) {
    if (CURRENCIES.includes(obj.currency)) this.run("UPDATE settings SET value = ? WHERE key = 'currency'", obj.currency);
    for (const k of Object.keys(DEFAULT_SETTINGS)) {
      if (k === 'currency' || k === 'electricity_rate') continue; // ceny prądu: setRate()
      if (obj[k] !== undefined && Number.isFinite(+obj[k])) this.run('UPDATE settings SET value = ? WHERE key = ?', String(+obj[k]), k);
    }
  }

  nextId(table, prefix) {
    const row = this.one(`SELECT MAX(CAST(SUBSTR(id, 2) AS INTEGER)) n FROM ${table}`);
    return prefix + String((row.n || 0) + 1).padStart(3, '0');
  }

  // ---------- drukarki ----------
  printers() {
    const stats = new Map(this.all(`SELECT printer_id, COUNT(*) n, SUM(hours) h, MAX(date) last FROM prints GROUP BY printer_id`).map((r) => [r.printer_id, r]));
    const def = this.defaultPrinterId();
    return this.all('SELECT * FROM printers ORDER BY retired, id').map((p) => {
      const st = stats.get(p.id) || { n: 0, h: 0, last: null };
      return { ...p, retired: !!p.retired, is_default: p.id === def, prints: st.n, hours: r2(st.h || 0), last_used: st.last };
    });
  }
  printer(id) { return this.one('SELECT * FROM printers WHERE id = ?', id) || null; }
  // drukarka domyślna: z ustawień, a jak jej nie ma — pierwsza nie wycofana
  defaultPrinterId() {
    const s = +(this.one("SELECT value FROM settings WHERE key = 'default_printer'")?.value) || 0;
    if (s && this.one('SELECT id FROM printers WHERE id = ? AND retired = 0', s)) return s;
    return this.one('SELECT id FROM printers WHERE retired = 0 ORDER BY id')?.id || null;
  }
  savePrinter(d, id) {
    const name = String(d.name || '').trim();
    if (!name) throw new Error('Podaj nazwę drukarki');
    const watts = +d.watts;
    if (!(watts > 0 && watts < 5000)) throw new Error('Pobór mocy w watach: liczba większa od zera');
    const ams = AMS_KINDS.includes(d.ams) ? d.ams : 'none';
    const model = String(d.model || '').trim();
    if (id) {
      if (!this.printer(id)) throw new Error('Nie ma takiej drukarki');
      this.run('UPDATE printers SET name=?, model=?, watts=?, ams=?, notes=?, retired=? WHERE id=?', name, model, watts, ams, d.notes || '', d.retired ? 1 : 0, id);
      return id;
    }
    const newId = Number(this.run('INSERT INTO printers(name, model, watts, ams, notes, created) VALUES (?,?,?,?,?,?)', name, model, watts, ams, d.notes || '', now()).lastInsertRowid);
    if (!this.defaultPrinterId() || newId === this.defaultPrinterId()) this.run("UPDATE settings SET value = ? WHERE key = 'default_printer'", String(newId));
    return newId;
  }
  setDefaultPrinter(id) {
    if (!this.one('SELECT id FROM printers WHERE id = ? AND retired = 0', id)) throw new Error('Nie ma takiej drukarki');
    this.run("UPDATE settings SET value = ? WHERE key = 'default_printer'", String(id));
  }
  deletePrinter(id) {
    const n = this.one('SELECT COUNT(*) n FROM prints WHERE printer_id = ?', id).n;
    if (n) throw new Error(`Ta drukarka ma ${n} wydruków — zamiast usuwać, oznacz ją jako wycofaną`);
    this.run('DELETE FROM printers WHERE id = ?', id);
  }

  // ---------- szpule ----------
  spools() {
    const used = new Map(this.all('SELECT spool_id, SUM(grams) g, MAX(p.date) last FROM print_filaments f JOIN prints p ON p.id = f.print_id GROUP BY spool_id')
      .map((r) => [r.spool_id, r]));
    const locs = new Map(this.locations().map((l) => [l.id, l]));
    const st = this.settings();
    const types = this.spoolTypes();
    return this.all('SELECT * FROM spools ORDER BY id').map((s) => {
      const u = used.get(s.id) || { g: 0, last: null };
      const remaining = s.weight_g - u.g + (s.adjust_g || 0);
      const pct = Math.max(0, Math.min(100, (remaining / s.weight_g) * 100));
      return {
        ...s, empty: !!s.empty, family: family(s.material), ppg: s.price / s.weight_g,
        used_g: r2(u.g), remaining_g: r2(Math.max(0, remaining)), pct: Math.round(pct),
        low: !s.empty && pct < st.low_pct, last_used: u.last,
        dry_hint: this.dryHint(s, locs.get(s.location_id)),
        tare_type: this.typeFor(s, types)?.id ?? null,
      };
    });
  }
  spool(id) { return this.spools().find((s) => s.id === id) || null; }

  dryHint(s, loc) {
    if (s.empty || !loc) return null;
    const m = MAT.info(s.material);
    if (loc.kind === 'dryer') return null;
    if (loc.kind === 'open') {
      const since = s.dried_at || s.bought;
      if (!since) return null;
      const days = (Date.now() - Date.parse(since)) / 86400000;
      return days > m.days ? { kind: 'open', days: Math.floor(days) } : null;
    }
    if (loc.humidity != null && loc.humidity > m.rh) return { kind: 'rh', loc: loc.name, rh: loc.humidity, max: m.rh, family: family(s.material) };
    return null;
  }

  saveSpool(d, qty = 1) {
    const ids = [];
    this.tx(() => {
      for (let i = 0; i < qty; i++) {
        const id = this.nextId('spools', 'F');
        this.run(`INSERT INTO spools(id, brand, material, finish, color_name, color_hex, weight_g, price, bought, shop, location_id, notes, created)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`, id, d.brand, d.material, d.finish || 'Basic', d.color_name || '', d.color_hex || '#888888',
          +d.weight_g, +d.price, d.bought || today(), d.shop || '', d.location_id || null, d.notes || '', now());
        ids.push(id);
      }
    });
    return ids;
  }
  updateSpool(id, d) {
    const cols = ['brand', 'material', 'finish', 'color_name', 'color_hex', 'weight_g', 'price', 'bought', 'shop', 'location_id', 'notes', 'empty', 'dried_at'];
    for (const c of cols) if (d[c] !== undefined) this.run(`UPDATE spools SET ${c} = ? WHERE id = ?`, d[c] === '' ? null : d[c], id);
  }
  // Ważenie: brutto − pusta szpula = ile naprawdę zostało. Filament zapamiętuje, na jakiej pustej szpuli jest nawinięty.
  // d: { gross, tare, type_id } albo { gross, new_type: { brand, kind, note, tare_g } }
  weighSpool(id, d) { return this.tx(() => this._weigh(id, d)); }
  _weigh(id, d) {
    const s = this.spool(id);
    if (!s) throw new Error('Nie ma takiej szpuli');
    if (d.gross === '' || d.gross == null || !(+d.gross >= 0)) throw new Error('Wpisz wagę ze szpulą');
    const types = this.spoolTypes();
    let type = d.new_type ? null : d.type_id ? types.find((t) => t.id === +d.type_id) : this.typeFor(s, types);
    if (d.type_id && !type) throw new Error('Nie ma już takiej pustej szpuli, wybierz inną');
    if (!type) type = this.saveSpoolType(null, d.new_type || { brand: s.brand, tare_g: d.tare });
    else if (d.tare !== undefined && +d.tare !== type.tare_g) type = this.saveSpoolType(type.id, { ...type, tare_g: d.tare });
    const gross = +d.gross, tare = type.tare_g;
    const actual = gross - tare;
    if (!(actual >= 0)) throw new Error('Waga ze szpulą jest mniejsza niż pustej szpuli');
    const computed = s.weight_g - s.used_g; // bez starej korekty
    this.run('UPDATE spools SET adjust_g = ?, spool_type_id = ? WHERE id = ?', r2(actual - computed), type.id, id);
    this.run('UPDATE spool_types SET used_at = ? WHERE id = ?', now(), type.id);
    return this.spool(id);
  }

  // ---------- puste szpule (typy) ----------
  spoolTypes() { return this.all('SELECT * FROM spool_types ORDER BY brand COLLATE NOCASE, kind, note, id'); }
  // Wybrana dla tego filamentu, a jak nie ma, to ostatnio używana tego samego producenta.
  typeFor(s, types) {
    const own = types.find((t) => t.id === s.spool_type_id);
    if (own) return own;
    const b = s.brand.trim().toLowerCase();
    return types.filter((t) => t.brand.toLowerCase() === b).sort((x, y) => (y.used_at || '').localeCompare(x.used_at || ''))[0] || null;
  }
  saveSpoolType(id, d) {
    const brand = String(d.brand || '').trim(), note = String(d.note || '').trim(), kind = SPOOL_KINDS.includes(d.kind) ? d.kind : '';
    if (!brand) throw new Error('Podaj producenta pustej szpuli');
    if (d.tare_g === '' || d.tare_g == null || !(+d.tare_g > 0 && +d.tare_g < 5000)) throw new Error('Wpisz wagę pustej szpuli');
    const types = this.spoolTypes();
    if (id && !types.some((t) => t.id === id)) throw new Error('Nie ma takiej pustej szpuli');
    if (types.some((t) => t.id !== id && t.kind === kind && t.brand.toLowerCase() === brand.toLowerCase() && t.note.toLowerCase() === note.toLowerCase())) {
      throw new Error('Taka pusta szpula już jest na liście. Wybierz ją albo dodaj dopisek.');
    }
    if (id) this.run('UPDATE spool_types SET brand = ?, kind = ?, note = ?, tare_g = ? WHERE id = ?', brand, kind, note, +d.tare_g, id);
    else id = Number(this.run('INSERT INTO spool_types(brand, kind, note, tare_g) VALUES (?,?,?,?)', brand, kind, note, +d.tare_g).lastInsertRowid);
    return this.one('SELECT * FROM spool_types WHERE id = ?', id);
  }
  deleteSpoolType(id) {
    this.tx(() => {
      this.run('UPDATE spools SET spool_type_id = NULL WHERE spool_type_id = ?', id);
      this.run('DELETE FROM spool_types WHERE id = ?', id);
    });
  }

  // ---------- miejsca i wilgotność ----------
  locations() { return this.all('SELECT * FROM locations ORDER BY id'); }
  saveLocation(id, d) {
    const name = String(d.name || '').trim();
    if (!name) throw new Error('Podaj nazwę miejsca');
    const locs = this.locations();
    if (id && !locs.some((l) => l.id === id)) throw new Error('Nie ma takiego miejsca');
    if (locs.some((l) => l.id !== id && l.name.toLowerCase() === name.toLowerCase())) throw new Error('Miejsce o tej nazwie już jest');
    const kind = LOC_KINDS.includes(d.kind) ? d.kind : 'box';
    if (id) this.run('UPDATE locations SET name = ?, kind = ? WHERE id = ?', name, kind, id);
    else this.run('INSERT INTO locations(name, kind) VALUES (?, ?)', name, kind);
  }
  // Szpule z usuwanego miejsca trafiają do moveTo albo zostają bez miejsca.
  deleteLocation(id, moveTo) {
    if (moveTo && (moveTo === id || !this.one('SELECT 1 x FROM locations WHERE id = ?', moveTo))) throw new Error('Nie ma miejsca, do którego mają trafić szpule');
    this.tx(() => {
      this.run('UPDATE spools SET location_id = ? WHERE location_id = ?', moveTo || null, id);
      this.run('DELETE FROM humidity_log WHERE location_id = ?', id);
      this.run('DELETE FROM locations WHERE id = ?', id);
    });
  }
  setHumidity(locId, value) {
    const at = now();
    this.run('UPDATE locations SET humidity = ?, humidity_at = ? WHERE id = ?', value, at, locId);
    this.run('INSERT INTO humidity_log(location_id, value, at) VALUES (?,?,?)', locId, value, at);
  }
  humidityLog(locId) { return this.all('SELECT value, at FROM humidity_log WHERE location_id = ? ORDER BY at DESC LIMIT 60', locId); }

  // ---------- wydruki ----------
  printCosts(p, fil, spoolMap, st, printerMap) {
    let filament = 0;
    for (const f of fil) {
      const s = spoolMap.get(f.spool_id);
      if (s) filament += f.grams * s.ppg;
    }
    const watts = printerMap?.get(p.printer_id)?.watts ?? st.printer_watts;
    const rate = this.rateOn(p.date, st.energy_rates);
    const electricity = (p.hours || 0) * (watts / 1000) * rate;
    return { rate, filament: r2(filament), electricity: r2(electricity), total: r2(filament + electricity + (p.other_cost || 0)) };
  }

  prints({ limit } = {}) {
    const st = this.settings();
    const spoolMap = new Map(this.spools().map((s) => [s.id, s]));
    const printerMap = new Map(this.all('SELECT * FROM printers').map((x) => [x.id, x]));
    const fil = new Map();
    for (const f of this.all('SELECT * FROM print_filaments ORDER BY slot')) {
      if (!fil.has(f.print_id)) fil.set(f.print_id, []);
      fil.get(f.print_id).push(f);
    }
    const sold = new Map(this.all('SELECT print_id, SUM(qty) q FROM sale_items GROUP BY print_id').map((r) => [r.print_id, r.q]));
    const rows = this.all(`SELECT * FROM prints ORDER BY date DESC, id DESC ${limit ? 'LIMIT ' + (+limit) : ''}`);
    return rows.map((p) => {
      const f = fil.get(p.id) || [];
      const grams = r2(f.reduce((a, x) => a + x.grams, 0));
      return {
        ...p, thumb: !!p.thumb, filaments: f.map((x) => ({ ...x, spool: spoolMap.get(x.spool_id) ? pickSpool(spoolMap.get(x.spool_id)) : null })),
        grams, cost: this.printCosts(p, f, spoolMap, st, printerMap), sold_qty: sold.get(p.id) || 0,
        printer: printerMap.has(p.printer_id) ? { id: p.printer_id, name: printerMap.get(p.printer_id).name, watts: printerMap.get(p.printer_id).watts } : null,
      };
    });
  }
  print(id) { return this.prints().find((p) => p.id === id) || null; }

  savePrint(d, userId) {
    return this.tx(() => {
      const id = d.id && this.one('SELECT id FROM prints WHERE id = ?', d.id) ? d.id : this.nextId('prints', 'P');
      const exists = !!this.one('SELECT id FROM prints WHERE id = ?', id);
      const printerId = d.printer_id && this.printer(+d.printer_id) ? +d.printer_id : this.defaultPrinterId();
      const vals = [d.date || today(), d.name, +d.hours || 0, d.layer ?? null, d.status === 'failed' ? 'failed' : 'ok', d.reason || '',
        d.progress ?? 1, Math.max(1, parseInt(d.pieces, 10) || 1), d.project_id ?? null, d.plate ?? null, d.file_name || '',
        d.thumb ? 1 : 0, +d.other_cost || 0, d.notes || '', printerId];
      if (exists) {
        this.run(`UPDATE prints SET date=?, name=?, hours=?, layer=?, status=?, reason=?, progress=?, pieces=?, project_id=?, plate=?,
          file_name=?, thumb=MAX(thumb, ?), other_cost=?, notes=?, printer_id=? WHERE id=?`, ...vals, id);
        this.run('DELETE FROM print_filaments WHERE print_id = ?', id);
      } else {
        this.run(`INSERT INTO prints(date, name, hours, layer, status, reason, progress, pieces, project_id, plate, file_name, thumb, other_cost, notes, printer_id, created_by, created, id)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, ...vals, userId ?? null, now(), id);
      }
      for (const [i, f] of (d.filaments || []).entries()) {
        if (!(f.grams > 0)) continue;
        this.run(`INSERT INTO print_filaments(print_id, slot, spool_id, grams, f_type, f_color, f_profile, f_vendor) VALUES (?,?,?,?,?,?,?,?)`,
          id, f.slot ?? i + 1, f.spool_id || null, +f.grams, f.f_type || null, f.f_color || null, f.f_profile || null, f.f_vendor || null);
        if (f.spool_id && f.f_profile) this.remember(f, f.spool_id);
      }
      return id;
    });
  }
  deletePrint(id) {
    if (this.one('SELECT 1 x FROM sale_items WHERE print_id = ?', id)) throw new Error('Ten wydruk jest w sprzedaży — najpierw usuń go ze sprzedaży');
    this.tx(() => { this.run('DELETE FROM print_filaments WHERE print_id = ?', id); this.run('DELETE FROM prints WHERE id = ?', id); });
  }
  newProject(name, fileName) { return Number(this.run('INSERT INTO projects(name, file_name, created) VALUES (?,?,?)', name, fileName || '', now()).lastInsertRowid); }

  // ---------- projekty: teczka na wydruki + zakupy i własny czas ----------
  projects(prints = this.prints()) {
    const extras = this.all('SELECT * FROM project_extras ORDER BY date DESC, id DESC');
    const sum = (list, fn) => r2(list.reduce((a, x) => a + (fn(x) || 0), 0));
    return this.all('SELECT * FROM projects').map((pr) => {
      const ps = prints.filter((p) => p.project_id === pr.id);
      const bad = ps.filter((p) => p.status === 'failed');
      const ex = extras.filter((e) => e.project_id === pr.id);
      const printCost = sum(ps, (p) => p.cost.total);
      const extraCost = sum(ex, (e) => e.amount);
      const dates = [...ps, ...ex].map((x) => x.date).sort();
      return {
        id: pr.id, name: pr.name, done: !!pr.done, count: ps.length, failed: bad.length,
        cost: r2(printCost + extraCost), print_cost: printCost, extra_cost: extraCost, failed_cost: sum(bad, (p) => p.cost.total),
        hours: sum(ps, (p) => p.hours), failed_hours: sum(bad, (p) => p.hours), own_hours: sum(ex, (e) => e.hours), grams: sum(ps, (p) => p.grams),
        first: dates[0] || null, last: dates[dates.length - 1] || (pr.created || '').slice(0, 10), thumb_id: ps.find((p) => p.thumb)?.id || null, prints: ps, extras: ex,
      };
    }).sort((a, b) => a.done - b.done || b.last.localeCompare(a.last) || b.id - a.id);
  }
  project(id) { return this.projects().find((p) => p.id === +id) || null; }
  // krótka lista do wyboru przy wydruku; names = nazwy wydruków, które już w nim są (do podpowiedzi)
  projectPicks() {
    const names = new Map();
    for (const r of this.all('SELECT DISTINCT project_id, name FROM prints WHERE project_id IS NOT NULL')) {
      if (!names.has(r.project_id)) names.set(r.project_id, []);
      names.get(r.project_id).push(r.name);
    }
    return this.all('SELECT id, name, done FROM projects ORDER BY id DESC').map((p) => ({ ...p, done: !!p.done, names: names.get(p.id) || [] }));
  }
  createProject(name, printIds = [], existingId) {
    return this.tx(() => { const id = existingId || this.newProject(name); this.assignPrints(id, printIds); return id; });
  }
  assignPrints(id, printIds) {
    for (const pid of printIds) {
      if (!this.run('UPDATE prints SET project_id = ? WHERE id = ?', id, pid).changes) throw new Error(`Nie ma wydruku ${pid}`);
    }
  }
  deleteProject(id) {
    this.tx(() => {
      this.run('UPDATE prints SET project_id = NULL WHERE project_id = ?', id);
      this.run('DELETE FROM project_extras WHERE project_id = ?', id);
      this.run('DELETE FROM projects WHERE id = ?', id);
    });
  }

  memoryKey(f) { return `${String(f.f_profile || '').toLowerCase()}|${String(f.f_color || '').toUpperCase()}`; }
  remember(f, spoolId) {
    this.run('INSERT INTO match_memory(key, spool_id) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET spool_id = excluded.spool_id', this.memoryKey(f), spoolId);
  }
  memory() { return Object.fromEntries(this.all('SELECT key, spool_id FROM match_memory').map((r) => [r.key, r.spool_id])); }

  // ---------- sprzedaż ----------
  sales() {
    const prints = new Map(this.prints().map((p) => [p.id, p]));
    const items = new Map();
    for (const it of this.all('SELECT * FROM sale_items ORDER BY id')) {
      if (!items.has(it.sale_id)) items.set(it.sale_id, []);
      items.get(it.sale_id).push(it);
    }
    return this.all('SELECT * FROM sales ORDER BY date DESC, id DESC').map((s) => {
      const its = (items.get(s.id) || []).map((it) => {
        const p = prints.get(it.print_id);
        const counted = p && (p.status === 'ok' || s.include_failed);
        const share = p ? it.qty / (p.pieces || 1) : 0;
        return { ...it, print: p ? { id: p.id, name: p.name, status: p.status, pieces: p.pieces, cost: p.cost.total, colors: p.filaments.map((f) => f.spool && pickSpool(f.spool)).filter(Boolean) } : null,
          cost: counted ? r2(p.cost.total * share) : 0, counted: !!counted };
      });
      const printCost = r2(its.reduce((a, x) => a + x.cost, 0));
      const costs = r2(printCost + (s.packaging || 0) + (s.shipping || 0));
      return { ...s, include_failed: !!s.include_failed, items: its, print_cost: printCost, costs, profit: r2((s.price || 0) - costs) };
    });
  }
  saveSale(d) {
    return this.tx(() => {
      const id = d.id && this.one('SELECT id FROM sales WHERE id = ?', d.id) ? d.id : this.nextId('sales', 'S');
      if (this.one('SELECT id FROM sales WHERE id = ?', id)) {
        this.run('UPDATE sales SET date=?, buyer=?, channel=?, price=?, packaging=?, shipping=?, include_failed=?, notes=? WHERE id=?',
          d.date || today(), d.buyer || '', d.channel || '', +d.price || 0, +d.packaging || 0, +d.shipping || 0, d.include_failed ? 1 : 0, d.notes || '', id);
        this.run('DELETE FROM sale_items WHERE sale_id = ?', id);
      } else {
        this.run('INSERT INTO sales(id, date, buyer, channel, price, packaging, shipping, include_failed, notes, created) VALUES (?,?,?,?,?,?,?,?,?,?)',
          id, d.date || today(), d.buyer || '', d.channel || '', +d.price || 0, +d.packaging || 0, +d.shipping || 0, d.include_failed ? 1 : 0, d.notes || '', now());
      }
      for (const it of d.items || []) {
        if (!this.one('SELECT id FROM prints WHERE id = ?', it.print_id)) throw new Error(`Nie ma wydruku ${it.print_id}`);
        this.run('INSERT INTO sale_items(sale_id, print_id, qty, label) VALUES (?,?,?,?)', id, it.print_id, +it.qty || 1, it.label || '');
      }
      return id;
    });
  }
  deleteSale(id) { this.tx(() => { this.run('DELETE FROM sale_items WHERE sale_id = ?', id); this.run('DELETE FROM sales WHERE id = ?', id); }); }

  // ---------- podsumowanie ----------
  summary({ printer } = {}) {
    const all = this.prints();
    const prints = printer ? all.filter((p) => p.printer_id === +printer) : all;
    const sales = this.sales();
    // podział na drukarki (zawsze ze wszystkich wydruków)
    const byPrinter = new Map();
    for (const p of all) {
      const k = p.printer_id ?? 0;
      if (!byPrinter.has(k)) byPrinter.set(k, { printer_id: p.printer_id, name: p.printer?.name || '', prints: 0, ok: 0, hours: 0, grams: 0, electricity: 0, cost: 0, failed_cost: 0 });
      const b = byPrinter.get(k);
      b.prints++; b.hours += p.hours || 0; b.grams += p.grams; b.electricity += p.cost.electricity; b.cost += p.cost.total;
      if (p.status === 'ok') b.ok++; else b.failed_cost += p.cost.total;
    }
    const months = new Map();
    const t = { prints: 0, ok: 0, hours: 0, grams: 0, cost: 0, failed_cost: 0, electricity: 0 };
    for (const p of prints) {
      const k = p.date.slice(0, 7);
      if (!months.has(k)) months.set(k, { month: k, prints: 0, grams: 0, ok_cost: 0, failed_cost: 0 });
      const m = months.get(k);
      m.prints++; m.grams += p.grams;
      t.prints++; t.hours += p.hours; t.grams += p.grams; t.cost += p.cost.total; t.electricity += p.cost.electricity;
      if (p.status === 'ok') { t.ok++; m.ok_cost += p.cost.total; } else { t.failed_cost += p.cost.total; m.failed_cost += p.cost.total; }
    }
    // uzupełnij puste miesiące, żeby oś się nie urywała
    const keys = [...months.keys()].sort();
    const out = [];
    if (keys.length) {
      let [y, mo] = keys[0].split('-').map(Number);
      const [ey, em] = keys[keys.length - 1].split('-').map(Number);
      while (y < ey || (y === ey && mo <= em)) {
        const k = `${y}-${String(mo).padStart(2, '0')}`;
        const m = months.get(k) || { month: k, prints: 0, grams: 0, ok_cost: 0, failed_cost: 0 };
        out.push({ ...m, grams: Math.round(m.grams), ok_cost: r2(m.ok_cost), failed_cost: r2(m.failed_cost) });
        if (++mo > 12) { mo = 1; y++; }
      }
    }
    const revenue = r2(sales.reduce((a, s) => a + (s.price || 0), 0));
    const profit = r2(sales.reduce((a, s) => a + s.profit, 0));
    return {
      totals: { ...t, hours: r2(t.hours), grams: Math.round(t.grams), cost: r2(t.cost), failed_cost: r2(t.failed_cost), electricity: r2(t.electricity), revenue, profit, orders: sales.length },
      printer: printer ? +printer : null,
      by_printer: [...byPrinter.values()].sort((a, b) => b.prints - a.prints).map((b) => ({ ...b, hours: r2(b.hours), grams: Math.round(b.grams), electricity: r2(b.electricity), cost: r2(b.cost), failed_cost: r2(b.failed_cost) })),
      months: out, recent_sales: sales.slice(0, 5).map((s) => ({ id: s.id, date: s.date, buyer: s.buyer, price: s.price, profit: s.profit, label: s.items[0]?.label || s.items[0]?.print?.name || '' })),
      low: this.spools().filter((s) => s.low).map(pickSpool),
    };
  }
}

function pickSpool(s) {
  return { id: s.id, brand: s.brand, material: s.material, family: s.family, finish: s.finish, color_name: s.color_name,
    color_hex: s.color_hex, remaining_g: s.remaining_g, pct: s.pct, low: s.low, empty: s.empty };
}

module.exports = { Store, family, pickSpool, MOISTURE, AMS_KINDS, CURRENCIES, LANGS };
