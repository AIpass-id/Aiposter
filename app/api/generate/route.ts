import { editPoster, isClaudeReady, isPicture, makePosters } from "@/lib/ai";
import { readChoices } from "@/lib/choices";
import { isPremium, readEdit } from "@/lib/edit";
import { replyLive, wantsLive } from "@/lib/live";
import type { Progress } from "@/lib/progress";
import { findMissingType } from "@/lib/products";
import { fail, notLoggedIn, notSetUp, reply } from "@/lib/reply";
import { getSupabase, getUser, stayLoggedIn } from "@/lib/supabase/server";
import { getVisitor } from "@/lib/visitor";

/** Why a free account can't make a poster now. See supabase/limits.sql. */
const limits: Record<string, string> = {
  used: "Your free poster is used. It is 1 for all accounts on this device or internet connection. Use a premium key to make more.",
  wait: "A free poster is already being made. Try again in a few minutes.",
  tries: "Too many tries today. Please try again tomorrow.",
};

/** Claude needs a while to design and draw. In seconds. */
export const maxDuration = 300;

/**
 * Makes the posters, or changes one, and saves them. Only for logged-in users,
 * with a limit for free accounts, because every poster costs money. The browser
 * can ask to hear every step while it waits: see lib/live.ts.
 */
export async function POST(request: Request) {
  // First, so strangers can't send big files.
  const supabase = await getSupabase();
  if (!supabase) return notSetUp();
  const user = await getUser(supabase);
  if (!user) return notLoggedIn();

  const form = await request.formData().catch(() => null);
  const photos = form?.getAll("photo") ?? [];
  const logo = form?.get("logo");
  const posterId = form?.get("posterId");
  const photoSet = form?.get("photoSet");
  let input: unknown = null;
  try {
    input = JSON.parse(String(form?.get("choices")));
  } catch {
    // readChoices answers null below.
  }
  const choices = readChoices(input);
  if (!choices) return fail("Some choices are missing.", 400);
  const edit = form && readEdit(form);
  if (edit === undefined) return fail("Write what you want to change first.", 400);
  if (edit && !(await isPremium(supabase, user.id))) {
    return fail("Editing is only for premium accounts.", 403);
  }
  if (
    photos.length !== choices.products.length ||
    !photos.every((p) => p instanceof File && p.type.startsWith("image/"))
  ) {
    return fail("Add a photo for each product first.", 400);
  }
  if (choices.products.some((p) => !p.name)) {
    return fail("Add a name for each product first.", 400);
  }
  const missingType = findMissingType(choices);
  if (missingType) return fail(missingType, 400);
  const files = [...photos, logo].filter((file) => file instanceof File);
  if (files.reduce((sum, file) => sum + file.size, 0) > 4 * 1024 * 1024) {
    return fail("The photos are too large together. Use smaller ones.", 413);
  }
  if ((await Promise.all(files.map(isPicture))).includes(false)) {
    return fail("Use a normal JPG or PNG picture.", 400);
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return fail("The poster AI isn't set up yet.", 503);
  }

  // Before counting, so a wrong key or no credit doesn't use up someone's free poster.
  if (!(await isClaudeReady())) {
    return fail(
      "The poster AI isn't connected right now. This didn't use your free poster.",
      503,
    );
  }

  const visitor = await getVisitor();
  const allowed = await supabase.rpc("start_generation", {
    amount: edit ? 1 : choices.count,
    from_device: visitor.device,
    from_network: visitor.network,
  });
  if (allowed.error) {
    console.error("Checking the limit failed:", allowed.error.message);
    return fail("Your limit couldn't be checked. Please try again.", 502);
  }
  if (allowed.data !== "ok") {
    return fail(limits[allowed.data] ?? limits.used, 429);
  }

  const make = async (report: (progress: Progress) => void) => {
    let posters: { image: string; code: string }[];
    try {
      const input = {
        choices,
        photos: photos.filter((file) => file instanceof File),
        logo: choices.showLogo && logo instanceof File ? logo : null,
      };
      posters = edit
        ? [await editPoster({ ...input, edit }, report)]
        : await makePosters(input, report);
    } catch (error) {
      console.error("Making posters failed:", error);
      return {
        error: edit
          ? "This change couldn't be made. Try it in other words."
          : "The posters couldn't be made. Please try again in a few minutes.",
      };
    }

    const images = posters.map((poster) => poster.image);
    const codes = posters.map((poster) => poster.code);

    // Only now the free poster is used up, so a failed try doesn't cost it.
    const finished = await supabase.rpc("finish_generation");
    if (finished.error) {
      console.error("Counting the poster failed:", finished.error.message);
    }

    // Another account may own this id by now. Then it becomes a new poster.
    const saved = await supabase.rpc("save_poster", {
      choices: {
        ...choices,
        // The programs are text. With them, Refresh can draw the posters again.
        codes,
        // Which photos in the browser belong to it, when it never got the answer.
        photoSet: typeof photoSet === "string" ? photoSet.slice(0, 40) : "",
        // The history shows what was changed.
        ...(edit && { edit: edit.wish }),
      },
      image_count: images.length,
      old_poster: typeof posterId === "string" && posterId ? posterId : null,
    });
    if (saved.error) {
      // The posters cost money, so send them back anyway.
      console.error("Saving the poster failed:", saved.error.message);
      return {
        images,
        codes,
        posterId: null,
        versionId: crypto.randomUUID(),
        saved: "error",
      };
    }
    return { images, codes, ...saved.data, saved: true };
  };

  if (wantsLive(request)) {
    await stayLoggedIn(supabase);
    return replyLive(make);
  }
  const made = await make(() => {});
  return "error" in made ? fail(made.error, 502) : reply(made);
}
