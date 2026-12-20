import { callable } from "@decky/api";
import { createSetting } from "./setting";
import type { FrostSettings } from "./types";

const readFrost = callable<[], FrostSettings>("get_frost_settings");

export const frost = createSetting<FrostSettings>(
  { enabled: false, intensity: 40 },
  async () => {
    const stored = await readFrost();
    return {
      enabled: stored.enabled === true,
      intensity: Math.max(10, Math.min(100, Number(stored.intensity) || 40)),
    };
  },
  callable<[FrostSettings], boolean>("set_frost_settings"),
);

export function frostDuration(previous: FrostSettings, next: FrostSettings) {
  if (previous.enabled === next.enabled) return 1500;
  return next.enabled ? 10000 : 2500;
}
