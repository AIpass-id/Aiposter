/**
 * Typed text, cut to a length. Half emojis (from the cut) and invisible control
 * characters can't be saved in the database, so they are taken out.
 */
export function cleanText(value: string, max: number) {
  return value
    .trim()
    .slice(0, max)
    .replace(/\p{Cs}|[^\P{Cc}\n\t]/gu, "")
    .trim();
}
