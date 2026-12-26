import { useCallback, useState } from "react";
import { useAccount } from "@/hooks/useAccount";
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
import { emptyProduct, findMissing, newProduct } from "@/lib/products";
import type { Poster, PosterChoices, SavedChoices, Version } from "@/types";

const start: Omit<PosterChoices, "products"> = {
  product: products[0].name,
  otherProduct: "",
  type: products[0].types[0],
  event: events[0].name,
  themeMode: "Preset",
  theme: products[0].themes[0],
  scene: "",
  extras: [],
  headline: "",
  tagline: "",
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
  const [choices, setChoices] = useState<PosterChoices>({
    ...start,
    // A fixed id, so the server and the browser make the same page.
    products: [{ ...emptyProduct, id: "first" }],
  });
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

  /** Free accounts make one poster. The server checks this too. */
  const premium = useAccount()?.plan === "premium";
  const count = premium ? choices.count : 1;
  const missing = findMissing(choices);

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
    if (missing || busy) return;
    setBusy(true);
    setMessage("Making your posters. This can take a few minutes, so keep this page open.");
    try {
      // Vercel allows 4.5 MB for all photos together.
      const size = choices.products.length > 1 ? 1200 : 1600;
      const photos = await Promise.all(
        choices.products.map((p) => shrinkPhoto(p.photo!, size)),
      );
      const body = new FormData();
      // The server only takes the choices it knows.
      body.set("choices", JSON.stringify({ ...choices, count }));
      for (const photo of photos) body.append("photo", photo, "photo.jpg");
      if (choices.showLogo && choices.logo) {
        body.set("logo", await shrinkLogo(choices.logo), "logo.png");
      }
      if (posterId) body.set("posterId", posterId);
      const made = await api<Generated>("generate", { method: "POST", body });
      setMessage("");

      try {
        for (const [i, photo] of photos.entries()) {
          await saveImage(photoKey(made.versionId, i), photo);
        }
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
      const products = await Promise.all(
        saved.products.map(async (product, i) => ({
          ...newProduct(),
          ...product,
          photo: await loadImage(photoKey(poster.versions[0].id, i)),
        })),
      );
      setChoices({ ...start, ...saved, products });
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
    missing,
    premium,
    generate,
    open,
  };
}

export type StepProps = {
  choices: PosterChoices;
  change: (values: Partial<PosterChoices>) => void;
};
