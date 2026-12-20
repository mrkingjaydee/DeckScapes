export interface FrostController {
  setTarget(value: number, duration: number): void;
  destroy(): void;
}

export function startFrost(doc: Document, initial: number): FrostController {
  const view = doc.defaultView;

  const noop = {
    setTarget() {},
    destroy() {},
  };

  if (!view || !doc.body) return noop;
  const win = view;

  const canvas = doc.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return noop;
  const ctx = context;

  canvas.setAttribute("aria-hidden", "true");
  canvas.setAttribute("data-deckscapes-frost", "");

  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "4998",
    contain: "strict",
  });

  doc.body.appendChild(canvas);

  let current = initial;
  let target = initial;
  let origin = initial;
  let started = 0;
  let duration = 0;
  let frame = 0;
  let lastDraw = -100;
  let disposed = false;
  let growthProgress = 1;
  let width = 640;
  let height = 400;

  const randomCache = new Map<number, number>();

  function rand(n: number) {
    const cached = randomCache.get(n);
    if (cached !== undefined) return cached;
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    const result = v - Math.floor(v);
    if (randomCache.size < 20000) randomCache.set(n, result);
    return result;
  }

  function drawCrystal(c: CanvasRenderingContext2D, seed: number, size: number, weight: number) {
    c.strokeStyle = "#b4d0df";
    c.lineWidth = weight * 0.8;
    c.lineCap = "round";

    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(size * 0.04, size * 0.45, size * 0.09, size);
    c.stroke();

    // Fine, irregular side branches.
    for (let j = 0; j < 9; j++) {
      const bx = (size * 0.09 * (j + 1)) / 10;
      const by = (size * (j + 1)) / 11;

      for (const sign of [-1, 1]) {
        c.strokeStyle = "#c2deea";
        c.lineWidth = weight * 0.48;

        c.beginPath();
        c.moveTo(bx, by);

        c.lineTo(
          bx + sign * size * (0.09 + rand(seed + j + sign) * 0.18) * (1 - j / 11),
          by + size * (0.13 + rand(seed + j + 30) * 0.16) * (1 - j / 11),
        );

        c.stroke();

        c.strokeStyle = "#b5cfdc";
        c.lineWidth = 0.25;

        c.beginPath();
        c.moveTo(bx, by);
        c.lineTo(bx + sign * size * 0.07 * (1 - j / 11), by + size * 0.2 * (1 - j / 11));
        c.stroke();
      }
    }
  }

  // Retain each crystal’s local origin when caching its sprite.
  const crystalCache = new Map<
    number,
    { image: HTMLCanvasElement; left: number; top: number; w: number; h: number }
  >();
  function crystalSprite(seed: number, size: number, weight: number, opacity: number) {
    const cached = crystalCache.get(seed);
    if (cached) return cached;
    const left = -Math.ceil(size * 0.4 + 3),
      top = -3;
    const w = Math.ceil(size * 0.8 + 6),
      h = Math.ceil(size * 1.25 + 6);
    const image = doc.createElement("canvas");
    const resolution = 4;
    image.width = w * resolution;
    image.height = h * resolution;
    const c = image.getContext("2d");
    if (!c) return undefined;
    c.setTransform(resolution, 0, 0, resolution, -left * resolution, -top * resolution);
    c.globalAlpha = opacity * 0.64;
    drawCrystal(c, seed, size, weight);
    const sprite = { image, left, top, w, h };
    crystalCache.set(seed, sprite);
    return sprite;
  }

  function createHaze(c: CanvasRenderingContext2D) {
    const haze = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    haze.addColorStop(0, "rgba(181,207,223,.58)");
    haze.addColorStop(0.25, "rgba(160,196,216,.35)");
    haze.addColorStop(0.6, "rgba(159,197,218,.12)");
    haze.addColorStop(1, "rgba(159,197,218,0)");
    return haze;
  }

  // Use cached sprites while animating and draw the final frame at full detail.
  let hazeSprite: HTMLCanvasElement | undefined;
  function getHazeSprite() {
    if (hazeSprite) return hazeSprite;
    const image = doc.createElement("canvas");
    image.width = image.height = 256;
    const c = image.getContext("2d");
    if (!c) return undefined;
    c.translate(128, 128);
    c.scale(128, 128);
    const haze = createHaze(c);
    c.fillStyle = haze;
    c.beginPath();
    c.arc(0, 0, 1, 0, Math.PI * 2);
    c.fill();
    hazeSprite = image;
    return image;
  }

  function drawHaze(
    c: CanvasRenderingContext2D,
    side: number,
    length: number,
    value: number,
    animated: boolean,
  ) {
    // Irregular frozen condensation.
    // Overlapping soft patches avoid a straight
    // gradient boundary along the screen edges.
    const patches = Math.ceil(length / 24) + 1;

    for (let i = 0; i < patches; i++) {
      const seed = side * 900 + i * 17;
      const x = (i * length) / (patches - 1);
      const variation = 0.65 + rand(seed + 1) * 0.7;

      const depth = (8 + value * 0.52) * variation;

      const spread = (28 + rand(seed + 2) * 28) * (0.65 + value * 0.0035);

      c.save();
      c.translate(x + (rand(seed + 3) - 0.5) * 9, -2);
      c.scale(spread, depth);

      const cachedHaze = animated ? getHazeSprite() : undefined;
      if (cachedHaze) {
        c.globalAlpha = value * 0.0065;
        c.drawImage(cachedHaze, -1, -1, 2, 2);
        c.restore();
        continue;
      }
      const haze = createHaze(c);
      c.globalAlpha = value * 0.0065;
      c.fillStyle = haze;

      c.beginPath();
      c.arc(0, 0, 1, 0, Math.PI * 2);
      c.fill();

      c.restore();
    }
  }

  function drawGrains(c: CanvasRenderingContext2D, side: number, length: number, value: number) {
    // Fine granular ice connecting the crystals.
    const grains = Math.round((length / 640) * 500);

    for (let i = 0; i < grains; i++) {
      const seed = i + side * 700;

      const x = rand(seed + 31) * length;
      const uneven = 0.65 + rand(seed + 83) * 0.7;

      const y = Math.pow(rand(seed + 72), 3) * (4 + value * 0.32) * uneven;

      c.globalAlpha = value * 0.006 * (0.25 + rand(i + 13) * 0.65);

      c.fillStyle = i % 3 === 0 ? "#759eaf" : "#c1dce8";

      c.beginPath();

      c.arc(x, y, 0.18 + rand(seed + 99) * 0.8, 0, Math.PI * 2);

      c.fill();
    }
  }

  function drawCrystals(
    c: CanvasRenderingContext2D,
    side: number,
    length: number,
    value: number,
    animated: boolean,
  ) {
    // Dendritic ice grows directly from the edge.
    const count = Math.round((length / 640) * 100);

    for (let i = 0; i < count; i++) {
      const seed = side * 400 + i * 11;
      const x = rand(seed) * length;

      const size = 8 + Math.pow(rand(seed + 1), 1.7) * 46;

      const lean = (rand(seed + 2) - 0.5) * 65;
      const opacity = 0.3 + rand(seed + 3) * 0.65;
      const weight = 0.35 + rand(seed + 4) * 0.8;

      const delay = rand(seed + 91) * 0.14;

      const localProgress = Math.max(0, Math.min(1, (growthProgress - delay) / (1 - delay)));

      const localEased = localProgress * localProgress * (3 - 2 * localProgress);

      const crystalValue =
        target > origin && growthProgress < 1 ? origin + (target - origin) * localEased : value;

      const growth = (0.18 + crystalValue * 0.011) * Math.min(1, crystalValue / 10);

      c.save();
      c.translate(x, -1);
      c.rotate((lean * Math.PI) / 180);
      c.scale(growth, growth);

      c.globalAlpha = opacity * 0.64 * Math.min(1, crystalValue / 60);

      const sprite = animated ? crystalSprite(seed, size, weight, opacity) : undefined;
      if (sprite) {
        c.globalAlpha = Math.min(1, crystalValue / 60);
        c.drawImage(sprite.image, sprite.left, sprite.top, sprite.w, sprite.h);
      } else {
        drawCrystal(c, seed, size, weight);
      }
      c.restore();
    }
  }

  function draw(value: number, animated = false) {
    const c = ctx;

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);

    if (value <= 0.01) return;

    c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);

    // Four continuous, edge-rooted frost regions.
    for (let side = 0; side < 4; side++) {
      c.save();

      if (side === 1) {
        c.translate(width, 0);
        c.rotate(Math.PI / 2);
      } else if (side === 2) {
        c.translate(width, height);
        c.rotate(Math.PI);
      } else if (side === 3) {
        c.translate(0, height);
        c.rotate(-Math.PI / 2);
      }

      const length = side % 2 === 0 ? width : height;
      drawHaze(c, side, length, value, animated);
      drawGrains(c, side, length, value);
      drawCrystals(c, side, length, value, animated);

      c.restore();
    }

    // Soft crystalline buildup at the corners.
    for (const [x, y] of [
      [0, 0],
      [width, 0],
      [width, height],
      [0, height],
    ]) {
      c.save();
      c.translate(x, y);
      c.scale(22 + value * 0.45, 18 + value * 0.38);

      const glow = c.createRadialGradient(0, 0, 0, 0, 0, 1);

      glow.addColorStop(0, "rgba(190,216,230,.36)");
      glow.addColorStop(0.4, "rgba(170,202,221,.14)");
      glow.addColorStop(1, "rgba(170,202,221,0)");

      c.globalAlpha = value * 0.0095;
      c.fillStyle = glow;

      c.beginPath();
      c.arc(0, 0, 1, 0, Math.PI * 2);
      c.fill();

      c.restore();
    }

    c.globalAlpha = 1;
  }

  function resize() {
    crystalCache.clear();
    width = 640;
    height = (640 * win.innerHeight) / Math.max(1, win.innerWidth);

    // Limit canvas resolution for efficiency.
    const w = Math.min(1280, win.innerWidth);
    const h = Math.round((w * win.innerHeight) / Math.max(1, win.innerWidth));

    canvas.width = Math.max(1, w);
    canvas.height = Math.max(1, h);

    draw(current);
  }

  function animate(now: number) {
    frame = 0;

    if (disposed) return;

    const progress = Math.min(1, (now - started) / Math.max(1, duration));

    const eased = progress * progress * (3 - 2 * progress);

    growthProgress = target > origin ? progress : 1;

    current = origin + (target - origin) * eased;

    // Frost only needs approximately 30 FPS
    // while transitioning.
    if (now - lastDraw >= 33 || progress >= 1) {
      draw(current, progress < 1);
      lastDraw = now;
    }

    if (progress < 1) {
      frame = win.requestAnimationFrame(animate);
    } else {
      current = target;

      if (current === 0) {
        canvas.style.display = "none";
      }
    }
  }

  win.addEventListener("resize", resize);
  resize();

  return {
    setTarget(value, durationMs) {
      if (disposed) return;

      const next = Math.max(0, Math.min(100, value));

      if (next === target) return;

      if (frame) {
        win.cancelAnimationFrame(frame);
        frame = 0;
      }

      const increasingIntensity = target > 0 && next > target && durationMs === 1500;

      origin = current;
      target = next;
      started = win.performance.now();

      duration = increasingIntensity ? 4000 : durationMs;

      growthProgress = duration > 0 && target > origin ? 0 : 1;

      canvas.style.display = "block";

      if (durationMs <= 0) {
        growthProgress = 1;
        current = target;
        draw(current);

        if (current === 0) canvas.style.display = "none";

        return;
      }

      frame = win.requestAnimationFrame(animate);
    },

    destroy() {
      disposed = true;

      if (frame) win.cancelAnimationFrame(frame);

      win.removeEventListener("resize", resize);
      crystalCache.clear();
      randomCache.clear();
      hazeSprite = undefined;
      canvas.remove();
    },
  };
}
