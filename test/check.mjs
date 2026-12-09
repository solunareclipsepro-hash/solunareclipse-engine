#!/usr/bin/env node
/**
 * Contrôles du moteur, les mêmes que ceux du site.
 *
 *  1. Repères de validation (durées, villes en limite de bande).
 *  2. Ligne centrale contre les points publiés par la NASA/GSFC.
 *  3. Cohérence interne : au centre calculé de l'ombre, le milieu de la phase
 *     centrale tombe sur l'instant du maximum.
 *  4. En ligne : recoupement avec INPOP19A (API OPALE de l'IMCCE).
 *
 * C'est le contrôle 2 qui a révélé, le 19 août 2026, l'absence du terme
 * 1.002738 × ΔT dans l'angle horaire : la ligne centrale tombait à 0,2996°
 * des points NASA, exactement la rotation terrestre pendant ΔT.
 *
 * Usage : npm test              (avec IMCCE)
 *         npm test -- --offline
 */
import { eclipse2026, eclipse2027, eclipse2028, clock } from '../src/index.mjs';

const OFFLINE = process.argv.includes('--offline');
const E = { 2026: eclipse2026, 2027: eclipse2027, 2028: eclipse2028 };
const echecs = [];
const ok = m => console.log('  ✓ ' + m);
const ko = m => { console.log('  ✗ ' + m); echecs.push(m); };
const check = (c, m) => (c ? ok(m) : ko(m));

const ANCRES_NASA = {
  2026: [[-27.9, 76.0, 17 + 26/60], [-25.2, 65.2, 17 + 46/60], [-21.6, 58.3, 18], [-14.2, 49.3, 18 + 18/60], [-6.2, 43.4, 18 + 28/60]],
  2027: [[-36.23, 30.49, 8 + 26/60], [-10.43, 35.43, 8 + 42/60], [-3.38, 35.74, 8 + 50/60], [16.05, 33.36, 9 + 22/60], [32.98, 25.64, 10 + 6/60], [49.77, 11.85, 11]],
};
const TOLERANCE_KM = { 2026: 15, 2027: 3 };

const REPERES = [
  { year: 2026, ville: 'Burgos',  lat: 42.3408, lon: -3.6997, total: true,  duree: [102, 106] },
  { year: 2026, ville: 'Bilbao',  lat: 43.2630, lon: -2.9350, total: true,  duree: [25, 45],  note: 'limite nord' },
  { year: 2026, ville: 'Madrid',  lat: 40.4168, lon: -3.7038, total: false, occ: [99.9, 100], note: 'limite sud' },
  { year: 2026, ville: 'maximum', lat: 65.8,    lon: -25.5,   total: true,  duree: [136, 140] },
  { year: 2027, ville: 'Tarifa',  lat: 36.0016, lon: -5.6094, total: true,  duree: [278, 282] },
  { year: 2027, ville: 'Ceuta',   lat: 35.8894, lon: -5.3213, total: true,  duree: [286, 290] },
  { year: 2027, ville: 'maximum', lat: 26.7,    lon: 31.3,    total: true,  duree: [381, 385] },
  { year: 2027, ville: 'Séville', lat: 37.3891, lon: -5.9845, total: false, occ: [98, 99] },
  { year: 2028, ville: 'Séville', lat: 37.3891, lon: -5.9845, total: true,  duree: [433, 437] },
  { year: 2028, ville: 'Badajoz', lat: 38.8794, lon: -6.9707, total: false, occ: [82, 83] },
  { year: 2028, ville: 'Manaus',  lat: -3.12,   lon: -60.02,  total: true,  occ: [84.5, 84.8], note: 'plafond mondial 84,8 %' },
];

console.log('\nRepères de validation');
for (const r of REPERES) {
  const res = E[r.year].calcEclipse(r.lat, r.lon);
  const nom = `${r.year} ${r.ville}${r.note ? ` (${r.note})` : ''}`;
  if (res.total !== r.total) { ko(`${nom} : ${r.total ? 'devrait être dans la bande' : 'ne devrait pas être dans la bande'}`); continue; }
  if (r.duree) { const d = Math.round(res.durTot * 3600); check(d >= r.duree[0] && d <= r.duree[1], `${nom} : ${d} s (attendu ${r.duree[0]}-${r.duree[1]})`); }
  if (r.occ) check(res.occ >= r.occ[0] && res.occ <= r.occ[1], `${nom} : ${res.occ.toFixed(2)} % (attendu ${r.occ[0]}-${r.occ[1]})`);
}

console.log('\nLigne centrale contre les points NASA/GSFC');
for (const year of [2026, 2027]) {
  let pire = 0, pireT = 0;
  for (const [lon, lat, t] of ANCRES_NASA[year]) {
    const p = E[year].centralLineAt(t);
    if (!p) { ko(`${year} : pas de ligne centrale à ${clock(t)} TU`); continue; }
    const km = Math.hypot((p[1] - lat) * 111.19, (p[0] - lon) * 111.19 * Math.cos(lat * Math.PI / 180));
    if (km > pire) { pire = km; pireT = t; }
  }
  check(pire <= TOLERANCE_KM[year], `${year} : écart maximal ${pire.toFixed(1)} km à ${clock(pireT)} TU (toléré ${TOLERANCE_KM[year]} km)`);
}

console.log('\nCohérence interne');
for (const year of [2026, 2027, 2028]) {
  const { centralLineAt, calcEclipse, B } = E[year];
  const p = centralLineAt(B.t0);
  const r = calcEclipse(p[1], p[0]);
  const ecart = ((r.t2 + r.t3) / 2 - B.t0) * 3600;
  check(r.total && Math.abs(ecart) <= 5, `${year} : milieu de phase centrale à ${ecart.toFixed(1)} s du maximum`);
}

if (!OFFLINE) {
  console.log('\nRecoupement INPOP19A (IMCCE)');
  const VILLES = [
    { year: 2026, nom: 'Oviedo', lat: 43.3619, lon: -5.8494 },
    { year: 2026, nom: 'Bilbao', lat: 43.2630, lon: -2.9350 },
    { year: 2026, nom: 'Madrid', lat: 40.4168, lon: -3.7038 },
    { year: 2027, nom: 'Tarifa', lat: 36.0016, lon: -5.6094 },
    { year: 2027, nom: 'Louxor', lat: 25.6872, lon: 32.6396 },
    { year: 2028, nom: 'Séville', lat: 37.3891, lon: -5.9845 },
    { year: 2028, nom: 'Faro', lat: 37.0194, lon: -7.9322 },
    { year: 2028, nom: 'Manaus', lat: -3.12, lon: -60.02 },
  ];
  for (const v of VILLES) {
    const url = `https://opale.imcce.fr/api/v1/phenomena/eclipses/10/gregorian,${E[v.year].date}?observer=${v.lat},${v.lon},0`;
    let data;
    try {
      const rep = await fetch(url, { signal: AbortSignal.timeout(15000) });
      data = (await rep.json())?.response?.data?.[0];
    } catch { console.log(`  · ${v.year} ${v.nom} : IMCCE injoignable, contrôle sauté`); continue; }
    if (!data) { console.log(`  · ${v.year} ${v.nom} : réponse inexploitable`); continue; }
    const res = E[v.year].calcEclipse(v.lat, v.lon);
    const centrale = Boolean(data.duration?.umbral);
    if (centrale !== res.total) { ko(`${v.year} ${v.nom} : bande ${res.total ? 'oui' : 'non'} ici, ${centrale ? 'oui' : 'non'} chez IMCCE`); continue; }
    if (!centrale) { ok(`${v.year} ${v.nom} : hors bande des deux côtés`); continue; }
    const u1 = typeof data.events.U1 === 'string' ? data.events.U1 : data.events.U1?.date;
    const [hh, mm, ss] = u1.split('T')[1].split(':').map(Number);
    const ecart = res.t2 * 3600 - (hh * 3600 + mm * 60 + ss);
    check(Math.abs(ecart) <= 15, `${v.year} ${v.nom} : début de phase centrale à ${ecart.toFixed(0)} s d'INPOP19A (toléré 15 s)`);
  }
}

console.log(`\n${echecs.length ? `✗ ${echecs.length} contrôle(s) en échec` : '✓ tous les contrôles passent'}`);
process.exit(echecs.length ? 1 : 0);
