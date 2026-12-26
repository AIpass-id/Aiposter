import { fail, notSetUp, readJson, reply } from "@/lib/reply";
import { getSupabase } from "@/lib/supabase/server";
import { getVisitor } from "@/lib/visitor";

/** What the user can do about each problem. */
const problems: Record<string, [message: string, status: number]> = {
  user_already_exists: ["This email already has an account. Please log in.", 409],
  email_exists: ["This email already has an account. Please log in.", 409],
  weak_password: ["This password is too easy to guess. Try a longer one.", 400],
  email_address_invalid: ["Please enter a real email address.", 400],
  validation_failed: ["Please enter a real email address.", 400],
  signup_disabled: ["Registration is closed right now.", 403],
  // Supabase's own mail service only writes to the project's team.
  email_address_not_authorized: ["We can't send emails to this address yet.", 503],
  over_email_send_rate_limit: ["Too many new accounts right now. Please try again in an hour.", 429],
};

/** Makes an account. confirm = the user must open the link in the email first. */
export async function POST(request: Request) {
  const body = await readJson(request);
  const name =
    typeof body?.name === "string" ? body.name.replace(/\s+/g, " ").trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const password = body?.password;
  if (!name || name.length > 60) return fail("Enter your name.", 400);
  if (!email || typeof password !== "string") {
    return fail("Enter your email and password.", 400);
  }
  if (password.length < 8) {
    return fail("Use at least 8 characters for your password.", 400);
  }
  // Supabase can't use more than 72 bytes.
  if (new TextEncoder().encode(password).length > 72) {
    return fail("This password is too long.", 400);
  }

  const supabase = await getSupabase();
  if (!supabase) return notSetUp();

  // At most 3 accounts per device: see supabase/limits.sql.
  const visitor = await getVisitor();
  const allowed = await supabase.rpc("can_register", {
    from_device: visitor.device,
    from_network: visitor.network,
  });
  if (allowed.error) {
    console.error("Checking the accounts failed:", allowed.error.message);
    return fail("Registration didn't work. Please try again.", 502);
  }
  if (!allowed.data) {
    return fail(
      "Too many accounts were made on this device or internet connection. Please log in.",
      429,
    );
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name, ...visitor } },
  });
  // For an email that is already used, Supabase may also answer without an
  // error. That way strangers can't find out who has an account.
  if (!error) return reply({ confirm: !data.session });

  const problem = problems[error.code ?? ""];
  if (problem) return fail(...problem);
  if (error.status === 429) {
    return fail("Too many tries. Please wait a moment.", 429);
  }
  console.error("Register failed:", error.message);
  return fail("Registration didn't work. Please try again.", 502);
}
