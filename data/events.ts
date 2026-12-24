/**
 * One event per poster. "ideas" are headline suggestions in Detail, "look" is
 * the decoration and mood the AI gets.
 */
export const events: { name: string; ideas: string[]; look?: string }[] = [
  { name: "No event", ideas: ["Special Promo", "New Arrival", "Best Seller"] },
  {
    name: "Christmas",
    ideas: ["Christmas Promo", "Christmas Gift", "Christmas Special"],
    look: "Subtle Christmas decorations around the product: pine branches, vintage ornaments and warm festive lights. Family-oriented and festive.",
  },
  {
    name: "New Year",
    ideas: ["New Year Promo", "New Year Sale", "New Year Special"],
    look: "New Year celebration: fireworks, confetti and small sparkling lights. Hopeful and festive.",
  },
  {
    name: "Lunar New Year",
    ideas: ["Lunar New Year Promo", "Lucky Gift", "Lunar New Year Special"],
    look: "Lunar New Year decorations: red lanterns, plum blossoms and gold cloud patterns. Lucky and joyful.",
  },
  {
    name: "Ramadan",
    ideas: ["Ramadan Promo", "Iftar Special", "Ramadan Kareem"],
    look: "Calm Ramadan evening: a crescent moon, lanterns and Islamic geometric patterns. Peaceful and respectful, without people or religious text.",
  },
  {
    name: "Valentine",
    ideas: ["Valentine Promo", "Valentine Gift", "Made with Love"],
    look: "Valentine touches: roses, ribbons and small hearts. Romantic and gentle.",
  },
  {
    name: "Eid",
    ideas: ["Eid Promo", "Eid Hampers", "Eid Mubarak"],
    look: "Eid al-Fitr decorations: woven ketupat, lanterns and Islamic geometric patterns. Grateful and family-oriented, without religious text.",
  },
  {
    name: "Independence Day",
    ideas: ["Merdeka Promo", "17 August Sale", "Independence Day Special"],
    look: "Indonesian Independence Day, 17 August: red and white bunting and ribbons. Proud and energetic.",
  },
  {
    name: "Mother's Day",
    ideas: ["Mother's Day Promo", "Gift for Mom", "Mother's Day Special"],
    look: "Mother's Day touches: soft flowers and ribbons. Loving and warm.",
  },
];
