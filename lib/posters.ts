import { readEvent } from "@/data/events";
import { formatSize } from "@/data/sizes";
import type { Poster } from "@/types";

export const posterColumns =
  "id, name, product, type, event, theme, updated_at, versions(id, number, note, image_count, created_at, edit:choices->>edit, size:choices->>size, customWidth:choices->>customWidth, customHeight:choices->>customHeight)";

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
    /** Empty for posters from before there were sizes. */
    size: string | null;
    customWidth: string | null;
    customHeight: string | null;
  }[];
};

/** Database row to the shape that the app uses. */
export function toPoster(row: Row): Poster {
  return {
    id: row.id,
    name: row.name,
    product: row.product,
    type: row.type,
    event: readEvent(row.event),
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
        size: formatSize({
          size: v.size ?? "",
          customWidth: v.customWidth ?? "",
          customHeight: v.customHeight ?? "",
        }),
      })),
  };
}
