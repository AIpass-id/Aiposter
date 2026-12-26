import { isClaudeReady, isPicture, makePosters } from "@/lib/ai";
import { readChoices } from "@/lib/choices";
import { fail, notLoggedIn, notSetUp, reply } from "@/lib/reply";
import { getSupabase, getUser } from "@/lib/supabase/server";

/** Claude draws, looks and fixes, so this takes minutes. In seconds. */
export const maxDuration = 300;

/**
 * Makes the posters and saves them in My posters. Only for logged-in users,
 * with a daily limit, because every poster costs money.
 */
export async function POST(request: Request) {
  // First, so strangers can't send big files.
  const supabase = await getSupabase();
  if (!supabase) return notSetUp();
  if (!(await getUser(supabase))) return notLoggedIn();

  const form = await request.formData().catch(() => null);
  const photos = form?.getAll("photo") ?? [];
  const logo = form?.get("logo");
  const posterId = form?.get("posterId");
  let input: unknown = null;
  try {
    input = JSON.parse(String(form?.get("choices")));
  } catch {
    // readChoices answers null below.
  }
  const choices = readChoices(input);
  if (!choices) return fail("Some choices are missing.", 400);
  if (
    photos.length !== choices.products.length ||
    !photos.every((p) => p instanceof File && p.type.startsWith("image/"))
  ) {
    return fail("Add a photo for each product first.", 400);
  }
  if (choices.products.some((p) => !p.name)) {
    return fail("Add a name for each product first.", 400);
  }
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

  // Before counting, so a wrong key or no credit doesn't use up someone's daily limit.
  if (!(await isClaudeReady())) {
    return fail(
      "The poster AI isn't connected right now. This didn't use your daily limit.",
      503,
    );
  }

  // The limits are in supabase/schema.sql. Failed tries count too: they cost.
  const allowed = await supabase.rpc("start_generation", {
    amount: choices.count,
  });
  if (allowed.error) {
    console.error("Checking the limit failed:", allowed.error.message);
    return fail("Your daily limit couldn't be checked. Please try again.", 502);
  }
  if (!allowed.data) {
    return fail(
      "This goes over your daily limit. Make fewer posters or try again tomorrow.",
      429,
    );
  }

  let images: (string | null)[];
  try {
    images = await makePosters({
      choices,
      photos: photos.filter((file) => file instanceof File),
      logo: choices.showLogo && logo instanceof File ? logo : null,
    });
  } catch (error) {
    console.error("Making posters failed:", error);
    return fail("The posters couldn't be made. Please try again.", 502);
  }

  // Another account may own this id by now. Then it becomes a new poster.
  const saved = await supabase.rpc("save_poster", {
    choices,
    image_count: images.length,
    old_poster: typeof posterId === "string" && posterId ? posterId : null,
  });
  if (saved.error) {
    // The posters cost money, so send them back anyway.
    console.error("Saving the poster failed:", saved.error.message);
    return reply({
      images,
      posterId: null,
      versionId: crypto.randomUUID(),
      saved: "error",
    });
  }
  return reply({ images, ...saved.data, saved: true });
}
