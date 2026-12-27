import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useAccount } from "@/hooks/useAccount";
import { continueMaking, finishMaking, startMaking, useMaking } from "@/hooks/useMaking";
import { events } from "@/data/events";
import { products } from "@/data/products";
import { formatSize, sizes } from "@/data/sizes";
import { steps } from "@/data/steps";
import { api, apiLive, messageOf } from "@/lib/api";
import {
  downloadImage,
  keepPhotos,
  loadImage,
  logoKey,
  photoKey,
  posterKey,
  readBlob,
  saveImage,
  shrinkLogo,
  shrinkPhoto,
  sourceKey,
} from "@/lib/images";
import { emptyProduct, findMissing, newProduct } from "@/lib/products";
import { addProgress, describeDraft, newDraft } from "@/lib/progress";
import type { Poster, PosterChoices, SavedChoices, Version } from "@/types";

const start: Omit<PosterChoices, "products"> = {
  product: products[0].name,
  otherProduct: "",
  type: products[0].types[0],
  event: events[0].name,
  themeMode: "Preset",
  theme: products[0].themes[0],
  scene: "",
  headline: "",
  tagline: "",
  buttonText: "",
  noteTitle: null,
  showLogo: false,
  logo: null,
  logoPosition: "Top right",
  logoOpacity: 90,
  count: 4,
  size: sizes[0].name,
  customWidth: "",
  customHeight: "",
};

type Generated = {
  images: string[];
  /** The programs that drew them. */
  codes: string[];
  posterId: string | null;
  versionId: string;
  saved: boolean | "error";
};

/** What an edit needs from the poster it changes. */
type Source = { code: string; choices: SavedChoices };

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
  const [editing, setEditing] = useState(false);
  const making = useMaking().busy;
  const busy = editing || making;
  const router = useRouter();
  const [message, setMessage] = useState("");
  /** Under the edit bar, beside the poster. */
  const [editMessage, setEditMessage] = useState("");
  /** Mobile only: the result has its own screen. */
  const [showResult, setShowResult] = useState(false);

  /** Free accounts make one poster. The server checks this too. */
  const account = useAccount();
  const premium = account?.plan === "premium";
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
    setEditMessage("");
  }

  /**
   * Downloads the pictures, keeps them in this browser too and shows them.
   * Returns a problem or "".
   */
  async function show(made: Generated, sent: FormData, note?: string) {
    let problem = "";
    const saved: SavedChoices = JSON.parse(String(sent.get("choices")));
    const pictures = await Promise.all(made.images.map(readBlob));
    const name = saved.headline || saved.products[0].name;
    for (const [i, picture] of pictures.entries()) {
      const number = pictures.length > 1 ? ` ${i + 1}` : "";
      downloadImage(picture, `AI Poster ${name.slice(0, 40)}${number}`);
      // Browsers skip downloads that start at the same moment.
      if (number) await new Promise((resolve) => setTimeout(resolve, 300));
    }
    try {
      for (const [i, photo] of sent.getAll("photo").entries()) {
        await saveImage(photoKey(made.versionId, i), photo as File);
      }
      const logo = sent.get("logo");
      if (logo) await saveImage(logoKey(made.versionId), logo as File);
      for (const [i, image] of pictures.entries()) {
        await saveImage(posterKey(made.versionId, i), image);
        const source: Source = { code: made.codes[i], choices: saved };
        await saveImage(
          sourceKey(made.versionId, i),
          new Blob([JSON.stringify(source)], { type: "application/json" }),
        );
      }
    } catch {
      problem =
        "This browser couldn't keep the pictures. You can find them in your Downloads folder.";
    }
    if (made.saved === "error") {
      problem = "Your posters are ready, but they weren't saved in My posters.";
    }

    const number = versions.length + 1;
    setVersions([
      {
        id: made.versionId,
        name: `Version ${number}`,
        note: note ?? (number === 1 ? "First posters" : "Generated again"),
        createdAt: new Date().toISOString(),
        imageCount: made.images.length,
        size: formatSize(saved),
      },
      ...versions,
    ]);
    if (made.posterId) setPosterId(made.posterId);
    pickVersion(made.versionId);
    setShowResult(true);
    return problem;
  }

  /** My posters shows that it is busy, and the posters when they are ready. */
  async function generate() {
    if (missing || busy) return;
    if (account === null) return setMessage("Please log in first.");
    setMessage("");
    startMaking(count);
    router.push("/posters");
    let problem = "";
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
      await keepPhotos(body);
      const made = await apiLive<Generated>(
        "generate",
        { method: "POST", body },
        continueMaking,
      );
      problem = await show(made, body);
    } catch (error) {
      problem = messageOf(error);
    }
    setMessage(problem);
    finishMaking(problem);
  }

  /** Changes the selected poster into a new version. Premium only. */
  async function edit(wish: string) {
    if (busy || !wish.trim()) return false;
    setEditing(true);
    setEditMessage("Changing your poster. Keep this page open.");
    try {
      const body = new FormData();
      const link = await loadImage(sourceKey(versionId, picked));
      if (!link) {
        throw new Error(
          "This poster can't be edited. It is an older one, or it was made in another browser.",
        );
      }
      const source: Source = JSON.parse(await (await readBlob(link)).text());
      for (let i = 0; i < source.choices.products.length; i++) {
        const photo = await loadImage(photoKey(versionId, i));
        if (!photo) throw new Error("The photos of this poster are gone.");
        body.append("photo", await readBlob(photo), "photo.jpg");
      }
      const logo = await loadImage(logoKey(versionId));
      if (logo) body.set("logo", await readBlob(logo), "logo.png");
      body.set("choices", JSON.stringify(source.choices));
      body.set("code", source.code);
      body.set("edit", wish);
      if (posterId) body.set("posterId", posterId);
      await keepPhotos(body);
      let draft = newDraft;
      const made = await apiLive<Generated>(
        "generate",
        { method: "POST", body },
        (progress) => {
          draft = addProgress(draft, progress);
          setEditMessage(`${describeDraft(draft)[0]}. Keep this page open.`);
        },
      );
      setEditMessage(await show(made, body, `Edited: ${wish.trim()}`));
      return true;
    } catch (error) {
      setEditMessage(messageOf(error));
      return false;
    } finally {
      setEditing(false);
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
      // On mobile the edit bar is there. "Back" goes to the choices.
      setShowResult(true);
      setMessage("");
      setEditMessage("");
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
    editMessage,
    missing,
    premium,
    generate,
    edit,
    open,
  };
}

export type StepProps = {
  choices: PosterChoices;
  change: (values: Partial<PosterChoices>) => void;
};
