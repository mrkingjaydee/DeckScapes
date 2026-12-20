import { PanelSection, PanelSectionRow, ToggleField, SliderField, DropdownItem } from "@decky/ui";
import type {
  BulbType,
  HangingStyle,
  Palette,
  Sequence,
  Speed,
} from "../environments/winter/lightsTypes";
import type { LightsSettings as LightsConfig, Preset } from "../settings/types";

const bulbOptions = [
  { label: "Classic Incandescent", data: "incandescent" },
  { label: "Retro C9", data: "c9" },
  { label: "Modern LED", data: "led" },
  { label: "Fairy Lights", data: "fairy" },
];

const styleOptions = [
  { label: "Classic Scalloped", data: "scalloped" },
  { label: "Rooftop", data: "roof" },
  { label: "Loose Drape", data: "natural" },
];

const paletteOptions = [
  { label: "Multicolor", data: "multi" },
  { label: "Warm White", data: "warm" },
  { label: "Red & Green", data: "redgreen" },
  { label: "Icy Blue", data: "ice" },
];

const sequenceOptions = [
  { label: "Steady", data: "steady" },
  { label: "Alternating", data: "alternating" },
  { label: "Alternating Fade", data: "fade" },
  { label: "Chase", data: "chase" },
  { label: "Breathing", data: "breathing" },
  { label: "Gentle Twinkle", data: "twinkle" },
];

const speedOptions = [
  { label: "Normal", data: "normal" },
  { label: "Fast", data: "fast" },
];

const presetOptions = [
  { label: "Custom", data: "custom" },
  { label: "Vintage Christmas", data: "vintage" },
  { label: "Winter Wonderland", data: "wonderland" },
  { label: "Christmas Magic", data: "magic" },
];

interface Props {
  lights: LightsConfig;
  lightsReady: boolean;
  changeLights: (patch: Partial<LightsConfig>) => void;
  customize: (patch: Partial<LightsConfig>) => void;
  choosePreset: (preset: Preset) => void;
}

export function LightsSettings({
  lights,
  lightsReady,
  changeLights,
  customize,
  choosePreset,
}: Props) {
  return (
    <PanelSection>
      {lightsReady && (
        <>
          <PanelSectionRow>
            <ToggleField
              label="Christmas Lights"
              description="Festive lights for your Steam Deck."
              checked={lights.enabled}
              onChange={(value) => {
                changeLights(value ? { enabled: true, preset: "custom" } : { enabled: false });
              }}
            />
          </PanelSectionRow>

          {lights.enabled && (
            <>
              <PanelSectionRow>
                <DropdownItem
                  label="Preset"
                  rgOptions={presetOptions}
                  selectedOption={lights.preset}
                  onChange={(option) => choosePreset(option.data as Preset)}
                />
              </PanelSectionRow>

              <PanelSectionRow>
                <DropdownItem
                  label="Bulb Type"
                  rgOptions={bulbOptions}
                  selectedOption={lights.bulb}
                  onChange={(option) => customize({ bulb: option.data as BulbType })}
                />
              </PanelSectionRow>

              {lights.bulb !== "fairy" && (
                <PanelSectionRow>
                  <DropdownItem
                    label="Hanging Style"
                    rgOptions={styleOptions}
                    selectedOption={lights.style}
                    onChange={(option) =>
                      customize({
                        style: option.data as HangingStyle,
                      })
                    }
                  />
                </PanelSectionRow>
              )}

              <PanelSectionRow>
                <DropdownItem
                  label="Color Palette"
                  rgOptions={paletteOptions}
                  selectedOption={lights.palette}
                  onChange={(option) => customize({ palette: option.data as Palette })}
                />
              </PanelSectionRow>

              <PanelSectionRow>
                <DropdownItem
                  label="Lighting Sequence"
                  rgOptions={sequenceOptions}
                  selectedOption={lights.sequence}
                  onChange={(option) =>
                    customize({
                      sequence: option.data as Sequence,
                    })
                  }
                />
              </PanelSectionRow>

              {lights.sequence !== "steady" && (
                <PanelSectionRow>
                  <DropdownItem
                    label="Animation Speed"
                    rgOptions={speedOptions}
                    selectedOption={lights.speed}
                    onChange={(option) => customize({ speed: option.data as Speed })}
                  />
                </PanelSectionRow>
              )}

              <PanelSectionRow>
                <SliderField
                  label={`Brightness: ${lights.brightness}%`}
                  min={10}
                  max={100}
                  step={5}
                  value={lights.brightness}
                  onChange={(value) => customize({ brightness: value })}
                />
              </PanelSectionRow>
            </>
          )}
        </>
      )}
    </PanelSection>
  );
}
