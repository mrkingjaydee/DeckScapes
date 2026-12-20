import { findSP } from "@decky/ui";
import { watchTransitions } from "./transitions";
import { snowEnabled, snowIntensity } from "../settings/snow";
import { frost } from "../settings/frost";
import { lights } from "../settings/lights";
import { startLights } from "../environments/winter/lights";
import { startSnow, setSnowIntensity } from "../environments/snow";
import { startAccumulation, resetAccumulation } from "../environments/winter/accumulation";
import { startFrost, type FrostController } from "../environments/winter/frost";

let frostController: FrostController | null = null;
let frostDoc: Document | undefined;
let active = false;
let transitionBlocked = true;
let menuBody: HTMLElement | undefined;
let stopSnow: (() => void) | null = null;

const runningGames = new Set<string>();

let stopLights: (() => void) | null = null;
let lightsDoc: Document | undefined;
let lightsBody: HTMLElement | undefined;
let lightsRenderKey: string | undefined;

function paused() {
  return !active || transitionBlocked || runningGames.size > 0;
}

function pauseFrost() {
  frostController?.destroy();
  frostController = null;
  frostDoc = undefined;
}

export function updateFrost(duration = 0) {
  if (paused()) {
    pauseFrost();
    return;
  }

  const doc = findSP()?.document;
  if (!doc) return;

  if (frostDoc !== doc) {
    pauseFrost();
  }

  const value = frost.value.enabled ? frost.value.intensity : 0;

  if (!frostController) {
    if (!value) return;

    frostController = startFrost(doc, duration > 0 ? 0 : value);

    frostDoc = doc;
  }

  frostController.setTarget(value, duration);
}

export function updateLights() {
  if (paused() || !lights.value.enabled) {
    pauseLights();
    return;
  }

  const doc = findSP()?.document;
  if (!doc?.defaultView || !doc.body) {
    pauseLights();
    return;
  }

  const { bulb, brightness, style, palette, sequence, speed } = lights.value;
  const renderKey = JSON.stringify([bulb, brightness, style, palette, sequence, speed]);
  if (stopLights && lightsDoc === doc && lightsBody === doc.body && lightsRenderKey === renderKey)
    return;

  pauseLights();
  stopLights = startLights(doc, bulb, brightness, {
    style,
    palette,
    sequence,
    speed,
  });
  lightsDoc = doc;
  lightsBody = doc.body;
  lightsRenderKey = renderKey;
}

function pauseLights() {
  stopLights?.();
  stopLights = null;
  lightsDoc = undefined;
  lightsBody = undefined;
  lightsRenderKey = undefined;
}

function pauseSnow() {
  stopSnow?.();
  stopSnow = null;
}

export function updateSnow() {
  if (!active || !snowEnabled.value) {
    pauseSnow();
    resetAccumulation();
    return;
  }

  if (paused()) {
    pauseSnow();
    return;
  }

  if (stopSnow) return;

  const documents = new Set<Document>();
  const mainDoc = findSP()?.document;

  if (mainDoc) documents.add(mainDoc);
  if (menuBody) documents.add(menuBody.ownerDocument);

  if (!documents.size) return;

  const cleanups = Array.from(documents).map((doc) => startSnow(doc));

  if (mainDoc) {
    try {
      cleanups.push(startAccumulation(mainDoc, () => snowIntensity.value));
    } catch (error) {
      console.warn("[DeckScapes] Accumulation unavailable", error);
    }
  }

  stopSnow = () => {
    cleanups.forEach((cleanup) => cleanup());
  };
}

export function isActive() {
  return active;
}

export function setMenuDocument(doc: Document | undefined) {
  if (menuBody === doc?.body) return;
  menuBody = doc?.body;
  pauseSnow();
  updateSnow();
}

function updateEnvironments() {
  updateSnow();
  updateLights();
  updateFrost();
}

export function loadSettings() {
  return {
    lights: lights.load(updateLights),
    frost: frost.load(updateFrost),
    intensity: snowIntensity.load(() => setSnowIntensity(snowIntensity.value)),
    enabled: snowEnabled.load(updateSnow),
  };
}

export function initializeLifecycle(): () => void {
  active = true;
  const stopTransitions = watchTransitions((blocked) => {
    transitionBlocked = blocked;
    updateEnvironments();
  });
  loadSettings();

  const listener = SteamClient.GameSessions.RegisterForAppLifetimeNotifications((event) => {
    const wasRunning = runningGames.size > 0;
    const key = String(event.unAppID);

    if (event.bRunning) {
      runningGames.add(key);
    } else {
      runningGames.delete(key);
    }

    const isRunning = runningGames.size > 0;
    if (isRunning !== wasRunning) updateEnvironments();
  });

  return () => {
    active = false;
    stopTransitions();
    try {
      listener.unregister();
    } catch (error) {
      console.warn("[DeckScapes] Could not unregister game listener", error);
    }
    snowEnabled.reset();
    snowIntensity.reset();
    setSnowIntensity(snowIntensity.value);
    lights.reset();
    frost.reset();
    pauseLights();
    pauseFrost();
    pauseSnow();
    resetAccumulation();
    runningGames.clear();
    menuBody = undefined;
  };
}
