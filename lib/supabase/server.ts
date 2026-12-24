import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Supabase for the route handlers in app/api. The login is kept in cookies
 * that scripts in the page can't read. Returns null while .env.local is empty.
 */
export async function getSupabase() {
  // First, so Next.js never saves an answer while building.
  const store = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;

  return createServerClient(url, key, {
    cookieOptions: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    },
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        for (const { name, value, options } of list) {
          store.set(name, value, options);
        }
      },
    },
  });
}

type Supabase = NonNullable<Awaited<ReturnType<typeof getSupabase>>>;

/** The logged-in user, or null. */
export async function getUser(supabase: Supabase) {
  const { data } = await supabase.auth.getClaims();
  if (!data) return null;
  return { id: data.claims.sub, email: data.claims.email ?? "" };
}
