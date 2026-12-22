'use strict';
/* Extruget — interfejs. Czysty JS, bez bibliotek.
   Teksty piszemy po polsku w T('…'); tłumaczenia angielskie są w public/i18n.js. */

// ---------- język ----------
let LANG = localStorage.getItem('tr.lang') || (/^pl\b/i.test(navigator.language || '') ? 'pl' : 'en');
const T = (key, p) => I18N.t(LANG, key, p);
const LOCALE = () => (LANG === 'en' ? 'en-GB' : 'pl-PL');
function setLang(l, save = true) {
  LANG = l === 'en' ? 'en' : 'pl';
  if (save) localStorage.setItem('tr.lang', LANG);
  document.documentElement.lang = LANG;
  $$('[data-t]').forEach((el) => { el.textContent = T(el.dataset.t); });
}
const langSwitch = (cls = '') => `<div class="seg ${cls}">${[['pl', 'PL'], ['en', 'EN']].map(([k, l]) => `<button type="button" class="${k === LANG ? 'on' : ''}" data-lang="${k}">${l}</button>`).join('')}</div>`;

// ---------- narzędzia ----------
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CURRENCIES = { PLN: 'zł', GBP: '£', EUR: '€', USD: '$' };
const currency = () => S?.settings?.currency || 'GBP';
const SYM = () => CURRENCIES[currency()] || currency();
// Miejsce symbolu zależy od waluty, nie od języka: zł zawsze po kwocie, £ i $ zawsze przed.
// Euro to wyjątek: po polsku pisze się „7,03 €”, po angielsku „€7.03”.
// Separator dziesiętny idzie za językiem (przecinek po polsku, kropka po angielsku).
const SYMBOL_AFTER = { PLN: () => true, GBP: () => false, USD: () => false, EUR: () => LANG === 'pl' };
function money(x, dec = 2) {
  const v = Math.round((+x || 0) * 10 ** dec) / 10 ** dec;
  const num = Math.abs(v).toLocaleString(LOCALE(), { minimumFractionDigits: 2, maximumFractionDigits: dec });
  const after = (SYMBOL_AFTER[currency()] || (() => true))();
  return (v < 0 ? '−' : '') + (after ? `${num} ${SYM()}` : `${SYM()}${num}`);
}
const grams = (g) => `${Math.round(+g || 0).toLocaleString(LOCALE())} g`;
const hours = (h) => { const m = Math.round((+h || 0) * 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}`; };
const MONTHS = { pl: ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
const mon = (i) => MONTHS[LANG][i];
const dshort = (iso) => { if (!iso) return ''; const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return `${d} ${mon(m - 1)}${y !== new Date().getFullYear() ? ' ' + y : ''}`; };
const today = () => new Date().toLocaleDateString('sv');
const famOf = (m) => MAT.family(m); // rodziny materiałów: public/materials.js
const famLabel = (f) => MAT.label(f, LANG);
const tips = (m) => MAT.tips(m, LANG);
const spoolName = (s) => `${s.color_name || ''} ${s.material}`.trim();
const MATERIALS = MAT.MATERIALS;
const AMS = () => ({ none: T('bez AMS'), ams: 'AMS', ams_lite: 'AMS Lite', ams_2_pro: 'AMS 2 Pro', ams_ht: 'AMS HT', other: T('inny podajnik') });
const PRINTER_MODELS = ['Bambu Lab A1 mini', 'Bambu Lab A1', 'Bambu Lab P1P', 'Bambu Lab P1S', 'Bambu Lab P2S', 'Bambu Lab X1 Carbon', 'Bambu Lab X1E', 'Bambu Lab H2D',
  'Prusa MK4S', 'Prusa CORE One', 'Prusa MINI+', 'Creality K1C', 'Creality K2 Plus', 'Creality Ender-3 V3', 'Elegoo Centauri Carbon', 'Anycubic Kobra 3', 'Qidi Q1 Pro', 'Voron 2.4'];
const FINISHES = ['Basic', 'Matt', 'Silk', 'Glow', 'Galaxy', 'Marble', 'Wood', 'CF'];
const LOC_KIND = () => ({ dryer: T('Suszarka'), ams: T('Komora AMS'), box: T('Pojemnik'), bag: T('Worek na filamenty'), open: T('Na wierzchu') });
const SPOOL_KIND = () => ({ '': T('nie podano'), plastic: T('plastikowa'), card: T('tekturowa') });
const typeName = (t) => [t.brand, t.kind && SPOOL_KIND()[t.kind], t.note].filter(Boolean).join(' · ');
// odmiana po liczbie: 1 szpula, 2 szpule, 5 szpul (po angielsku wystarczy 1 / więcej)
const plural = (n, one, few, many) => T(n === 1 ? one : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? few : many, { n });
const nSpools = (n) => plural(n, '{n} szpula', '{n} szpule', '{n} szpul');
const nPrints = (n) => plural(n, '{n} wydruk', '{n} wydruki', '{n} wydruków');
const PALETTE = [['Czarny', '#1A1A1A'], ['Biały', '#F4F3EE'], ['Szary', '#8E9089'], ['Czerwony', '#E02424'], ['Pomarańczowy', '#F07A1A'], ['Żółty', '#F2D21B'],
  ['Zielony', '#3B8C2A'], ['Miętowy', '#1D9E75'], ['Niebieski', '#2B5FC4'], ['Granatowy', '#2B3A8C'], ['Błękitny', '#9CC9E8'], ['Fioletowy', '#7B4FB5'],
  ['Różowy', '#ED93B1'], ['Brązowy', '#7A4A2A'], ['Beżowy', '#E8DFC8'], ['Złoty', '#C9A23A'], ['Srebrny', '#B8BBC0'], ['Gradient', 'grad']];
const STATE = () => ({
  sure: ['ok', T('pewne')], choose: ['info', T('wybierz')], similar: ['warn', T('brak tego koloru')], short: ['bad', T('za mało')],
  other_material: ['warn', T('inny materiał')], none: ['bad', T('brak szpuli')], chosen: ['ok', T('wybrane')],
});
// klucz zapisany w bazie → opis (klucze zostają polskie, żeby stare dane dalej pasowały)
const REASONS = () => [['', T('— powód —')], ['odklejenie', T('Odkleiło się od stołu')], ['spaghetti', T('Spaghetti / przesunięcie')], ['nitkowanie', T('Nitkowanie')],
  ['bąbelki', T('Bąbelki, trzaski (wilgoć)')], ['zapchana dysza', T('Zapchana dysza / brak podawania')], ['AMS', T('Problem z AMS')], ['przerwany', T('Przerwany ręcznie')], ['inne', T('Inne')]];
const reasonLabel = (k) => REASONS().find(([x]) => x === k)?.[1] || k;

let S = null; // stan z serwera
let ME = null; // zalogowane konto
let draft = null; // dodawany / edytowany wydruk

async function api(method, url, body, raw) {
  const opt = { method, headers: { 'X-Extruget': '1' } };
  if (raw) { opt.body = raw.body; opt.headers['X-File-Name'] = encodeURIComponent(raw.name); opt.headers['Content-Type'] = 'application/octet-stream'; }
  else if (body !== undefined) { opt.body = JSON.stringify(body); opt.headers['Content-Type'] = 'application/json'; }
  const r = await fetch('/api' + url, opt);
  const data = await r.json().catch(() => ({}));
  const msg = data.error ? I18N.error(LANG, data.error) : T('Błąd {n}', { n: r.status });
  if (r.status === 401 && url !== '/login') { showLogin(false); const e = new Error(msg); e.auth = true; throw e; }
  if (!r.ok) throw new Error(msg);
  return data;
}
async function loadState() { S = await api('GET', '/state'); return S; }
const spoolById = (id) => S.spools.find((s) => s.id === id);
const printerById = (id) => (S?.printers || []).find((p) => p.id === +id);
// cena prądu obowiązująca w danym dniu (data RRRR-MM-DD)
const RATE_START = '0000-01-01';
const rateOn = (date) => { const l = S.settings.energy_rates; let r = l[0].rate; for (const x of l) if (x.from_date <= (date || today())) r = x.rate; return r; };
const rateLabel = (r) => `${money(r, 4)}/kWh`;
const activePrinters = () => (S?.printers || []).filter((p) => !p.retired);
const printerLine = (p) => [p.model, AMS()[p.ams] && p.ams !== 'none' ? AMS()[p.ams] : '', `${p.watts} W`].filter(Boolean).join(' · ');
const dryHint = (h) => (!h ? '' : h.kind === 'open' ? T('leży otwarta {n} dni', { n: h.days }) : T('{loc}: {rh}% (dla {fam} do {max}%)', { loc: h.loc, rh: h.rh, fam: h.family, max: h.max }));

let toastT;
function toast(msg, err, ms) {
  const t = $('#toast'); t.textContent = msg; t.className = 'on' + (err ? ' err' : '');
  clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; }, ms || (err ? 5000 : 2600));
}
const toastOff = () => { clearTimeout(toastT); $('#toast').className = ''; };
async function guard(fn) { try { return await fn(); } catch (e) { toast(e.message, true); return undefined; } }

function modal(html, onMount) {
  const m = document.createElement('div');
  m.className = 'modal';
  m.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`;
  const close = () => { m.remove(); document.removeEventListener('keydown', key); };
  const key = (e) => { if (e.key === 'Escape') close(); };
  m.addEventListener('mousedown', (e) => { if (e.target === m) close(); });
  document.addEventListener('keydown', key);
  document.body.appendChild(m);
  $$('[data-close]', m).forEach((b) => b.addEventListener('click', close));
  onMount?.(m, close);
  $('input,select,textarea', m)?.focus();
  return close;
}

// ---------- szpula: kształt = materiał, wypełnienie = kolor, cienki łuk = ile zostało ----------
let gradN = 0;
function swatch(s, size = 56, opt = {}) {
  const fam = s.family || famOf(s.material);
  const k = size / 56;
  const c = size / 2;
  const R = c - 2 * k;
  const r = R - 6 * k;
  const sw = 3 * k;
  const pct = opt.noArc ? null : s.empty ? 0 : Math.max(0, Math.min(100, s.pct ?? 100));
  const arcColor = s.low ? '#E24B4A' : '#C9CBD1';
  let defs = '';
  let fill = s.color_hex || '#888';
  if (fill === 'grad') { const id = 'gr' + (++gradN); defs = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4A6C8"/><stop offset=".5" stop-color="#C8B6F0"/><stop offset="1" stop-color="#A8D8F0"/></linearGradient></defs>`; fill = `url(#${id})`; }
  const shape = (rad, attrs) => shapeSvg(fam, c, rad, attrs);
  // włókno węglowe / szklane: ukośne prążki na wypełnieniu
  if (MAT.abrasive(s.material) && size >= 20 && s.color_hex !== 'grad') {
    const id = 'cf' + (++gradN);
    defs += `<defs><pattern id="${id}" width="${4 * k}" height="${4 * k}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${4 * k}" height="${4 * k}" fill="${fill}"/><rect width="${1.3 * k}" height="${4 * k}" fill="rgba(255,255,255,.28)"/></pattern></defs>`;
    fill = `url(#${id})`;
  }
  const ring = pct === null ? '' : shape(R, `fill="none" stroke="#34363C" stroke-width="${sw}"`) +
    (pct > 0 ? shape(R, `fill="none" stroke="${arcColor}" stroke-width="${sw}" pathLength="100" stroke-dasharray="${pct} 100" stroke-linecap="round"`) : '');
  const label = opt.title ?? `${spoolName(s)}${pct !== null ? ', ' + T('zostało {g} g', { g: Math.round(s.remaining_g || 0) }) : ''}`;
  return `<span class="sw"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>${defs}${ring}${shape(pct === null ? R : r, `fill="${fill}" stroke="rgba(255,255,255,${size < 32 ? '.32' : '.18'})" stroke-width="${Math.max(1, k)}"`)}</svg></span>`;
}
// Kształt rodziny materiału (koło, kwadrat, trójkąt…) wpisany w okrąg o promieniu rad.
function shapeSvg(fam, c, rad, attrs) {
  const kind = MAT.FAMILIES[fam]?.shape || 'circle';
  const poly = (n, scale, rotDeg, dy = 0, inner = 0) => {
    const pts = [];
    const m = inner ? n * 2 : n;
    for (let i = 0; i < m; i++) {
      const a = (rotDeg * Math.PI) / 180 + (2 * Math.PI * i) / m;
      const rr = rad * scale * (inner && i % 2 ? inner : 1);
      pts.push(`${(c + rr * Math.cos(a)).toFixed(2)},${(c + dy + rr * Math.sin(a)).toFixed(2)}`);
    }
    return `<polygon points="${pts.join(' ')}" stroke-linejoin="round" ${attrs}/>`;
  };
  switch (kind) {
    case 'squircle': return `<rect x="${c - rad}" y="${c - rad}" width="${2 * rad}" height="${2 * rad}" rx="${rad * 0.42}" ${attrs}/>`;
    case 'capsule': return `<rect x="${c - rad * 1.05}" y="${c - rad * 0.68}" width="${2.1 * rad}" height="${1.36 * rad}" rx="${rad * 0.68}" ${attrs}/>`;
    case 'hexagon': return poly(6, 1.08, -90);
    case 'triangle': return poly(3, 1.22, -90, rad * 0.3);
    case 'triangleDown': return poly(3, 1.22, 90, -rad * 0.3);
    case 'diamond': return poly(4, 1.18, -90);
    case 'pentagon': return poly(5, 1.1, -90, rad * 0.06);
    case 'octagon': return poly(8, 1.05, -90 + 22.5);
    case 'star': return poly(6, 1.2, -90, 0, 0.62);
    default: return `<circle cx="${c}" cy="${c}" r="${rad}" transform="rotate(-90 ${c} ${c})" ${attrs}/>`;
  }
}
// Mała legenda: kształt → rodzina materiału
function shapeLegend() {
  return `<div class="chips" style="gap:10px 14px">${Object.keys(MAT.FAMILIES).map((k) =>
    `<span class="lg">${swatch({ family: k, material: k, color_hex: '#B8BBC0' }, 18, { noArc: true, title: famLabel(k) })}${esc(famLabel(k))}</span>`).join('')}</div>`;
}
function materialOptions(cur) {
  const list = [...new Set([...MATERIALS, ...(cur ? [cur] : [])])];
  const groups = new Map();
  for (const m of list) { const f = famOf(m); if (!groups.has(f)) groups.set(f, []); groups.get(f).push(m); }
  return [...groups].map(([f, ms]) => `<optgroup label="${esc(famLabel(f))}">${ms.map((m) => `<option ${m === cur ? 'selected' : ''}>${esc(m)}</option>`).join('')}</optgroup>`).join('');
}
const fileSwatch = (f, size = 30) => swatch({ family: famOf(f.f_type), color_hex: f.f_color || '#888', material: f.f_type }, size, { noArc: true, title: `${f.f_type} ${f.f_color} (${T('z pliku')})` });

// ---------- sortowanie szpul ----------
function hueKey(hex) {
  if (hex === 'grad') return [2, 0, 0];
  const n = parseInt(String(hex).slice(1), 16);
  const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (d < 0.12) return [0, l, 0]; // szarości: od czarnego do białego
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [1, (h * 60 + 360) % 360, l];
}
const SORTS = {
  recent: ['Ostatnio używane', (a, b) => (b.last_used || '').localeCompare(a.last_used || '') || (b.bought || '').localeCompare(a.bought || '')],
  color: ['Kolor', (a, b) => { const x = hueKey(a.color_hex), y = hueKey(b.color_hex); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; }],
  left: ['Zostało', (a, b) => a.remaining_g - b.remaining_g],
  material: ['Materiał', (a, b) => a.material.localeCompare(b.material) || hueKey(a.color_hex)[1] - hueKey(b.color_hex)[1]],
  brand: ['Producent', (a, b) => a.brand.localeCompare(b.brand) || a.material.localeCompare(b.material)],
};
function spoolGrid(list, sortKey, linkTo = true) {
  const sorted = [...list].sort(SORTS[sortKey]?.[1] || SORTS.recent[1]);
  return `<div class="spools">${sorted.map((s) => `
    <a class="sp${s.empty ? ' empty' : ''}" ${linkTo ? `href="#/szpula/${s.id}"` : ''}>
      ${swatch(s, 60)}
      <div class="nm">${esc(spoolName(s))}</div>
      <div class="g${s.low ? ' low' : ''}">${s.empty ? T('pusta') : grams(s.remaining_g)}</div>
      <div class="meta">${esc(s.brand)}${s.finish && s.finish !== 'Basic' ? ' · ' + esc(s.finish) : ''} · ${s.id}</div>
      ${s.dry_hint ? `<span class="pill warn" title="${esc(dryHint(s.dry_hint))}">${T('wysusz?')}</span>` : ''}
    </a>`).join('')}</div>`;
}
function sortChips(current, attr = 'data-sort') {
  return `<div class="chips">${Object.entries(SORTS).map(([k, [l]]) => `<button class="chip${k === current ? ' on' : ''}" ${attr}="${k}">${T(l)}</button>`).join('')}</div>`;
}
const prefs = { get: (k, d) => localStorage.getItem('tr.' + k) ?? d, set: (k, v) => localStorage.setItem('tr.' + k, v) };

function printDots(p) {
  return `<span class="dots">${p.filaments.filter((f) => f.spool).map((f) => swatch(f.spool, 18, { noArc: true })).join('')}</span>`;
}
function printThumb(p, cls = 'thumb') {
  return p.thumb ? `<img class="${cls}" src="/api/thumb/${p.id}" alt="" loading="lazy">` : `<div class="${cls}" style="display:flex;align-items:center;justify-content:center">${printDots(p)}</div>`;
}
const statusPill = (p) => (p.status === 'ok' ? `<span class="pill ok">${T('udany')}</span>` : `<span class="pill bad">${T('nieudany')}${p.progress < 1 ? ' · ' + Math.round(p.progress * 100) + '%' : ''}</span>`);
function printRow(p) {
  return `<a class="li" href="#/wydruk/${p.id}">${printThumb(p)}
    <div class="grow"><div class="t">${esc(p.name)}</div><div class="mut">${p.id} · ${dshort(p.date)} · ${grams(p.grams)} · ${hours(p.hours)}${p.printer && (S?.printers || []).length > 1 ? ' · ' + esc(p.printer.name) : ''}</div></div>
    <div class="r">${money(p.cost.total)}<div>${statusPill(p)}</div></div></a>`;
}

// ---------- logowanie i pierwsze uruchomienie ----------
async function showLogin(setup) {
  $('#nav').hidden = true;
  const v = $('#view');
  const draw = () => {
    const keep = Object.fromEntries([...$$('#lf input, #lf select', v)].map((i) => [i.name, i.value]));
    v.innerHTML = `<div class="login"><div style="display:flex;justify-content:flex-end">${langSwitch()}</div>
      <div class="center" style="margin-bottom:18px"><img src="/icon.svg" width="56" alt=""><h1 style="margin-top:8px">Extruget</h1>
      <p class="mut">${setup ? T('Pierwsze uruchomienie — załóż swoje konto.') : T('Zaloguj się')}</p></div>
      <form class="card stack" id="lf"><label class="f"><span>${T('Nazwa')}</span><input type="text" name="name" autocomplete="username" required></label>
      <label class="f"><span>${T('Hasło')}${setup ? ' ' + T('(min. 6 znaków)') : ''}</span><input type="password" name="pass" autocomplete="${setup ? 'new-password' : 'current-password'}" required></label>
      ${setup ? `<label class="f"><span>${T('Waluta')}</span><select name="currency">${Object.entries(CURRENCIES).map(([k, s]) => `<option value="${k}" ${k === (LANG === 'pl' ? 'PLN' : 'GBP') ? 'selected' : ''}>${k} (${s})</option>`).join('')}</select></label>
        <p class="mut" style="margin:0">${T('To konto będzie administratorem: dodaje i usuwa konta innych osób.')}</p>` : ''}
      <button class="btn primary" style="width:100%">${setup ? T('Załóż konto') : T('Zaloguj')}</button></form></div>`;
    for (const [k, val] of Object.entries(keep)) { const el = $(`#lf [name="${k}"]`, v); if (el && val) el.value = val; }
    $$('[data-lang]', v).forEach((b) => b.addEventListener('click', () => { setLang(b.dataset.lang); draw(); }));
    $('#lf').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      guard(async () => { await api('POST', setup ? '/setup' : '/login', { ...fd, lang: LANG }); await start(); });
    });
  };
  draw();
  $('input', v).focus();
}

// ---------- ekran startowy ----------
async function viewStart(v) {
  await loadState();
  const sort = prefs.get('sort', 'recent');
  const active = S.spools.filter((s) => !s.empty);
  const empty = S.spools.filter((s) => s.empty);
  const low = active.filter((s) => s.low);
  v.innerHTML = `
    <div class="head"><h1>${T('Start')}</h1><a class="right mobile-only btn small" href="#/ustawienia">${T('Ustawienia')}</a></div>
    <div class="stack">
      ${!S.printers.length ? `<div class="card hint info" style="align-items:center;justify-content:space-between;flex-wrap:wrap"><span><b>${T('Krok 1:')}</b> ${T('dodaj swoją drukarkę (albo kilka). Od jej poboru mocy liczę koszt prądu każdego wydruku.')}</span><button class="btn primary small" id="addPrinter">+ ${T('Dodaj drukarkę')}</button></div>` : ''}
      ${!S.spools.length ? `<div class="card hint info" style="align-items:center;justify-content:space-between;flex-wrap:wrap"><span><b>${T('Krok 2:')}</b> ${T('dodaj szpule, które masz na półce — wtedy wydruki same odejmą zużyty filament.')}</span><a class="btn small" href="#/szpula/nowa">+ ${T('Dodaj szpulę')}</a></div>` : ''}
      <div class="card">
        <div class="drop" id="drop" tabindex="0" role="button"><b>${T('Dodaj wydruk')}</b><span class="mut">${T('Upuść tu plik .gcode.3mf z Bambu Studio albo kliknij, żeby wybrać')}</span></div>
        <input type="file" id="file" accept=".3mf" hidden>
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
          ${S.gcode_dir ? `<button class="btn" id="nas">${T('Z folderu z plikami')}</button>` : ''}
          <button class="btn" id="manual">${T('Wpisz ręcznie')}</button>
        </div>
      </div>
      ${S.recent.length ? `<div class="card"><div class="head" style="margin-bottom:4px"><h2 style="margin:0">${T('Ostatnie wydruki')}</h2><a class="right link" href="#/wydruki">${T('wszystkie')}</a></div>
        <div class="list">${S.recent.map(printRow).join('')}</div></div>` : ''}
      <div class="card">
        <div class="head" style="margin-bottom:10px"><h2 style="margin:0">${T('Filamenty')} <span class="mut">(${active.length})</span></h2>
          ${low.length ? `<span class="pill bad">${T('{n} kończy się', { n: low.length })}</span>` : ''}</div>
        <div style="margin-bottom:12px">${sortChips(sort)}</div>
        ${spoolGrid(active, sort)}
        ${empty.length ? `<details style="margin-top:12px"><summary class="mut" style="cursor:pointer">${T('Puste szpule ({n})', { n: empty.length })}</summary><div style="margin-top:10px">${spoolGrid(empty, sort)}</div></details>` : ''}
      </div>
    </div>`;
  $$('[data-sort]', v).forEach((b) => b.addEventListener('click', () => { prefs.set('sort', b.dataset.sort); viewStart(v); }));
  bindDrop(v);
  $('#manual', v).addEventListener('click', () => { draft = manualDraft(); go('#/nowy'); });
  $('#nas', v)?.addEventListener('click', pickFromNas);
  $('#addPrinter', v)?.addEventListener('click', () => printerModal(null, () => viewStart(v)));
}
function bindDrop(v) {
  const drop = $('#drop', v); const file = $('#file', v);
  drop.addEventListener('click', () => file.click());
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } });
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer.files[0]) uploadFile(e.dataTransfer.files[0]); });
  file.addEventListener('change', () => { if (file.files[0]) uploadFile(file.files[0]); });
}
async function uploadFile(f) {
  toast(T('Czytam {name}…', { name: f.name }), false, 60000);
  const r = await guard(() => api('POST', '/parse', null, { body: f, name: f.name }));
  if (r) { toastOff(); draft = fileDraft(r); go('#/nowy'); }
}
async function pickFromNas() {
  const files = await guard(() => api('GET', '/gcode-files'));
  if (!files) return;
  modal(`<h2>${T('Pliki z folderu')}</h2><p class="mut">${T('Najnowsze .gcode.3mf')}</p><div class="list">${files.map((f) => `<button class="li link" style="text-align:left;color:inherit" data-p="${esc(f.path)}">
    <div class="grow"><div class="t">${esc(f.name)}</div><div class="mut">${esc(f.path)} · ${dshort(f.modified)}</div></div></button>`).join('') || `<p class="mut">${T('Brak plików')}</p>`}</div>
    <div class="acts"><button class="btn" data-close>${T('Zamknij')}</button></div>`, (m, close) => {
    $$('[data-p]', m).forEach((b) => b.addEventListener('click', async () => {
      close(); toast(T('Czytam plik…'), false, 60000);
      const r = await guard(() => api('POST', '/parse-nas', { path: b.dataset.p }));
      if (r) { toastOff(); draft = fileDraft(r); go('#/nowy'); }
    }));
  });
}

// ---------- nowy / edytowany wydruk ----------
function fileDraft(r) {
  const multi = r.plates.length > 1;
  return {
    mode: 'file', token: r.token, name: r.name, file_name: r.file_name, date: today(), project_name: r.name, project_sel: multi ? 'new' : '',
    printer_id: r.printer_id || S?.default_printer || null, file_printer: r.printer,
    plates: r.plates.map((p) => ({
      include: true, plate: p.plate, name: multi ? `${r.name} – ${p.name || T('tacka {n}', { n: p.plate })}` : r.name, hours: p.hours, full_hours: p.hours,
      layer: p.layer, objects: p.objects, has_thumb: p.has_thumb, status: 'ok', progress: 100, reason: '', pieces: Math.max(1, p.objects.length), notes: '',
      filaments: p.filaments.map((f) => ({ ...f, full_grams: f.grams, spool_id: ['sure', 'choose', 'similar', 'short'].includes(f.match.state) ? f.match.spool_id : null, state: f.match.state })),
    })),
    sale: null,
  };
}
function manualDraft() {
  return { mode: 'manual', name: '', date: today(), project_sel: '', project_name: '', printer_id: S?.default_printer || null, plates: [{ include: true, name: '', hours: 1, full_hours: 1, layer: 0.2, objects: [], status: 'ok', progress: 100, reason: '', pieces: 1, notes: '', filaments: [{ spool_id: null, grams: 0, full_grams: 0, state: 'chosen', manual: true }] }], sale: null };
}
function editDraft(p) {
  return {
    mode: 'edit', id: p.id, name: p.name, date: p.date, printer_id: p.printer_id, project_sel: p.project_id ? String(p.project_id) : '', project_name: '',
    plates: [{ include: true, plate: p.plate, file_name: p.file_name, name: p.name, hours: p.hours, full_hours: Math.round((p.progress < 1 && p.progress > 0 ? p.hours / p.progress : p.hours) * 100) / 100, layer: p.layer, objects: [], has_thumb: p.thumb, thumbUrl: p.thumb ? `/api/thumb/${p.id}` : null,
      status: p.status, progress: Math.round((p.progress ?? 1) * 100), reason: p.reason || '', pieces: p.pieces || 1, notes: p.notes || '', other_cost: p.other_cost,
      filaments: p.filaments.map((f) => ({ ...f, full_grams: Math.round((p.progress < 1 && p.progress > 0 ? f.grams / p.progress : f.grams) * 100) / 100, state: 'chosen', manual: !f.f_type, orig: { spool_id: f.spool_id, grams: f.grams } })) }],
    sale: null,
  };
}
function plateCost(pl, printerId, date) {
  const st = S.settings;
  let fil = 0;
  for (const f of pl.filaments) { const s = spoolById(f.spool_id); if (s) fil += (+f.grams || 0) * s.ppg; }
  const watts = printerById(printerId)?.watts ?? st.printer_watts;
  const el = (+pl.hours || 0) * (watts / 1000) * rateOn(date);
  return { fil, el, total: fil + el + (+pl.other_cost || 0) };
}
function applyProgress(pl) {
  const k = pl.status === 'failed' ? pl.progress / 100 : 1;
  pl.hours = Math.round(pl.full_hours * k * 100) / 100;
  for (const f of pl.filaments) if (!f.manual) f.grams = Math.round(f.full_grams * k * 100) / 100;
}

async function viewNew(v) {
  if (!S || (draft && !draft.loaded)) {
    await loadState();
    if (draft) {
      draft.loaded = true;
      // ten sam model był już w trwającym projekcie: podpowiedz ten projekt
      const hit = draft.mode === 'file' && !draft.project_sel && S.projects.find((x) => !x.done && x.names.includes(draft.name));
      if (hit) { draft.project_sel = String(hit.id); draft.project_hint = true; }
    }
  }
  if (!draft) {
    v.innerHTML = `<div class="head"><h1>${T('Dodaj wydruk')}</h1></div><div class="card"><div class="drop" id="drop" tabindex="0" role="button"><b>${T('Upuść plik .gcode.3mf')}</b><span class="mut">${T('albo kliknij, żeby wybrać')}</span></div>
      <input type="file" id="file" accept=".3mf" hidden><div style="display:flex;gap:8px;margin-top:10px">${S.gcode_dir ? `<button class="btn" id="nas">${T('Z folderu z plikami')}</button>` : ''}<button class="btn" id="manual">${T('Wpisz ręcznie')}</button></div></div>`;
    bindDrop(v);
    $('#manual', v).addEventListener('click', () => { draft = manualDraft(); render(); });
    $('#nas', v)?.addEventListener('click', pickFromNas);
    return;
  }
  const d = draft;
  const multi = d.plates.length > 1;
  const title = d.mode === 'edit' ? T('Edycja {id}', { id: d.id }) : T('Nowy wydruk');
  const activeSpools = S.spools.filter((s) => !s.empty);
  const included = d.plates.filter((p) => p.include);
  const total = included.reduce((a, p) => a + plateCost(p, d.printer_id, d.date).total, 0);
  const pr = printerById(d.printer_id);
  const normM = (x) => String(x || '').toLowerCase().replace(/bambu\s*lab/g, '').replace(/[^a-z0-9]/g, '');
  const fileModel = d.file_printer?.model || '';
  const modelKnown = !fileModel || activePrinters().some((p) => normM(p.model) === normM(fileModel) || normM(p.name) === normM(fileModel));
  const printerChoices = [...activePrinters(), ...(pr && pr.retired ? [pr] : [])];
  const allFailedSpools = new Set();
  v.innerHTML = `
    <div class="head"><h1>${esc(title)}</h1><span class="mut">${d.mode === 'edit' ? '' : T('będzie {id}', { id: S.next_print }) + (multi ? '…' : '')}</span>
      <div class="right"><button class="btn" id="cancel">${T('Anuluj')}</button></div></div>
    <div class="stack">
      <div class="card">
        ${d.file_name ? `<div class="mut" style="margin-bottom:8px">${T('Plik:')} ${esc(d.file_name)}</div>` : ''}
        <div class="row2">
          ${multi ? '' : `<label class="f"><span>${T('Nazwa')}</span><input type="text" id="d-name" value="${esc(d.plates[0].name || d.name)}" placeholder="${T('np. Pojemnik na baterie')}"></label>`}
          <label class="f"><span>${T('Data')}</span><input type="date" id="d-date" value="${esc(d.date)}"></label>
          <label class="f"><span>${T('Projekt')}${d.project_hint ? ' ' + T('(podpowiedziany)') : ''}</span><select id="d-proj"><option value="">${T('bez projektu')}</option>
            ${S.projects.filter((x) => !x.done || String(x.id) === d.project_sel).map((x) => `<option value="${x.id}" ${String(x.id) === d.project_sel ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}
            <option value="new" ${d.project_sel === 'new' ? 'selected' : ''}>+ ${T('nowy projekt…')}</option></select></label>
          ${d.project_sel === 'new' ? `<label class="f"><span>${T('Nazwa nowego projektu')}</span><input type="text" id="d-pname" value="${esc(d.project_name)}" placeholder="${T('np. Szuflada kuchenna')}"></label>` : ''}
        </div>
        <div class="row2" style="margin-top:10px;align-items:end">
          <label class="f"><span>${T('Drukarka')}</span>${printerChoices.length ? `<select id="d-printer">${printerChoices.map((p) => `<option value="${p.id}" ${p.id === +d.printer_id ? 'selected' : ''}>${esc(p.name)}${p.retired ? ' ' + T('(wycofana)') : ''}</option>`).join('')}</select>`
            : `<div><button class="btn" id="d-addprinter">+ ${T('Dodaj drukarkę')}</button></div>`}</label>
          <div class="mut">${pr ? `${esc(printerLine(pr))} · ${T('prąd {x}/h', { x: money(pr.watts / 1000 * rateOn(d.date)) })}` : T('bez drukarki — liczę {w} W', { w: S.settings.printer_watts })}</div>
        </div>
        ${fileModel ? `<div class="${modelKnown ? 'mut' : 'hint'}" style="margin-top:8px">${T('Plik pocięty dla:')} ${esc(fileModel)}${d.file_printer.nozzle ? ', ' + T('dysza {n} mm', { n: esc(d.file_printer.nozzle) }) : ''}${modelKnown ? '' : ` — ${T('nie masz takiej drukarki na liście.')} <button class="link" id="d-addmodel">${T('Dodaj ją')}</button>`}</div>` : ''}
        ${multi ? `<div class="hint info" style="margin-top:10px">${T('Plik ma {n} tacek — każda zapisze się jako osobny wydruk. Odznacz tacki, których nie drukowałeś.', { n: d.plates.length })}</div>` : ''}
      </div>
      ${d.plates.map((pl, i) => {
        const c = plateCost(pl, d.printer_id, d.date);
        const mats = [...new Set(pl.filaments.map((f) => spoolById(f.spool_id)?.material || f.f_type).filter(Boolean))];
        const hints = [...new Set(mats.flatMap((m) => tips(m)))];
        if (pr && pr.ams === 'none' && pl.filaments.filter((f) => (+f.grams || 0) > 0).length > 1) hints.push(T('{name} nie ma AMS — kilka filamentów oznacza ręczną zmianę w trakcie druku.', { name: pr.name }));
        const used = pl.filaments.map((f) => f.spool_id).filter(Boolean);
        if (pl.status === 'failed' && ['nitkowanie', 'bąbelki'].includes(pl.reason)) used.forEach((id) => allFailedSpools.add(id));
        const thumb = pl.thumbUrl || (pl.has_thumb && d.token ? `/api/upload-thumb/${d.token}/${pl.plate}` : null);
        return `<div class="card" data-pl="${i}" style="${pl.include ? '' : 'opacity:.5'}">
          <div style="display:flex;gap:14px;align-items:flex-start">
            ${thumb ? `<img class="thumb big" src="${thumb}" alt="${T('Podgląd tacki')}">` : ''}
            <div style="flex:1;min-width:0" class="stack">
              ${multi ? `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-k="include" ${pl.include ? 'checked' : ''}> <b>${T('Tacka {n}', { n: pl.plate })}</b></label>
                <label class="f"><span>${T('Nazwa wydruku')}</span><input type="text" data-k="name" value="${esc(pl.name)}"></label>` : ''}
              <div class="row3">
                <label class="f"><span>${T('Czas (h)')}</span><input type="number" step="0.01" min="0" data-k="full_hours" value="${pl.full_hours}"></label>
                <label class="f"><span>${T('Warstwa (mm)')}</span><input type="number" step="0.01" min="0" data-k="layer" value="${pl.layer ?? ''}"></label>
                <label class="f"><span>${T('Sztuk na tacce')}</span><input type="number" min="1" step="1" data-k="pieces" value="${pl.pieces}"></label>
              </div>
              <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
                <div class="seg"><button class="${pl.status === 'ok' ? 'on ok' : ''}" data-status="ok">${T('Udany')}</button><button class="${pl.status === 'failed' ? 'on bad' : ''}" data-status="failed">${T('Nieudany')}</button></div>
                <span class="mut">${grams(pl.filaments.reduce((a, f) => a + (+f.grams || 0), 0))} · ${hours(pl.hours)} · <b style="color:var(--text)">${money(c.total)}</b> (${T('filament {f} + prąd {e}', { f: money(c.fil), e: money(c.el) })})</span>
              </div>
              ${hints.length ? `<div class="hint">${hints.map(esc).join('<br>')}</div>` : ''}
              ${pl.status === 'failed' ? `<div class="row2" style="align-items:end">
                <label class="f"><span>${T('Przerwał na {p}% — tyle filamentu i czasu liczę', { p: pl.progress })}</span><input type="range" min="0" max="100" step="5" data-k="progress" value="${pl.progress}"></label>
                <label class="f"><span>${T('Co się stało')}</span><select data-k="reason">${REASONS().map(([k, l]) => `<option value="${esc(k)}" ${k === pl.reason ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label></div>` : ''}
            </div>
          </div>
          <div style="margin-top:12px">
            ${pl.filaments.map((f, j) => filamentRow(f, j, activeSpools)).join('')}
            ${d.mode !== 'file' ? '<button class="btn small" data-addfil style="margin-top:8px">+ filament</button>' : ''}
          </div>
          <label class="f" style="margin-top:10px"><span>${T('Notatka')}</span><input type="text" data-k="notes" value="${esc(pl.notes)}" placeholder="${T('opcjonalnie')}"></label>
        </div>`;
      }).join('')}
      ${allFailedSpools.size ? `<div class="hint">${T('Nitkowanie i bąbelki to najczęściej wilgoć. Po zapisie wysusz:')} ${[...allFailedSpools].map((id) => esc(spoolName(spoolById(id) || { material: id }))).join(', ')}.</div>` : ''}
      ${d.mode !== 'edit' ? `<div class="card">
        <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="d-sale" ${d.sale ? 'checked' : ''}> ${T('Sprzedane od razu')}</label>
        ${d.sale ? `<div class="row3" style="margin-top:10px">
          <label class="f"><span>${T('Cena ({c})', { c: SYM() })}</span><input type="number" step="0.01" min="0" id="s-price" value="${d.sale.price}"></label>
          <label class="f"><span>${T('Komu')}</span><input type="text" id="s-buyer" value="${esc(d.sale.buyer)}"></label>
          <label class="f"><span>${T('Kanał')}</span><input type="text" id="s-channel" value="${esc(d.sale.channel)}"></label></div>
          <div class="mut" style="margin-top:8px">${T('Zysk: {x} (bez pakowania i wysyłki — dopiszesz w Sprzedaży)', { x: money((+d.sale.price || 0) - total) })}</div>` : ''}
      </div>` : ''}
      <div style="display:flex;gap:10px;align-items:center;justify-content:flex-end">
        <span class="mut">${T('Razem {x}', { x: money(total) })}</span>
        ${d.mode === 'edit' ? `<button class="btn danger" id="del">${T('Usuń wydruk')}</button>` : ''}
        <button class="btn primary" id="save">${d.mode === 'edit' ? T('Zapisz zmiany') : included.length > 1 ? T('Zapisz {n} wydruki', { n: included.length }) : T('Zapisz wydruk')}</button>
      </div>
    </div>`;

  // zdarzenia
  $('#cancel', v).addEventListener('click', () => { const back = d.mode === 'edit' ? `#/wydruk/${d.id}` : '#/'; draft = null; location.hash = back; });
  $('#d-name', v)?.addEventListener('input', (e) => { d.plates[0].name = e.target.value; d.name = e.target.value; });
  $('#d-proj', v).addEventListener('change', (e) => { d.project_sel = e.target.value; d.project_hint = false; render(); });
  $('#d-pname', v)?.addEventListener('input', (e) => { d.project_name = e.target.value; });
  $('#d-date', v).addEventListener('change', (e) => { d.date = e.target.value; render(); });
  $('#d-printer', v)?.addEventListener('change', (e) => { d.printer_id = +e.target.value; render(); });
  const afterPrinter = async (id) => { await loadState(); d.printer_id = id; render(); };
  $('#d-addprinter', v)?.addEventListener('click', () => printerModal({ model: fileModel }, afterPrinter));
  $('#d-addmodel', v)?.addEventListener('click', () => printerModal({ model: fileModel, name: fileModel.replace(/^Bambu Lab /, '') }, afterPrinter));
  $$('[data-pl]', v).forEach((card) => {
    const pl = d.plates[+card.dataset.pl];
    $$('[data-k]', card).forEach((inp) => {
      const k = inp.dataset.k;
      const ev = inp.type === 'checkbox' || inp.tagName === 'SELECT' || inp.type === 'range' ? 'change' : 'input';
      inp.addEventListener(ev, () => {
        if (k === 'include') { pl.include = inp.checked; return render(); }
        if (k === 'progress') { pl.progress = +inp.value; applyProgress(pl); return render(); }
        if (k === 'full_hours') { pl.full_hours = +inp.value || 0; applyProgress(pl); return; }
        if (k === 'reason') { pl.reason = inp.value; return render(); }
        pl[k] = inp.value;
      });
      if (k === 'full_hours') inp.addEventListener('change', render);
    });
    $$('[data-status]', card).forEach((b) => b.addEventListener('click', () => { pl.status = b.dataset.status; applyProgress(pl); render(); }));
    $$('[data-fil]', card).forEach((row) => {
      const f = pl.filaments[+row.dataset.fil];
      $$('[data-cand]', row).forEach((b) => b.addEventListener('click', () => { f.spool_id = b.dataset.cand; f.state = 'chosen'; render(); }));
      $('select', row)?.addEventListener('change', (e) => { f.spool_id = e.target.value || null; f.state = f.spool_id ? 'chosen' : 'none'; render(); });
      $('[data-grams]', row)?.addEventListener('change', (e) => { f.grams = +e.target.value || 0; f.full_grams = f.grams; render(); });
      $('[data-rmfil]', row)?.addEventListener('click', () => { pl.filaments.splice(+row.dataset.fil, 1); render(); });
    });
    $('[data-addfil]', card)?.addEventListener('click', () => { pl.filaments.push({ spool_id: null, grams: 0, full_grams: 0, state: 'chosen', manual: true }); render(); });
  });
  $('#d-sale', v)?.addEventListener('change', (e) => { d.sale = e.target.checked ? { price: '', buyer: '', channel: '' } : null; render(); });
  if (d.sale) {
    $('#s-price', v).addEventListener('change', (e) => { d.sale.price = e.target.value; render(); });
    $('#s-buyer', v).addEventListener('input', (e) => { d.sale.buyer = e.target.value; });
    $('#s-channel', v).addEventListener('input', (e) => { d.sale.channel = e.target.value; });
  }
  $('#del', v)?.addEventListener('click', () => confirmBox(T('Usunąć wydruk {id}? Tego nie da się cofnąć.', { id: d.id }), T('Usuń'), async () => {
    await api('DELETE', `/prints/${d.id}`); draft = null; toast(T('Usunięto')); location.hash = '#/wydruki';
  }));
  $('#save', v).addEventListener('click', () => guard(saveDraft));
}

function filamentRow(f, j, spools) {
  const s = spoolById(f.spool_id);
  const [cls, label] = STATE()[f.state] || STATE().choose;
  const cands = (f.match?.candidates || []).slice(0, 4).map((c) => spoolById(c.spool_id)).filter(Boolean);
  const others = spools.filter((x) => !cands.includes(x));
  const famF = f.f_type ? famOf(f.f_type) : null;
  return `<div class="fil" data-fil="${j}">
    ${f.f_type ? `<div style="text-align:center;width:64px">${fileSwatch(f, 30)}<div class="mut" style="font-size:11px">${esc(f.f_type)}</div></div><span class="arrow">→</span>` : ''}
    <div class="pick">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        ${s ? swatch(s, 40) : '<span class="sw" style="width:40px;height:40px;border:1.5px dashed var(--line2);border-radius:50%"></span>'}
        <div style="min-width:0"><div>${s ? esc(spoolName(s)) + ` <span class="mut">${esc(s.brand)} · ${s.id}</span>` : `<span class="mut">${T('wybierz szpulę')}</span>`}</div>
          <div class="mut">${f.manual ? '' : grams(f.grams) + (f.f_profile ? ' · ' + esc(f.f_profile) : '')}${s ? ' · ' + T('zostanie {g}', { g: grams(s.remaining_g + (f.orig?.spool_id === s.id ? f.orig.grams : 0) - (+f.grams || 0)) }) : ''}</div></div>
        ${f.manual ? '' : `<span class="pill ${cls}">${label}</span>`}
        ${f.manual ? `<label class="f" style="width:100px"><span>${T('Gramy')}</span><input type="number" step="0.1" min="0" data-grams value="${f.grams || ''}"></label><button class="btn small" data-rmfil title="${T('Usuń filament')}">✕</button>` : ''}
      </div>
      ${cands.length > 1 || f.state !== 'sure' ? `<div class="cands">${cands.map((c) => `<button class="cand${c.id === f.spool_id ? ' on' : ''}" data-cand="${c.id}" title="${esc(c.brand)} ${c.id}">${swatch(c, 22)}${esc(spoolName(c))} <span class="mut">${grams(c.remaining_g)}</span></button>`).join('')}
        <select style="width:auto;padding:4px 8px;font-size:12px"><option value="">${cands.length ? T('inna szpula…') : T('wybierz szpulę…')}</option>${others.filter((x) => !famF || x.family === famF).concat(others.filter((x) => famF && x.family !== famF))
          .map((x) => `<option value="${x.id}" ${x.id === f.spool_id ? 'selected' : ''}>${esc(spoolName(x))} · ${esc(x.brand)} · ${grams(x.remaining_g)} (${x.id})</option>`).join('')}</select></div>` : ''}
    </div></div>`;
}

async function saveDraft() {
  const d = draft;
  const plates = d.plates.filter((p) => p.include);
  if (!plates.length) throw new Error(T('Zaznacz co najmniej jedną tackę'));
  for (const pl of plates) {
    if (!String(pl.name || d.name || '').trim()) throw new Error(T('Podaj nazwę wydruku'));
    if (pl.filaments.some((f) => (+f.grams || 0) > 0 && !f.spool_id)) throw new Error(T('Wybierz szpulę dla każdego filamentu'));
  }
  const isNew = d.project_sel === 'new';
  if (isNew && !String(d.project_name || '').trim()) throw new Error(T('Podaj nazwę nowego projektu'));
  const prints = plates.map((pl) => ({
    id: d.mode === 'edit' ? d.id : undefined, date: d.date, name: (pl.name || d.name).trim(), printer_id: d.printer_id || null, hours: pl.hours, layer: pl.layer === '' ? null : +pl.layer,
    status: pl.status, reason: pl.status === 'failed' ? pl.reason : '', progress: pl.status === 'failed' ? pl.progress / 100 : 1, pieces: +pl.pieces || 1,
    plate: pl.plate ?? null, project_id: d.project_sel && !isNew ? +d.project_sel : null, file_name: d.file_name || pl.file_name || '', notes: pl.notes, other_cost: pl.other_cost || 0,
    upload_token: d.token, filaments: pl.filaments.filter((f) => (+f.grams || 0) > 0).map((f, i) => ({ slot: f.slot ?? i + 1, spool_id: f.spool_id, grams: +f.grams, f_type: f.f_type, f_color: f.f_color, f_profile: f.f_profile, f_vendor: f.f_vendor })),
  }));
  const r = await api('POST', '/prints', { new_project: isNew ? d.project_name.trim() : undefined, prints });
  if (d.sale && +d.sale.price >= 0 && d.sale.price !== '') {
    await api('POST', '/sales', { date: d.date, price: +d.sale.price, buyer: d.sale.buyer, channel: d.sale.channel, items: r.ids.map((id, i) => ({ print_id: id, qty: +prints[i].pieces || 1, label: prints[i].name })) });
  }
  draft = null;
  toast(T('Zapisano {id}', { id: r.ids.join(', ') }));
  location.hash = r.ids.length === 1 ? `#/wydruk/${r.ids[0]}` : '#/wydruki';
}

function confirmBox(text, okLabel, fn) {
  modal(`<h2>${T('Na pewno?')}</h2><p>${esc(text)}</p><div class="acts"><button class="btn" data-close>${T('Anuluj')}</button><button class="btn primary" id="ok">${esc(okLabel)}</button></div>`,
    (m, close) => $('#ok', m).addEventListener('click', () => guard(async () => { await fn(); close(); })));
}

// ---------- lista i szczegóły wydruków ----------
async function viewPrints(v) {
  if (!S) await loadState();
  const list = await api('GET', '/prints');
  const filt = prefs.get('pf', 'all');
  const used = [...new Map(list.filter((p) => p.printer).map((p) => [p.printer.id, p.printer])).values()];
  if (!used.some((x) => String(x.id) === prefs.get('pp', 'all'))) prefs.set('pp', 'all');
  const q = prefs.get('pq', '');
  const draw = () => {
    const qq = $('#q', v).value.trim().toLowerCase();
    const f = prefs.get('pf', 'all');
    const pp = prefs.get('pp', 'all');
    const rows = list.filter((p) => (pp === 'all' || String(p.printer_id) === pp) && (f === 'all' || (f === 'ok' && p.status === 'ok') || (f === 'failed' && p.status === 'failed') || (f === 'stock' && p.status === 'ok' && p.sold_qty < p.pieces))
      && (!qq || p.name.toLowerCase().includes(qq) || p.id.toLowerCase() === qq));
    $('#rows', v).innerHTML = rows.slice(0, 300).map(printRow).join('') || `<p class="mut">${T('Nic nie pasuje')}</p>`;
    $('#cnt', v).textContent = T('{a} z {b}', { a: rows.length, b: list.length });
  };
  v.innerHTML = `<div class="head"><h1>${T('Wydruki')}</h1><span class="mut" id="cnt"></span><div class="right"><a class="btn primary" href="#/nowy">+ ${T('Dodaj')}</a></div></div>${printTabs('wydruki')}
    <div class="card"><div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px">
      <input type="text" id="q" placeholder="${T('Szukaj nazwy albo P123')}" value="${esc(q)}" style="max-width:280px">
      <div class="chips">${[['all', T('Wszystkie')], ['ok', T('Udane')], ['failed', T('Nieudane')], ['stock', T('Niesprzedane')]].map(([k, l]) => `<button class="chip${k === filt ? ' on' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
      ${used.length > 1 ? `<div class="chips">${[['all', T('Każda drukarka')], ...used.map((x) => [String(x.id), x.name])].map(([k, l]) => `<button class="chip${k === prefs.get('pp', 'all') ? ' on' : ''}" data-pp="${esc(k)}">${esc(l)}</button>`).join('')}</div>` : ''}</div>
      <div class="list" id="rows"></div></div>`;
  $('#q', v).addEventListener('input', (e) => { prefs.set('pq', e.target.value); draw(); });
  $$('[data-f]', v).forEach((b) => b.addEventListener('click', () => { prefs.set('pf', b.dataset.f); $$('[data-f]', v).forEach((x) => x.classList.toggle('on', x === b)); draw(); }));
  $$('[data-pp]', v).forEach((b) => b.addEventListener('click', () => { prefs.set('pp', b.dataset.pp); $$('[data-pp]', v).forEach((x) => x.classList.toggle('on', x === b)); draw(); }));
  draw();
}

async function viewPrint(v, id) {
  await loadState();
  const p = await api('GET', `/prints/${id}`);
  const sales = (await api('GET', '/sales')).filter((s) => s.items.some((it) => it.print_id === id));
  v.innerHTML = `<div class="head"><a class="link" href="#/wydruki">← ${T('Wydruki')}</a></div>
    <div class="head"><h1>${esc(p.name)}</h1><span class="mut">${p.id}</span>${statusPill(p)}
      <div class="right"><button class="btn" id="edit">${T('Edytuj')}</button><a class="btn" href="#/sprzedaz/nowa/${p.id}">${T('Sprzedaj')}</a></div></div>
    <div class="grid2">
      <div class="card" style="display:flex;gap:16px;align-items:flex-start">${printThumb(p, 'thumb big')}
        <table>${p.project_id ? `<tr><th>${T('Projekt')}</th><td><a class="link" href="#/projekt/${p.project_id}">${esc(S.projects.find((x) => x.id === p.project_id)?.name || '')}</a></td></tr>` : ''}<tr><th>${T('Data')}</th><td>${dshort(p.date)}</td></tr>${p.printer ? `<tr><th>${T('Drukarka')}</th><td>${esc(p.printer.name)}</td></tr>` : ''}<tr><th>${T('Czas')}</th><td>${hours(p.hours)}</td></tr><tr><th>Filament</th><td>${grams(p.grams)}</td></tr>
        ${p.layer ? `<tr><th>${T('Warstwa')}</th><td>${p.layer} mm</td></tr>` : ''}<tr><th>${T('Sztuk')}</th><td>${p.pieces}${p.sold_qty ? ' · ' + T('sprzedane {n}', { n: p.sold_qty }) : ''}</td></tr>
        ${p.reason ? `<tr><th>${T('Powód')}</th><td>${esc(reasonLabel(p.reason))}</td></tr>` : ''}${p.notes ? `<tr><th>${T('Notatka')}</th><td>${esc(p.notes)}</td></tr>` : ''}
        ${p.file_name ? `<tr><th>${T('Plik')}</th><td style="word-break:break-all">${esc(p.file_name)}</td></tr>` : ''}</table></div>
      <div class="card"><h2>${T('Koszt {x}', { x: money(p.cost.total) })}</h2>
        <table><tr><th>Filament</th><td class="n">${money(p.cost.filament)}</td></tr><tr><th>${T('Prąd')} <span class="mut">(${p.printer ? `${p.printer.watts} W · ` : ''}${rateLabel(p.cost.rate)})</span></th><td class="n">${money(p.cost.electricity)}</td></tr>
        ${p.other_cost ? `<tr><th>${T('Inne')}</th><td class="n">${money(p.other_cost)}</td></tr>` : ''}</table>
        <h2 style="margin-top:14px">${T('Szpule')}</h2><div class="list">${p.filaments.map((f) => f.spool ? `<a class="li" href="#/szpula/${f.spool.id}">${swatch(f.spool, 30)}<div class="grow">${esc(spoolName(f.spool))} <span class="mut">${esc(f.spool.brand)} · ${f.spool.id}</span></div><div class="r">${grams(f.grams)}</div></a>` : `<div class="li"><div class="grow mut">${T('nieznana szpula')}</div><div class="r">${grams(f.grams)}</div></div>`).join('')}</div>
        ${sales.length ? `<h2 style="margin-top:14px">${T('Sprzedaż')}</h2>${sales.map((s) => `<a class="li" href="#/sprzedaz">${s.id} · ${dshort(s.date)} ${esc(s.buyer)}<span class="r" style="margin-left:auto">${money(s.price)}</span></a>`).join('')}` : ''}
      </div></div>`;
  $('#edit', v).addEventListener('click', () => { draft = editDraft(p); location.hash = '#/nowy'; });
}

// ---------- projekty ----------
const printTabs = (on) => `<div class="seg tabs"><a class="${on === 'wydruki' ? 'on' : ''}" href="#/wydruki">${T('Wszystkie wydruki')}</a><a class="${on === 'projekty' ? 'on' : ''}" href="#/projekty">${T('Projekty')}</a></div>`;
const dspan = (a, b) => (!a ? T('jeszcze pusty') : a === b ? dshort(a) : `${dshort(a)} – ${dshort(b)}`);

async function viewProjects(v) {
  const list = await api('GET', '/projects');
  if (!S) await loadState();
  const row = (p) => `<a class="li" href="#/projekt/${p.id}">${p.thumb_id ? `<img class="thumb" src="/api/thumb/${p.thumb_id}" alt="" loading="lazy">` : '<div class="thumb folder"><svg viewBox="0 0 24 24"><path d="M3 6h6l2 2h10v11H3z"/></svg></div>'}
    <div class="grow"><div class="t">${esc(p.name)}</div><div class="mut">${nPrints(p.count)}${p.failed ? ` (${T('{n} nieud.', { n: p.failed })})` : ''} · ${dspan(p.first, p.last)}</div></div>
    <div class="r">${money(p.cost)}<div class="mut">${hours(p.hours)}</div></div></a>`;
  const open = list.filter((p) => !p.done); const done = list.filter((p) => p.done);
  v.innerHTML = `<div class="head"><h1>${T('Wydruki')}</h1><div class="right"><button class="btn primary" id="newp">+ ${T('Nowy projekt')}</button></div></div>${printTabs('projekty')}
    <div class="stack"><div class="card"><h2>${T('W toku')}</h2><div class="list">${open.map(row).join('') || `<p class="mut">${T('Nie masz teraz projektu w toku. Załóż nowy i zaznacz wydruki, które do niego należą, także te sprzed miesięcy.')}</p>`}</div></div>
    ${done.length ? `<div class="card"><h2>${T('Skończone')}</h2><div class="list">${done.map(row).join('')}</div></div>` : ''}</div>`;
  $('#newp', v).addEventListener('click', () => guard(() => pickPrints(null)));
}

// okno: nowy projekt albo dokładanie wydruków do istniejącego
async function pickPrints(project) {
  const [all] = await Promise.all([api('GET', '/prints'), loadState()]);
  const list = all.filter((p) => !project || p.project_id !== project.id);
  const sel = new Set();
  modal(`<h2>${project ? T('Dodaj wydruki do projektu') : T('Nowy projekt')}</h2><div class="stack">
    ${project ? '' : `<label class="f"><span>${T('Nazwa projektu')}</span><input type="text" id="pn" placeholder="${T('np. Szuflada kuchenna')}"></label>`}
    <label class="f"><span>${T('Które wydruki?')}</span><input type="text" id="ps" placeholder="${T('Szukaj nazwy albo P123')}"></label>
    <div class="list picklist" id="pl"></div></div>
    <div class="acts"><button class="btn" data-close>${T('Anuluj')}</button><button class="btn primary" id="ok"></button></div>`, (m, close) => {
    const label = () => {
      $('#ok', m).textContent = project ? `${T('Dodaj')} ${sel.size || ''}`.trim() : sel.size ? T('Załóż ({x})', { x: nPrints(sel.size) }) : T('Załóż pusty');
      $('#ok', m).disabled = !!project && !sel.size;
    };
    const draw = () => {
      const q = $('#ps', m).value.trim().toLowerCase();
      $('#pl', m).innerHTML = list.filter((p) => sel.has(p.id) || !q || p.name.toLowerCase().includes(q) || p.id.toLowerCase() === q).map((p) => {
        const other = p.project_id && S.projects.find((x) => x.id === p.project_id);
        return `<label class="li"><input type="checkbox" value="${p.id}" ${sel.has(p.id) ? 'checked' : ''}><div class="grow"><div class="t">${esc(p.name)}</div>
          <div class="mut">${p.id} · ${dshort(p.date)}${p.status === 'failed' ? ' · ' + T('nieudany') : ''}${other ? ' · ' + T('teraz w: {name}', { name: esc(other.name) }) : ''}</div></div><div class="r mut">${money(p.cost.total)}</div></label>`;
      }).join('') || `<p class="mut">${T('Nic nie pasuje')}</p>`;
    };
    $('#ps', m).addEventListener('input', draw);
    $('#pl', m).addEventListener('change', (e) => { if (e.target.checked) sel.add(e.target.value); else sel.delete(e.target.value); label(); });
    $('#ok', m).addEventListener('click', () => guard(async () => {
      const ids = [...sel];
      const id = project ? project.id : (await api('POST', '/projects', { name: $('#pn', m).value, print_ids: ids })).id;
      if (project) await api('POST', `/projects/${id}/prints`, { print_ids: ids });
      close(); go(`#/projekt/${id}`);
    }));
    draw(); label();
  });
}

async function viewProject(v, id) {
  if (!S) await loadState();
  const p = await api('GET', `/projects/${id}`);
  const tile = (l, val, sub) => `<div class="tile"><div class="mut">${l}</div><div class="v">${val}</div><div class="mut">${sub}</div></div>`;
  v.innerHTML = `<div class="head"><a class="link" href="#/projekty">← ${T('Projekty')}</a></div>
    <div class="head"><h1>${esc(p.name)}</h1>${p.done ? `<span class="pill ok">${T('skończony')}</span>` : `<span class="pill info">${T('w toku')}</span>`}<span class="mut">${dspan(p.first, p.last)}</span>
      <div class="right"><button class="btn" id="done">${p.done ? T('Wznów') : T('Skończony')}</button><button class="btn" id="edit">${T('Edytuj')}</button></div></div>
    <div class="stack">
      <div class="tiles">
        ${tile(T('Razem wydane'), money(p.cost), p.extra_cost ? T('druk {a} + zakupy {b}', { a: money(p.print_cost), b: money(p.extra_cost) }) : T('filament i prąd'))}
        ${tile(T('Czas druku'), hours(p.hours), `${nPrints(p.count)} · ${grams(p.grams)}`)}
        ${tile(T('Twój czas'), p.own_hours ? hours(p.own_hours) : '—', p.own_hours ? T('projektowanie, montaż itd.') : T('dopisz niżej, jeśli chcesz'))}
        ${tile(T('W tym nieudane'), p.failed ? money(p.failed_cost) : '—', p.failed ? `${nPrints(p.failed)} · ${hours(p.failed_hours)}` : p.count ? T('wszystko wyszło') : '')}
      </div>
      <div class="card"><div class="head" style="margin-bottom:4px"><h2 style="margin:0">${T('Wydruki')}</h2><button class="btn small right" id="addp">+ ${T('dodaj wydruki')}</button></div>
        <div class="list">${p.prints.map((x) => `<div class="prow">${printRow(x)}<button class="btn small" data-rmp="${x.id}" title="${T('Wyjmij z projektu')}" aria-label="${T('Wyjmij z projektu')}: ${x.id}">✕</button></div>`).join('') || `<p class="mut">${T('Jeszcze nic. Dodaj wydruki z listy albo wybierz ten projekt przy zapisywaniu nowego.')}</p>`}</div></div>
      <div class="card"><div class="head" style="margin-bottom:4px"><h2 style="margin:0">${T('Zakupy i Twój czas')}</h2><button class="btn small right" id="addx">+ ${T('dopisz')}</button></div>
        <div class="list">${p.extras.map((e) => `<div class="li"><div class="grow"><div class="t">${esc(e.label)}</div><div class="mut">${dshort(e.date)}</div></div>
          <div class="r">${[e.amount ? money(e.amount) : '', e.hours ? hours(e.hours) : ''].filter(Boolean).join(' · ')}</div><button class="btn small" data-rmx="${e.id}" aria-label="${T('Usuń')}: ${esc(e.label)}">✕</button></div>`).join('') || `<p class="mut">${T('Np. śruby {x} albo projektowanie 2 h. Kwoty doliczą się do sumy projektu.', { x: money(3.5) })}</p>`}</div></div>
    </div>`;
  const reload = () => viewProject(v, id);
  $('#done', v).addEventListener('click', () => guard(async () => { await api('PATCH', `/projects/${id}`, { done: !p.done }); reload(); }));
  $('#addp', v).addEventListener('click', () => guard(() => pickPrints(p)));
  $$('[data-rmp]', v).forEach((b) => b.addEventListener('click', () => guard(async () => { await api('DELETE', `/projects/${id}/prints/${b.dataset.rmp}`); toast(T('{id} wyjęty z projektu, wydruk został', { id: b.dataset.rmp })); reload(); })));
  $$('[data-rmx]', v).forEach((b) => b.addEventListener('click', () => confirmBox(T('Usunąć ten wpis z projektu?'), T('Usuń'), async () => { await api('DELETE', `/projects/${id}/extras/${b.dataset.rmx}`); reload(); })));
  $('#edit', v).addEventListener('click', () => modal(`<h2>${T('Projekt')}</h2><label class="f"><span>${T('Nazwa')}</span><input type="text" id="pn" value="${esc(p.name)}"></label>
    <div class="acts"><button class="btn danger" id="del" style="margin-right:auto">${T('Usuń projekt')}</button><button class="btn" data-close>${T('Anuluj')}</button><button class="btn primary" id="ok">${T('Zapisz')}</button></div>`, (m, close) => {
    $('#ok', m).addEventListener('click', () => guard(async () => { await api('PATCH', `/projects/${id}`, { name: $('#pn', m).value }); close(); reload(); }));
    $('#del', m).addEventListener('click', () => { close(); confirmBox(T('Usunąć projekt „{name}”? Wydruki zostaną na liście, znikną tylko zakupy i czas dopisane do projektu.', { name: p.name }), T('Usuń projekt'), async () => { await api('DELETE', `/projects/${id}`); toast(T('Projekt usunięty')); go('#/projekty'); }); });
  }));
  $('#addx', v).addEventListener('click', () => modal(`<h2>${T('Zakup albo Twój czas')}</h2><div class="stack"><label class="f"><span>${T('Co?')}</span><input type="text" id="xl" placeholder="${T('np. śruby M3 albo projektowanie')}"></label>
    <div class="row3"><label class="f"><span>${T('Kwota ({c})', { c: SYM() })}</span><input type="number" id="xa" min="0" step="0.01"></label><label class="f"><span>${T('Czas: godziny')}</span><input type="number" id="xh" min="0" step="1"></label><label class="f"><span>${T('minuty')}</span><input type="number" id="xm" min="0" step="5"></label></div>
    <label class="f"><span>${T('Data')}</span><input type="date" id="xd" value="${today()}"></label></div>
    <div class="acts"><button class="btn" data-close>${T('Anuluj')}</button><button class="btn primary" id="ok">${T('Dodaj')}</button></div>`, (m, close) => {
    $('#ok', m).addEventListener('click', () => guard(async () => {
      await api('POST', `/projects/${id}/extras`, { label: $('#xl', m).value, amount: +$('#xa', m).value || 0, hours: (+$('#xh', m).value || 0) + (+$('#xm', m).value || 0) / 60, date: $('#xd', m).value });
      close(); reload();
    }));
  }));
}

// ---------- szpule ----------
async function viewSpools(v) {
  await loadState();
  const sort = prefs.get('sort', 'recent');
  const active = S.spools.filter((s) => !s.empty);
  const empty = S.spools.filter((s) => s.empty);
  const st = S.settings;
  v.innerHTML = `<div class="head"><h1>${T('Szpule')}</h1><span class="mut">${T('{n} w użyciu · {g} na półce', { n: active.length, g: grams(active.reduce((a, s) => a + s.remaining_g, 0)) })}</span>
      <div class="right"><a class="btn primary" href="#/szpula/nowa">+ ${T('Dodaj szpulę')}</a></div></div>
    <div class="stack">
      <div class="card"><div style="margin-bottom:12px">${sortChips(sort)}</div>${spoolGrid(active, sort)}
        ${empty.length ? `<details style="margin-top:12px"><summary class="mut" style="cursor:pointer">${T('Puste szpule ({n})', { n: empty.length })}</summary><div style="margin-top:10px">${spoolGrid(empty, sort)}</div></details>` : ''}</div>
      <div class="card"><div class="head" style="margin-bottom:6px"><h2 style="margin:0">${T('Gdzie leżą i jak sucho')}</h2><button class="btn small right" id="addloc">+ ${T('miejsce')}</button></div>
        <div class="list">${S.locations.map((l) => {
          const n = S.spools.filter((s) => s.location_id === l.id && !s.empty).length;
          const silica = ['ams', 'box', 'bag'].includes(l.kind) && l.humidity != null && l.humidity >= st.silica_pct;
          const old = l.humidity_at && (Date.now() - Date.parse(l.humidity_at)) / 86400000;
          return `<div class="li"><div class="grow"><div>${esc(l.name)} <span class="mut">${LOC_KIND()[l.kind] || ''} · ${nSpools(n)}</span></div>
            <div class="mut">${l.humidity != null ? T('odczyt {d}', { d: dshort(l.humidity_at) }) + (old > 7 ? ' — ' + T('dawno, sprawdź') : '') : l.kind === 'open' ? T('bez osłony') : T('brak odczytu')}</div></div>
            ${silica ? `<span class="pill warn">${T('wymień silica gel')}</span>` : ''}
            ${l.kind !== 'open' ? `<div class="r" style="font-size:18px">${l.humidity != null ? l.humidity + '%' : '—'}</div><button class="btn small" data-rh="${l.id}">${T('Wpisz %')}</button>` : ''}</div>`;
        }).join('')}</div>
        <p class="mut" style="margin:8px 0 0">${T('Do ilu % wilgotności można trzymać:')} ${Object.entries(MAT.FAMILIES).filter(([k]) => k === 'PLA' || S.spools.some((x) => x.family === k)).map(([k, f]) => `${k} ${f.rh}%`).join(', ')}. ${T('Silica gel do wymiany od {p}%.', { p: st.silica_pct })}</p></div>
      <div class="card"><h2>${T('Kształt = materiał')}</h2>${shapeLegend()}<p class="mut" style="margin:8px 0 0">${T('Ukośne prążki = filament z włóknem (CF/GF).')}</p></div>
    </div>`;
  $$('[data-sort]', v).forEach((b) => b.addEventListener('click', () => { prefs.set('sort', b.dataset.sort); viewSpools(v); }));
  $$('[data-rh]', v).forEach((b) => b.addEventListener('click', () => {
    const l = S.locations.find((x) => x.id === +b.dataset.rh);
    modal(`<h2>${esc(l.name)} — ${T('wilgotność')}</h2><label class="f"><span>${T('Odczyt z higrometru (%)')}</span><input type="number" min="0" max="100" step="1" id="rh" value="${l.humidity ?? ''}"></label>
      <div class="acts"><button class="btn" data-close>${T('Anuluj')}</button><button class="btn primary" id="ok">${T('Zapisz')}</button></div>`, (m, close) => {
      const go = () => guard(async () => { await api('POST', `/locations/${l.id}/humidity`, { value: +$('#rh', m).value }); close(); viewSpools(v); });
      $('#ok', m).addEventListener('click', go); $('#rh', m).addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    });
  }));
  $('#addloc', v).addEventListener('click', () => locModal(null, () => viewSpools(v)));
}

// miejsce przechowywania: dodanie, zmiana, usunięcie (l = null: nowe)
function locModal(l, onSaved) {
  modal(`<h2>${l ? T('Edytuj miejsce') : T('Nowe miejsce')}</h2><div class="stack"><label class="f"><span>${T('Nazwa')}</span><input type="text" id="ln" value="${esc(l?.name || '')}" placeholder="${T('np. Pojemnik 2')}"></label>
    <label class="f"><span>${T('Rodzaj')}</span><select id="lk">${Object.entries(LOC_KIND()).map(([k, n]) => `<option value="${k}" ${k === (l?.kind || 'box') ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <div class="acts">${l ? `<button class="btn danger" id="ldel" style="margin-right:auto">${T('Usuń')}</button>` : ''}<button class="btn" data-close>${T('Anuluj')}</button><button class="btn primary" id="ok">${l ? T('Zapisz') : T('Dodaj')}</button></div>`, (m, close) => {
    $('#ok', m).addEventListener('click', () => guard(async () => {
      await api(l ? 'PATCH' : 'POST', l ? `/locations/${l.id}` : '/locations', { name: $('#ln', m).value, kind: $('#lk', m).value });
      close(); toast(T('Zapisano')); await onSaved();
    }));
    $('#ldel', m)?.addEventListener('click', () => { close(); locDeleteModal(l, onSaved); });
  });
}
function locDeleteModal(l, onSaved) {
  const n = S.spools.filter((s) => s.location_id === l.id).length;
  modal(`<h2>${T('Usunąć „{name}”?', { name: esc(l.name) })}</h2>${n ? `<label class="f"><span>${T('Leży tu {x}. Przenieś do', { x: nSpools(n) })}</span><select id="lm"><option value="">${T('— nie wiem —')}</option>${S.locations.filter((x) => x.id !== l.id).map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></label>` : ''}
    <p class="mut" style="margin-bottom:0">${n ? T('Szpule zostaną, zniknie tylko miejsce i jego odczyty wilgotności. Tego nie da się cofnąć.') : T('Zniknie miejsce i jego odczyty wilgotności. Tego nie da się cofnąć.')}</p>
    <div class="acts"><button class="btn" data-close>${T('Anuluj')}</button><button class="btn danger" id="ok">${T('Usuń')}</button></div>`, (m, close) => {
    $('#ok', m).addEventListener('click', () => guard(async () => { await api('DELETE', `/locations/${l.id}`, { move_to: $('#lm', m)?.value || null }); close(); toast(T('Usunięto')); await onSaved(); }));
  });
}

// pusta szpula: producent, rodzaj, dopisek i waga
const typeFields = (t) => `<div class="row2"><label class="f"><span>${T('Producent pustej szpuli')}</span><input type="text" id="tb" list="tbrands" value="${esc(t.brand || '')}"><datalist id="tbrands">${[...new Set([...S.spool_types, ...S.spools].map((x) => x.brand))].sort().map((b) => `<option value="${esc(b)}">`).join('')}</datalist></label>
    <label class="f"><span>${T('Rodzaj')}</span><select id="tk">${Object.entries(SPOOL_KIND()).map(([k, n]) => `<option value="${k}" ${k === (t.kind || '') ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
  <label class="f"><span>${T('Dopisek (niekonieczny)')}</span><input type="text" id="tn" value="${esc(t.note || '')}" placeholder="${T('np. mała 250 g')}"></label>`;
const typeValues = (m) => ({ brand: $('#tb', m).value, kind: $('#tk', m).value, note: $('#tn', m).value });
function typeModal(t, onSaved) {
  const n = t ? S.spools.filter((s) => s.spool_type_id === t.id).length : 0;
  modal(`<h2>${t ? T('Edytuj pustą szpulę') : T('Nowa pusta szpula')}</h2><div class="stack">${typeFields(t || {})}
    <label class="f"><span>${T('Waga pustej szpuli (g)')}</span><input type="number" min="0" step="1" id="tg" value="${t?.tare_g ?? ''}"></label>
    ${t ? `<p class="mut" style="margin:0">${n ? T('Wybrana przy: {x}.', { x: nSpools(n) }) + ' ' : ''}${T('Nowa waga zadziała od następnego ważenia, obecnych stanów nie zmieni.')}</p>` : ''}</div>
    <div class="acts">${t ? `<button class="btn danger" id="tdel" style="margin-right:auto">${T('Usuń')}</button>` : ''}<button class="btn" data-close>${T('Anuluj')}</button><button class="btn primary" id="ok">${t ? T('Zapisz') : T('Dodaj')}</button></div>`, (m, close) => {
    $('#ok', m).addEventListener('click', () => guard(async () => {
      await api(t ? 'PATCH' : 'POST', t ? `/spool-types/${t.id}` : '/spool-types', { ...typeValues(m), tare_g: $('#tg', m).value });
      close(); toast(T('Zapisano')); await onSaved();
    }));
    $('#tdel', m)?.addEventListener('click', () => { close(); confirmBox(T('Usunąć pustą szpulę „{name}”? Stany filamentów się nie zmienią.', { name: typeName(t) }), T('Usuń'), async () => { await api('DELETE', `/spool-types/${t.id}`); toast(T('Usunięto')); await onSaved(); }); });
  });
}

async function viewSpool(v, id) {
  await loadState();
  const s = await api('GET', `/spools/${id}`);
  const inf = MAT.info(s.material);
  const tareType = S.spool_types.find((t) => t.id === s.tare_type);
  v.innerHTML = `<div class="head"><a class="link" href="#/szpule">← ${T('Szpule')}</a></div>
    <div class="grid2">
      <div class="card" style="display:flex;gap:18px;align-items:center">${swatch(s, 110)}
        <div class="stack" style="flex:1;min-width:0"><div><h1>${esc(spoolName(s))}</h1><div class="mut">${esc(s.brand)} · ${esc(s.finish || '')} · ${s.id}</div></div>
          <div><span style="font-size:24px;font-weight:500${s.low ? ';color:#f3a2a1' : ''}">${s.empty ? T('pusta') : grams(s.remaining_g)}</span> <span class="mut">${T('z {g}', { g: grams(s.weight_g) })} · ${s.pct}%</span></div>
          ${s.dry_hint ? `<div class="hint">${T('Warto wysuszyć:')} ${esc(dryHint(s.dry_hint))}</div>` : ''}
          ${tips(s.material).length ? `<div class="hint info">${tips(s.material).map(esc).join('<br>')}</div>` : ''}
          ${s.adjust_g ? `<div class="mut">${T('Po ważeniu poprawione o {g} g', { g: (s.adjust_g > 0 ? '+' : '') + Math.round(s.adjust_g) })}</div>` : ''}</div></div>
      <div class="card stack">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn primary" id="weigh">${T('Zważ szpulę')}</button><button class="btn" id="dried">${T('Suszona dziś')}</button>
          <button class="btn" id="again">${T('Kup jeszcze raz')}</button><button class="btn" id="empty">${s.empty ? T('Nie jest pusta') : T('Pusta')}</button><button class="btn" id="edit">${T('Edytuj')}</button></div>
        <label class="f"><span>${T('Gdzie leży')}</span><select id="loc"><option value="">${T('— nie wiem —')}</option>${S.locations.map((l) => `<option value="${l.id}" ${l.id === s.location_id ? 'selected' : ''}>${esc(l.name)}${l.humidity != null ? ` (${l.humidity}%)` : ''}</option>`).join('')}</select></label>
        <table><tr><th>${T('Cena')}</th><td>${money(s.price)} · ${money(s.ppg * 1000)}/kg</td></tr><tr><th>${T('Kupiona')}</th><td>${dshort(s.bought)}${s.shop ? ' · ' + esc(s.shop) : ''}</td></tr>
          <tr><th>${T('Suszona')}</th><td>${s.dried_at ? dshort(s.dried_at) : '—'} <span class="mut">· ${T('suszenie {d}, trzymać do {rh}%', { d: inf.dry, rh: inf.rh })}</span></td></tr><tr><th>${T('Ostatnio')}</th><td>${s.last_used ? dshort(s.last_used) : T('jeszcze nie używana')}</td></tr>
          <tr><th>${T('Pusta szpula')}</th><td>${tareType ? `${esc(typeName(tareType))} · ${grams(tareType.tare_g)}` : T('wybierzesz przy ważeniu')}</td></tr>
          ${s.notes ? `<tr><th>${T('Notatka')}</th><td>${esc(s.notes)}</td></tr>` : ''}</table>
      </div></div>
    <div class="card" style="margin-top:12px"><h2>${T('Historia ({n})', { n: s.history.length })}</h2><div class="list">${s.history.map((h) => `<a class="li" href="#/wydruk/${h.id}"><div class="grow"><div class="t">${esc(h.name)}</div><div class="mut">${h.id} · ${dshort(h.date)}</div></div>
      ${h.status === 'ok' ? '' : `<span class="pill bad">${T('nieudany')}</span>`}<div class="r">${grams(h.grams)}</div></a>`).join('') || `<p class="mut">${T('Jeszcze nic')}</p>`}</div></div>`;

  $('#loc', v).addEventListener('change', (e) => guard(async () => { await api('PATCH', `/spools/${id}`, { location_id: e.target.value ? +e.target.value : '' }); toast(T('Zapisano')); viewSpool(v, id); }));
  $('#dried', v).addEventListener('click', () => guard(async () => { await api('PATCH', `/spools/${id}`, { dried_at: today() }); toast(T('Zapisano suszenie')); viewSpool(v, id); }));
  $('#empty', v).addEventListener('click', () => guard(async () => { await api('PATCH', `/spools/${id}`, { empty: s.empty ? 0 : 1 }); viewSpool(v, id); }));
  $('#edit', v).addEventListener('click', () => { location.hash = `#/szpula/${id}/edytuj`; });
  $('#again', v).addEventListener('click', () => modal(`<h2>${T('Kup jeszcze raz')}</h2><p class="mut">${T('Doda nową szpulę: {name}, {brand}, {g}.', { name: esc(spoolName(s)), brand: esc(s.brand), g: grams(s.weight_g) })}</p>
    <label class="f"><span>${T('Cena ({c})', { c: SYM() })}</span><input type="number" step="0.01" min="0" id="pr" value="${s.price}"></label>
    <div class="acts"><button class="btn" data-close>${T('Anuluj')}</button><button class="btn primary" id="ok">${T('Dodaj')}</button></div>`, (m, close) => {
    $('#ok', m).addEventListener('click', () => guard(async () => { const r = await api('POST', `/spools/${id}/again`, { price: +$('#pr', m).value }); close(); toast(T('Dodano {id}', { id: r.ids[0] })); location.hash = `#/szpula/${r.ids[0]}`; }));
  }));
  $('#weigh', v).addEventListener('click', () => {
    const same = (t) => t.brand.toLowerCase() === s.brand.trim().toLowerCase();
    const opts = (list) => list.map((t) => `<option value="${t.id}" ${t.id === s.tare_type ? 'selected' : ''}>${esc(typeName(t))} (${grams(t.tare_g)})</option>`).join('');
    const own = S.spool_types.filter(same), rest = S.spool_types.filter((t) => !same(t));
    modal(`<h2>${T('Zważ szpulę')}</h2><p class="mut">${T('Połóż szpulę z filamentem na wadze. Aplikacja odejmie wagę pustej szpuli i poprawi stan.')}</p><div class="stack">
      <label class="f"><span>${T('Na jakiej szpuli jest nawinięty')}</span><select id="tt">${own.length ? `<optgroup label="${esc(s.brand)}">${opts(own)}</optgroup>` : ''}${rest.length ? `<optgroup label="${T('Inni producenci')}">${opts(rest)}</optgroup>` : ''}<option value="new" ${s.tare_type ? '' : 'selected'}>+ ${T('nowa pusta szpula…')}</option></select></label>
      <div id="newType" class="stack">${typeFields({ brand: s.brand })}</div>
      <div class="row2"><label class="f"><span>${T('Waga ze szpulą (g)')}</span><input type="number" min="0" step="1" id="gross"></label>
      <label class="f"><span>${T('Waga pustej szpuli (g)')}</span><input type="number" min="0" step="1" id="tare" placeholder="${T('zważ pustą')}"></label></div>
      <p class="mut" id="calc" style="margin-bottom:0"></p></div>
      <div class="acts"><button class="btn" data-close>${T('Anuluj')}</button><button class="btn primary" id="ok">${T('Zapisz')}</button></div>`, (m, close) => {
      const type = () => S.spool_types.find((t) => t.id === +$('#tt', m).value);
      const upd = () => {
        const g = $('#gross', m).value, t = $('#tare', m).value, cur = type();
        const left = g !== '' && t !== '' ? T('Zostało {a} (aplikacja liczyła {b})', { a: grams(g - t), b: grams(s.remaining_g) }) + '. ' : '';
        $('#calc', m).textContent = left + (cur && t !== '' && +t !== cur.tare_g ? T('Zmieniasz zapamiętaną wagę: {name}, było {g}.', { name: typeName(cur), g: grams(cur.tare_g) }) : '');
      };
      const pick = () => { const cur = type(); $('#newType', m).hidden = !!cur; $('#tare', m).value = cur ? cur.tare_g : ''; upd(); };
      $('#tt', m).addEventListener('change', pick); pick();
      $('#gross', m).addEventListener('input', upd); $('#tare', m).addEventListener('input', upd);
      $('#ok', m).addEventListener('click', () => guard(async () => {
        const gross = $('#gross', m).value, tare = $('#tare', m).value, cur = type();
        if (gross === '' || tare === '') throw new Error(T('Wpisz obie wagi'));
        await api('POST', `/spools/${id}/weigh`, cur ? { gross, tare, type_id: cur.id } : { gross, new_type: { ...typeValues(m), tare_g: tare } });
        close(); toast(T('Stan poprawiony')); viewSpool(v, id);
      }));
    });
  });
}

async function viewSpoolForm(v, id) {
  await loadState();
  const s = id ? await api('GET', `/spools/${id}`) : { brand: '', material: 'PLA', finish: 'Basic', color_name: '', color_hex: '#1A1A1A', weight_g: 1000, price: '', shop: '', bought: today(), location_id: null, notes: '' };
  const brands = [...new Set(S.spools.map((x) => x.brand))].sort();
  const shops = [...new Set(S.spools.map((x) => x.shop).filter(Boolean))].sort();
  const f = { ...s };
  v.innerHTML = `<div class="head"><a class="link" href="${id ? '#/szpula/' + id : '#/szpule'}">← ${T('wróć')}</a></div>
    <div class="head"><h1>${id ? T('Edycja {id}', { id }) : T('Nowa szpula')}</h1></div>
    <div class="grid2"><div class="card stack">
      <div class="row2"><label class="f"><span>${T('Producent')}</span><input type="text" id="brand" list="brands" value="${esc(f.brand)}" placeholder="${T('np. Bambu Lab')}"><datalist id="brands">${brands.map((b) => `<option value="${esc(b)}">`).join('')}</datalist></label>
        <label class="f"><span>${T('Materiał')}</span><select id="material">${materialOptions(f.material)}</select></label></div>
      <div class="row2"><label class="f"><span>${T('Wykończenie')}</span><select id="finish">${[...new Set([...FINISHES, f.finish || 'Basic'])].map((m) => `<option ${m === f.finish ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label>
        <label class="f"><span>${T('Nazwa koloru')}</span><input type="text" id="color_name" value="${esc(f.color_name)}" placeholder="${T('np. Jade White')}"></label></div>
      <div><span class="mut">${T('Kolor — wybierz najbliższy albo dokładny')}</span><div class="palette" style="margin-top:6px">${PALETTE.map(([n, h]) => `<button type="button" data-hex="${h}" data-n="${esc(T(n))}" title="${esc(T(n))}" style="background:${h === 'grad' ? 'linear-gradient(135deg,#F4A6C8,#C8B6F0,#A8D8F0)' : h}"></button>`).join('')}
        <input type="color" id="hex" value="${f.color_hex === 'grad' ? '#cccccc' : esc(f.color_hex)}" title="${T('Dokładny kolor')}" style="width:34px;height:28px;padding:0;border:0;background:none"></div></div>
      <div class="row3"><label class="f"><span>${T('Waga netto')}</span><select id="weight_g">${[250, 500, 750, 1000].map((w) => `<option value="${w}" ${w === +f.weight_g ? 'selected' : ''}>${w} g</option>`).join('')}</select></label>
        <label class="f"><span>${T('Cena ({c})', { c: SYM() })}</span><input type="number" step="0.01" min="0" id="price" value="${f.price}"></label>
        ${id ? '' : `<label class="f"><span>${T('Ile sztuk')}</span><input type="number" min="1" max="20" id="qty" value="1"></label>`}</div>
      <div class="row2"><label class="f"><span>${T('Sklep')}</span><input type="text" id="shop" list="shops" value="${esc(f.shop)}"><datalist id="shops">${shops.map((b) => `<option value="${esc(b)}">`).join('')}</datalist></label>
        <label class="f"><span>${T('Kupiona')}</span><input type="date" id="bought" value="${esc(f.bought || '')}"></label></div>
      <label class="f"><span>${T('Gdzie leży')}</span><select id="location_id"><option value="">${T('— nie wiem —')}</option>${S.locations.map((l) => `<option value="${l.id}" ${l.id === f.location_id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>
      <label class="f"><span>${T('Notatka')}</span><input type="text" id="notes" value="${esc(f.notes || '')}"></label>
      <div style="display:flex;justify-content:flex-end"><button class="btn primary" id="save">${id ? T('Zapisz') : T('Dodaj szpulę')}</button></div>
    </div>
    <div class="card center" id="prev"></div></div>`;
  const prev = () => {
    const mat = $('#material', v).value;
    const inf = MAT.info(mat);
    const p = { family: famOf(mat), material: mat, color_hex: f.color_hex, pct: 100, remaining_g: +$('#weight_g', v).value, color_name: $('#color_name', v).value };
    $('#prev', v).innerHTML = `<div class="mut" style="margin-bottom:10px">${T('Tak będzie wyglądać')}</div>${swatch(p, 120)}<div style="margin-top:8px">${esc(spoolName(p))}</div><div class="mut">${esc($('#brand', v).value)}</div>
      <p class="mut" style="margin-top:14px">${T('Kształt = materiał: {m} to {shape}', { m: esc(famLabel(p.family)), shape: esc(MAT.shapeName(mat, LANG)) })}${MAT.abrasive(mat) ? ', ' + T('prążki = z włóknem') : ''}.</p>
      <p class="mut">${T('Suszenie {d} · trzymać do {rh}% wilgotności', { d: inf.dry, rh: inf.rh })}</p>
      ${tips(mat).length ? `<div class="hint" style="text-align:left">${tips(mat).map(esc).join('<br>')}</div>` : ''}
      <div style="margin-top:14px;text-align:left">${shapeLegend()}</div>`;
    $$('.palette button', v).forEach((b) => b.classList.toggle('on', b.dataset.hex === f.color_hex));
  };
  $$('.palette button', v).forEach((b) => b.addEventListener('click', () => { f.color_hex = b.dataset.hex; if (!$('#color_name', v).value) $('#color_name', v).value = b.dataset.n; prev(); }));
  $('#hex', v).addEventListener('input', (e) => { f.color_hex = e.target.value.toUpperCase(); prev(); });
  ['material', 'color_name', 'brand', 'weight_g'].forEach((k) => { $('#' + k, v).addEventListener('input', prev); $('#' + k, v).addEventListener('change', prev); });
  prev();
  $('#save', v).addEventListener('click', () => guard(async () => {
    const body = { color_hex: f.color_hex };
    for (const k of ['brand', 'material', 'finish', 'color_name', 'weight_g', 'price', 'shop', 'bought', 'location_id', 'notes', 'qty']) { const el = $('#' + k, v); if (el) body[k] = el.value; }
    body.brand = body.brand.trim(); body.weight_g = +body.weight_g; body.price = +body.price; body.location_id = body.location_id ? +body.location_id : (id ? '' : null);
    if (!body.brand) throw new Error(T('Podaj producenta'));
    if (id) { await api('PATCH', `/spools/${id}`, body); toast(T('Zapisano')); location.hash = `#/szpula/${id}`; }
    else { const r = await api('POST', '/spools', body); toast(T('Dodano {id}', { id: r.ids.join(', ') })); location.hash = r.ids.length === 1 ? `#/szpula/${r.ids[0]}` : '#/szpule'; }
  }));
}

// ---------- sprzedaż ----------
async function viewSales(v) {
  if (!S) await loadState();
  const sales = await api('GET', '/sales');
  const tot = sales.reduce((a, s) => ({ rev: a.rev + s.price, prof: a.prof + s.profit }), { rev: 0, prof: 0 });
  v.innerHTML = `<div class="head"><h1>${T('Sprzedaż')}</h1><span class="mut">${T('{n} zamówień · przychód {r} · zysk {p}', { n: sales.length, r: money(tot.rev), p: money(tot.prof) })}</span>
    <div class="right"><a class="btn primary" href="#/sprzedaz/nowa">+ ${T('Nowa sprzedaż')}</a></div></div>
    <div class="card"><div class="list">${sales.map((s) => `<div class="li" style="align-items:flex-start">
      <div class="grow"><div>${esc(s.items.map((i) => i.label || i.print?.name).filter(Boolean).slice(0, 3).join(', '))}${s.items.length > 3 ? ` +${s.items.length - 3}` : ''}</div>
        <div class="mut">${s.id} · ${dshort(s.date)}${s.buyer ? ' · ' + esc(s.buyer) : ''}${s.channel ? ' · ' + esc(s.channel) : ''} · ${s.items.length === 1 ? T('1 wydruk') : T('{n} wydruki', { n: s.items.length })}</div>
        <div class="mut">${T('koszt druku {x}', { x: money(s.print_cost) })}${s.packaging ? ' + ' + T('pakowanie {x}', { x: money(s.packaging) }) : ''}${s.shipping ? ' + ' + T('wysyłka {x}', { x: money(s.shipping) }) : ''}${s.include_failed ? ' · ' + T('z nieudanymi') : ''}</div></div>
      <div class="r"><div style="font-size:16px">${money(s.price)}</div><div class="mut" style="color:${s.profit >= 0 ? '#7fd8b6' : '#f3a2a1'}">${T('zysk {x}', { x: money(s.profit) })}</div>
        <button class="link" data-edit="${s.id}" style="font-size:12px">${T('edytuj')}</button></div></div>`).join('') || `<p class="mut">${T('Jeszcze nic nie sprzedano')}</p>`}</div></div>`;
  $$('[data-edit]', v).forEach((b) => b.addEventListener('click', () => { location.hash = `#/sprzedaz/edytuj/${b.dataset.edit}`; }));
}

async function viewSaleForm(v, presetPrint, editId) {
  if (!S) await loadState();
  const [prints, sales] = await Promise.all([api('GET', '/prints'), api('GET', '/sales')]);
  const ex = editId ? sales.find((s) => s.id === editId) : null;
  const f = ex ? { ...ex, items: new Map(ex.items.map((i) => [i.print_id, i.qty])) } : { date: today(), buyer: '', channel: '', price: '', packaging: 0, shipping: 0, include_failed: false, notes: '', items: new Map(presetPrint ? [[presetPrint, 1]] : []) };
  const pmap = new Map(prints.map((p) => [p.id, p]));
  let q = '';
  const draw = () => {
    let cost = 0;
    for (const [pid, qty] of f.items) { const p = pmap.get(pid); if (p && (p.status === 'ok' || f.include_failed)) cost += p.cost.total * qty / (p.pieces || 1); }
    const all = cost + (+f.packaging || 0) + (+f.shipping || 0);
    const pool = prints.filter((p) => f.items.has(p.id) || ((p.status === 'ok' || f.include_failed) && (!q || p.name.toLowerCase().includes(q) || p.id.toLowerCase() === q)));
    const chosen = pool.filter((p) => f.items.has(p.id));
    const rest = pool.filter((p) => !f.items.has(p.id)).slice(0, 40);
    $('#sum', v).innerHTML = `${T('Koszt druku {a} + pakowanie i wysyłka {b} =', { a: money(cost), b: money((+f.packaging || 0) + (+f.shipping || 0)) })} <b>${money(all)}</b> · ${T('zysk')} <b style="color:${(+f.price || 0) - all >= 0 ? '#7fd8b6' : '#f3a2a1'}">${money((+f.price || 0) - all)}</b>`;
    $('#picked', v).innerHTML = chosen.map((p) => `<div class="li">${printThumb(p)}<div class="grow"><div class="t">${esc(p.name)}</div><div class="mut">${p.id} · ${money(p.cost.total)}${p.pieces > 1 ? ' ' + T('za {n} szt.', { n: p.pieces }) : ''}${p.status !== 'ok' ? ' · ' + T('nieudany') : ''}</div></div>
      ${p.pieces > 1 ? `<label class="f" style="width:110px"><span>${T('sztuk z {n}', { n: p.pieces })}</span><input type="number" min="1" max="${p.pieces}" value="${f.items.get(p.id)}" data-qty="${p.id}"></label>` : ''}
      <button class="btn small" data-rm="${p.id}">✕</button></div>`).join('') || `<p class="mut">${T('Wybierz wydruki z listy poniżej — możesz dodać kilka tacek jako jeden produkt.')}</p>`;
    $('#pool', v).innerHTML = rest.map((p) => `<button class="li link" style="text-align:left;color:inherit;width:100%" data-add="${p.id}">${printThumb(p)}<div class="grow"><div class="t">${esc(p.name)}</div>
      <div class="mut">${p.id} · ${dshort(p.date)} · ${money(p.cost.total)}${p.pieces > 1 ? ' · ' + T('{a} z {b} na stanie', { a: p.pieces - p.sold_qty, b: p.pieces }) : p.sold_qty ? ' · ' + T('już sprzedany') : ''}</div></div>${p.status !== 'ok' ? `<span class="pill bad">${T('nieudany')}</span>` : ''}</button>`).join('');
    $$('[data-rm]', v).forEach((b) => b.addEventListener('click', () => { f.items.delete(b.dataset.rm); draw(); }));
    $$('[data-add]', v).forEach((b) => b.addEventListener('click', () => { f.items.set(b.dataset.add, 1); draw(); }));
    $$('[data-qty]', v).forEach((i) => i.addEventListener('change', () => { f.items.set(i.dataset.qty, Math.max(1, +i.value || 1)); draw(); }));
  };
  const channels = ['Facebook', 'Vinted', 'Etsy', 'eBay', 'OLX', 'Allegro', 'WhatsApp', T('Osobiście')];
  v.innerHTML = `<div class="head"><a class="link" href="#/sprzedaz">← ${T('Sprzedaż')}</a></div><div class="head"><h1>${ex ? T('Edycja {id}', { id: ex.id }) : T('Nowa sprzedaż')}</h1></div>
    <div class="grid2"><div class="card stack">
      <div class="row2"><label class="f"><span>${T('Cena ({c})', { c: SYM() })}</span><input type="number" step="0.01" min="0" id="price" value="${f.price}"></label><label class="f"><span>${T('Data')}</span><input type="date" id="date" value="${esc(f.date)}"></label></div>
      <div class="row2"><label class="f"><span>${T('Komu')}</span><input type="text" id="buyer" value="${esc(f.buyer)}"></label><label class="f"><span>${T('Kanał')}</span><input type="text" id="channel" value="${esc(f.channel)}" list="chs"><datalist id="chs">${channels.map((c) => `<option value="${esc(c)}">`).join('')}</datalist></label></div>
      <div class="row2"><label class="f"><span>${T('Pakowanie ({c})', { c: SYM() })}</span><input type="number" step="0.01" min="0" id="packaging" value="${f.packaging}"></label><label class="f"><span>${T('Wysyłka ({c})', { c: SYM() })}</span><input type="number" step="0.01" min="0" id="shipping" value="${f.shipping}"></label></div>
      <label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" id="include_failed" ${f.include_failed ? 'checked' : ''}><span>${T('Doliczaj nieudane próby')}<div class="mut">${T('Pokaże też nieudane wydruki — ich koszt wejdzie w koszt tej sprzedaży.')}</div></span></label>
      <label class="f"><span>${T('Notatka')}</span><input type="text" id="notes" value="${esc(f.notes || '')}"></label>
      <div class="mut" id="sum"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end">${ex ? `<button class="btn danger" id="del">${T('Usuń')}</button>` : ''}<button class="btn primary" id="save">${T('Zapisz sprzedaż')}</button></div>
    </div>
    <div class="card"><h2>${T('Co sprzedajesz')}</h2><div class="list" id="picked"></div>
      <input type="text" id="q" placeholder="${T('Szukaj wydruku…')}" style="margin:12px 0 6px"><div class="list" id="pool" style="max-height:420px;overflow:auto"></div></div></div>`;
  for (const k of ['price', 'date', 'buyer', 'channel', 'packaging', 'shipping', 'notes']) $('#' + k, v).addEventListener('input', (e) => { f[k] = e.target.value; draw(); });
  $('#include_failed', v).addEventListener('change', (e) => { f.include_failed = e.target.checked; draw(); });
  $('#q', v).addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); draw(); });
  $('#save', v).addEventListener('click', () => guard(async () => {
    if (f.price === '' || f.price == null) throw new Error(T('Podaj cenę'));
    const items = [...f.items].map(([print_id, qty]) => ({ print_id, qty, label: pmap.get(print_id)?.name || '' }));
    await api('POST', '/sales', { id: ex?.id, date: f.date, buyer: f.buyer, channel: f.channel, price: +f.price, packaging: +f.packaging || 0, shipping: +f.shipping || 0, include_failed: f.include_failed, notes: f.notes, items });
    toast(T('Zapisano sprzedaż')); location.hash = '#/sprzedaz';
  }));
  $('#del', v)?.addEventListener('click', () => confirmBox(T('Usunąć sprzedaż {id}? Wydruki zostaną.', { id: ex.id }), T('Usuń'), async () => { await api('DELETE', `/sales/${ex.id}`); toast(T('Usunięto')); location.hash = '#/sprzedaz'; }));
  draw();
}

// ---------- podsumowanie ----------
async function viewSummary(v) {
  if (!S) await loadState();
  const sel = prefs.get('sp', '');
  let s = await api('GET', '/summary' + (sel ? `?printer=${encodeURIComponent(sel)}` : ''));
  if (sel && !s.by_printer.some((b) => String(b.printer_id) === sel)) { prefs.set('sp', ''); s = await api('GET', '/summary'); }
  const pname = (b) => b.name || T('bez drukarki');
  const cur = s.printer ? s.by_printer.find((b) => b.printer_id === s.printer) : null;
  const t = s.totals;
  const max = Math.max(1, ...s.months.map((m) => m.ok_cost + m.failed_cost));
  const mlabel = (k) => `${mon(+k.slice(5) - 1)} ${k.slice(0, 4)}`;
  const range = s.months.length ? `${mlabel(s.months[0].month)} – ${mlabel(s.months.at(-1).month)}` : '';
  v.innerHTML = `<div class="head"><h1>${T('Podsumowanie')}</h1><span class="mut">${range}</span></div>
    <div class="stack">
      ${s.by_printer.length > 1 ? `<div class="chips">${[['', T('Wszystkie drukarki')], ...s.by_printer.filter((b) => b.printer_id).map((b) => [String(b.printer_id), pname(b)])].map(([k, l]) => `<button class="chip${k === (s.printer ? String(s.printer) : '') ? ' on' : ''}" data-sp="${esc(k)}">${esc(l)}</button>`).join('')}</div>` : ''}
      <div class="tiles">
        <div class="tile"><div class="mut">${T('Wydruki')}</div><div class="v">${t.prints}</div><div class="mut">${T('{n} udanych', { n: t.ok })} · ${t.prints ? Math.round(t.ok / t.prints * 100) : 0}%</div></div>
        <div class="tile"><div class="mut">${T('Czas druku')}</div><div class="v">${hours(t.hours)}</div><div class="mut">${T('{kg} kg filamentu', { kg: (t.grams / 1000).toLocaleString(LOCALE(), { maximumFractionDigits: 1, minimumFractionDigits: 1 }) })}</div></div>
        <div class="tile"><div class="mut">${T('Koszt druku')}${cur ? ' · ' + esc(pname(cur)) : ''}</div><div class="v">${money(t.cost)}</div><div class="mut">${T('prąd {e} · nieudane {f}', { e: money(t.electricity), f: money(t.failed_cost) })}</div></div>
        <div class="tile"><div class="mut">${T('Sprzedaż')}${cur ? ' ' + T('(wszystkie drukarki)') : ''}</div><div class="v">${money(t.revenue)}</div><div class="mut">${T('zysk {p} · {n} zamówień', { p: money(t.profit), n: t.orders })}</div></div>
      </div>
      <div class="card" style="position:relative">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;flex-wrap:wrap"><span class="mut" style="margin-right:auto">${T('Koszt druku miesięcznie')}</span>
          <span class="lg"><i style="background:#378ADD"></i>${T('udane')}</span><span class="lg"><i style="background:#E24B4A"></i>${T('nieudane')}</span><button class="link" id="tbl" style="font-size:12px">${T('tabela')}</button></div>
        <div class="bars" id="bars">${s.months.map((m, i) => `<div class="col" data-i="${i}">
          ${m.failed_cost > 0 ? `<div style="height:${m.failed_cost / max * 100}%;min-height:3px;background:#E24B4A;border-radius:4px 4px 0 0"></div>` : ''}
          ${m.ok_cost > 0 ? `<div style="height:${m.ok_cost / max * 100}%;background:#378ADD;border-radius:${m.failed_cost > 0 ? '0' : '4px 4px 0 0'}"></div>` : ''}
          ${!m.prints ? '<div class="z">—</div>' : ''}</div>`).join('')}</div>
        <div class="blabels">${s.months.map((m) => `<span>${mon(+m.month.slice(5) - 1)}</span>`).join('')}</div>
        <div class="tip" id="tip" hidden></div>
        <div id="mt" hidden style="margin-top:12px"><table><tr><th>${T('Miesiąc')}</th><th class="n">${T('Wydruki')}</th><th class="n">Filament</th><th class="n">${T('Udane')}</th><th class="n">${T('Nieudane')}</th></tr>
          ${s.months.map((m) => `<tr><td>${mlabel(m.month)}</td><td class="n">${m.prints}</td><td class="n">${grams(m.grams)}</td><td class="n">${money(m.ok_cost)}</td><td class="n">${money(m.failed_cost)}</td></tr>`).join('')}</table></div>
      </div>
      ${s.by_printer.length > 1 ? `<div class="card"><h2>${T('Drukarki')}</h2><div style="overflow-x:auto"><table><tr><th>${T('Drukarka')}</th><th class="n">${T('Wydruki')}</th><th class="n">${T('Udane')}</th><th class="n">${T('Czas')}</th><th class="n">Filament</th><th class="n">${T('Prąd')}</th><th class="n">${T('Koszt razem')}</th></tr>
        ${s.by_printer.map((b) => `<tr${b.printer_id === s.printer ? ' style="background:var(--card2)"' : ''}><td>${esc(pname(b))}</td><td class="n">${b.prints}</td><td class="n">${b.prints ? Math.round(b.ok / b.prints * 100) : 0}%</td><td class="n">${hours(b.hours)}</td><td class="n">${grams(b.grams)}</td><td class="n">${money(b.electricity)}</td><td class="n">${money(b.cost)}</td></tr>`).join('')}</table></div></div>` : ''}
      <div class="grid2">
        <div class="card"><h2>${T('Kończą się — do kupienia')}</h2><div class="list">${s.low.map((x) => `<a class="li" href="#/szpula/${x.id}">${swatch(x, 30)}<div class="grow">${esc(spoolName(x))} <span class="mut">${esc(x.brand)} · ${x.id}</span></div><div class="r" style="color:#f3a2a1">${grams(x.remaining_g)}</div></a>`).join('') || `<p class="mut">${T('Wszystkiego jest dość')}</p>`}</div></div>
        <div class="card"><h2>${T('Ostatnie sprzedaże')}</h2><div class="list">${s.recent_sales.map((x) => `<a class="li" href="#/sprzedaz"><div class="grow"><div class="t">${esc(x.label)}</div><div class="mut">${dshort(x.date)}${x.buyer ? ' · ' + esc(x.buyer) : ''}</div></div><div class="r">${money(x.price)}<div class="mut">${T('zysk {x}', { x: money(x.profit) })}</div></div></a>`).join('') || `<p class="mut">${T('Brak')}</p>`}</div></div>
      </div>
    </div>`;
  const tip = $('#tip', v);
  $$('.col', v).forEach((c) => {
    const m = s.months[+c.dataset.i];
    c.addEventListener('mouseenter', () => {
      tip.hidden = false;
      tip.innerHTML = `<b>${mlabel(m.month)}</b><div>${m.prints ? `${T('{n} wydruków', { n: m.prints })} · ${grams(m.grams)}` : T('brak wydruków')}</div>${m.prints ? `<div>${T('udane {a} · nieudane {b}', { a: money(m.ok_cost), b: money(m.failed_cost) })}</div>` : ''}`;
      const r = c.getBoundingClientRect(); const p = c.closest('.card').getBoundingClientRect();
      tip.style.left = Math.max(4, Math.min(r.left - p.left + r.width / 2 - tip.offsetWidth / 2, p.width - tip.offsetWidth - 4)) + 'px';
      tip.style.top = '40px';
    });
    c.addEventListener('mouseleave', () => { tip.hidden = true; });
  });
  $('#tbl', v).addEventListener('click', () => { $('#mt', v).hidden = !$('#mt', v).hidden; });
  $$('[data-sp]', v).forEach((b) => b.addEventListener('click', () => { prefs.set('sp', b.dataset.sp); viewSummary(v); }));
}

// ---------- ustawienia ----------
async function viewSettings(v) {
  await loadState();
  const users = await api('GET', '/users');
  const st = S.settings;
  const nowRate = st.energy_rates.filter((r) => r.from_date <= today()).pop() || st.energy_rates[0];
  v.innerHTML = `<div class="head"><h1>${T('Ustawienia')}</h1></div><div class="grid2">
    <div class="card stack" style="grid-column:1/-1"><div class="head" style="margin:0"><h2 style="margin:0">${T('Drukarki')}</h2><button class="btn small primary right" id="addPr">+ ${T('Dodaj drukarkę')}</button></div>
      <div class="list">${S.printers.map((p) => `<div class="li"${p.retired ? ' style="opacity:.55"' : ''}><div class="grow"><div>${esc(p.name)} ${p.is_default ? `<span class="pill info">${T('domyślna')}</span>` : ''}${p.retired ? `<span class="pill">${T('wycofana')}</span>` : ''}</div>
        <div class="mut">${esc(printerLine(p))} · ${nPrints(p.prints)}${p.hours ? ` · ${hours(p.hours)}` : ''}</div></div>
        ${!p.is_default && !p.retired ? `<button class="btn small" data-defpr="${p.id}">${T('Ustaw domyślną')}</button>` : ''}<button class="btn small" data-edpr="${p.id}">${T('Edytuj')}</button></div>`).join('') || `<p class="mut">${T('Nie ma jeszcze drukarek. Dodaj tę, na której drukujesz — koszt prądu liczę z jej poboru mocy.')}</p>`}</div></div>
    <div class="card stack"><h2>${T('Język i waluta')}</h2>
      <div class="row2"><label class="f"><span>${T('Język (Twoje konto)')}</span><select id="lang"><option value="pl" ${LANG === 'pl' ? 'selected' : ''}>Polski</option><option value="en" ${LANG === 'en' ? 'selected' : ''}>English</option></select></label>
        <label class="f"><span>${T('Waluta (wszyscy)')}</span><select id="currency">${Object.entries(CURRENCIES).map(([k, sy]) => `<option value="${k}" ${k === st.currency ? 'selected' : ''}>${k} (${sy})</option>`).join('')}</select></label></div>
      <p class="mut" style="margin:0">${T('Zmiana waluty nie przelicza wpisanych cen — zmienia tylko oznaczenie.')}</p></div>
    <div class="card stack"><div class="head" style="margin:0"><h2 style="margin:0">${T('Cena prądu')}</h2><button class="btn small primary right" id="addRate">+ ${T('Nowa cena')}</button></div>
      <div class="list">${[...st.energy_rates].reverse().map((r) => `<div class="li"><div class="grow"><div>${rateLabel(r.rate)} ${r === nowRate ? `<span class="pill info">${T('teraz')}</span>` : ''}</div>
        <div class="mut">${r.from_date === RATE_START ? T('od początku') : T('od {d}', { d: dshort(r.from_date) })}</div></div><button class="btn small" data-rate="${r.from_date}">${T('Popraw')}</button></div>`).join('')}</div>
      <p class="mut" style="margin:0">${T('Każdy wydruk liczy się po cenie z dnia druku. Nowa cena nie zmienia starszych wydruków.')}</p></div>
    <div class="card stack"><h2>${T('Podpowiedzi')}</h2>
      <div class="row2"><label class="f"><span>${T('„Kończy się” poniżej (%)')}</span><input type="number" step="1" id="low_pct" value="${st.low_pct}"></label>
        <label class="f"><span>${T('Wymień silica gel od (%)')}</span><input type="number" step="1" id="silica_pct" value="${st.silica_pct}"></label></div>
      <div style="display:flex;justify-content:flex-end"><button class="btn primary" id="saveSt">${T('Zapisz')}</button></div></div>
    <div class="card stack"><div class="head" style="margin:0"><h2 style="margin:0">${T('Miejsca przechowywania')}</h2><button class="btn small primary right" id="addLoc">+ ${T('miejsce')}</button></div>
      <div class="list">${S.locations.map((l) => `<div class="li"><div class="grow"><div>${esc(l.name)}</div><div class="mut">${LOC_KIND()[l.kind] || ''} · ${nSpools(S.spools.filter((s) => s.location_id === l.id && !s.empty).length)}</div></div><button class="btn small" data-loc="${l.id}">${T('Edytuj')}</button></div>`).join('') || `<p class="mut">${T('Nie ma żadnego miejsca')}</p>`}</div></div>
    <div class="card stack"><div class="head" style="margin:0"><h2 style="margin:0">${T('Puste szpule')}</h2><button class="btn small primary right" id="addType">+ ${T('pusta szpula')}</button></div>
      <div class="list">${S.spool_types.map((t) => `<div class="li"><div class="grow"><div>${esc(t.brand)}</div><div class="mut">${esc([t.kind ? SPOOL_KIND()[t.kind] : T('rodzaj nie podany'), t.note].filter(Boolean).join(' · '))}</div></div><div class="r">${grams(t.tare_g)}</div><button class="btn small" data-type="${t.id}">${T('Edytuj')}</button></div>`).join('') || `<p class="mut">${T('Dodasz je tutaj albo przy ważeniu szpuli.')}</p>`}</div></div>
    <div class="card stack"><h2>${T('Konta')}</h2><div class="list">${users.map((u) => `<div class="li"><div class="grow">${esc(u.name)}${u.id === ME.id ? ` <span class="pill info">${T('to Ty')}</span>` : ''}${u.admin ? ` <span class="pill">${T('administrator')}</span>` : ''}<div class="mut">${T('od {d}', { d: dshort(u.created) })}</div></div>
        ${ME.admin ? `<button class="btn small" data-edu="${u.id}">${T('Zarządzaj')}</button>` : ''}</div>`).join('')}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${ME.admin ? `<button class="btn" id="addU">+ ${T('Dodaj konto')}</button>` : ''}<button class="btn" id="pw">${T('Zmień hasło')}</button><button class="btn" id="out">${T('Wyloguj')}</button></div>
      ${ME.admin ? '' : `<p class="mut" style="margin:0">${T('Konta dodaje i usuwa administrator.')}</p>`}</div>
    <div class="card stack"><h2>${T('Kopia danych')}</h2><p class="mut" style="margin:0">${T('Pobiera wszystkie dane (szpule, wydruki, sprzedaż) w jednym pliku JSON.')}</p><div><a class="btn" href="/api/export">${T('Pobierz kopię')}</a></div></div>
  </div>`;
  $('#lang', v).addEventListener('change', (e) => guard(async () => { await api('PUT', '/me/lang', { lang: e.target.value }); ME.lang = e.target.value; setLang(e.target.value); viewSettings(v); }));
  $('#currency', v).addEventListener('change', (e) => guard(async () => { await api('PUT', '/settings', { currency: e.target.value }); toast(T('Zapisano')); viewSettings(v); }));
  $('#saveSt', v).addEventListener('click', () => guard(async () => {
    const b = {}; for (const k of ['low_pct', 'silica_pct']) b[k] = +$('#' + k, v).value;
    await api('PUT', '/settings', b); toast(T('Zapisano'));
  }));
  $('#addLoc', v).addEventListener('click', () => locModal(null, () => viewSettings(v)));
  $$('[data-loc]', v).forEach((b) => b.addEventListener('click', () => locModal(S.locations.find((l) => l.id === +b.dataset.loc), () => viewSettings(v))));
  $('#addType', v).addEventListener('click', () => typeModal(null, () => viewSettings(v)));
  $$('[data-type]', v).forEach((b) => b.addEventListener('click', () => typeModal(S.spool_types.find((t) => t.id === +b.dataset.type), () => viewSettings(v))));
  $('#addRate', v).addEventListener('click', () => rateModal(null, () => viewSettings(v)));
  $$('[data-rate]', v).forEach((b) => b.addEventListener('click', () => rateModal(st.energy_rates.find((r) => r.from_date === b.dataset.rate), () => viewSettings(v))));
  $('#addPr', v).addEventListener('click', () => printerModal(null, () => viewSettings(v)));
  $$('[data-edpr]', v).forEach((b) => b.addEventListener('click', () => printerModal(printerById(b.dataset.edpr), () => viewSettings(v))));
  $$('[data-defpr]', v).forEach((b) => b.addEventListener('click', () => guard(async () => { await api('POST', `/printers/${b.dataset.defpr}/default`); toast(T('Zapisano')); viewSettings(v); })));
  $('#out', v).addEventListener('click', () => guard(async () => { await api('POST', '/logout'); S = null; ME = null; showLogin(false); }));
  $('#addU', v)?.addEventListener('click', () => modal(`<h2>${T('Nowe konto')}</h2><div class="stack"><label class="f"><span>${T('Nazwa')}</span><input type="text" id="un" autocomplete="off"></label>
    <label class="f"><span>${T('Hasło')} ${T('(min. 6 znaków)')}</span><input type="password" id="up" autocomplete="new-password"></label>
    <label class="f"><span>${T('Język')}</span><select id="ul"><option value="pl" ${LANG === 'pl' ? 'selected' : ''}>Polski</option><option value="en" ${LANG === 'en' ? 'selected' : ''}>English</option></select></label>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="ua"> ${T('Administrator (może dodawać i usuwać konta)')}</label>
    <p class="mut" style="margin:0">${T('Wszystkie konta widzą i zmieniają te same dane: szpule, wydruki, sprzedaż.')}</p></div>
    <div class="acts"><button class="btn" data-close>${T('Anuluj')}</button><button class="btn primary" id="ok">${T('Dodaj')}</button></div>`, (m, close) => {
    $('#ok', m).addEventListener('click', () => guard(async () => { await api('POST', '/users', { name: $('#un', m).value, pass: $('#up', m).value, lang: $('#ul', m).value, admin: $('#ua', m).checked }); close(); toast(T('Dodano konto')); viewSettings(v); }));
  }));
  $$('[data-edu]', v).forEach((b) => b.addEventListener('click', () => {
    const u = users.find((x) => x.id === +b.dataset.edu);
    const self = u.id === ME.id;
    modal(`<h2>${esc(u.name)}</h2><div class="stack">
      <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="ua" ${u.admin ? 'checked' : ''} ${self ? 'disabled' : ''}> ${T('Administrator (może dodawać i usuwać konta)')}</label>
      ${self ? '' : `<label class="f"><span>${T('Nowe hasło dla tej osoby')} ${T('(min. 6 znaków)')}</span><input type="password" id="up" autocomplete="new-password" placeholder="${T('zostaw puste, żeby nie zmieniać')}"></label>`}</div>
      <div class="acts">${self ? '' : `<button class="btn danger" id="del" style="margin-right:auto">${T('Usuń konto')}</button>`}<button class="btn" data-close>${T('Anuluj')}</button><button class="btn primary" id="ok">${T('Zapisz')}</button></div>`, (m, close) => {
      $('#ok', m).addEventListener('click', () => guard(async () => {
        const body = {};
        if (!self) body.admin = $('#ua', m).checked;
        const pass = $('#up', m)?.value;
        if (pass) body.pass = pass;
        if (Object.keys(body).length) await api('PUT', `/users/${u.id}`, body);
        close(); toast(T('Zapisano')); viewSettings(v);
      }));
      $('#del', m)?.addEventListener('click', () => { close(); confirmBox(T('Usunąć konto {name}? Dane (szpule, wydruki) zostaną.', { name: u.name }), T('Usuń'), async () => { await api('DELETE', `/users/${u.id}`); toast(T('Usunięto')); viewSettings(v); }); });
    });
  }));
  $('#pw', v).addEventListener('click', () => modal(`<h2>${T('Zmień hasło')}</h2><div class="stack"><label class="f"><span>${T('Obecne hasło')}</span><input type="password" id="po" autocomplete="current-password"></label>
    <label class="f"><span>${T('Nowe hasło')}</span><input type="password" id="pn" autocomplete="new-password"></label></div>
    <div class="acts"><button class="btn" data-close>${T('Anuluj')}</button><button class="btn primary" id="ok">${T('Zmień')}</button></div>`, (m, close) => {
    $('#ok', m).addEventListener('click', () => guard(async () => { await api('POST', '/password', { old: $('#po', m).value, pass: $('#pn', m).value }); close(); toast(T('Hasło zmienione')); }));
  }));
}

// ---------- cena prądu: nowa albo poprawka ----------
function rateModal(r, onSaved) {
  const period = r && (r.from_date === RATE_START ? T('od początku') : T('od {d}', { d: dshort(r.from_date) }));
  modal(`<h2>${r ? `${T('Popraw cenę prądu')} <span class="mut">${period}</span>` : T('Nowa cena prądu')}</h2><div class="stack">
    <label class="f"><span>${T('Prąd ({c} za kWh)', { c: SYM() })}</span><input type="number" min="0" step="any" id="rv" value="${r ? r.rate : ''}"></label>
    ${r ? '' : `<label class="f"><span>${T('Obowiązuje od')}</span><input type="date" id="rd" value="${today()}"></label>`}
    <p class="mut" style="margin:0">${r ? T('Poprawka przeliczy wydruki z tego okresu. Jeśli cena się po prostu zmieniła, dodaj nową cenę.') : T('Wydruki sprzed tej daty zostają przy starej cenie.')}</p></div>
    <div class="acts">${r && r.from_date !== RATE_START ? `<button class="btn danger" id="rdel" style="margin-right:auto">${T('Usuń')}</button>` : ''}<button class="btn" data-close>${T('Anuluj')}</button><button class="btn primary" id="ok">${r ? T('Zapisz') : T('Dodaj')}</button></div>`, (m, close) => {
    $('#ok', m).addEventListener('click', () => guard(async () => {
      const from = r ? r.from_date : $('#rd', m).value;
      if (!r && S.settings.energy_rates.some((x) => x.from_date === from)) throw new Error(T('Od tego dnia jest już cena. Użyj przycisku „Popraw”.'));
      await api('POST', '/rates', { from_date: from, rate: $('#rv', m).value });
      close(); toast(T('Zapisano')); await onSaved();
    }));
    $('#rdel', m)?.addEventListener('click', () => guard(async () => { await api('DELETE', `/rates/${r.from_date}`); close(); toast(T('Usunięto')); await onSaved(); }));
  });
}

// ---------- drukarka: dodawanie i edycja ----------
function printerModal(p, onSaved) {
  const edit = !!p?.id;
  const d = { name: '', model: '', watts: 150, ams: 'none', notes: '', ...(p || {}) };
  modal(`<h2>${edit ? T('Edycja drukarki') : T('Nowa drukarka')}</h2><div class="stack">
    <label class="f"><span>${T('Nazwa (jak ją nazywasz)')}</span><input type="text" id="pn" value="${esc(d.name)}" placeholder="${T('np. A1 w garażu')}"></label>
    <label class="f"><span>Model</span><input type="text" id="pm" list="pmodels" value="${esc(d.model)}" placeholder="${T('np. Bambu Lab A1')}"><datalist id="pmodels">${PRINTER_MODELS.map((m) => `<option value="${esc(m)}">`).join('')}</datalist></label>
    <div class="row2"><label class="f"><span>${T('Średni pobór w czasie druku (W)')}</span><input type="number" min="1" step="1" id="pw" value="${d.watts}"></label>
      <label class="f"><span>${T('Podajnik filamentu')}</span><select id="pa">${Object.entries(AMS()).map(([k, l]) => `<option value="${k}" ${k === d.ams ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <p class="mut" style="margin:0">${T('Pobór najlepiej zmierzyć gniazdkiem z licznikiem (średnia z całego wydruku). Zwykle 80–150 W przy PLA, więcej przy gorącym stole (ABS, PC).')}</p>
    <label class="f"><span>${T('Notatka')}</span><input type="text" id="pnotes" value="${esc(d.notes || '')}" placeholder="${T('np. dysza 0.6')}"></label>
    ${edit ? `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pr" ${d.retired ? 'checked' : ''}> ${T('Wycofana (nie pokazuj przy nowych wydrukach)')}</label>` : ''}
  </div><div class="acts">${edit && !d.prints ? `<button class="btn danger" id="pdel" style="margin-right:auto">${T('Usuń')}</button>` : ''}<button class="btn" data-close>${T('Anuluj')}</button><button class="btn primary" id="ok">${edit ? T('Zapisz') : T('Dodaj')}</button></div>`, (m, close) => {
    $('#pm', m).addEventListener('change', () => { if (!$('#pn', m).value.trim()) $('#pn', m).value = $('#pm', m).value.replace(/^Bambu Lab /, ''); });
    $('#ok', m).addEventListener('click', () => guard(async () => {
      const body = { name: $('#pn', m).value, model: $('#pm', m).value, watts: +$('#pw', m).value, ams: $('#pa', m).value, notes: $('#pnotes', m).value, retired: edit ? $('#pr', m).checked : false };
      let id = p?.id;
      if (edit) await api('PUT', `/printers/${id}`, body); else id = (await api('POST', '/printers', body)).id;
      close(); toast(edit ? T('Zapisano drukarkę') : T('Dodano drukarkę')); await onSaved?.(id);
    }));
    $('#pdel', m)?.addEventListener('click', () => guard(async () => { await api('DELETE', `/printers/${p.id}`); close(); toast(T('Usunięto drukarkę')); await onSaved?.(null); }));
  });
}

// ---------- router ----------
const ROUTES = [
  [/^#?\/?$/, 'start', viewStart],
  [/^#\/nowy$/, 'nowy', viewNew],
  [/^#\/wydruki$/, 'wydruki', viewPrints],
  [/^#\/wydruk\/(P\d+)$/, 'wydruki', viewPrint],
  [/^#\/projekty$/, 'wydruki', viewProjects],
  [/^#\/projekt\/(\d+)$/, 'wydruki', viewProject],
  [/^#\/szpule$/, 'szpule', viewSpools],
  [/^#\/szpula\/nowa$/, 'szpule', (v) => viewSpoolForm(v, null)],
  [/^#\/szpula\/(F\d+)\/edytuj$/, 'szpule', viewSpoolForm],
  [/^#\/szpula\/(F\d+)$/, 'szpule', viewSpool],
  [/^#\/sprzedaz$/, 'sprzedaz', viewSales],
  [/^#\/sprzedaz\/nowa(?:\/(P\d+))?$/, 'sprzedaz', (v, p) => viewSaleForm(v, p, null)],
  [/^#\/sprzedaz\/edytuj\/(S\d+)$/, 'sprzedaz', (v, id) => viewSaleForm(v, null, id)],
  [/^#\/podsumowanie$/, 'podsumowanie', viewSummary],
  [/^#\/ustawienia$/, 'ustawienia', viewSettings],
];
let renderN = 0;
async function render() {
  const n = ++renderN;
  const hash = location.hash || '#/';
  const route = ROUTES.find(([re]) => re.test(hash)) || ROUTES[0];
  const args = (hash.match(route[0]) || []).slice(1);
  $$('#nav a').forEach((a) => a.classList.toggle('on', a.dataset.r === route[1]));
  const v = $('#view');
  const same = v.dataset.route === hash;
  const scroll = same ? window.scrollY : 0;
  try {
    await route[2](v, ...args);
    if (n !== renderN) return;
    v.dataset.route = hash;
    window.scrollTo(0, scroll);
  } catch (e) {
    if (n === renderN && !e.auth) { v.innerHTML = `<div class="card"><p>${T('Coś poszło nie tak:')} ${esc(e.message)}</p><a class="btn" href="#/">${T('Na start')}</a></div>`; }
  }
}
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }

// Wersja .exe działa, dopóki otwarte jest jakieś okno aplikacji. Blokada: jedno połączenie na przeglądarkę, bo ich liczba jest ograniczona.
function keepAlive() {
  const hold = () => { const es = new EventSource('/api/alive'); return new Promise(() => { window.addEventListener('pagehide', () => es.close()); }); };
  if (navigator.locks) navigator.locks.request('extruget-alive', hold).catch(hold); else hold();
}
async function start() {
  setLang(LANG, false);
  const me = await api('GET', '/me').catch(() => ({}));
  if (me.desktop) keepAlive();
  if (!me.user) return showLogin(!!me.needs_setup);
  ME = me.user;
  if (ME.lang) setLang(ME.lang); // język zapisany na koncie wygrywa z przeglądarką
  $('#nav').hidden = false;
  render();
}
window.addEventListener('hashchange', render);
start();
// instalacja jako aplikacja (działa tylko przez https)
if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('/sw.js').catch(() => {});
