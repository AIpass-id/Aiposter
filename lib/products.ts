import { findSizeProblem } from "@/data/sizes";
import type { FormProduct, PosterChoices, SavedChoices } from "@/types";

/** More would be too small to read on one poster. */
export const maxProducts = 4;

export const emptyProduct = { photo: null, name: "", price: "", description: "" };

let lastId = 0;

export function newProduct(): FormProduct {
  return { ...emptyProduct, id: `product-${++lastId}` };
}

/** What still has to be filled in before generating, or null. */
export function findMissing(choices: PosterChoices) {
  const { products } = choices;
  for (const [i, { photo, name }] of products.entries()) {
    const needs = [!photo && "a photo", !name.trim() && "a name"].filter(Boolean);
    if (needs.length > 0) {
      const who = products.length > 1 ? `Product ${i + 1}` : "Your product";
      return `${who} needs ${needs.join(" and ")} first.`;
    }
  }
  if (!choices.event.trim()) return "Write your theme first.";
  return findMissingType(choices) ?? findSizeProblem(choices);
}

/** The same, for what people sell. */
export function findMissingType(c: SavedChoices) {
  if (c.product === "Other" && !c.otherProduct.trim()) {
    return "Write what your product is first.";
  }
  return c.type.trim() ? null : "Write the type of product first.";
}
