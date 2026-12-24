import { posterColumns, toPoster } from "@/lib/posters";
import { fail, notLoggedIn, notSetUp, reply } from "@/lib/reply";
import { getSupabase, getUser } from "@/lib/supabase/server";

/** The user's posters, newest first. */
export async function GET() {
  const supabase = await getSupabase();
  if (!supabase) return notSetUp();
  if (!(await getUser(supabase))) return notLoggedIn();

  const { data, error } = await supabase
    .from("posters")
    .select(posterColumns)
    .order("updated_at", { ascending: false })
    .limit(100);
  if (error) {
    console.error("Loading posters failed:", error.message);
    return fail("Your posters couldn't be loaded. Please try again.", 502);
  }
  return reply({ posters: data.map(toPoster) });
}
