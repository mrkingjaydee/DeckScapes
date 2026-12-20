import { callable } from "@decky/api";
import { createSetting } from "./setting";
import type { LightsSettings, Preset } from "./types";

const defaultLights: LightsSettings = {
  enabled: false,
  bulb: "incandescent",
  style: "scalloped",
  palette: "multi",
  sequence: "steady",
  speed: "normal",
  brightness: 100,
  preset: "custom",
};

const readLights = callable<[], LightsSettings>("get_lights_settings");

export const lights = createSetting<LightsSettings>(
  defaultLights,
  async () => ({ ...defaultLights, ...(await readLights()) }),
  callable<[LightsSettings], boolean>("set_lights_settings"),
);

export const presets: Record<Exclude<Preset, "custom">, Partial<LightsSettings>> = {
  vintage: {
    bulb: "c9",
    style: "scalloped",
    palette: "multi",
    sequence: "fade",
    speed: "normal",
    brightness: 100,
  },
  wonderland: {
    bulb: "led",
    style: "roof",
    palette: "ice",
    sequence: "twinkle",
    speed: "normal",
    brightness: 100,
  },
  magic: {
    bulb: "fairy",
    palette: "multi",
    sequence: "twinkle",
    speed: "normal",
    brightness: 100,
  },
};
