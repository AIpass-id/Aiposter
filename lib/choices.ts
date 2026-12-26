import { events } from "@/data/events";
import { positions } from "@/data/options";
import { products } from "@/data/products";
import { custom, findSizeProblem, sizes } from "@/data/sizes";
import { maxProducts } from "@/lib/products";
import type { SavedChoices, SavedProduct } from "@/types";

const eventNames = events.map((e) => e.name);
const sizeNames = [...sizes.map((s) => s.name), custom];

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function oneOf<T extends string>(value: unknown, list: readonly T[]) {
  return list.find((item) => item === value);
}

function readProducts(c: Record<string, unknown>): SavedProduct[] | null {
  // Posters from before had one product with only a price.
  const list: unknown = c.products ?? [{ price: c.price }];
  if (!Array.isArray(list) || !list.length || list.length > maxProducts) {
    return null;
  }
  return list.map((item) => ({
    name: text(item?.name, 60),
    price: text(item?.price, 40),
    description: text(item?.description, 120),
  }));
}

/** Checks choices that came from outside. Returns null when they are wrong. */
export function readChoices(input: unknown): SavedChoices | null {
  if (typeof input !== "object" || input === null) return null;
  const c = input as Record<string, unknown>;
  const items = readProducts(c);
  const product = products.find((p) => p.name === c.product);
  const event = oneOf(c.event, eventNames);
  // A product without themes has an empty theme, and is always "Custom".
  const themes: string[] = product?.themes.length ? product.themes : [""];
  const theme = oneOf(c.theme, themes);
  const themeMode = oneOf(c.themeMode, ["Preset", "Custom"] as const);
  const logoPosition = oneOf(c.logoPosition, positions);
  const count = c.count === 1 || c.count === 4 ? c.count : null;
  // Posters from before had one size.
  const size = oneOf(c.size ?? sizes[0].name, sizeNames);
  const customWidth = size === custom ? text(c.customWidth, 4) : "";
  const customHeight = size === custom ? text(c.customHeight, 4) : "";
  if (!items || !product || !event || theme === undefined) return null;
  if (!themeMode || (themeMode === "Preset" && !theme)) return null;
  if (!logoPosition || !count || !size) return null;
  if (findSizeProblem({ size, customWidth, customHeight })) return null;

  const opacity = Number(c.logoOpacity);
  return {
    products: items,
    product: product.name,
    otherProduct: product.name === "Other" ? text(c.otherProduct, 60) : "",
    type: text(c.type, 60),
    event,
    theme,
    themeMode,
    logoPosition,
    count,
    size,
    customWidth,
    customHeight,
    scene: text(c.scene, 500),
    headline: text(c.headline, 100),
    tagline: text(c.tagline, 200),
    buttonText: text(c.buttonText, 40),
    showLogo: c.showLogo === true,
    logoOpacity: opacity >= 0 && opacity <= 100 ? Math.round(opacity) : 90,
  };
}
