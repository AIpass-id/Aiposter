import { fail, notSetUp, readJson, reply } from "@/lib/reply";
import { getSupabase } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body = await readJson(request);
  const email = body?.email;
  const password = body?.password;
  if (typeof email !== "string" || typeof password !== "string") {
    return fail("Enter your email and password.", 400);
  }

  const supabase = await getSupabase();
  if (!supabase) return notSetUp();

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (!error) return reply({ ok: true });
  if (error.status === 429) {
    return fail("Too many tries. Please wait a moment.", 429);
  }
  if (error.code === "email_not_confirmed") {
    return fail("Please confirm your email first.", 403);
  }
  if (error.status === 400) return fail("Wrong email or password.", 401);
  console.error("Login failed:", error.message);
  return fail("Login didn't work. Please try again.", 502);
}
