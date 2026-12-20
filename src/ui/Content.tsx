import { useState, useRef, useEffect } from "react";
import { snowEnabled, snowIntensity } from "../settings/snow";
import { frost as frostSetting, frostDuration } from "../settings/frost";
import { lights as lightSetting, presets } from "../settings/lights";
import { setSnowIntensity } from "../environments/snow";
import {
  isActive,
  loadSettings,
  setMenuDocument,
  updateFrost,
  updateLights,
  updateSnow,
} from "../core/lifecycle";
import type { FrostSettings, LightsSettings, Preset } from "../settings/types";
import { SnowSettings } from "./SnowSettings";
import { FrostSettings as FrostSettingsPanel } from "./FrostSettings";
import { LightsSettings as LightsSettingsPanel } from "./LightsSettings";

let resetOnEntry = true;

export function markPluginListEntry(node: SVGSVGElement | null) {
  if (node) resetOnEntry = true;
}

function usePanelEntry() {
  const anchor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!resetOnEntry) return;
    const node = anchor.current;
    const w = node?.ownerDocument.defaultView;
    if (!node || !w) return;
    let frame = w.requestAnimationFrame(() => {
      frame = w.requestAnimationFrame(() => {
        if (!node.isConnected || !resetOnEntry) return;
        resetOnEntry = false;
        for (let parent = node.parentElement; parent; parent = parent.parentElement) {
          if (parent === node.ownerDocument.body || parent === node.ownerDocument.documentElement)
            break;
          const style = w.getComputedStyle(parent);
          if (
            /^(auto|scroll|overlay)$/.test(style.overflowY) &&
            parent.scrollHeight > parent.clientHeight
          ) {
            parent.scrollTop = 0;
            break;
          }
        }
      });
    });
    return () => w.cancelAnimationFrame(frame);
  }, []);
  return anchor;
}

export function Content() {
  const anchor = usePanelEntry();
  const [checked, setChecked] = useState(snowEnabled.value);
  const [level, setLevel] = useState(snowIntensity.value);
  const [lights, setLights] = useState(lightSetting.value);
  const [frost, setFrost] = useState(frostSetting.value);
  const [lightsReady, setLightsReady] = useState(false);
  const [frostReady, setFrostReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    const visible = () => mounted && isActive();
    setMenuDocument(anchor.current?.ownerDocument);
    const ready = loadSettings();

    ready.frost.then(() => {
      if (!visible()) return;
      setFrost(frostSetting.value);
      setFrostReady(true);
    });
    ready.lights.then(() => {
      if (!visible()) return;
      setLights(lightSetting.value);
      setLightsReady(true);
    });
    ready.intensity.then(() => {
      if (visible()) setLevel(snowIntensity.value);
    });
    ready.enabled.then(() => {
      if (visible()) setChecked(snowEnabled.value);
    });

    return () => {
      mounted = false;
    };
  }, [anchor]);

  function changeFrost(patch: Partial<FrostSettings>) {
    const next = { ...frostSetting.value, ...patch };
    const duration = frostDuration(frostSetting.value, next);
    frostSetting.commit(next);
    setFrost(next);
    updateFrost(duration);
  }

  function changeLights(patch: Partial<LightsSettings>) {
    const next = { ...lightSetting.value, ...patch };
    lightSetting.commit(next);
    setLights(next);
    updateLights();
  }

  function customize(patch: Partial<LightsSettings>) {
    changeLights({ ...patch, preset: "custom" });
  }

  function choosePreset(preset: Preset) {
    if (preset === "custom") {
      changeLights({ preset });
      return;
    }

    changeLights({ ...presets[preset], preset });
  }

  function changeIntensity(value: number) {
    snowIntensity.commit(value);
    setLevel(value);
    setSnowIntensity(value);
  }

  function toggleSnow(value: boolean) {
    snowEnabled.commit(value);
    setChecked(value);
    updateSnow();
  }

  return (
    <>
      <SnowSettings
        anchor={anchor}
        checked={checked}
        level={level}
        toggleSnow={toggleSnow}
        changeIntensity={changeIntensity}
      />
      <FrostSettingsPanel frost={frost} frostReady={frostReady} changeFrost={changeFrost} />
      <LightsSettingsPanel
        lights={lights}
        lightsReady={lightsReady}
        changeLights={changeLights}
        customize={customize}
        choosePreset={choosePreset}
      />
    </>
  );
}
