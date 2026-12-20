import type { Artwork, Palette, Stop } from "../lightsTypes";
import { SvgDefinitions, clearGlass, ellipse, path, stroke } from "./svgHelpers";

const ledPal = [
  ["#b90019", "#ff0025", "#ff1837", "#ff5368", "#ffbec8"],
  ["#007e27", "#00e538", "#16ff50", "#55ff83", "#caffd6"],
  ["#1027bc", "#1245ff", "#285cff", "#527fff", "#b0c7ff"],
  ["#b6a000", "#efdf00", "#fff000", "#fff94a", "#fffec2"],
  ["#ca4000", "#ff6200", "#ff8010", "#ffa23c", "#ffe0aa"],
];

const ledShape = "M-8 30 L8 30 L8 48 Q8 49.5 6.5 49.7 " + "Q0 50.8 -6.5 49.7 Q-8 49.5 -8 48Z";

export function drawModernLed(palette: Palette, colorIndex: number, id: string): Artwork {
  const svg = new SvgDefinitions(id);
  const warm = palette === "warm";
  const ice = palette === "ice";
  const c = warm
    ? clearGlass
    : ice
      ? ["#124b95", "#208aff", "#60baff", "#a8e0ff", "#ecfaff"]
      : ledPal[colorIndex];

  const e = warm ? ["#ffce73", "#ffe19b", "#fff1c8", "#fff9e6", "#fffff7"] : c;

  const values = [
    [0, 0, 0.48],
    [0.055, 2, 0.65],
    [0.12, 4, 0.85],
    [0.18, 3, 0.65],
    [0.25, 2, 0.23],
    [0.38, 1, 0.08],
    [0.62, 1, 0.1],
    [0.78, 2, 0.24],
    [0.9, 4, 0.7],
    [0.96, 2, 0.55],
    [1, 0, 0.4],
  ];

  const glass = svg.linearGradient(
    "glass",
    values.map(([p, j, o]): Stop => [p, c[j], o * (warm ? 1 : 0.6425)]),
  );

  const halo = svg.radialGradient("halo", [
    [0, e[3]],
    [0.23, e[2], 0.888],
    [0.48, e[1], 0.5325],
    [0.82, e[1], 0.1195],
    [1, e[1], 0],
  ]);

  const halo2 = svg.radialGradient("halo2", [
    [0, e[3], 0.65],
    [0.28, e[2], 0.6175],
    [0.55, e[1], 0.325],
    [1, e[1], 0],
  ]);

  const core = svg.radialGradient("core", [
    [0, e[3]],
    [0.12, e[3], 0.98],
    [0.3, e[2], 0.95],
    [0.7, e[1], 0.9],
    [1, e[1], 0],
  ]);

  const hot = svg.radialGradient("hot", [
    [0, e[4]],
    [0.16, e[3]],
    [0.42, e[2]],
    [0.8, e[2], 0.65],
    [1, e[1], 0],
  ]);

  const recess = svg.radialGradient(
    "recess",
    [
      [0, c[0], 0.65],
      [0.45, c[1], 0.35],
      [0.8, c[3], 0.7],
      [1, c[4], 0.9],
    ],
    'cx=".5" cy=".2" r=".8"',
  );

  const shine = svg.linearGradient(
    "shine",
    [
      [0, "#fff", 0.3],
      [0.2, "#fff", 0.8],
      [0.7, c[4], 0.55],
      [1, c[3], 0.15],
    ],
    true,
  );

  const metal = svg.linearGradient("metal", [
    [0, "#76858b"],
    [0.25, "#e1e8eb"],
    [0.5, "#849197"],
    [0.75, "#c2cdd0"],
    [1, "#62747a"],
  ]);

  svg.defineClip(ledShape);

  const base =
    path(ledShape, glass) +
    (warm ? "" : path(ledShape, c[1], 0.133)) +
    `<g opacity=".65">
       <path d="M-4.8 30 L-4.8 37 L-1.8 38 L-1.8 30Z
        M1.6 30 L1.6 38 L5 36 L5 30Z
        M-3.8 36 L3.8 36 Q2 40 0 40 Q-2 40 -3.8 36Z"
        fill="${metal}"/>
       <rect x="-1.1" y="36.2" width="2.2" height="1.6"
        rx=".4" fill="${warm ? "#e8dba3" : c[2]}"/>
       <path d="M0 36.4 Q1 33.5 3.5 34.5"
        stroke="#d1bd8d" stroke-width=".35" fill="none"/>
       </g>` +
    path("M-7.7 49.3 Q-3.9 46 -2.1 44 Q0 41 2.1 44 Q3.9 46 7.7 49.3 Q0 51 -7.7 49.3Z", recess);

  const lit =
    ellipse(40, 27.55, 30.2, halo) +
    ellipse(40, 19, 23, halo2) +
    svg.clip(
      path(ledShape, e[2], 0.5525) +
        ellipse(39, 10, 15, core) +
        ellipse(41, 8.5, 12, hot, 0.65) +
        ellipse(44.5, 5, 5, hot, 0.8075),
    );

  const front =
    path("M-7.1 30 L-7.1 48 L-5.4 48.4 L-5.4 30Z", shine) +
    path("M6.9 30 L6.9 48 L5.8 48.5 L5.8 30Z", shine, 0.63) +
    stroke("M-3.2 46.3 Q0 42.5 3.2 46.3", c[4], 0.55, 0.7) +
    stroke("M-7.4 49 Q0 50.5 7.4 49", c[4], 0.65, 0.75) +
    `<rect x="-10" y="-1" width="20" height="29"
        rx="2.5" fill="#294d39"/>
       <path d="M-5.5 3V23 M-1.8 3V23 M1.8 3V23 M5.5 3V23"
        stroke="#50735b" stroke-width="1.3"/>
       <path d="M-10.7 25 Q-11.5 29 -9.3 32 L9.3 32
        Q11.5 29 10.7 25Z" fill="#40664c"/>`;

  return { defs: svg.defs, base, lit, front };
}
