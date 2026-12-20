import { motifs } from "./snowbankMotifs";

export type SnowbankFormat = "portrait" | "extended";
type Hanging = {
  motif: (typeof motifs)[number];
  left: number;
  right: number;
  gap: number;
  depth: number;
  mirror: boolean;
  delay: number;
};
type Point = [number, number];
type Cubic = [Point, Point, Point, Point];
type Tag = "top" | "base" | "cap" | number;
type Piece = { curve: Cubic; tag: Tag };
type Plan = {
  deposits: ReturnType<typeof depositPlan>;
  hangings: Hanging[];
  pieces?: Piece[];
};
type Deposits = ReturnType<typeof activeDeposits>;

const clamp = (v: number) => Math.max(0, Math.min(1, v));

const smooth = (v: number) => {
  v = clamp(v);
  return v * v * (3 - 2 * v);
};

const random = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const fmt = (v: number) => v.toFixed(5);
const gradient =
  '<linearGradient id="snow" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#ffffff"/><stop offset="40%" stop-color="#f7fbff"/><stop offset="75%" stop-color="#dceaf6"/><stop offset="100%" stop-color="#adc7de"/></linearGradient>';

function baseWidth(motif: Hanging["motif"]) {
  if (motif.weight >= 2) return 118;
  if (motif.weight >= 1.5) return 105;
  return motif.start - motif.end > 150 ? 74 : 48;
}

function hangingPlan(seed: number, format: SnowbankFormat) {
  const placed: Hanging[] = [];
  const budget = format === "portrait" ? 3.4 : 4.4;
  const limit = format === "portrait" ? 3 : 4;
  const target = 1 + Math.floor(random(seed + 73) * limit);
  let used = 0;
  for (let attempt = 0; attempt < 40 && placed.length < target; attempt++) {
    const attemptSeed = seed + attempt * 83;
    const index = Math.floor(random(attemptSeed + 11) * motifs.length);
    const motif = motifs[index];
    if (used + motif.weight > budget) continue;
    const width = baseWidth(motif) + random(attemptSeed + 12) * (motif.weight >= 2 ? 47 : 32);
    const left = 58 + random(attemptSeed + 13) * (239 - width);
    const right = left + width;
    const gap = motif.weight >= 2 ? 22 : 13;
    if (
      !placed.every(
        (other) =>
          right + Math.max(gap, other.gap) <= other.left ||
          left >= other.right + Math.max(gap, other.gap),
      )
    )
      continue;
    placed.push({
      motif,
      left,
      right,
      gap,
      depth: 0.66 + random(attemptSeed + 15) * 0.22,
      mirror: random(attemptSeed + 16) > 0.5,
      delay: 0.38 + random(attemptSeed + 22) * 0.17,
    });
    used += motif.weight;
  }
  return placed.sort((other, b) => b.right - other.right);
}

function depositPlan(seed: number) {
  const roll = random(seed + 1);
  const count = roll < 0.4 ? 2 : roll < 0.8 ? 3 : 4;
  const first = Math.floor(random(seed + 19) * count);
  const centers = Array.from({ length: count }, (_, j) => {
    const depositSeed = seed + j * 43;
    return {
      center: 24 + (312 * (j + 0.15 + random(depositSeed + 5) * 0.7)) / count,
      type: Math.floor(random(depositSeed + 6) * 4),
      delay: j === first ? 0 : 0.04 + random(depositSeed + 9) * 0.21,
    };
  });
  return centers.map((deposit, i) => ({
    ...deposit,
    minLeft: i === 0 ? 12 : (centers[i - 1].center + deposit.center) / 2 - 8,
    maxRight: i === centers.length - 1 ? 348 : (centers[i + 1].center + deposit.center) / 2 + 8,
  }));
}

function plan(seed: number, format: SnowbankFormat): Plan {
  return { deposits: depositPlan(seed), hangings: hangingPlan(seed, format) };
}

function motifSegments(hanging: Hanging) {
  const motif = hanging.motif;
  const scaleX = (x: number) =>
    hanging.left + ((x - motif.end) / (motif.start - motif.end)) * (hanging.right - hanging.left);
  const scaleY = (y: number) => 35 + (y - 35) * hanging.depth;
  if (!hanging.mirror)
    return motif.segments.map((s) => s.map((v, k) => (k % 2 ? scaleY(v) : scaleX(v))));
  const points = motif.segments.map((s, j) => ({
    start: j === 0 ? [motif.start, 35] : motif.segments[j - 1].slice(4),
    s,
  }));
  return points
    .reverse()
    .map((q) =>
      [q.s[2], q.s[3], q.s[0], q.s[1], ...q.start].map((v, k) =>
        k % 2 ? scaleY(v) : hanging.left + hanging.right - scaleX(v),
      ),
    );
}

function activeDeposits(layout: Plan, progress: number) {
  return layout.deposits
    .map((deposit) => {
      const growth = clamp((progress - deposit.delay) / (1 - deposit.delay));
      const opening = smooth(growth / 0.045);
      const width =
        8 * opening + ([30, 65, 110, 195][deposit.type] - 8) * smooth((growth - 0.045) / 0.955);
      const spread = smooth((progress - 0.48) / 0.52);
      const initialLeft = deposit.center - width / 2;
      const initialRight = deposit.center + width / 2;
      return {
        ...deposit,
        growth,
        left: initialLeft + (Math.min(initialLeft, deposit.minLeft) - initialLeft) * spread,
        right: initialRight + (Math.max(initialRight, deposit.maxRight) - initialRight) * spread,
        activation: smooth(growth / 0.12),
      };
    })
    .filter((deposit) => deposit.growth > 0);
}

function coverageAt(deposits: Deposits, x: number) {
  let empty = 1;
  for (const deposit of deposits) {
    if (x <= deposit.left || x >= deposit.right) continue;
    const shoulder = Math.min(8, (deposit.right - deposit.left) * 0.24);
    const t = clamp(Math.min(x - deposit.left, deposit.right - x) / Math.max(0.00001, shoulder));
    const cap = Math.sqrt(Math.max(0, 1 - (1 - t) ** 2));
    empty *= 1 - cap * deposit.activation;
  }
  return 1 - empty;
}

// Exact cubic subdivision (de Casteljau), then continuous vertical deformation of the control net.
function split(s: Cubic): [Cubic, Cubic] {
  const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const [a, b, c, d] = s;
  const ab = mid(a, b);
  const bc = mid(b, c);
  const cd = mid(c, d);
  const abc = mid(ab, bc);
  const bcd = mid(bc, cd);
  const m = mid(abc, bcd);
  return [
    [a, ab, abc, m],
    [m, bcd, cd, d],
  ];
}

function subdivide(s: Cubic, out: Cubic[]) {
  const xs = s.map((q) => q[0]);
  const ys = s.map((q) => q[1]);
  if (Math.max(...xs) - Math.min(...xs) > 1.5 || Math.max(...ys) - Math.min(...ys) > 5) {
    for (const t of split(s)) subdivide(t, out);
  } else out.push(s);
}

function prepare(layout: Plan) {
  const pieces: Piece[] = [];
  let at: Point = [36, 8];
  const addCurve = (values: number[], tag: Tag) => {
    const s: Cubic = [at, [values[0], values[1]], [values[2], values[3]], [values[4], values[5]]];
    const sub: Cubic[] = [];
    subdivide(s, sub);
    for (const q of sub) pieces.push({ curve: q, tag });
    at = s[3];
  };
  const addLine = (x: number, tag: Tag) => {
    const [a, y] = at;
    addCurve([a + (x - a) / 3, y, a + (2 * (x - a)) / 3, y, x, y], tag);
  };
  addLine(324, "top");
  addCurve([334, 8, 338, 22, 338, 34], "cap");
  addCurve([338, 48, 331, 50, 321, 46], "cap");
  addCurve([313, 42.8, 312, 35, 302, 35], "cap");
  layout.hangings.forEach((a, i) => {
    addLine(a.right, "base");
    for (const s of motifSegments(a)) addCurve(s, i);
  });
  addLine(53, "base");
  addCurve([43, 35, 38, 48, 29, 48], "cap");
  addCurve([23, 48, 22, 41, 22, 34], "cap");
  addCurve([22, 22, 26, 8, 36, 8], "cap");
  return pieces;
}

// A corner or hanging starts growing once the surrounding snow reaches it.
// Both thresholds are computed once for each seeded layout.
function firstContact(reached: (progress: number) => boolean) {
  let low = 0;
  let high = 1;
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2;
    if (reached(middle)) high = middle;
    else low = middle;
  }
  return high;
}

const cornerContacts = new WeakMap<Plan, number[]>();

function contactTimes(layout: Plan) {
  let result = cornerContacts.get(layout);
  if (result) return result;
  const contact = (right: boolean) =>
    firstContact((progress) =>
      activeDeposits(layout, progress).some((deposit) =>
        right ? deposit.right >= 336 : deposit.left <= 24,
      ),
    );
  result = [contact(false), contact(true)];
  cornerContacts.set(layout, result);
  return result;
}

function cornerGrowth(layout: Plan, p: number, right: boolean) {
  const t = contactTimes(layout)[right ? 1 : 0];
  const g = p === 1 ? 1 : clamp((p - t) / Math.max(1e-8, 1 - t));
  return smooth(g);
}

// Wait until neighboring deposits cover the entire attachment.
const hangingStartCache = new WeakMap<Plan, number[]>();

function hangingStarts(layout: Plan) {
  let cached = hangingStartCache.get(layout);
  if (cached) return cached;
  cached = layout.hangings.map((a) => {
    const center = (a.left + a.right) / 2;
    let seam = 0;
    for (let i = 1; i < layout.deposits.length - 1; i++) {
      const mid = (j: number) => (layout.deposits[j].center + layout.deposits[j + 1].center) / 2;
      if (Math.abs(mid(i) - center) < Math.abs(mid(seam) - center)) seam = i;
    }
    const ready = (p: number) => {
      const deposits = activeDeposits(layout, p);
      const core = (d: Deposits[number]) => {
        const shoulder = Math.min(2, (d.right - d.left) * 0.12);
        return [d.left + shoulder, d.right - shoulder];
      };
      const left = deposits.find((d) => d.center === layout.deposits[seam].center);
      const right = deposits.find((d) => d.center === layout.deposits[seam + 1].center);
      if (
        !left ||
        !right ||
        left.activation < 1 ||
        right.activation < 1 ||
        core(left)[1] + 1e-9 < core(right)[0]
      )
        return false;
      const intervals = deposits
        .filter((d) => d.activation === 1)
        .map(core)
        .sort((x, y) => x[0] - y[0]);
      let end = a.left;
      for (const [l, r] of intervals) {
        if (r < end) continue;
        if (l > end + 1e-9) return false;
        end = Math.max(end, r);
        if (end >= a.right - 1e-9) return true;
      }
      return false;
    };
    return Math.max(a.delay, firstContact(ready));
  });
  hangingStartCache.set(layout, cached);
  return cached;
}

function render(layout: Plan, progress: number, fullness: number) {
  progress = clamp(progress);
  if (progress === 0) return "";
  const deposits = activeDeposits(layout, progress);
  const height = 0.12 + 0.88 * smooth(progress);
  const thickness = 2 * smooth(progress / 0.12) * (1 - smooth((progress - 0.42) / 0.48));
  const depths = hangingStarts(layout).map((start) => {
    return progress === 1 ? 1 : smooth((progress - start) / Math.max(1e-8, 1 - start));
  });
  const leftCorner = cornerGrowth(layout, progress, false);
  const rightCorner = cornerGrowth(layout, progress, true);
  const cachedCoverage = new Map<number, number>();
  const coverage = (x: number) => {
    let v = cachedCoverage.get(x);
    if (v === undefined) {
      v = coverageAt(deposits, progress < 1 ? Math.max(24, Math.min(336, x)) : x);
      cachedCoverage.set(x, v);
    }
    return v;
  };
  const fullnessFactor = clamp(fullness);
  const move = (q: Point, tag: Tag) => {
    const [x, y] = q;
    const coverageHere = coverage(x);
    let offsetY;
    if (y < 35) offsetY = (y - 35) * height * coverageHere;
    else if (typeof tag === "number") offsetY = (y - 35) * depths[tag] + thickness * coverageHere;
    else if (tag === "cap")
      offsetY =
        (y - 35) *
          height *
          coverageHere *
          (progress === 1 ? 1 : x < 180 ? leftCorner : rightCorner) +
        thickness * coverageHere * smooth((y - 33) / 3);
    else offsetY = thickness * coverageHere;
    const shiftedY = 35 + offsetY;
    const shiftedX =
      x < 24 ? 24 + (x - 24) * leftCorner : x > 336 ? 336 + (x - 336) * rightCorner : x;
    if (shiftedY >= 35) return [shiftedX, shiftedY];
    return [
      shiftedX + (180 - shiftedX) * (4 / 144) * (1 - fullnessFactor) * smooth((35 - shiftedY) / 27),
      35 + offsetY * (1 + (fullnessFactor * 3) / 27),
    ];
  };
  const pieces = (layout.pieces ??= prepare(layout));
  const precision = progress === 1 ? fmt : (v: number) => v.toFixed(2);
  let d = "M" + move(pieces[0].curve[0], pieces[0].tag).map(precision).join(" ");
  for (const { curve, tag } of pieces)
    d +=
      " C" +
      curve
        .slice(1)
        .flatMap((v) => move(v, tag))
        .map(precision)
        .join(" ");
  return d + " Z";
}

export const SnowbankRenderer = { plan, render, gradient };
