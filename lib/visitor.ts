import "server-only";
import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";

/** The internet address, scrambled, so the real one is never saved. */
async function getNetwork() {
  const list = await headers();
  // Vercel sets these itself, so visitors can't fake them there.
  const ip =
    list.get("x-real-ip") ?? list.get("x-forwarded-for")?.split(",")[0].trim();
  if (!ip) return null;
  // With IPv6, only the first half belongs to the connection. The rest changes.
  const [start, end] = ip.split("::");
  const first = start.split(":");
  const rest = end ? end.split(":").length : 0;
  const isV6 = ip.includes(":") && !ip.includes(".");
  const zeros = ip.includes("::") ? Math.max(0, 8 - first.length - rest) : 0;
  const network = isV6
    ? [...first, ...Array<string>(zeros).fill("0"), ...(end ?? "").split(":")]
        .slice(0, 4)
        .join(":")
    : ip.replace(/^::ffff:/, "");
  return createHash("sha256").update(`ai-poster ${network}`).digest("hex").slice(0, 24);
}

/**
 * Recognizes a browser, for the limits in supabase/limits.sql. Websites can't
 * see a device's name, so it is a random id in a cookie that scripts in the
 * page can't read. It stays after logging out.
 */
export async function getVisitor() {
  const store = await cookies();
  const old = store.get("device")?.value ?? "";
  const device = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(old)
    ? old
    : crypto.randomUUID();
  store.set("device", device, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 365 * 24 * 60 * 60,
  });
  return { device, network: await getNetwork() };
}
