import { readChoices } from "@/lib/choices";
import { posterColumns, toPoster } from "@/lib/posters";
import { fail, notLoggedIn, notSetUp, reply } from "@/lib/reply";
import { getSupabase, getUser } from "@/lib/supabase/server";

/** One poster with the choices of its newest version, for Edit. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await getSupabase();
  if (!supabase) return notSetUp();
  if (!(await getUser(supabase))) return notLoggedIn();

  const [poster, newest] = await Promise.all([
    supabase.from("posters").select(posterColumns).eq("id", id).maybeSingle(),
    supabase
      .from("versions")
      .select("choices")
      .eq("poster_id", id)
      .order("number", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const choices = readChoices(newest.data?.choices);
  if (!poster.data || !choices) return fail("This poster wasn't found.", 404);
  return reply({ poster: toPoster(poster.data), choices });
}
