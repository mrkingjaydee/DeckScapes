import { PanelSection, PanelSectionRow, ToggleField, SliderField } from "@decky/ui";
import type { FrostSettings as FrostConfig } from "../settings/types";

interface Props {
  frost: FrostConfig;
  frostReady: boolean;
  changeFrost: (patch: Partial<FrostConfig>) => void;
}

export function FrostSettings({ frost, frostReady, changeFrost }: Props) {
  return (
    <PanelSection>
      {frostReady && (
        <>
          <PanelSectionRow>
            <ToggleField
              label="Screen Frost"
              description="Watch delicate ice crystals grow around your screen."
              checked={frost.enabled}
              onChange={(value) => changeFrost({ enabled: value })}
            />
          </PanelSectionRow>

          {frost.enabled && (
            <PanelSectionRow>
              <SliderField
                label={`Frost Intensity: ${frost.intensity}%`}
                min={10}
                max={100}
                step={5}
                value={frost.intensity}
                onChange={(value) => changeFrost({ intensity: value })}
              />
            </PanelSectionRow>
          )}
        </>
      )}
    </PanelSection>
  );
}
