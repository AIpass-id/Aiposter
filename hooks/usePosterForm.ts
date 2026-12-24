import { useCallback, useState } from "react";
import { events } from "@/data/events";
import { products } from "@/data/products";
import { steps } from "@/data/steps";
import { api, messageOf } from "@/lib/api";
import {
  loadImage,
  photoKey,
  posterKey,
  saveImage,
  shrinkLogo,
  shrinkPhoto,
} from "@/lib/images";
import type { Poster, PosterChoices, SavedChoices, Version } from "@/types";

const start: PosterChoices = {
  photo: null,
  product: products[0].name,
  type: products[0].types[0],
  event: events[0].name,
  themeMode: "Preset",
  theme: products[0].themes[0],
  scene: "",
  extras: [],
  headline: "",
  tagline: "",
  price: "",
  buttonText: "",
  noteTitle: null,
  showLogo: false,
  logo: null,
  logoPosition: "Top right",
  logoOpacity: 90,
  count: 4,
};

type Generated = {
  images: (string | null)[];
  posterId: string | null;
  versionId: string;
  saved: boolean | "error";
};

/** Keeps the choices while moving between steps, and the posters made. */
export function usePosterForm() {
  const [choices, setChoices] = useState(start);
  const [step, setStep] = useState(0);
  const [furthest, setFurthest] = useState(0);
  const [posterId, setPosterId] = useState<string | null>(null);
  const [versions, setVersions] = useState<Version[]>([]);
  const [versionId, setVersionId] = useState("");
  const [picked, setPicked] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  /** Mobile only: the result has its own screen. */
  const [showResult, setShowResult] = useState(false);

  function change(values: Partial<PosterChoices>) {
    setChoices((old) => ({ ...old, ...values }));
  }

  function goTo(next: number) {
    setStep(next);
    setFurthest((old) => Math.max(old, next));
    setShowResult(false);
  }

  function pickVersion(id: string) {
    setVersionId(id);
    setPicked(0);
  }

  async function generate() {
    if (!choices.photo || busy) return;
    setBusy(true);
    setMessage("Making your posters. This can take a few minutes, so keep this page open.");
    try {
      const photo = await shrinkPhoto(choices.photo);
      const body = new FormData();
      // The server only takes the choices it knows.
      body.set("choices", JSON.stringify(choices));
      body.set("photo", photo, "photo.jpg");
      if (choices.showLogo && choices.logo) {
        body.set("logo", await shrinkLogo(choices.logo), "logo.png");
      }
      if (posterId) body.set("posterId", posterId);
      const made = await api<Generated>("generate", { method: "POST", body });
      setMessage("");

      try {
        await saveImage(photoKey(made.versionId), photo);
        for (const [i, image] of made.images.entries()) {
          if (!image) continue;
          const blob = await (await fetch(image)).blob();
          await saveImage(posterKey(made.versionId, i), blob);
        }
      } catch {
        setMessage(
          "This browser couldn't keep the pictures. Download them before you leave.",
        );
      }

      const number = versions.length + 1;
      setVersions([
        {
          id: made.versionId,
          name: `Version ${number}`,
          note: number === 1 ? "First posters" : "Generated again",
          createdAt: new Date().toISOString(),
          imageCount: made.images.length,
        },
        ...versions,
      ]);
      if (made.posterId) setPosterId(made.posterId);
      if (made.saved === "error") {
        setMessage("Your posters are ready, but they weren't saved in My posters.");
      }
      pickVersion(made.versionId);
      setShowResult(true);
    } catch (error) {
      setMessage(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  /** Opens a saved poster, from "Edit" in My posters. */
  const open = useCallback(async (id: string) => {
    try {
      const { poster, choices: saved } = await api<{
        poster: Poster;
        choices: SavedChoices;
      }>(`posters/${encodeURIComponent(id)}`);
      const photo = await loadImage(photoKey(poster.versions[0].id));
      setChoices({ ...start, ...saved, photo });
      setPosterId(poster.id);
      setVersions(poster.versions);
      setVersionId(poster.versions[0].id);
      setPicked(0);
      setStep(steps.length - 1);
      setFurthest(steps.length - 1);
      setShowResult(false);
      setMessage("");
    } catch (error) {
      setMessage(messageOf(error));
    }
  }, []);

  return {
    choices,
    change,
    step,
    furthest,
    goTo,
    versions,
    version: versions.find((v) => v.id === versionId),
    pickVersion,
    picked,
    setPicked,
    showResult,
    setShowResult,
    busy,
    message,
    generate,
    open,
  };
}

export type StepProps = {
  choices: PosterChoices;
  change: (values: Partial<PosterChoices>) => void;
};
