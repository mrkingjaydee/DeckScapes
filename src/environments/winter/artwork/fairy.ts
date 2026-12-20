import type { Artwork, Palette } from "../lightsTypes";
import { SvgDefinitions, ellipse, path, stroke } from "./svgHelpers";

export function drawFairy(palette: Palette, colorIndex: number, id: string): Artwork {
  const svg = new SvgDefinitions(id);
  const warm = palette === "warm";
  const ice = palette === "ice";
  const c = warm
    ? "#ffdb8a"
    : ice
      ? "#80ccff"
      : ["#ff344b", "#24ef75", "#327aff", "#ffdf43", "#ff922b"][colorIndex];

  const resin = svg.linearGradient(
    "resin",
    [
      [0, "#e6edf0", 0.75],
      [0.24, "#fff", 0.85],
      [0.46, "#c6d5dc", 0.13],
      [0.72, "#b6c7ce", 0.23],
      [1, "#edf4f8", 0.65],
    ],
    true,
  );

  const halo = svg.radialGradient("halo", [
    [0, warm ? "#fff5d1" : c, 0.65],
    [0.27, c, 0.4225],
    [0.6, warm ? "#ffbf65" : c, 0.1235],
    [1, c, 0],
  ]);

  const base =
    path(
      "M-10 0 Q-9 -4 -5 -5.5 Q0 -7 5 -5.5 " + "Q9 -4 10 0 Q9 4 5 5.5 Q0 7 -5 5.5 " + "Q-9 4 -10 0Z",
      resin,
    ) +
    `<rect x="-3" y="-2" width="6" height="4"
      rx=".7" fill="#dbcda0" opacity=".8"/>`;

  const lit =
    ellipse(0, 36, 36, halo) + ellipse(0, 9, 5.5, c, 0.85) + ellipse(0, 4, 2.6, "#fffdf0");

  const front = stroke("M-8 -2 Q-5 -5 2 -4.8", "#fff", 0.8, 0.8);
  return { defs: svg.defs, base, lit, front };
}
