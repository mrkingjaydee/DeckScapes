import type { Layout } from "./lightsTypes";

// Cache rasterized C9 artwork independently of animation.
const optimizedC9Cache = new Map<string, Promise<Layout>>();

const SPRITE_X = -70;
const SPRITE_Y = -34;
const SPRITE_W = 140;
const SPRITE_H = 140;
const SPRITE_RESOLUTION = 360;

async function rasterizeLayer(
  doc: Document,
  definitions: string,
  content: string,
): Promise<string> {
  const source = `
    <svg xmlns="http://www.w3.org/2000/svg"
      width="${SPRITE_RESOLUTION}"
      height="${SPRITE_RESOLUTION}"
      viewBox="${SPRITE_X} ${SPRITE_Y}
        ${SPRITE_W} ${SPRITE_H}">
      <defs>${definitions}</defs>
      ${content}
    </svg>
  `;

  const img = doc.createElement("img");

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("C9 sprite decoding failed"));

    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(source);
  });

  const canvas = doc.createElement("canvas");

  canvas.width = SPRITE_RESOLUTION;
  canvas.height = SPRITE_RESOLUTION;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("C9 sprite canvas unavailable");
  }

  context.drawImage(img, 0, 0, SPRITE_RESOLUTION, SPRITE_RESOLUTION);

  const result = canvas.toDataURL("image/png");

  canvas.width = 0;
  canvas.height = 0;

  return result;
}

async function rasterizeC9(doc: Document, layout: Layout): Promise<Layout> {
  const host = doc.createElement("div");
  host.innerHTML = layout.markup;

  const svg = host.querySelector("svg");
  const definitions = svg?.querySelector("defs");

  if (!svg || !definitions) {
    throw new Error("C9 artwork definitions missing");
  }

  const layers = Array.from(definitions.children).filter(
    (element) => element.tagName.toLowerCase() === "g",
  );

  if (!layers.length) {
    throw new Error("C9 artwork layers missing");
  }

  // Preserve every original gradient and clipping path
  // when generating the transparent sprites.
  const resources = Array.from(definitions.children)
    .filter((element) => element.tagName.toLowerCase() !== "g")
    .map((element) => element.outerHTML)
    .join("");

  for (const layer of layers) {
    const png = await rasterizeLayer(doc, resources, layer.innerHTML);

    layer.innerHTML = `
      <image
        x="${SPRITE_X}"
        y="${SPRITE_Y}"
        width="${SPRITE_W}"
        height="${SPRITE_H}"
        href="${png}"
        preserveAspectRatio="none"
      />
    `;
  }

  // The gradients and complex facets are now baked
  // into the sprites and no longer need rendering.
  Array.from(definitions.children)
    .filter((element) => element.tagName.toLowerCase() !== "g")
    .forEach((element) => element.remove());

  return {
    markup: svg.outerHTML,
    count: layout.count,
  };
}

export function getOptimizedC9(doc: Document, layout: Layout): Promise<Layout> {
  const key = layout.markup;
  const cached = optimizedC9Cache.get(key);

  if (cached) return cached;

  const pending = rasterizeC9(doc, layout).catch((error) => {
    optimizedC9Cache.delete(key);
    throw error;
  });

  optimizedC9Cache.set(key, pending);

  // Limit retained artwork to control memory usage.
  if (optimizedC9Cache.size > 8) {
    const first = optimizedC9Cache.keys().next().value;

    if (first !== undefined) {
      optimizedC9Cache.delete(first);
    }
  }

  return pending;
}
