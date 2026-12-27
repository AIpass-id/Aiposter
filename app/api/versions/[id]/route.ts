import { isPicture, redrawPoster } from "@/lib/ai";
import { readChoices } from "@/lib/choices";
import { fail, notLoggedIn, notSetUp, reply } from "@/lib/reply";
import { getSupabase, getUser } from "@/lib/supabase/server";

/** Drawing takes a few seconds. */
export const maxDuration = 60;

/** Who is waiting for a drawing now: one at a time for each user. */
const drawing = new Set<string>();

/**
 * Draws a finished poster again from its saved program. It doesn't ask Claude,
 * so it uses no tokens and doesn't count for the limit. The photos come from
 * the browser, because the server doesn't keep them.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await getSupabase();
  if (!supabase) return notSetUp();
  const user = await getUser(supabase);
  if (!user) return notLoggedIn();
  if (drawing.has(user.id)) return fail("A poster is already being refreshed.", 429);

  drawing.add(user.id);
  try {
    const form = await request.formData().catch(() => null);
    const photos = (form?.getAll("photo") ?? []).filter((p) => p instanceof File);
    const logo = form?.get("logo");
    // The database only shows someone's own versions.
    const { data } = await supabase
      .from("versions")
      .select("choices")
      .eq("id", id)
      .maybeSingle();
    const choices = readChoices(data?.choices);
    if (!choices) return fail("This poster wasn't found.", 404);
    const code: unknown = data?.choices.codes?.[Number(form?.get("index"))];
    if (typeof code !== "string") {
      return fail("This poster is from before Refresh existed, so it can't come back.", 404);
    }
    const photoSet = form?.get("photoSet");
    if (
      photos.length !== choices.products.length ||
      (photoSet && photoSet !== data?.choices.photoSet)
    ) {
      return fail("The photos of this poster are not in this browser.", 409);
    }
    const files = logo instanceof File ? [...photos, logo] : photos;
    if (files.reduce((sum, file) => sum + file.size, 0) > 4 * 1024 * 1024) {
      return fail("The photos are too large together.", 413);
    }
    if ((await Promise.all(files.map(isPicture))).includes(false)) {
      return fail("The photos of this poster can't be read.", 400);
    }
    const image = await redrawPoster(
      { choices, photos, logo: choices.showLogo && logo instanceof File ? logo : null },
      code,
    );
    return reply({ image, code, choices });
  } catch (error) {
    console.error("Refreshing a poster failed:", error);
    return fail("The poster couldn't be refreshed. Please try again.", 502);
  } finally {
    drawing.delete(user.id);
  }
}
