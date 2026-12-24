import { reply } from "@/lib/reply";
import { getSupabase } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await getSupabase();
  await supabase?.auth.signOut({ scope: "local" });
  return reply({ ok: true });
}
