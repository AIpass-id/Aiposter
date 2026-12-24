import { fail, notLoggedIn, notSetUp, readJson, reply } from "@/lib/reply";
import { getSupabase, getUser } from "@/lib/supabase/server";

/**
 * The admin panel. The database checks who is admin, in supabase/admin.sql,
 * and answers with this code for everyone else.
 */
const NOT_ALLOWED = "42501";

async function run(name: string, values?: Record<string, unknown>) {
  const supabase = await getSupabase();
  if (!supabase) return { problem: notSetUp() };
  if (!(await getUser(supabase))) return { problem: notLoggedIn() };
  const { data, error } = await supabase.rpc(name, values);
  if (!error) return { data };
  if (error.code === NOT_ALLOWED) {
    return { problem: fail("Only the admin can do this.", 403) };
  }
  console.error("Admin panel failed:", error.message);
  return { problem: fail("That didn't work. Please try again.", 502) };
}

/** All users and premium keys. */
export async function GET() {
  const { data, problem } = await run("admin_overview");
  return problem ?? reply(data);
}

/** Makes new premium keys. */
export async function POST(request: Request) {
  const body = await readJson(request);
  const { amount, days } = body ?? {};
  const between = (n: unknown, max: number) =>
    Number.isInteger(n) && (n as number) >= 1 && (n as number) <= max;
  if (!between(amount, 20)) return fail("Make 1 to 20 keys at a time.", 400);
  if (!between(days, 365)) return fail("Choose 1 to 365 days.", 400);

  const { problem } = await run("admin_make_keys", { amount, key_days: days });
  return problem ?? reply({ ok: true });
}

/** Deletes a key that nobody used. */
export async function DELETE(request: Request) {
  const body = await readJson(request);
  if (typeof body?.key !== "string") return fail("Choose a key.", 400);
  const { data, problem } = await run("admin_delete_key", { old_key: body.key });
  if (problem) return problem;
  return data ? reply({ ok: true }) : fail("This key is already used or gone.", 409);
}
