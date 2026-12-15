// Rodzaje filamentów: jedna lista dla serwera (require) i przeglądarki (window.MAT).
// Rodzina = grupa materiałów, które można ze sobą zamieniać przy dopasowaniu szpuli do pliku.
// Kształt rodziny widać na każdej szpuli, więc materiał rozpoznasz bez czytania.
(function (root) {
  'use strict';

  // rh: do ilu % wilgotności można trzymać; days: po ilu dniach na wierzchu podpowiadać suszenie;
  // dry: suszenie (temperatura, czas); tip: najważniejsza uwaga przy druku.
  const FAMILIES = {
    PLA: { label: 'PLA', shape: 'circle', shapeName: 'koło', rh: 40, days: 30, dry: '50 °C, 6 h', tip: '', en: { label: 'PLA', shapeName: 'circle', tip: '' } },
    PETG: { label: 'PETG', shape: 'squircle', shapeName: 'zaokrąglony kwadrat', rh: 25, days: 7, dry: '65 °C, 6 h', tip: 'Wilgotny PETG nitkuje — susz przed drukiem.', en: { label: 'PETG', shapeName: 'rounded square', tip: 'Damp PETG strings — dry it before printing.' } },
    PET: { label: 'PET', shape: 'capsule', shapeName: 'pastylka', rh: 25, days: 7, dry: '65 °C, 6 h', tip: 'Chłonie wilgoć jak PETG — susz przed drukiem.', en: { label: 'PET', shapeName: 'pill', tip: 'Absorbs moisture like PETG — dry it before printing.' } },
    TPU: { label: 'TPU (elastyczny)', shape: 'hexagon', shapeName: 'sześciokąt', rh: 20, days: 3, dry: '55 °C, 8 h', tip: 'Elastyczny: drukuj wolno. Większość AMS-ów go nie podaje — użyj zewnętrznej szpuli.', en: { label: 'TPU (flexible)', shapeName: 'hexagon', tip: "Flexible: print slowly. Most AMS units can't feed it — use an external spool." } },
    ABS: { label: 'ABS', shape: 'triangle', shapeName: 'trójkąt', rh: 30, days: 14, dry: '80 °C, 4 h', tip: 'Wydziela opary — drukuj w zamkniętej obudowie i wietrz pomieszczenie. Na otwartej drukarce lubi się odklejać.', en: { label: 'ABS', shapeName: 'triangle', tip: 'Gives off fumes — print in an enclosure and ventilate the room. Tends to warp on open-frame printers.' } },
    ASA: { label: 'ASA', shape: 'triangleDown', shapeName: 'odwrócony trójkąt', rh: 30, days: 14, dry: '80 °C, 4 h', tip: 'Odporny na słońce, ale wydziela opary jak ABS — obudowa i wentylacja.', en: { label: 'ASA', shapeName: 'upside-down triangle', tip: 'UV resistant, but gives off fumes like ABS — enclosure and ventilation.' } },
    PA: { label: 'PA (nylon)', shape: 'diamond', shapeName: 'romb', rh: 15, days: 1, dry: '80 °C, 12 h', tip: 'Bardzo chłonie wilgoć — susz przed każdym drukiem i trzymaj w szczelnym pojemniku.', en: { label: 'PA (nylon)', shapeName: 'diamond', tip: 'Very moisture-sensitive — dry before every print and store sealed.' } },
    PC: { label: 'PC', shape: 'pentagon', shapeName: 'pięciokąt', rh: 20, days: 3, dry: '80 °C, 8 h', tip: 'Wysoka temperatura dyszy i stołu, najlepiej w obudowie. Susz przed drukiem.', en: { label: 'PC', shapeName: 'pentagon', tip: 'High nozzle and bed temperature, best in an enclosure. Dry before printing.' } },
    PVA: { label: 'PVA (podpory)', shape: 'octagon', shapeName: 'ośmiokąt', rh: 15, days: 1, dry: '55 °C, 8 h', tip: 'Rozpuszcza się w wodzie — wyjmuj z worka tuż przed drukiem i chowaj szczelnie zaraz po.', en: { label: 'PVA (support)', shapeName: 'octagon', tip: 'Dissolves in water — open the bag right before printing and seal it again straight after.' } },
    HIPS: { label: 'HIPS (podpory)', shape: 'star', shapeName: 'gwiazdka', rh: 35, days: 14, dry: '60 °C, 4 h', tip: 'Podpory do ABS (rozpuszczalne w limonenie). Opary jak przy ABS — wentylacja.', en: { label: 'HIPS (support)', shapeName: 'star', tip: 'Support for ABS (dissolves in limonene). Fumes like ABS — ventilate.' } },
  };

  // Lista w formularzach. Kolejność = mniej więcej popularność.
  const MATERIALS = [
    'PLA', 'PLA+', 'PLA Matte', 'PLA Silk', 'PLA-CF',
    'PETG', 'PETG HF', 'PETG-CF',
    'TPU 95A', 'TPU 85A',
    'ABS', 'ASA',
    'PA', 'PA6', 'PA-CF', 'PA6-CF',
    'PC', 'PET', 'PET-CF',
    'PVA', 'HIPS',
  ];

  // Rozpoznaje rodzinę także z nazw z Bambu Studio / Orca (np. "PAHT-CF", "PLA-S", "TPU-AMS", "PCTG").
  function family(material) {
    const m = String(material || '').toUpperCase().replace(/\s+/g, '');
    if (!m) return 'PLA';
    if (m.startsWith('PETG') || m.startsWith('PCTG')) return 'PETG';
    if (m.startsWith('PET')) return 'PET';
    if (m.startsWith('TPU') || m.startsWith('TPE')) return 'TPU';
    if (m.startsWith('PLA')) return 'PLA';
    if (m.startsWith('ABS')) return 'ABS';
    if (m.startsWith('ASA')) return 'ASA';
    if (m.startsWith('PVA') || m.startsWith('BVOH')) return 'PVA';
    if (m.startsWith('HIPS')) return 'HIPS';
    if (m.startsWith('PA') || m.startsWith('PPA') || m.startsWith('NYLON')) return 'PA';
    if (m.startsWith('PC')) return 'PC';
    return m;
  }
  const info = (material) => FAMILIES[family(material)] || FAMILIES.PLA;
  // włókno węglowe / szklane: ściera zwykłą dyszę
  const abrasive = (material) => /(^|[-\s])(CF|GF)\b/i.test(String(material || ''));
  // lang: 'pl' albo 'en'
  const label = (fam, lang) => { const f = FAMILIES[fam]; return f ? (lang === 'en' ? f.en.label : f.label) : fam; };
  const shapeName = (material, lang) => (lang === 'en' ? info(material).en.shapeName : info(material).shapeName);
  function tips(material, lang) {
    const out = [];
    const t = lang === 'en' ? info(material).en.tip : info(material).tip;
    if (t) out.push(t);
    if (abrasive(material)) out.push(lang === 'en' ? 'Fibre-filled — wears out a brass nozzle, use a hardened one.' : 'Z włóknem — ściera mosiężną dyszę, użyj dyszy hartowanej.');
    return out;
  }

  const api = { FAMILIES, MATERIALS, family, info, abrasive, tips, label, shapeName };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MAT = api;
})(typeof self !== 'undefined' ? self : this);
