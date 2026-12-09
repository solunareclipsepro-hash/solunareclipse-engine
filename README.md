# solunareclipse-engine

Le moteur de calcul des éclipses de [solunareclipse.com](https://solunareclipse.com/fr/calculateur-2027) : horaires des contacts, durée de la totalité, obscuration et hauteur du Soleil pour n'importe quel point du globe, à partir des **éléments besseliens**.

Trois éclipses, celles du « trio ibérique » :

| Module | Éclipse | Éléments |
|---|---|---|
| `eclipse2026` | totale, 12 août 2026 | NASA/GSFC, F. Espenak |
| `eclipse2027` | totale, 2 août 2027 | NASA/GSFC, F. Espenak |
| `eclipse2028` | annulaire, 26 janvier 2028 | NASA/GSFC, F. Espenak |

**Ce dépôt publie le code qui tourne sur le site, pas une réécriture.** Les fichiers de `src/eclipse-20XX.mjs` sont extraits automatiquement des calculateurs servis en ligne. Les horaires que vous lisez sur solunareclipse.com sortent de ces lignes-là.

## Utilisation

Aucune dépendance, Node 18 ou plus récent, ou n'importe quel navigateur moderne.

```js
import { eclipse2027, clock } from './src/index.mjs';

const r = eclipse2027.calcEclipse(36.0016, -5.6094);   // Tarifa (lat, lon ; est positif)
r.total                    // true
Math.round(r.durTot * 3600) // 280 s, soit 4 min 40 s
clock(r.t2, 2)             // "10:45:04", début de totalité en heure d'été espagnole
```

`calcEclipse(lat, lon)` renvoie :

| Champ | Sens |
|---|---|
| `visible` | l'éclipse est vue depuis ce point |
| `t1`, `t4` | premier et dernier contact (heures décimales UT) |
| `t2`, `t3` | début et fin de la phase centrale, `null` hors de la bande |
| `tMax` | maximum |
| `total` | le point est dans la bande de totalité (ou d'annularité en 2028) |
| `durTot`, `durPart` | durée de la phase centrale et de l'éclipse, en heures |
| `occ` | obscuration maximale, en % de la surface du Soleil |
| `mag` | magnitude |
| `altMax`, `azMax` | hauteur et azimut du Soleil au maximum, en degrés |

Chaque module expose aussi `centralLineAt(tUT)` (position de la ligne centrale, `[lon, lat]`), `besselAt`, `shadowDist`, et les éléments `B`.

```sh
npm test            # contrôles, dont le recoupement en ligne avec l'IMCCE
npm test -- --offline
npm run example     # horaires de Tarifa
```

## Méthode

- Position de l'observateur projetée dans le plan fondamental (ellipsoïde terrestre, aplatissement 1/298,257).
- Contacts trouvés par balayage à 5 s puis dichotomie sur `distance − L1` (pénombre) et `distance − |L2|` (ombre).
- Maximum par section dorée sur l'obscuration.
- Angle horaire corrigé de la rotation terrestre pendant ΔT : `μ − λ − 1,002738 × ΔT × 15°/h` (Meeus, *Elements of Solar Eclipses*, ch. 54).

## Contrôles, et l'erreur qu'ils ont trouvée

`test/check.mjs` vérifie quatre choses :

1. **Repères** : Tarifa 4 min 40 s en 2027, Burgos 1 min 44 s en 2026, Bilbao juste dans la bande et Madrid juste dehors en 2026, plafond mondial d'obscuration de 84,8 % en 2028.
2. **Ligne centrale** contre les points publiés par la NASA : moins de 1 km d'écart en 2027.
3. **Cohérence interne** : au centre calculé de l'ombre, la phase centrale est centrée sur le maximum.
4. **INPOP19A**, l'éphéméride de l'IMCCE (Observatoire de Paris), interrogée en ligne : quelques secondes d'écart sur le début de la totalité.

Le contrôle 2 a trouvé un vrai défaut le 19 août 2026. Le terme `1,002738 × ΔT` manquait dans l'angle horaire : tout le calcul était décalé de 0,30° vers l'ouest, soit une trentaine de kilomètres et jusqu'à 30 s sur les contacts. Bilbao et Madrid étaient du mauvais côté de la limite de bande. Corrigé le jour même, et tous les tableaux du site régénérés.

## Licence

Code sous licence MIT. Si vous l'utilisez pour publier des horaires, un lien vers [solunareclipse.com](https://solunareclipse.com) est apprécié.

Les éléments besseliens des trois éclipses sont ceux de Fred Espenak (NASA/GSFC), publiés sur [eclipse.gsfc.nasa.gov](https://eclipse.gsfc.nasa.gov).

Les tables d'horaires ville par ville produites par ce moteur sont publiées en données ouvertes (CSV, JSON, CC BY 4.0) sur [solunareclipse.com/fr/donnees](https://solunareclipse.com/fr/donnees).

---

## English

Besselian-element engine behind the eclipse calculators of [solunareclipse.com](https://solunareclipse.com/en/calculateur-2027): contact times, totality duration, obscuration and Sun altitude for any point on Earth, for the total eclipses of 12 August 2026 and 2 August 2027 and the annular eclipse of 26 January 2028.

The files in `src/` are extracted automatically from the calculators served on the site: this is the code that produces the published times. No dependencies; `npm test` runs the checks against NASA central-line points and against IMCCE's INPOP19A ephemeris. MIT licence.
