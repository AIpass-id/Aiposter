import { reply } from "@/lib/reply";
import { getSupabase, getUser } from "@/lib/supabase/server";
import type { Account } from "@/types";

/** Who is logged in, and their plan. */
export async function GET() {
  const supabase = await getSupabase();
  const user = supabase && (await getUser(supabase));
  if (!user) return reply({ account: null });

  const [{ data }, admin] = await Promise.all([
    supabase
      .from("premium")
      .select("ends_at")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase.rpc("is_admin"),
  ]);
  const endsAt: string | null = data?.ends_at ?? null;
  const active = endsAt !== null && new Date(endsAt).getTime() > Date.now();
  const account: Account = {
    name: user.name,
    email: user.email,
    plan: endsAt === null ? "free" : active ? "premium" : "expired",
    endsAt,
    admin: admin.data === true,
  };
  return reply({ account });
}
