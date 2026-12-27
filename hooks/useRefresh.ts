import { useState } from "react";
import { api, messageOf } from "@/lib/api";
import {
  findPhotos,
  loadImage,
  photoKey,
  posterKey,
  readBlob,
  reloadImage,
  saveImage,
  logoKey,
  sourceKey,
} from "@/lib/images";
import type { SavedChoices } from "@/types";

/**
 * Gets a finished poster back when its picture is missing. The server draws it
 * again from the saved program, so it costs no AI tokens.
 */
export function useRefresh(versionId: string, index: number) {
  const key = posterKey(versionId, index);
  const [state, setState] = useState({ key, busy: false, message: "" });
  // What was said about another poster doesn't count here.
  const { busy, message } = state.key === key ? state : { busy: false, message: "" };

  async function refresh() {
    if (state.busy) return;
    setState({ key, busy: true, message: "" });
    let problem = "";
    try {
      if (!(await reloadImage(key))) {
        const { body, photos, logo } = await findPhotos(versionId);
        body.set("index", String(index));
        const made = await api<{ image: string; code: string; choices: SavedChoices }>(
          `versions/${encodeURIComponent(versionId)}`,
          { method: "POST", body },
        );
        await saveImage(key, await readBlob(made.image));
        // An edit needs these.
        const source = JSON.stringify({ code: made.code, choices: made.choices });
        await saveImage(
          sourceKey(versionId, index),
          new Blob([source], { type: "application/json" }),
        );
        if (!(await loadImage(photoKey(versionId, 0)))) {
          for (const [i, photo] of photos.entries()) {
            await saveImage(photoKey(versionId, i), photo);
          }
          if (logo) await saveImage(logoKey(versionId), logo);
        }
      }
    } catch (error) {
      problem = messageOf(error);
    }
    setState({ key, busy: false, message: problem });
  }

  return { refresh, busy, message };
}
