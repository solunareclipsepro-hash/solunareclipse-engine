/**
 * Point d'entrée. Chaque éclipse a son propre module, généré depuis le
 * calculateur correspondant de solunareclipse.com.
 */
export * as eclipse2026 from './eclipse-2026.mjs';
export * as eclipse2027 from './eclipse-2027.mjs';
export * as eclipse2028 from './eclipse-2028.mjs';

/**
 * Heure décimale UT → "HH:MM:SS" dans le fuseau demandé (décalage en heures).
 * @param {number} tUT
 * @param {number} [offset=0]
 */
export function clock(tUT, offset = 0) {
  const local = (((tUT + offset) % 24) + 24) % 24;
  let s = Math.round(local * 3600);
  if (s === 86400) s = 0;
  const p = n => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}
