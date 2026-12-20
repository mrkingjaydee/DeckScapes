import { drawC9 } from "./artwork/c9";
import { drawFairy } from "./artwork/fairy";
import { drawIncandescent } from "./artwork/incandescent";
import { drawModernLed } from "./artwork/modernLed";
import type { Artwork, BulbType, Palette } from "./lightsTypes";

export function artwork(type: BulbType, palette: Palette, colorIndex: number, id: string): Artwork {
  switch (type) {
    case "incandescent":
      return drawIncandescent(palette, colorIndex, id);
    case "led":
      return drawModernLed(palette, colorIndex, id);
    case "c9":
      return drawC9(palette, colorIndex, id);
    case "fairy":
      return drawFairy(palette, colorIndex, id);
  }
}
