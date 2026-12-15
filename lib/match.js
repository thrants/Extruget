// Dopasowanie filamentu z pliku do szpuli na półce.
// Bierze pod uwagę: materiał, zapamiętany wybór, kolor (odległość w OKLab), producenta, ile zostało i kiedy ostatnio używana.
'use strict';
const { family } = require('./db');

function hexToRgb(hex) {
  const h = String(hex || '').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}
function oklab(rgb) {
  const lin = rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * lin[0] + 0.5363325363 * lin[1] + 0.0514459929 * lin[2]);
  const m = Math.cbrt(0.2119034982 * lin[0] + 0.6806995451 * lin[1] + 0.1073969566 * lin[2]);
  const s = Math.cbrt(0.0883024619 * lin[0] + 0.2817188376 * lin[1] + 0.6299787005 * lin[2]);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
// różnica kolorów ×100: < 8 prawie ten sam, < 20 podobny, więcej = inny
function colorDistance(a, b) {
  if (a === 'grad' || b === 'grad') return a === b ? 0 : 30;
  const x = hexToRgb(a); const y = hexToRgb(b);
  if (!x || !y) return 50;
  const p = oklab(x); const q = oklab(y);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * 100;
}
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

function rankSpools(fil, spools, memory) {
  const fam = family(fil.f_type);
  const memId = memory[`${String(fil.f_profile || '').toLowerCase()}|${String(fil.f_color || '').toUpperCase()}`];
  const newest = Math.max(0, ...spools.map((s) => Date.parse(s.last_used || 0) || 0));
  return spools.filter((s) => !s.empty && (s.remaining_g > 0 || s.id === memId)).map((s) => {
    const dist = colorDistance(fil.f_color, s.color_hex);
    const sameFam = s.family === fam;
    let score = 0;
    if (sameFam) score += 40;
    if (s.material.toUpperCase().replace(/\s/g, '') === String(fil.f_type).toUpperCase().replace(/\s/g, '')) score += 5;
    if (s.id === memId) score += 60;
    score += Math.max(0, 30 - dist);
    if (fil.f_vendor && norm(s.brand) && (norm(fil.f_vendor).includes(norm(s.brand)) || norm(s.brand).includes(norm(fil.f_vendor)))) score += 10;
    if (s.remaining_g >= fil.grams) score += 10;
    if (s.last_used && newest) score += 8 * Math.max(0, 1 - (newest - Date.parse(s.last_used)) / (60 * 86400000));
    return { spool_id: s.id, score: Math.round(score * 10) / 10, dist: Math.round(dist * 10) / 10, same_family: sameFam, remembered: s.id === memId, enough: s.remaining_g >= fil.grams };
  }).sort((a, b) => b.score - a.score);
}

// Stan dopasowania dla jednego filamentu z pliku: sure | choose | similar | short | other_material | none
function matchFilament(fil, spools, memory) {
  const ranked = rankSpools(fil, spools, memory);
  const best = ranked[0];
  let state = 'none';
  if (best) {
    const second = ranked[1];
    const clearLead = !second || best.score - second.score >= 8;
    if (!best.same_family) state = 'other_material';
    else if (!best.enough) state = 'short';
    else if (best.remembered || (best.dist < 8 && clearLead)) state = 'sure';
    else if (best.dist >= 20) state = 'similar';
    else state = 'choose';
  }
  return { state, spool_id: best ? best.spool_id : null, candidates: ranked.slice(0, 6) };
}

module.exports = { matchFilament, colorDistance };
