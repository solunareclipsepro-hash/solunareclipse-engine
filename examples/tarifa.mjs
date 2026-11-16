// node examples/tarifa.mjs
import { eclipse2027, clock } from '../src/index.mjs';

const r = eclipse2027.calcEclipse(36.0016, -5.6094); // Tarifa
const CEST = 2;
console.log('Tarifa, 2 août 2027');
console.log('  premier contact  ', clock(r.t1, CEST));
console.log('  début totalité   ', clock(r.t2, CEST));
console.log('  fin totalité     ', clock(r.t3, CEST));
console.log('  dernier contact  ', clock(r.t4, CEST));
console.log('  durée totalité   ', Math.round(r.durTot * 3600), 's');
console.log('  hauteur du Soleil', r.altMax.toFixed(1), '°');
