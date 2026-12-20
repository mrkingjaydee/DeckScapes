import type { Artwork, Palette } from "../lightsTypes";
import { SvgDefinitions, clearGlass, ellipse, path, stroke } from "./svgHelpers";

const incPal = [
  ["#a62e36", "#dc4548", "#f4786b", "#ffb4a0", "#ffe5cf"],
  ["#227746", "#42b86b", "#81d99a", "#b9edb5", "#efffdc"],
  ["#375b9e", "#547fc8", "#86a8ef", "#b8d0ff", "#edf0ff"],
  ["#b38921", "#e5b53e", "#ffda74", "#ffe9af", "#fff6dc"],
  ["#b45a20", "#eb8d36", "#ffb669", "#ffd5a0", "#fff0ce"],
];

const incShape =
  "M-8 24 L8 24 L8.6 56 Q8.8 64 4.7 71 " +
  "Q2.9 74 2.4 79 Q5.3 82 2.3 85 Q0 87 -2.6 85 " +
  "Q-5.2 82 -2.4 79 Q-2.9 74 -4.7 71 " +
  "Q-8.8 64 -8.6 56Z";

export function drawIncandescent(palette: Palette, colorIndex: number, id: string): Artwork {
  const svg = new SvgDefinitions(id);
  const warm = palette === "warm";
  const ice = palette === "ice";
  const c = warm
    ? clearGlass
    : ice
      ? ["#527eaa", "#76b3e9", "#a3d7ff", "#d2eeff", "#f3fcff"]
      : incPal[colorIndex];

  const glass = svg.linearGradient("glass", [
    [0, c[0], 0.35],
    [0.055, c[2], 0.65],
    [0.105, c[4], 0.94],
    [0.15, c[3], 0.66],
    [0.21, c[1], 0.43],
    [0.29, c[0], 0.35],
    [0.46, c[0], 0.19],
    [0.62, c[1], 0.22],
    [0.77, c[2], 0.38],
    [0.87, c[3], 0.7],
    [0.93, c[4], 0.85],
    [0.97, c[1], 0.56],
    [1, c[0], 0.28],
  ]);

  const a = warm ? ["#ffe1a3", "#ffca76", "#ffb34f"] : [c[3], c[2], c[1]];

  const e = warm ? ["#fff9e7", "#fff0c9", "#ffd78d", "#e8ac5b"] : [c[4], c[3], c[2], c[1]];

  const halo = svg.radialGradient("halo", [
    [0, a[0], 0.8],
    [0.3, a[1], 0.52],
    [0.65, a[2], 0.13],
    [1, a[2], 0],
  ]);

  const core = svg.radialGradient(
    "core",
    [
      [0, e[0]],
      [0.12, e[1], 0.98],
      [0.3, e[2], 0.88],
      [0.55, e[3], 0.52],
      [1, e[3], 0],
    ],
    'cx=".46" cy=".43" r=".6"',
  );

  const shine = svg.linearGradient(
    "shine",
    [
      [0, c[4], 0.2],
      [0.13, c[4], 0.95],
      [0.5, c[3], 0.82],
      [0.8, c[3], 0.38],
      [1, c[2], 0],
    ],
    true,
  );

  const shoulder = svg.radialGradient("shoulder", [
    [0, c[4], 0.8],
    [0.3, c[3], 0.4],
    [0.75, c[1], 0.13],
    [1, c[1], 0],
  ]);

  svg.defineClip(incShape);

  const base = path(incShape, glass);

  const lit =
    ellipse(45, 37, 37, halo) +
    svg.clip(
      ellipse(43, 11.5, 28, core) +
        ellipse(61, 8.4, 6, shoulder, 0.65) +
        ellipse(82.2, 2.8, 2.7, shoulder, 1, -0.8),
    );

  const front =
    path(
      "M-7.3 25 L-7.6 56 Q-7.6 64 -4.5 69 Q-3.2 71 -2.6 74 Q-3.6 67 -4.7 62 Q-5.6 56 -5.4 25Z",
      shine,
    ) +
    stroke("M-6.8 28 L-7 52 Q-7.1 61 -5.2 65", c[4], 0.85, 0.6) +
    path("M6.8 26 L7.4 56 Q7.4 63 4.3 70 Q3.1 73 2.8 76 Q4.1 65 4.8 57 L4.9 26Z", shine, 0.58) +
    stroke("M-8 24 Q0 29 8 24", c[3], 0.7, 0.65) +
    stroke("M-7.9 58 Q-1 64 7.8 58", c[3], 0.65, 0.38) +
    stroke("M-6.5 63 Q-5.3 68 -3.5 71", c[4], 0.66, 0.9) +
    stroke("M-2.8 81.5 Q-2 80.2 -.4 80.8", c[4], 0.65, 0.86) +
    `<rect x="-13.5" width="27" height="22" rx="2.3"
        fill="#294b37"/>
       <path d="M-6.5 3V19 M0 3V19 M6.5 3V19"
        stroke="#50735b" stroke-width="1.7"/>
       <rect x="-15" y="21" width="30" height="6.5"
        rx="1.8" fill="#40664c"/>`;

  return { defs: svg.defs, base, lit, front };
}
