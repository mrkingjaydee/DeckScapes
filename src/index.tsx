import {
  PanelSection,
  PanelSectionRow,
  ToggleField,
  SliderField,
  DropdownItem,
  findSP
} from "@decky/ui";
import { definePlugin, callable } from "@decky/api";
import { useState, useRef, useEffect } from "react";
import { watchTransitions } from "./core/transitions";
import {
  startLights,
  type BulbType,
  type HangingStyle,
  type Palette,
  type Sequence,
  type Speed
} from "./environments/winter/lights";
import { startSnow, setSnowIntensity } from "./environments/snow";
import {
  startAccumulation,
  resetAccumulation
} from "./environments/winter/accumulation";

import {
  startFrost,
  type FrostController
} from "./environments/winter/frost";

interface FrostSettings {
  enabled: boolean;
  intensity: number;
}

const getFrostSettings =
  callable<[], FrostSettings>("get_frost_settings");

const saveFrostSettings =
  callable<[FrostSettings], boolean>("set_frost_settings");

const defaultFrost: FrostSettings = {
  enabled:false,
  intensity:40
};

let frostSettings = {...defaultFrost};
let frostController: FrostController | null = null;
let frostDoc: Document | undefined;
let frostRevision = 0;
let frostLoad: Promise<void> | null = null;
let frostSaveQueue: Promise<unknown> = Promise.resolve();

const getEnabled = callable<[], boolean>("get_enabled");
const saveEnabled = callable<[boolean], boolean>("set_enabled");

const getIntensity = callable<[], number>("get_intensity");
const saveIntensity = callable<[number], boolean>("set_intensity");

let snowIntensity = 50;
let intensityChanged = false;

function weatherName(value: number) {
  if (value <= 20) return "Light Flurries";
  if (value <= 40) return "Gentle Snowfall";
  if (value <= 60) return "Winter Wonderland";
  if (value <= 80) return "Heavy Snowfall";
  return "Winter Storm";
}

let active = true;
let changed = false;
let transitionBlocked = true;
let enabled = false;
let menuDoc: Document | undefined;
let stopSnow: (() => void) | null = null;

const runningGames = new Set<string>();

type Preset =
  "custom" | "vintage" | "wonderland" | "magic";

interface LightsSettings {
  enabled: boolean;
  bulb: BulbType;
  style: HangingStyle;
  palette: Palette;
  sequence: Sequence;
  speed: Speed;
  brightness: number;
  preset: Preset;
}

const defaultLights: LightsSettings = {
  enabled: false,
  bulb: "incandescent",
  style: "scalloped",
  palette: "multi",
  sequence: "steady",
  speed: "normal",
  brightness: 100,
  preset: "custom"
};

const getLightsSettings =
  callable<[], LightsSettings>("get_lights_settings");

const saveLightsSettings =
  callable<[LightsSettings], boolean>("set_lights_settings");

let lightSettings: LightsSettings = {...defaultLights};
let lightsRevision = 0;
let lightsLoad: Promise<void> | null = null;
let lightsSaveQueue: Promise<unknown> = Promise.resolve();
let stopLights: (() => void) | null = null;

const bulbOptions = [
  {label:"Classic Incandescent",data:"incandescent"},
  {label:"Retro C9",data:"c9"},
  {label:"Modern LED",data:"led"},
  {label:"Fairy Lights",data:"fairy"}
];

const styleOptions = [
  {label:"Classic Scalloped",data:"scalloped"},
  {label:"Rooftop",data:"roof"},
  {label:"Loose Drape",data:"natural"}
];

const paletteOptions = [
  {label:"Multicolor",data:"multi"},
  {label:"Warm White",data:"warm"},
  {label:"Red & Green",data:"redgreen"},
  {label:"Icy Blue",data:"ice"}
];

const sequenceOptions = [
  {label:"Steady",data:"steady"},
  {label:"Alternating",data:"alternating"},
  {label:"Alternating Fade",data:"fade"},
  {label:"Chase",data:"chase"},
  {label:"Breathing",data:"breathing"},
  {label:"Gentle Twinkle",data:"twinkle"}
];

const speedOptions = [
  {label:"Normal",data:"normal"},
  {label:"Fast",data:"fast"}
];

const presetOptions = [
  {label:"Custom",data:"custom"},
  {label:"Vintage Christmas",data:"vintage"},
  {label:"Winter Wonderland",data:"wonderland"},
  {label:"Christmas Magic",data:"magic"}
];

const presets: Record<
  Exclude<Preset,"custom">,
  Partial<LightsSettings>
> = {
  vintage: {
    bulb:"c9",
    style:"scalloped",
    palette:"multi",
    sequence:"fade",
    speed:"normal",
    brightness:100
  },
  wonderland: {
    bulb:"led",
    style:"roof",
    palette:"ice",
    sequence:"twinkle",
    speed:"normal",
    brightness:100
  },
  magic: {
    bulb:"fairy",
    palette:"multi",
    sequence:"twinkle",
    speed:"normal",
    brightness:100
  }
};

function pauseFrost() {
  frostController?.destroy();
  frostController=null;
  frostDoc=undefined;
}

function updateFrost(duration=0) {
  if(!active || transitionBlocked ||
      runningGames.size>0){
    pauseFrost();
    return;
  }

  const doc=findSP()?.document;
  if(!doc) return;

  if(frostDoc!==doc){
    pauseFrost();
  }

  const value=frostSettings.enabled
    ? frostSettings.intensity
    : 0;

  if(!frostController){
    if(!value) return;

    frostController=startFrost(
      doc,duration>0 ? 0 : value
    );

    frostDoc=doc;
  }

  frostController.setTarget(value,duration);
}

function loadFrost() {
  if(frostLoad) return frostLoad;

  const revision=frostRevision;

  frostLoad=getFrostSettings().then(value=>{
    if(!active || revision!==frostRevision) return;

    frostSettings={
      enabled:value.enabled===true,
      intensity:Math.max(10,Math.min(100,
        Number(value.intensity)||40))
    };

    updateFrost();
  }).catch(error=>{
    console.warn("[DeckScapes] Frost settings unavailable",error);
    frostLoad=null;
  });

  return frostLoad;
}

function commitFrost(value:FrostSettings) {
  const previous=frostSettings;

  frostRevision++;
  frostSettings={...value};

  const duration=previous.enabled!==value.enabled
    ? value.enabled ? 10000 : 2500
    : 1500;

  updateFrost(duration);

  const snapshot={...value};

  frostSaveQueue=frostSaveQueue
    .catch(console.error)
    .then(()=>saveFrostSettings(snapshot))
    .catch(console.error);
}

function updateLights() {
  stopLights?.();
  stopLights = null;

  if (
    !active ||
    !lightSettings.enabled ||
    transitionBlocked ||
    runningGames.size > 0
  ) return;

  const doc = findSP()?.document;
  if (!doc) return;

  stopLights = startLights(
    doc,
    lightSettings.bulb,
    lightSettings.brightness,
    {
      style: lightSettings.style,
      palette: lightSettings.palette,
      sequence: lightSettings.sequence,
      speed: lightSettings.speed
    }
  );
}

function loadLights() {
  if (lightsLoad) return lightsLoad;

  const revision = lightsRevision;

  lightsLoad = getLightsSettings().then(value => {
    if (!active || revision !== lightsRevision) return;

    lightSettings = {
      ...defaultLights,
      ...value
    };

    updateLights();
  }).catch(error => {
    console.warn("[DeckScapes] Lights settings unavailable", error);
    lightsLoad = null;
  });

  return lightsLoad;
}

function commitLights(value: LightsSettings) {
  lightsRevision++;
  lightSettings = {...value};
  updateLights();

  const snapshot = {...value};

  lightsSaveQueue = lightsSaveQueue
    .catch(console.error)
    .then(() => saveLightsSettings(snapshot))
    .catch(console.error);
}

function pauseLights() {
  stopLights?.();
  stopLights = null;
}

function pauseSnow() {
  stopSnow?.();
  stopSnow = null;
}

function updateSnow() {
  if (!enabled) {
    pauseSnow();
    resetAccumulation();
    return;
  }

  if (transitionBlocked || runningGames.size > 0) {
    pauseSnow();
    return;
  }

  if (stopSnow) return;

  const documents = new Set<Document>();
  const mainDoc = findSP()?.document;

  if (mainDoc) documents.add(mainDoc);
  if (menuDoc) documents.add(menuDoc);

  if (!documents.size) return;

  const cleanups = Array.from(documents).map(
    doc => startSnow(doc)
  );

  if (mainDoc) {
    try {
      cleanups.push(
        startAccumulation(mainDoc, () => snowIntensity)
      );
    } catch (error) {
      console.warn("[DeckScapes] Accumulation unavailable", error);
    }
  }

  stopSnow = () => {
    cleanups.forEach(cleanup => cleanup());
  };

}

let resetOnEntry = true;

function markPluginListEntry(node: SVGSVGElement | null) {
  if (node) resetOnEntry = true;
}

function Content() {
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
          if (parent === node.ownerDocument.body || parent === node.ownerDocument.documentElement) break;
          const style = w.getComputedStyle(parent);
          if (/^(auto|scroll|overlay)$/.test(style.overflowY) && parent.scrollHeight > parent.clientHeight) {
            parent.scrollTop = 0;
            break;
          }
        }
      });
    });
    return () => w.cancelAnimationFrame(frame);
  }, []);
  const [checked, setChecked] = useState(enabled);
  const [level, setLevel] = useState(snowIntensity);
  const [lights, setLights] =
    useState<LightsSettings>({...lightSettings});

  const [lightsReady, setLightsReady] = useState(false);

  const [frost,setFrost]=
    useState<FrostSettings>({...frostSettings});

  const [frostReady,setFrostReady]=useState(false);

  useEffect(()=>{
    let mounted=true;

    loadFrost().then(()=>{
      if(mounted && active){
        setFrost({...frostSettings});
        setFrostReady(true);
      }
    });

    return ()=>{mounted=false;};
  },[]);

  function changeFrost(patch:Partial<FrostSettings>){
    const next={...frostSettings,...patch};

    setFrost(next);
    commitFrost(next);
  }

  useEffect(() => {
    let mounted = true;

    loadLights().then(() => {
      if (mounted && active) {
        setLights({...lightSettings});
        setLightsReady(true);
      }
    });

    return () => { mounted = false; };
  }, []);

  function changeLights(patch: Partial<LightsSettings>) {
    const next: LightsSettings = {
      ...lightSettings,
      ...patch
    };

    setLights(next);
    commitLights(next);
  }

  function customize(patch: Partial<LightsSettings>) {
    changeLights({...patch,preset:"custom"});
  }

  function choosePreset(preset: Preset) {
    if (preset === "custom") {
      changeLights({preset});
      return;
    }

    changeLights({...presets[preset],preset});
  }

  useEffect(() => {
    let mounted = true;

    getIntensity().then(value => {
      if (!mounted || intensityChanged || !active) return;
      snowIntensity = value;
      setSnowIntensity(value);
      setLevel(value);
    }).catch(console.error);

    return () => { mounted = false; };
  }, []);

  function changeIntensity(value: number) {
    intensityChanged = true;
    snowIntensity = value;
    setLevel(value);
    setSnowIntensity(value);
    saveIntensity(value).catch(console.error);
  }

  useEffect(() => {
    menuDoc = anchor.current?.ownerDocument;
    let mounted = true;

    getEnabled().then(value => {
      if (mounted && !changed && active) {
        enabled = value;
        setChecked(value);
        pauseSnow();
        updateSnow();
      }
    }).catch(console.error);

    return () => { mounted = false; };
  }, []);

  function toggleSnow(value: boolean) {
    changed = true;
    saveEnabled(value).catch(console.error);
    menuDoc = anchor.current?.ownerDocument;
    enabled = value;
    setChecked(value);
    updateSnow();
  }

  return (
    <>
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
        <div style={{ textAlign: "center", opacity: 0.8 }}>
          {weatherName(level)}
        </div>
      </PanelSectionRow>
    </PanelSection>

    <PanelSection>
      {frostReady && (
        <>
          <PanelSectionRow>
            <ToggleField
              label="Screen Frost"
              description="Watch delicate ice crystals grow around your screen."
              checked={frost.enabled}
              onChange={value=>changeFrost({enabled:value})}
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
                onChange={value=>changeFrost({intensity:value})}
              />
            </PanelSectionRow>
          )}
        </>
      )}
    </PanelSection>

    <PanelSection>
      {lightsReady && (
        <>
          <PanelSectionRow>
            <ToggleField
              label="Christmas Lights"
              description="Festive lights for your Steam Deck."
              checked={lights.enabled}
              onChange={value => {
                changeLights(
                  value
                    ? {enabled:true,preset:"custom"}
                    : {enabled:false}
                );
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
                  onChange={option =>
                    choosePreset(option.data as Preset)
                  }
                />
              </PanelSectionRow>

              <PanelSectionRow>
                <DropdownItem
                  label="Bulb Type"
                  rgOptions={bulbOptions}
                  selectedOption={lights.bulb}
                  onChange={option =>
                    customize({bulb:option.data as BulbType})
                  }
                />
              </PanelSectionRow>

              {lights.bulb !== "fairy" && (
                <PanelSectionRow>
                  <DropdownItem
                    label="Hanging Style"
                    rgOptions={styleOptions}
                    selectedOption={lights.style}
                    onChange={option =>
                      customize({
                        style:option.data as HangingStyle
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
                  onChange={option =>
                    customize({palette:option.data as Palette})
                  }
                />
              </PanelSectionRow>

              <PanelSectionRow>
                <DropdownItem
                  label="Lighting Sequence"
                  rgOptions={sequenceOptions}
                  selectedOption={lights.sequence}
                  onChange={option =>
                    customize({
                      sequence:option.data as Sequence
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
                    onChange={option =>
                      customize({speed:option.data as Speed})
                    }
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
                  onChange={value =>
                    customize({brightness:value})
                  }
                />
              </PanelSectionRow>
            </>
          )}
        </>
      )}
    </PanelSection>
    </>
  );
}

export default definePlugin(() => {
  const stopTransitions = watchTransitions(blocked => {
    transitionBlocked = blocked;
    updateSnow();
    updateLights();
    updateFrost();
  });
  active = true;
  changed = false;
  intensityChanged = false;
  lightsRevision = 0;
  lightsLoad = null;
  lightSettings = {...defaultLights};
  loadLights();

  frostRevision=0;
  frostLoad=null;
  frostSettings={...defaultFrost};
  loadFrost();

  getIntensity().then(value => {
    if (!active || intensityChanged) return;
    snowIntensity = value;
    setSnowIntensity(value);
  }).catch(console.error);

  getEnabled().then(value => {
    if (!active || changed) return;
    enabled = value;
    updateSnow();
  }).catch(console.error);

  const listener =
    SteamClient.GameSessions.RegisterForAppLifetimeNotifications(
      event => {
        const key = String(event.unAppID);

        if (event.bRunning) {
          runningGames.add(key);
        } else {
          runningGames.delete(key);
        }

        updateSnow();
        updateLights();
        updateFrost();
      }
    );

  return {
    name: "DeckScapes",
    titleView: <div>DeckScapes</div>,
    content: <Content />,
    icon: (
      <svg ref={markPluginListEntry} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 26" width="2em" height="1.3em" aria-hidden="true">
        <g stroke="currentColor" fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 3 H31 Q37 3 37 9 V17 Q37 23 31 23 H9 Q3 23 3 17 V9 Q3 3 9 3 Z"/>
          <rect x="11" y="5.5" width="18" height="15" rx="1.6"/>
          <path d="M11 16.33 L17 11.33 L22 15.5 L25 13 L29 16.33"/>
          <circle cx="23" cy="8.83" r=".85" fill="currentColor" stroke="none"/>
          <circle cx="7" cy="9" r="1.8"/>
          <circle cx="33" cy="9" r="1.8"/>
          <rect x="5.1" y="14.1" width="3.8" height="3.8" rx=".65" fill="currentColor" strokeWidth="1"/>
          <rect x="31.1" y="14.1" width="3.8" height="3.8" rx=".65" fill="currentColor" strokeWidth="1"/>
        </g>
      </svg>
    ),
    onDismount() {
      active = false;
      stopTransitions();
      listener.unregister();
      enabled = false;
      pauseLights();
      pauseFrost();
      pauseSnow();
      resetAccumulation();
      runningGames.clear();
      menuDoc = undefined;
    }
  };
});
