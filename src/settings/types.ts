import type { BulbType, LightOptions } from "../environments/winter/lightsTypes";

export interface FrostSettings {
  enabled: boolean;
  intensity: number;
}

export type Preset = "custom" | "vintage" | "wonderland" | "magic";

export interface LightsSettings extends LightOptions {
  enabled: boolean;
  bulb: BulbType;
  brightness: number;
  preset: Preset;
}
