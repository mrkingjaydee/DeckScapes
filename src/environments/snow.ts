import { createSnowSprites, type SnowSpriteKind } from "./snowSprites";

let intensity = 50;

export function setSnowIntensity(value: number) {
  intensity = Math.max(10, Math.min(100, value));
}

type Flake = {
  x: number;
  y: number;
  radius: number;
  speed: number;
  phase: number;
  opacity: number;
  drift: number;
  rotation: number;
  spin: number;
  sprite: SnowSpriteKind;
  windFactor: number;
  turbulenceFactor: number;
  fallBoost: number;
};

export function startSnow(doc: Document): () => void {
  const view = doc.defaultView;
  if (!view) return () => {};
  const win = view;

  const canvas = doc.createElement("canvas");

  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "9999"
  });

  canvas.setAttribute("aria-hidden", "true");

  const context = canvas.getContext("2d");
  if (!context) return () => {};
  const ctx = context;

  doc.body.appendChild(canvas);

  const sprites = createSnowSprites(doc);

  let width = 0;
  let height = 0;

  const resize = () => {
    width = win.innerWidth;
    height = win.innerHeight;
    canvas.width = Math.round(width);
    canvas.height = Math.round(height);

    ctx.setTransform(
      canvas.width / Math.max(1, width),
      0,
      0,
      canvas.height / Math.max(1, height),
      0,
      0
    );

    ctx.imageSmoothingEnabled = true;
  };

  resize();
  win.addEventListener("resize", resize);

  function randomSprite(): SnowSpriteKind {
    const roll = Math.random();

    if (roll < 0.6) return Math.floor(Math.random() * 4) as SnowSpriteKind;
    if (roll < 0.8) return (4 + Math.floor(Math.random() * 2)) as SnowSpriteKind;
    return (6 + Math.floor(Math.random() * 2)) as SnowSpriteKind;
  }

  function createGroupFactors() {
    const group = Math.random();

    if (group < 0.20)
      return { windFactor: 0.12, turbulenceFactor: 0.08, fallBoost: 0.35 };
    if (group < 0.52)
      return { windFactor: 1.15, turbulenceFactor: 0.45, fallBoost: 1.5 };
    if (group < 0.80)
      return { windFactor: 0.22, turbulenceFactor: 0.25, fallBoost: 3.0 };

    return { windFactor: 0.65, turbulenceFactor: 1.35, fallBoost: 1.5 };
  }

  function createFlake(): Flake {
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 0.8 + Math.random() * 2.4,
      speed: 15 + Math.random() * 40,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.35 + Math.random() * 0.65,
      drift: 0.5 + Math.random(),
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.8,
      sprite: randomSprite(),
      ...createGroupFactors()
    };
  }

  const flakes: Flake[] = [];

  let frame = 0;
  let previous = 0;
  let level = intensity;
  let wind = 0;
  let gust = 0;
  let gustTarget = 0;
  let nextGust = 0;
  let gustResponse = 1.5;

  const frameInterval = 1000 / 60;
  let lastRender = 0;

  function animate(time: number) {
    frame = 0;
    if (doc.hidden) return;

    if (lastRender && time - lastRender < frameInterval - 1) {
      frame = win.requestAnimationFrame(animate);
      return;
    }

    lastRender = time - ((time - lastRender) % frameInterval);

    const dt = previous
      ? Math.min((time - previous) / 1000, 0.05)
      : 0.016;

    previous = time;

    level += (intensity - level) * Math.min(1, dt * 3);

    const storm = Math.pow(Math.max(0, (level - 50) / 50), 2);

    if (time >= nextGust) {
      gustTarget = Math.random() < 0.15
        ? 0
        : (Math.random() < 0.5 ? -1 : 1) *
          (60 + Math.random() * 240);

      gustResponse = 0.7 + Math.random() * 4.0;
      nextGust = time + 600 + Math.random() * 6500;
    }

    gust += (gustTarget - gust) * Math.min(1, dt * gustResponse);

    const targetWind = gust * storm;

    wind += (targetWind - wind) * Math.min(1, dt * 2.2);

    const count = Math.round(
      level <= 50
        ? 12 + level * 1.76
        : level <= 75
          ? 100 + (level - 50) * 5
          : 225 + (level - 75) * 11
    );

    while (flakes.length < count) {
      flakes.push(createFlake());
    }

    if (flakes.length > count) {
      flakes.length = count;
    }

    ctx.clearRect(0, 0, width, height);

    const stormActive = storm > 0;
    const baseFall = 0.75 + level / 200;
    const driftTime = time * 0.001;
    const localTime = time * 0.0018;
    const turbulenceTimeX = time * 0.0031;
    const turbulenceTimeY = time * 0.0023;
    const scaleX = canvas.width / Math.max(1, width);
    const scaleY = canvas.height / Math.max(1, height);

    for (const flake of flakes) {
      let turbulenceX = 0;
      let turbulenceY = 0;
      let stormSpin = 0;

      if (stormActive) {
        const localPhase =
          flake.x * 0.009 +
          flake.y * 0.007 +
          localTime;

        const phase = localPhase + flake.phase * 0.4;

        turbulenceX =
          Math.sin(phase) * 110 +
          Math.cos(turbulenceTimeX + flake.phase) * 65;

        turbulenceY =
          Math.cos(phase) * 90 +
          Math.sin(turbulenceTimeY + flake.phase) * 55;

        stormSpin =
          Math.sin(localPhase + flake.phase) * storm * 3.5;
      }

      flake.y += (
        flake.speed *
          (baseFall + storm * flake.fallBoost) +
        turbulenceY * storm * flake.turbulenceFactor
      ) * dt;

      flake.x += (
        Math.sin(driftTime + flake.phase) * 12 +
        wind * flake.drift * flake.windFactor +
        turbulenceX * storm * flake.turbulenceFactor
      ) * dt;

      flake.rotation += (flake.spin + stormSpin) * dt;

      if (flake.y < -15) flake.y = height + 10;

      if (flake.y > height + 10) {
        flake.y = -10;
        flake.x = Math.random() * width;
        flake.sprite = randomSprite();
      }

      if (flake.x < -10) flake.x = width + 10;
      if (flake.x > width + 10) flake.x = -10;

      const spriteIndex = flake.sprite;
      let sizeMultiplier = 3.2;
      let alpha = flake.opacity;

      if (spriteIndex === 4 || spriteIndex === 5) {
        sizeMultiplier = 4.5;
      } else if (spriteIndex === 6 || spriteIndex === 7) {
        sizeMultiplier = 4.2;
        alpha *= 0.9;
      }

      const size = flake.radius * sizeMultiplier;
      const sprite = sprites[spriteIndex];

      const cos = Math.cos(flake.rotation);
      const sin = Math.sin(flake.rotation);

      ctx.setTransform(
        scaleX * cos,
        scaleY * sin,
        -scaleX * sin,
        scaleY * cos,
        scaleX * flake.x,
        scaleY * flake.y
      );

      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
    }

    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    ctx.globalAlpha = 1;

    frame = win.requestAnimationFrame(animate);
  }

  function syncVisibility() {
    if (doc.hidden) {
      win.cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      lastRender = 0;
    } else if (!frame) {
      frame = win.requestAnimationFrame(animate);
    }
  }

  doc.addEventListener("visibilitychange", syncVisibility);
  syncVisibility();

  return () => {
    doc.removeEventListener("visibilitychange", syncVisibility);
    win.cancelAnimationFrame(frame);
    win.removeEventListener("resize", resize);
    canvas.remove();
  };
}
