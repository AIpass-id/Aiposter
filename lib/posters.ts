import type { Poster } from "@/types";

export const posterColumns =
  "id, name, product, type, event, theme, updated_at, versions(id, number, note, image_count, created_at, edit:choices->>edit)";

type Row = {
  id: string;
  name: string;
  product: string;
  type: string;
  event: string;
  theme: string;
  updated_at: string;
  versions: {
    id: string;
    number: number;
    note: string;
    image_count: number;
    created_at: string;
    /** What the customer asked to change. */
    edit: string | null;
  }[];
};

/** Database row to the shape that the app uses. */
export function toPoster(row: Row): Poster {
  return {
    id: row.id,
    name: row.name,
    product: row.product,
    type: row.type,
    event: row.event,
    theme: row.theme,
    updatedAt: row.updated_at,
    versions: row.versions
      .sort((a, b) => b.number - a.number)
      .map((v) => ({
        id: v.id,
        name: `Version ${v.number}`,
        note: v.edit ? `Edited: ${v.edit}` : v.note,
        createdAt: v.created_at,
        imageCount: v.image_count,
      })),
  };
}
