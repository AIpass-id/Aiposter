import type { IconName } from "@/components/ui/Icon";

/**
 * What people see as "Theme": one per poster, or their own words. "look" is the
 * decoration and mood the AI gets. The database calls it "event".
 */
export const events: { name: string; icon: IconName; look?: string }[] = [
  { name: "No theme", icon: "none" },
  {
    name: "Christmas",
    icon: "tree",
    look: "Subtle Christmas decorations around the product: pine branches, vintage ornaments and warm festive lights. Family-oriented and festive.",
  },
  {
    name: "New Year",
    icon: "firework",
    look: "New Year celebration: fireworks, confetti and small sparkling lights. Hopeful and festive.",
  },
  {
    name: "Lunar New Year",
    icon: "lantern",
    look: "Lunar New Year decorations: red lanterns, plum blossoms and gold cloud patterns. Lucky and joyful.",
  },
  {
    name: "Ramadan",
    icon: "moon",
    look: "Calm Ramadan evening: a crescent moon, lanterns and Islamic geometric patterns. Peaceful and respectful, without people or religious text.",
  },
  {
    name: "Valentine",
    icon: "heart",
    look: "Valentine touches: roses, ribbons and small hearts. Romantic and gentle.",
  },
  {
    name: "Eid",
    icon: "ketupat",
    look: "Eid al-Fitr decorations: woven ketupat, lanterns and Islamic geometric patterns. Grateful and family-oriented, without religious text.",
  },
  {
    name: "Independence Day",
    icon: "flag",
    look: "Indonesian Independence Day, 17 August: red and white bunting and ribbons. Proud and energetic.",
  },
  {
    name: "Mother's Day",
    icon: "flower",
    look: "Mother's Day touches: soft flowers and ribbons. Loving and warm.",
  },
];

/** Posters from before have the old name of "No theme". */
export const readEvent = (name: string) =>
  name === "No event" ? events[0].name : name;
