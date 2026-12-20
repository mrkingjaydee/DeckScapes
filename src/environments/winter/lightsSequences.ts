import type { BulbType, Sequence } from "./lightsTypes";

// t is elapsed time in seconds after applying the selected animation speed.
export function sequenceLevel(
  sequence: Sequence,
  type: BulbType,
  t: number,
  i: number,
  count: number,
): number {
  switch (sequence) {
    case "steady":
      return 1;
    case "alternating":
      return (Math.floor(t / 1.4) + i) % 2 === 0 ? 1 : 0;
    case "fade": {
      const wave = 0.5 + 0.5 * Math.cos((t * Math.PI) / 1.4 + i * Math.PI);
      if (type !== "c9") return wave;

      const a = wave ** 2.5;
      const b = (1 - wave) ** 2.5;
      return a / (a + b);
    }
    case "chase": {
      const offset = i - Math.floor(t / 0.25);
      return ((offset % count) + count) % count < 3 ? 1 : 0;
    }
    case "breathing":
      return 0.12 + 0.88 * (0.5 + 0.5 * Math.cos((t * 2 * Math.PI) / 6));
    case "twinkle": {
      const wave = 0.5 + 0.5 * Math.sin(t * (1.1 + 0.25 * Math.sin(i * 7.3)) + i * 2.399);
      return type === "c9" ? wave ** 2.8 : 0.2 + 0.8 * wave ** 1.4;
    }
    default:
      return 1;
  }
}
