import { isPicture, makePosters } from "@/lib/ai";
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
  const photo = form?.get("photo");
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
  if (!(photo instanceof File) || !photo.type.startsWith("image/")) {
    return fail("Add a product photo first.", 400);
  }
  if (photo.size + (logo instanceof File ? logo.size : 0) > 4 * 1024 * 1024) {
    return fail("The photo is too large.", 413);
  }
  if (
    !(await isPicture(photo)) ||
    (logo instanceof File && !(await isPicture(logo)))
  ) {
    return fail("Use a normal JPG or PNG picture.", 400);
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return fail("The poster AI isn't set up yet.", 503);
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
      photo,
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
