import { PanelSection, PanelSectionRow, ToggleField, SliderField } from "@decky/ui";
import type { RefObject } from "react";

function weatherName(value: number) {
  if (value <= 20) return "Light Flurries";
  if (value <= 40) return "Gentle Snowfall";
  if (value <= 60) return "Winter Wonderland";
  if (value <= 80) return "Heavy Snowfall";
  return "Winter Storm";
}

interface Props {
  anchor: RefObject<HTMLDivElement | null>;
  checked: boolean;
  level: number;
  toggleSnow: (value: boolean) => void;
  changeIntensity: (value: number) => void;
}

export function SnowSettings({ anchor, checked, level, toggleSnow, changeIntensity }: Props) {
  return (
    <PanelSection title="Winter Wonderland">
      <div ref={anchor} />
      <PanelSectionRow>
        <ToggleField
          label="Enable Snowfall"
          description="Bring your Deck to life."
          checked={checked}
          onChange={toggleSnow}
        />
      </PanelSectionRow>
      <PanelSectionRow>
        <SliderField
          label={`Snowfall Intensity: ${level}%`}
          min={10}
          max={100}
          step={5}
          value={level}
          onChange={changeIntensity}
        />
      </PanelSectionRow>
      <PanelSectionRow>
        <div style={{ textAlign: "center", opacity: 0.8 }}>{weatherName(level)}</div>
      </PanelSectionRow>
    </PanelSection>
  );
}
