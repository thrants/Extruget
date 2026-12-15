// Odczyt pliku .gcode.3mf z Bambu Studio: filamenty, gramy, czas i miniatura każdej tacki.
// Plik to zwykły ZIP; czytamy tylko małe pliki z Metadata/, wielkiego gcode nie rozpakowujemy.
'use strict';
const zlib = require('node:zlib');

function readZip(buf) {
  // koniec katalogu centralnego (EOCD) szukamy od końca pliku
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('To nie jest plik .3mf (brak struktury ZIP)');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const entries = new Map();
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('Uszkodzony plik ZIP');
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28);
    const elen = buf.readUInt16LE(p + 30);
    const clen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nlen);
    entries.set(name, { method, csize, local });
    p += 46 + nlen + elen + clen;
  }
  return {
    names: [...entries.keys()],
    has: (name) => entries.has(name),
    read(name) {
      const e = entries.get(name);
      if (!e) return null;
      const lp = e.local;
      const start = lp + 30 + buf.readUInt16LE(lp + 26) + buf.readUInt16LE(lp + 28);
      const data = buf.subarray(start, start + e.csize);
      if (e.method === 0) return Buffer.from(data);
      if (e.method === 8) return zlib.inflateRawSync(data);
      throw new Error(`Nieobsługiwana kompresja (${e.method}) w ${name}`);
    },
  };
}

// Kody modeli Bambu Lab z slice_info.config — gdy w pliku nie ma pełnej nazwy drukarki.
const MODEL_IDS = {
  N1: 'Bambu Lab A1 mini', N2S: 'Bambu Lab A1', C11: 'Bambu Lab P1P', C12: 'Bambu Lab P1S', C13: 'Bambu Lab X1E',
  'BL-P001': 'Bambu Lab X1 Carbon', 'BL-P002': 'Bambu Lab X1', O1D: 'Bambu Lab H2D', N7: 'Bambu Lab P2S',
};

const attrs = (s) => Object.fromEntries([...s.matchAll(/([\w-]+)\s*=\s*"([^"]*)"/g)].map((m) => [m[1], m[2]]));

function parse3mf(buf, fileName = '') {
  const zip = readZip(buf);
  const info = zip.read('Metadata/slice_info.config');
  if (!info) throw new Error('W pliku nie ma danych z cięcia. Wyeksportuj go w Bambu Studio jako „Export plate sliced file” (.gcode.3mf).');
  const xml = info.toString('utf8');

  let settings = {};
  const ps = zip.read('Metadata/project_settings.config');
  if (ps) { try { settings = JSON.parse(ps.toString('utf8')); } catch { settings = {}; } }
  const arr = (k, i) => (Array.isArray(settings[k]) ? settings[k][i] : undefined);

  // nazwy tacek z model_settings.config
  const plateNames = {};
  const ms = zip.read('Metadata/model_settings.config');
  if (ms) {
    for (const block of ms.toString('utf8').split('<plate>').slice(1)) {
      const id = /key="plater_id" value="(\d+)"/.exec(block)?.[1];
      const nm = /key="plater_name" value="([^"]*)"/.exec(block)?.[1];
      if (id && nm) plateNames[id] = nm;
    }
  }

  // model drukarki, dla której pocięto plik (podpowiedź przy wyborze drukarki)
  const modelId = /<metadata key="printer_model_id" value="([^"]*)"/.exec(xml)?.[1] || '';
  const printer = {
    model: String(settings.printer_model || MODEL_IDS[modelId] || '').trim(),
    model_id: modelId,
    preset: String(settings.printer_settings_id || '').trim(),
    nozzle: Array.isArray(settings.nozzle_diameter) ? settings.nozzle_diameter[0] : settings.nozzle_diameter || '',
  };

  const plates = [];
  for (const block of xml.split('<plate>').slice(1)) {
    const meta = {};
    for (const m of block.matchAll(/<metadata key="([^"]+)" value="([^"]*)"/g)) meta[m[1]] = m[2];
    const index = parseInt(meta.index, 10) || plates.length + 1;
    const filaments = [];
    for (const m of block.matchAll(/<filament\s([^>]*)\/?>/g)) {
      const a = attrs(m[1]);
      const i = parseInt(a.id, 10) - 1;
      const grams = parseFloat(a.used_g) || 0;
      if (grams <= 0) continue;
      filaments.push({
        slot: i + 1, f_type: a.type || arr('filament_type', i) || '', f_color: (a.color || arr('filament_colour', i) || '').toUpperCase().slice(0, 7),
        f_profile: arr('filament_settings_id', i) || '', f_vendor: arr('filament_vendor', i) || '', tray: a.tray_info_idx || '',
        grams, meters: parseFloat(a.used_m) || 0, support: a.used_for_support === 'true',
      });
    }
    const objects = [...block.matchAll(/<object\s([^>]*)\/?>/g)].map((m) => attrs(m[1])).filter((o) => o.skipped !== 'true').map((o) => o.name);
    const thumbName = [`Metadata/plate_${index}.png`, `Metadata/plate_${index}_small.png`].find((n) => zip.has(n));
    plates.push({
      plate: index, name: plateNames[index] || '', hours: Math.round(((parseFloat(meta.prediction) || 0) / 3600) * 100) / 100,
      weight: parseFloat(meta.weight) || filaments.reduce((a, f) => a + f.grams, 0), support: meta.support_used === 'true',
      layer: parseFloat(arr('layer_height', 0) ?? settings.layer_height) || null,
      objects, filaments, thumb: thumbName ? zip.read(thumbName) : null,
    });
  }
  if (!plates.length) throw new Error('Plik nie zawiera pociętych tacek');

  let title = '';
  const model = zip.read('3D/3dmodel.model');
  if (model) title = /<metadata name="Title">([^<]*)<\/metadata>/.exec(model.toString('utf8').slice(0, 20000))?.[1] || '';
  const base = fileName.replace(/\.gcode\.3mf$/i, '').replace(/\.3mf$/i, '').replace(/[_]+/g, ' ').trim();
  return { name: decodeXml(title) || base || 'Wydruk', file_name: fileName, plates, printer };
}

function decodeXml(s) {
  return String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').trim();
}

module.exports = { parse3mf, readZip, MODEL_IDS };
