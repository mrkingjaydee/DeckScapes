import { callable } from "@decky/api";
import { createSetting } from "./setting";

export const snowEnabled = createSetting<boolean>(
  false,
  callable<[], boolean>("get_enabled"),
  callable<[boolean], boolean>("set_enabled"),
);

export const snowIntensity = createSetting<number>(
  50,
  callable<[], number>("get_intensity"),
  callable<[number], boolean>("set_intensity"),
);
