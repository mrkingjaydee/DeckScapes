export type SnowSpriteKind = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export function createSnowSprites(doc: Document): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = [];

  for (let i = 0; i < 8; i++) {
    const canvas = doc.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      sprites.push(canvas);
      continue;
    }

    ctx.translate(32, 32);

    if (i < 4) {
      // Fluffy / irregular flakes
      ctx.fillStyle = "#f4f8ff";
      ctx.beginPath();

      for (let p = 0; p < 24; p++) {
        const angle = (p / 24) * Math.PI * 2;
        const radius =
          18 +
          Math.sin(p * 2.3 + i * 0.9) * 3 +
          Math.cos(p * 1.7 + i * 1.4) * 2.5 +
          (p % 3 === 0 ? 1.5 : 0);

        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;

        if (p === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.closePath();
      ctx.fill();
    } else if (i < 6) {
      // Snow crystals
      ctx.strokeStyle = "#f2f7ff";
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";

      for (let arm = 0; arm < 6; arm++) {
        ctx.save();
        ctx.rotate((arm * Math.PI) / 3);

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -24);

        ctx.moveTo(-7, -18);
        ctx.lineTo(0, -12);
        ctx.lineTo(7, -18);

        ctx.moveTo(-5, -10);
        ctx.lineTo(0, -5);
        ctx.lineTo(5, -10);

        ctx.stroke();
        ctx.restore();
      }
    } else {
      // Soft-focus flakes
      const gradient = ctx.createRadialGradient(-3, -3, 2, 0, 0, 26);
      gradient.addColorStop(0, "rgba(255,255,255,1)");
      gradient.addColorStop(0.45, "rgba(245,250,255,0.8)");
      gradient.addColorStop(1, "rgba(230,242,255,0)");

      ctx.fillStyle = gradient;
      ctx.fillRect(-32, -32, 64, 64);
    }

    sprites.push(canvas);
  }

  return sprites;
}
