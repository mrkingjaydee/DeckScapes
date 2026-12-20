import type { BulbType, HangingStyle, Layout, Palette } from "./lightsTypes";
import { stroke } from "./artwork/svgHelpers";
import { artwork } from "./lightsArtwork";

const cache = new Map<string, Layout>();
let serial = 0;

export function createLayout(type: BulbType, style: HangingStyle, palette: Palette): Layout {
  const key = `${type}:${style}:${palette}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const prefix = `ds${++serial}_`;
  const fairy = type === "fairy";
  const count = fairy ? 45 : type === "c9" ? 18 : 24;
  const W = 720;
  const scale = fairy ? 0.3135 : 0.48;
  const definitions: string[] = [];
  const parts: string[] = [];
  const colors = new Set<number>();

  // Smooth asymmetric, full-width cord geometry.
  const loosePoints = [
    [0, 0],
    [85, 12],
    [165, 36],
    [240, 29],
    [320, 5],
    [390, 0],
    [470, 13],
    [550, 37],
    [630, 26],
    [720, 0],
  ];

  function looseCord(x: number) {
    const px = Math.max(0, Math.min(720, (x / W) * 720));

    let i = 0;

    while (i < loosePoints.length - 2 && px > loosePoints[i + 1][0]) i++;

    const a = loosePoints[i];
    const b = loosePoints[i + 1];

    const prev = loosePoints[Math.max(0, i - 1)];
    const next = loosePoints[Math.min(loosePoints.length - 1, i + 2)];

    const w = b[0] - a[0];
    const t = (px - a[0]) / w;
    const t2 = t * t;
    const t3 = t2 * t;

    const m0 = (b[1] - prev[1]) / (b[0] - prev[0]);
    const m1 = (next[1] - a[1]) / (next[0] - a[0]);

    return Math.max(
      0,
      (2 * t3 - 3 * t2 + 1) * a[1] +
        (t3 - 2 * t2 + t) * w * m0 +
        (-2 * t3 + 3 * t2) * b[1] +
        (t3 - t2) * w * m1,
    );
  }

  function cord(x: number) {
    if (style === "roof") return 1;
    if (style === "natural") {
      return looseCord(x);
    }
    return 25 * Math.abs(Math.sin((Math.PI * x) / (W / 4)));
  }

  // Three full-width fairy-light swags.
  function fairyCord(x: number, s: number) {
    const u = x / W;
    const sag = 4 * u * (1 - u);
    let y: number;

    if (s === 0) {
      y = 28 + 42 * sag + 3 * Math.sin(2 * Math.PI * u) * sag;
    } else if (s === 1) {
      y = 41 + 77 * sag * (0.78 + 0.45 * u) - 1.5 * Math.sin(2 * Math.PI * u) * sag;
    } else {
      y = 55 + 17 * sag + 9 * Math.sin(Math.PI * u) * sag;
    }

    return y * 0.82;
  }

  for (let s = 0; s < (fairy ? 3 : 1); s++) {
    for (let strand = 0; strand < 2; strand++) {
      let d = "";
      for (let x = 0; x <= W; x += 2) {
        const y = fairy
          ? fairyCord(x, s) + 0.72 * Math.sin(x / 2.7 + strand * Math.PI)
          : cord(x) +
            0.67 *
              Math.sin(x / 1.92 + strand * Math.PI) *
              (style === "natural" ? Math.min(1, x / 4, (W - x) / 4) : 1);

        d += `${x === 0 ? "M" : "L"}${x} ${y.toFixed(2)} `;
      }

      parts.push(
        stroke(
          d,
          fairy ? ["#93603e", "#cf9763"][strand] : ["#294b34", "#52714b"][strand],
          fairy ? 0.85 : 0.82,
        ),
      );
    }
  }

  for (let i = 0; i < count; i++) {
    const s = i % 3;

    const x = fairy
      ? ((Math.floor(i / 3) + 0.23 + s * 0.33) * W) / (count / 3)
      : ((i + 0.5) * W) / count;

    const y = fairy ? fairyCord(x, s) : cord(x);

    const angle = fairy
      ? (Math.atan2(fairyCord(x + 1, s) - fairyCord(x - 1, s), 2) * 180) / Math.PI
      : style === "roof"
        ? 0
        : style === "natural"
          ? Math.sin(i * 4.7) * 4
          : 12 * Math.cos((Math.PI * x) / (W / 4));

    const k =
      palette === "redgreen" ? i % 2 : palette === "ice" ? 2 : palette === "warm" ? 0 : i % 5;

    const id = prefix + k + "_";

    if (!colors.has(k)) {
      colors.add(k);
      const a = artwork(type, palette, k, id);

      definitions.push(
        a.defs,
        `<g id="${id}base">${a.base}</g>`,
        `<g id="${id}lit">${a.lit}</g>`,
        `<g id="${id}front">${a.front}</g>`,
      );
    }

    parts.push(`
      <g transform="translate(${x} ${y})
        rotate(${angle}) scale(${scale})">
        <use href="#${id}base"/>
        <use href="#${id}lit" data-emission="${i}"/>
        <use href="#${id}front"/>
      </g>`);
  }

  const result = {
    markup: `<svg xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 720 112"
      width="100%" height="100%">
      <defs>${definitions.join("")}</defs>
      ${parts.join("")}
    </svg>`,
    count,
  };

  cache.set(key, result);

  // Bound cache size.
  if (cache.size > 16) {
    const first = cache.keys().next().value;
    if (first !== undefined) cache.delete(first);
  }

  return result;
}
