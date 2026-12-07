/**
 * Genera src/lib/world-map.ts: el path SVG de cada país, indexado por su código
 * ISO 3166-1 alfa-2 (los códigos que usan los autores), ya proyectado para que
 * la app no incluya ninguna librería de mapas. Los países demasiado pequeños
 * para el mapa base (Andorra, Malta, Singapur…) reciben un punto en su lugar,
 * para que sus autores igual aparezcan.
 *
 *   npm run map:build
 *
 * Datos: Natural Earth vía world-atlas (dominio público).
 */
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { geoCentroid, geoEqualEarth, geoPath } from "d3-geo";
import countries from "i18n-iso-countries";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const WIDTH = 960;
const OUT = new URL("../src/lib/world-map.ts", import.meta.url);

/** Territorios para los que world-atlas no tiene número ISO. */
const BY_NAME = { Kosovo: "XK", "N. Cyprus": "CY", Somaliland: "SO" };

/** Ni siquiera están en el mapa detallado: [longitud, latitud]. */
const EXTRA_POINTS = { TV: [179.2, -8.5] };

function load(file) {
  const topo = require(`world-atlas/${file}`);
  return feature(topo, topo.objects.countries).features.filter(
    (f) => f.properties.name !== "Antarctica",
  );
}

function alpha2(f) {
  return (f.id && countries.numericToAlpha2(f.id)) || BY_NAME[f.properties.name];
}

const base = load("countries-110m.json");
const projection = geoEqualEarth().fitWidth(WIDTH, { type: "FeatureCollection", features: base });
const path = geoPath(projection).digits(1);
const [[, y0], [, y1]] = path.bounds({ type: "FeatureCollection", features: base });
const height = Math.ceil(y1 - y0);
projection.translate([projection.translate()[0], projection.translate()[1] - y0]);

// Varias features pueden compartir código (Chipre del Norte → CY): se unen sus paths.
const shapes = new Map();
for (const f of base) {
  const code = alpha2(f);
  if (!code) continue;
  shapes.set(code, (shapes.get(code) ?? "") + path(f));
}

// Países pequeños del mapa detallado, como un punto en su centro.
const points = new Map();
for (const f of load("countries-50m.json")) {
  const code = alpha2(f);
  if (!code || shapes.has(code) || points.has(code)) continue;
  const [x, y] = projection(geoCentroid(f));
  points.set(code, [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
}

for (const [code, lonLat] of Object.entries(EXTRA_POINTS)) {
  const [x, y] = projection(lonLat);
  points.set(code, [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
}

const sorted = (map) => [...map].sort(([a], [b]) => a.localeCompare(b));
const source = `// Generado por scripts/build-world-map.mjs: no lo edites a mano.
// Natural Earth (dominio público) vía world-atlas, proyección Equal Earth.

export const WORLD_MAP_WIDTH = ${WIDTH};
export const WORLD_MAP_HEIGHT = ${height};

/** Trazo SVG de cada país, por código ISO 3166-1 alfa-2. */
export const COUNTRY_SHAPES: Record<string, string> = {
${sorted(shapes).map(([code, d]) => `  ${code}: "${d}",`).join("\n")}
};

/** Países demasiado pequeños para el mapa base: su centro, [x, y]. */
export const COUNTRY_POINTS: Record<string, [number, number]> = {
${sorted(points).map(([code, [x, y]]) => `  ${code}: [${x}, ${y}],`).join("\n")}
};
`;
writeFileSync(OUT, source);
console.log(`${shapes.size} shapes, ${points.size} points, ${WIDTH}×${height}, ${(source.length / 1024).toFixed(0)} KB`);
