import type { FormProduct } from "@/types";

/** More would be too small to read on one poster. */
export const maxProducts = 4;

export const emptyProduct = { photo: null, name: "", price: "", description: "" };

let lastId = 0;

export function newProduct(): FormProduct {
  return { ...emptyProduct, id: `product-${++lastId}` };
}

/** What still has to be filled in before generating, or null. */
export function findMissing(products: FormProduct[]) {
  for (const [i, { photo, name }] of products.entries()) {
    const needs = [!photo && "a photo", !name.trim() && "a name"].filter(Boolean);
    if (needs.length > 0) {
      const who = products.length > 1 ? `Product ${i + 1}` : "Your product";
      return `${who} needs ${needs.join(" and ")} first.`;
    }
  }
  return null;
}
