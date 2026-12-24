import { events } from "@/data/events";
import { extras, positions } from "@/data/options";
import { products } from "@/data/products";
import type { SavedChoices } from "@/types";

const allExtras = Object.values(extras).flat();
const eventNames = events.map((e) => e.name);

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function oneOf<T extends string>(value: unknown, list: readonly T[]) {
  return list.find((item) => item === value);
}

/** Checks choices that came from outside. Returns null when they are wrong. */
export function readChoices(input: unknown): SavedChoices | null {
  if (typeof input !== "object" || input === null) return null;
  const c = input as Record<string, unknown>;
  const product = products.find((p) => p.name === c.product);
  const type = oneOf(c.type, product?.types ?? []);
  const event = oneOf(c.event, eventNames);
  // A product without themes has an empty theme, and is always "Custom".
  const themes: string[] = product?.themes.length ? product.themes : [""];
  const theme = oneOf(c.theme, themes);
  const themeMode = oneOf(c.themeMode, ["Preset", "Custom"] as const);
  const logoPosition = oneOf(c.logoPosition, positions);
  const count = c.count === 1 || c.count === 4 ? c.count : null;
  if (!product || !type || !event || theme === undefined) return null;
  if (!themeMode || (themeMode === "Preset" && !theme)) return null;
  if (!logoPosition || !count) return null;

  const opacity = Number(c.logoOpacity);
  return {
    product: product.name,
    type,
    event,
    theme,
    themeMode,
    logoPosition,
    count,
    scene: text(c.scene, 500),
    extras: Array.isArray(c.extras)
      ? allExtras.filter((name) => (c.extras as unknown[]).includes(name))
      : [],
    headline: text(c.headline, 100),
    tagline: text(c.tagline, 200),
    price: text(c.price, 40),
    buttonText: text(c.buttonText, 40),
    showLogo: c.showLogo === true,
    logoOpacity: opacity >= 0 && opacity <= 100 ? Math.round(opacity) : 90,
  };
}
