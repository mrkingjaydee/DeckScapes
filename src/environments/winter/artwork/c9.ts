import type { Artwork, Palette } from "../lightsTypes";
import { SvgDefinitions, stops, ellipse, path, stroke } from "./svgHelpers";

const c9Pal = [
  ["#bc1021", "#df172d", "#fa3043", "#ff5965", "#ff929b", "#ffd5cf", "#ff5145"],
  ["#078638", "#09b449", "#10d661", "#38ed80", "#92f8ae", "#d1ffe0", "#65ff80"],
  ["#124ec1", "#126bea", "#258df9", "#50adff", "#94d1ff", "#d1edff", "#55caff"],
  ["#ce8b00", "#edaa00", "#ffc51a", "#ffdd48", "#fff08b", "#fff8d1", "#ffe74f"],
  ["#d54b08", "#ed6810", "#ff831d", "#ffa74a", "#ffca83", "#ffe5bb", "#ffb34b"],
];

const radiant = [
  ["#ff2943", "#ff6978", "#ffb1b6", "#fff0e8"],
  ["#19ef58", "#67ff94", "#bcffd1", "#f0fff4"],
  ["#247dff", "#68bdff", "#b5e3ff", "#effaff"],
  ["#ffdc16", "#fff05d", "#fff9bd", "#ffffeb"],
  ["#ff8718", "#ffb954", "#ffe0a0", "#fff4dc"],
];

const c9Shape =
  "M-12 14 Q-14.5 18 -15.8 22 L-15.6 22.4 " +
  "Q-17.5 26 -17.8 30 L-17.5 30.4 " +
  "Q-18.5 34 -17.8 38 L-17.5 38.4 " +
  "Q-17 42 -15.8 46 L-15.5 46.4 " +
  "Q-13.8 50 -11.5 55 L-11.2 55.2 " +
  "Q-9 59 -7 62 Q0 74 7 62 Q9 59 11.2 55.2 " +
  "L11.5 55 Q13.8 50 15.5 46.4 L15.8 46 " +
  "Q17 42 17.5 38.4 L17.8 38 " +
  "Q18.5 34 17.5 30.4 L17.8 30 " +
  "Q17.5 26 15.6 22.4 L15.8 22 Q14.5 18 12 14Z";

export function drawC9(palette: Palette, colorIndex: number, id: string): Artwork {
  const svg = new SvgDefinitions(id);
  const warm = palette === "warm";
  const ice = palette === "ice";
  const c = warm
    ? ["#96a8b7", "#b2c1cc", "#cbd7e0", "#e2eaf0", "#f1f5f8", "#ffffff", "#ffdf91"]
    : ice
      ? ["#306b9d", "#4799d9", "#63b8ff", "#94d8ff", "#c6edff", "#f4fdff", "#9bd7ff"]
      : c9Pal[colorIndex];

  const v = warm
    ? ["#ffd47c", "#ffe8ac", "#fff5d4", "#fffdf2"]
    : ice
      ? ["#63b8ff", "#a9e0ff", "#d9f3ff", "#f4fdff"]
      : radiant[colorIndex];

  const body = svg.linearGradient("body", [
    [0, c[0]],
    [0.08, c[2]],
    [0.19, c[4]],
    [0.29, c[2]],
    [0.48, c[1]],
    [0.68, c[2]],
    [0.87, c[3]],
    [0.96, c[1]],
    [1, c[2]],
  ]);

  const halo = svg.radialGradient("halo", [
    [0, warm ? "#ffe7af" : c[3], 1],
    [0.3, warm ? "#ffc96d" : c[2], 0.675],
    [0.65, warm ? "#efa94d" : c[1], 0.1625],
    [1, c[1], 0],
  ]);

  const core = svg.radialGradient("core", [
    [0, warm ? "#fff8e3" : c[5]],
    [0.18, warm ? "#ffe6ad" : c[3]],
    [0.42, warm ? "#ffd17c" : c[2], 0.9],
    [0.73, warm ? "#ffbb55" : c[1], 0.45],
    [1, c[1], 0],
  ]);

  const tip = svg.linearGradient(
    "tip",
    [
      [0, c[6], 0],
      [0.35, c[6], 0.06],
      [0.65, c[6], 0.4],
      [0.85, c[6], 0.88],
      [1, c[6], 1],
    ],
    true,
  );

  const rad = svg.linearGradient("radiance", [
    [0, v[0], 0.95],
    [0.2, v[1]],
    [0.43, v[2]],
    [0.6, v[1]],
    [0.85, v[0]],
    [1, v[1]],
  ]);

  const hot = svg.radialGradient(
    "hot",
    [
      [0, v[3]],
      [0.22, v[2]],
      [0.5, v[1], 0.9],
      [1, v[0], 0],
    ],
    'cx=".42" cy=".36" r=".75"',
  );

  const socket = svg.linearGradient("socket", [
    [0, "#18392d"],
    [0.2, "#466b53"],
    [0.4, "#294d39"],
    [0.85, "#214431"],
    [1, "#19392c"],
  ]);

  for (let f = 0; f < 8; f++) {
    svg.defs += `<linearGradient id="${id}facet${f}"
        x1="${f % 2}" y1="${f % 4 < 2 ? 0 : 1}"
        x2="${1 - (f % 2)}" y2="${f % 4 < 2 ? 1 : 0}">
        ${stops([
          [0, c[(f % 3) + 2]],
          [0.08, c[(f % 2) + 4]],
          [0.19, c[3]],
          [0.43, c[1 + (f % 2)]],
          [0.79, c[2 + (f % 2)]],
          [0.94, c[4]],
          [1, c[2]],
        ])}</linearGradient>`;
  }

  svg.defineClip(c9Shape);

  let facets = "",
    illumination = "",
    reflections = "";

  const pt = (x: number, y: number) => `${19 * Math.sin(x / 24)} ${y}`;

  const tri = (a: string, b: string, c: string) => `M${a} L${b} L${c}Z`;

  for (let row = 0; row < 12; row++) {
    for (let j = -3; j <= 3; j++) {
      const a = j * 7 + (row % 2) * 3.5;
      const z = 19 + row * 5;

      const t = pt(a, z - 5);
      const l = pt(a - 3.5, z);
      const rr = pt(a + 3.5, z);
      const b = pt(a, z + 5);
      const m = pt(a - 0.6, z + 0.6);

      const sparkle = Math.abs(Math.sin(row * 13.7 + j * 8.3)) ** 4;

      const q = 0.25 + 0.75 * sparkle;

      const idx = [
        Math.abs(row * 3 + j * 5) % 8,
        Math.abs(row * 5 + j * 3 + 1) % 8,
        Math.abs(row * 7 + j * 3 + 2) % 8,
        Math.abs(row * 3 + j * 7 + 3) % 8,
      ];

      [tri(t, l, m), tri(t, rr, m), tri(l, b, m), tri(rr, b, m)].forEach((d, f) => {
        facets += path(d, `url(#${id}facet${idx[f]})`, f === 3 ? 0.55 : 1);
      });

      facets += stroke(`M${l} L${t} L${rr}`, c[4], 0.28, 0.65);

      facets += path(
        tri(pt(a - 3.1, z - 0.2), pt(a - 0.7, z - 3.8), pt(a - 1.3, z - 0.9)),
        c[5],
        0.15 + 0.8 * sparkle,
      );

      illumination += path(tri(t, l, m), warm ? "#fff3c9" : c[5], q * 0.71);

      reflections +=
        path(tri(t, rr, m), v[1], 0.45) +
        path(tri(pt(a - 3.1, z - 0.2), pt(a, z - 4.7), pt(a - 0.5, z - 0.8)), v[3], q) +
        stroke(`M${l} L${t}`, v[2], 0.45, q) +
        path(tri(m, rr, b), v[0], 0.3);
    }
  }

  const base = path(c9Shape, body) + svg.clip(facets);

  const lit =
    ellipse(36, 47.61, 56.8675, halo) +
    ellipse(36, 47.61, 56.8675, halo, 0.25) +
    ellipse(36, 56.8675, 63.48, halo, 0.5) +
    svg.clip(
      ellipse(29, 23, 42, core, 0.76) +
        ellipse(36, 19, 37, core, 0.4) +
        illumination +
        path(c9Shape, rad, 0.85) +
        ellipse(37, 21, 39, hot, 0.8) +
        path(c9Shape, tip, 0.8) +
        reflections,
    );

  const front = `<rect x="-12.5" width="25" height="16" rx="3"
        fill="${socket}"/>
       <path d="M-8 3V13 M-3 3V13 M2 3V13 M7 3V13"
        stroke="#50735b" stroke-width="1.4"/>`;

  return { defs: svg.defs, base, lit, front };
}
