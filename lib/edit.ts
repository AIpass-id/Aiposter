import type { SupabaseClient } from "@supabase/supabase-js";
import { cleanText } from "@/lib/text";

/** A change to a poster that is already made. Only for premium accounts. */
export type Edit = {
  /** The program that drew the poster. The browser keeps it: see lib/images.ts. */
  code: string;
  /** What the customer typed. */
  wish: string;
};

export const maxWish = 300;
const maxCode = 100_000;

/** null when this isn't an edit, undefined when something is wrong with it. */
export function readEdit(form: FormData): Edit | null | undefined {
  const code = form.get("code");
  const wish = form.get("edit");
  if (code === null && wish === null) return null;
  if (typeof code !== "string" || typeof wish !== "string") return undefined;
  const text = cleanText(wish, maxWish);
  if (!code || code.length > maxCode || !text) return undefined;
  return {
    // Forms change the line ends, and then an edit can't find its place.
    code: code.replaceAll("\r\n", "\n"),
    wish: text,
  };
}

export async function isPremium(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase
    .from("premium")
    .select("ends_at")
    .eq("user_id", userId)
    .maybeSingle();
  return Boolean(data) && new Date(data?.ends_at).getTime() > Date.now();
}
