export type BulbType = "incandescent" | "led" | "c9" | "fairy";

export type HangingStyle = "scalloped" | "roof" | "natural";

export type Palette = "multi" | "warm" | "redgreen" | "ice";

export type Sequence = "steady" | "alternating" | "fade" | "chase" | "breathing" | "twinkle";

export type Speed = "normal" | "fast";

export interface LightOptions {
  style: HangingStyle;
  palette: Palette;
  sequence: Sequence;
  speed: Speed;
}

export interface Layout {
  markup: string;
  count: number;
}

export interface Artwork {
  defs: string;
  base: string;
  lit: string;
  front: string;
}

export type Stop = [number, string, number?];
