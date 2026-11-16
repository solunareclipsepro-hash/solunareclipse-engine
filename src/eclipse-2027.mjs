/**
 * Éclipse totale du 2 août 2027 — éléments NASA/GSFC (F. Espenak)
 *
 * FICHIER GÉNÉRÉ — ne pas modifier à la main.
 * Extrait de public/eclipse-calculator-2027.html (https://solunareclipse.com/eclipse-calculator-2027.html)
 * par scripts/export-engine.mjs : c'est le code exécuté par le calculateur en ligne.
 *
 * Heures en heures décimales UT ; latitudes et longitudes en degrés (est positif).
 */
var D2R = Math.PI / 180;
var R2D = 180 / Math.PI;

/* =========================================================
   BESSELIAN ELEMENTS — NASA/GSFC — 2027 Aug 02
   Source: eclipse.gsfc.nasa.gov — Fred Espenak
   Ephemerides: VSOP87/ELP2000-85, DeltaT = 71.7 s
   t0 = 10.000 TDT hours
   ========================================================= */
var B = {
  t0:  10.0,
  DT:  71.7 / 3600,
  x:   [-0.019645,  0.5447105, -0.0000444, -0.0000091],
  y:   [ 0.160063, -0.2111569, -0.0001217,  0.0000037],
  d:   [17.76247,  -0.010181,  -0.000004,   0.0      ],
  l1:  [ 0.530596,  0.0000138, -0.0000128,  0.0      ],
  l2:  [-0.015464,  0.0000137, -0.0000128,  0.0      ],
  mu:  [328.42249,  15.002093,  0.0,        0.0      ],
  tf1: 0.0046064,
  tf2: 0.0045834
};

/* =========================================================
   MATH HELPERS
   ========================================================= */
function poly(coef, t) {
  return coef[0] + coef[1] * t + coef[2] * t * t + coef[3] * t * t * t;
}

function besselAt(tTDT) {
  var t = tTDT - B.t0;
  return {
    x:  poly(B.x,  t),
    y:  poly(B.y,  t),
    d:  poly(B.d,  t) * D2R,
    l1: poly(B.l1, t),
    l2: poly(B.l2, t),
    mu: poly(B.mu, t)
  };
}

function obsXYZ(tTDT, lat, lon) {
  var bel = besselAt(tTDT);
  var phi = lat * D2R;
  var u    = Math.atan(0.99664719 * Math.tan(phi));
  var rSin = 0.99664719 * Math.sin(u);
  var rCos = Math.cos(u);
  /* Angle horaire de l'observateur. Les éléments besseliens donnent mu dans le
     repère des éphémérides : passer à la longitude géographique demande de
     retrancher la rotation terrestre pendant DeltaT (Meeus, Astronomical
     Algorithms, ch. 54, terme 1.002738 x DeltaT). Sans lui, tout le calcul est
     decale de 0,30 deg vers l'ouest, soit une trentaine de kilometres et jusqu'a
     30 s sur les contacts. Verifie contre INPOP19A (IMCCE) le 19 aout 2026. */
  var H    = (bel.mu + lon - B.DT * 15 * 1.002738) * D2R;
  return {
    xi:   rCos * Math.sin(H),
    eta:  rSin * Math.cos(bel.d) - rCos * Math.cos(H) * Math.sin(bel.d),
    zeta: rSin * Math.sin(bel.d) + rCos * Math.cos(H) * Math.cos(bel.d)
  };
}

function shadowDist(tTDT, lat, lon) {
  var bel = besselAt(tTDT);
  var obs = obsXYZ(tTDT, lat, lon);
  var ux  = bel.x - obs.xi;
  var uy  = bel.y - obs.eta;
  var dist = Math.sqrt(ux * ux + uy * uy);
  var L1  = bel.l1 - obs.zeta * B.tf1;
  var L2  = bel.l2 - obs.zeta * B.tf2;
  return { dist: dist, L1: L1, L2: L2, zeta: obs.zeta };
}

function sunAlt(tUT, lat, lon) {
  var bel = besselAt(tUT + B.DT);
  var H   = (bel.mu + lon - B.DT * 15 * 1.002738) * D2R;
  var phi = lat * D2R;
  var sinAlt = Math.sin(phi) * Math.sin(bel.d) + Math.cos(phi) * Math.cos(bel.d) * Math.cos(H);
  return Math.asin(Math.max(-1, Math.min(1, sinAlt))) * R2D;
}

function sunAz(tUT, lat, lon) {
  var bel = besselAt(tUT + B.DT);
  var H   = (bel.mu + lon - B.DT * 15 * 1.002738) * D2R;
  var phi = lat * D2R;
  var az  = Math.atan2(-Math.cos(bel.d) * Math.sin(H),
              Math.sin(bel.d) * Math.cos(phi) - Math.cos(bel.d) * Math.cos(H) * Math.sin(phi));
  return ((az * R2D) + 360) % 360;
}

function occultation(dist, L1, L2) {
  // Espenak 5MCSE: L1 = rSun + rMoon, L2 = rSun - rMoon (signed)
  // L2 < 0 for total eclipses (rMoon > rSun), L2 > 0 for annular
  var rSun  = (L1 + L2) / 2;
  var rMoon = (L1 - L2) / 2;
  if (rSun <= 0) return 0;
  var k   = rMoon / rSun;           // Moon/Sun angular radius ratio
  var mag = (L1 - dist) / (2 * rSun);
  if (mag <= 0) return 0;
  if (mag >= 1 && k >= 1) return 1; // Total: Moon fully covers Sun
  var R = 1.0, r = k;
  var d = 1.0 + k - 2.0 * mag;     // Normalized center separation (from magnitude)
  if (d >= R + r) return 0;
  if (d <= Math.abs(R - r)) return r < R ? r * r : 1.0;
  var arg1 = (d*d + r*r - R*R) / (2*d*r);
  var arg2 = (d*d + R*R - r*r) / (2*d*R);
  arg1 = Math.max(-1.0, Math.min(1.0, arg1));
  arg2 = Math.max(-1.0, Math.min(1.0, arg2));
  var area = r*r * Math.acos(arg1) + R*R * Math.acos(arg2);
  var s = R + r + d;
  var heronSq = s * (s - 2*R) * (s - 2*r) * (s - 2*d);
  if (heronSq > 0) area -= 0.5 * Math.sqrt(heronSq);
  return Math.min(1.0, Math.max(0.0, area / Math.PI));
}

function bisect(fn, a, b) {
  var fa = fn(a);
  for (var i = 0; i < 90; i++) {
    var m  = (a + b) / 2;
    var fm = fn(m);
    if (fa * fm <= 0) { b = m; } else { a = m; fa = fm; }
    if (b - a < 1e-8) break;
  }
  return (a + b) / 2;
}

/* =========================================================
   SUNRISE / SUNSET — Meeus ch. 15
   Returns UT decimal hours for 2027-Aug-02
   ========================================================= */
function sunRiseSet(lat, lon) {
  var JD = 2461620.5;
  var n  = JD - 2451545.0;
  var L  = (280.460 + 0.9856474 * n) % 360;
  var g  = (357.528 + 0.9856003 * n) % 360;
  var gR = g * D2R;
  var lam  = L + 1.915 * Math.sin(gR) + 0.020 * Math.sin(2 * gR);
  var lamR = lam * D2R;
  var eps  = (23.439 - 0.0000004 * n) * D2R;
  var sinDec = Math.sin(eps) * Math.sin(lamR);
  var dec    = Math.asin(sinDec);
  var ra     = Math.atan2(Math.cos(eps) * Math.sin(lamR), Math.cos(lamR)) * R2D;
  var GST0   = (100.4606184 + 36000.77004 * (JD - 2451545.0) / 36525.0) % 360;
  var h0     = -0.8333 * D2R;
  var cosH0  = (Math.sin(h0) - Math.sin(lat * D2R) * sinDec) / (Math.cos(lat * D2R) * Math.cos(dec));
  if (Math.abs(cosH0) > 1) return { rise: null, set: null };
  var H0   = Math.acos(cosH0) * R2D;
  var m0   = ((ra - lon - GST0 + 360) % 360) / 15;
  var rise = ((m0 - H0 / 15) % 24 + 24) % 24;
  var set  = ((m0 + H0 / 15) % 24 + 24) % 24;
  return { rise: rise, set: set };
}

/* =========================================================
   MAIN ECLIPSE CALCULATION
   ========================================================= */
function calcEclipse(lat, lon) {
  var STEP = 1 / 720; // ~5-second steps

  function fPen(tUT) {
    var s = shadowDist(tUT + B.DT, lat, lon);
    return s.dist - s.L1;
  }
  function fUmb(tUT) {
    var s = shadowDist(tUT + B.DT, lat, lon);
    return s.dist - Math.abs(s.L2);
  }

  // Scan for penumbra crossings
  var pev = [];
  var prev = fPen(7.5);
  for (var t = 7.5 + STEP; t <= 13.0; t += STEP) {
    var cur = fPen(t);
    if (prev * cur < 0) pev.push({ a: t - STEP, b: t });
    prev = cur;
  }
  if (pev.length < 2) return { visible: false };

  var t1 = bisect(fPen, pev[0].a, pev[0].b);
  var t4 = bisect(fPen, pev[pev.length - 1].a, pev[pev.length - 1].b);

  if (sunAlt((t1 + t4) / 2, lat, lon) < -3) return { visible: false };

  // Golden-section search for maximum occultation
  var gr = 0.6180339887;
  var ga = t1, gb = t4;
  var gc = gb - gr * (gb - ga);
  var gd = ga + gr * (gb - ga);
  for (var gi = 0; gi < 80; gi++) {
    var sc = shadowDist(gc + B.DT, lat, lon);
    var sd = shadowDist(gd + B.DT, lat, lon);
    if (occultation(sc.dist, sc.L1, sc.L2) < occultation(sd.dist, sd.L1, sd.L2)) {
      ga = gc;
    } else {
      gb = gd;
    }
    gc = gb - gr * (gb - ga);
    gd = ga + gr * (gb - ga);
  }
  var tMax = (ga + gb) / 2;

  // Scan for umbra crossings (totality)
  var uev = [];
  var prevU = fUmb(t1);
  for (var tu = t1 + STEP; tu <= t4; tu += STEP) {
    var curU = fUmb(tu);
    if (prevU * curU < 0) uev.push({ a: tu - STEP, b: tu });
    prevU = curU;
  }
  var t2 = (uev.length >= 2) ? bisect(fUmb, uev[0].a, uev[0].b) : null;
  var t3 = (uev.length >= 2) ? bisect(fUmb, uev[uev.length - 1].a, uev[uev.length - 1].b) : null;

  var sm   = shadowDist(tMax + B.DT, lat, lon);
  var oMax = occultation(sm.dist, sm.L1, sm.L2);
  var mag  = (sm.L1 - sm.dist) / (sm.L1 + Math.abs(sm.L2));
  var ss   = sunRiseSet(lat, lon);

  return {
    visible:  true,
    t1: t1, t2: t2, t3: t3, t4: t4, tMax: tMax,
    total:    t2 !== null,
    occ:      oMax * 100,
    mag:      mag,
    altStart: sunAlt(t1,   lat, lon),
    altMax:   sunAlt(tMax, lat, lon),
    altEnd:   sunAlt(t4,   lat, lon),
    azMax:    sunAz(tMax,  lat, lon),
    durPart:  t4 - t1,
    durTot:   t2 ? t3 - t2 : 0,
    rise:     ss.rise,
    set:      ss.set
  };
}

/* Ligne centrale, extraite de la carte du calculateur */
function centralLineAt(tUT) {
  var bel = besselAt(tUT + B.DT);
  var c = Math.cos(bel.d), s = Math.sin(bel.d);
  var k = 0.99664719, inv = 1 / (k * k);
  var qa = c * c + s * s * inv;
  var qb = 2 * bel.y * c * s * (inv - 1);
  var qc = bel.y * bel.y * (s * s + c * c * inv) + bel.x * bel.x - 1;
  var disc = qb * qb - 4 * qa * qc;
  if (disc < 0) return null;                 /* l'axe manque la Terre */
  var zeta  = (-qb + Math.sqrt(disc)) / (2 * qa);
  var aCosH = zeta * c - bel.y * s;
  var lon = Math.atan2(bel.x, aCosH) * R2D - bel.mu + B.DT * 15 * 1.002738;
  var lat = Math.atan2((bel.y * c + zeta * s) / k,
                       Math.sqrt(bel.x * bel.x + aCosH * aCosH) * k) * R2D;
  return [((lon + 180) % 360 + 360) % 360 - 180, lat];
}

/* Ancres régulières en temps, sur toute la fenêtre où l'ombre touche la Terre */
var PATH_ANCHORS = (function () {
  var STEP = 1 / 600, lo = null, hi = null;
  for (var t = B.t0 - 4; t <= B.t0 + 4; t += STEP) {
    if (centralLineAt(t)) { if (lo === null) lo = t; hi = t; }
  }
  var out = [], N = 120;   /* assez dense pour la portion polaire de 2026 */
  for (var i = 0; i < N; i++) {
    var p = centralLineAt(lo + (hi - lo) * i / (N - 1));
    if (p) out.push(p);
  }
  return out;
})();

export const date = '2027-08-02';
export { B, besselAt, shadowDist, occultation, sunAlt, sunAz, sunRiseSet, calcEclipse, centralLineAt, PATH_ANCHORS };
