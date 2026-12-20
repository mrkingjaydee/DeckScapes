import type { Stop } from "../lightsTypes";

export const clearGlass = ["#81909e", "#acbbc6", "#d6e0e7", "#edf4fa", "#ffffff"];

export function path(d: string, fill: string, opacity = 1) {
  return `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
}

export function stroke(d: string, color: string, width: number, opacity = 1) {
  return `<path d="${d}" fill="none" stroke="${color}"
    stroke-width="${width}" opacity="${opacity}"
    stroke-linecap="round"/>`;
}

export function ellipse(y: number, rx: number, ry: number, fill: string, opacity = 1, x = 0) {
  return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"
    fill="${fill}" opacity="${opacity}"/>`;
}

export function stops(values: Stop[]) {
  return values
    .map(
      ([p, c, o]) =>
        `<stop offset="${p}" stop-color="${c}"
      stop-opacity="${o ?? 1}"/>`,
    )
    .join("");
}

// Each bulb color owns its gradient and clipping IDs within the layout.
export class SvgDefinitions {
  defs = "";

  constructor(private readonly id: string) {}

  linearGradient(name: string, values: Stop[], vertical = false) {
    const key = this.id + name;
    this.defs += `<linearGradient id="${key}"
      x1="0" y1="0" x2="${vertical ? 0 : 1}"
      y2="${vertical ? 1 : 0}">
      ${stops(values)}</linearGradient>`;
    return `url(#${key})`;
  }

  radialGradient(name: string, values: Stop[], extra = "") {
    const key = this.id + name;
    this.defs += `<radialGradient id="${key}" ${extra}>
      ${stops(values)}</radialGradient>`;
    return `url(#${key})`;
  }

  clip(content: string) {
    return `<g clip-path="url(#${this.id}clip)">${content}</g>`;
  }

  defineClip(shape: string) {
    this.defs += `<clipPath id="${this.id}clip">
      <path d="${shape}"/></clipPath>`;
  }
}
