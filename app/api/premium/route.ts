import { fail, notLoggedIn, notSetUp, readJson, reply } from "@/lib/reply";
import { getSupabase, getUser } from "@/lib/supabase/server";

/** Uses a premium key. The check itself is in supabase/schema.sql. */
export async function POST(request: Request) {
  const body = await readJson(request);
  if (typeof body?.key !== "string") return fail("Enter your key.", 400);

  const supabase = await getSupabase();
  if (!supabase) return notSetUp();
  if (!(await getUser(supabase))) return notLoggedIn();

  const { data, error } = await supabase.rpc("activate_premium_key", {
    entered_key: body.key,
  });
  if (error) {
    console.error("Premium key failed:", error.message);
    return fail("The key couldn't be checked. Please try again.", 502);
  }
  if (!data) return fail("This key is wrong or already used.", 400);
  return reply({ endsAt: data });
}
