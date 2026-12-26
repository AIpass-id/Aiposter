/**
 * The poster sizes. The short side is always 1080, so the drawing kit fits all.
 * "safe" is where text and photos stay: apps cover the rest with their buttons.
 */
const story = { left: 80, top: 250, right: 1000, bottom: 1670 };
const wide = "Use the width: for example the product on one side and the text on the other. It is shown small on a phone, so no text is smaller than 48.";

export const sizes = [
  { name: "WhatsApp Story", width: 1080, height: 1920, safe: story, tip: "" },
  { name: "Instagram Story", width: 1080, height: 1920, safe: story, tip: "" },
  {
    name: "Instagram Reels",
    width: 1080,
    height: 1920,
    safe: { left: 80, top: 250, right: 960, bottom: 1500 },
    tip: "The app shows its buttons and caption at the right and bottom, so let only the background continue there.",
  },
  {
    name: "TikTok",
    width: 1080,
    height: 1920,
    safe: { left: 80, top: 200, right: 920, bottom: 1450 },
    tip: "The app shows its buttons and caption at the right and bottom, so let only the background continue there.",
  },
  {
    name: "Instagram Post",
    width: 1080,
    height: 1350,
    safe: { left: 80, top: 80, right: 1000, bottom: 1270 },
    tip: "",
  },
  {
    name: "Pinterest",
    width: 1080,
    height: 1620,
    safe: { left: 80, top: 80, right: 1000, bottom: 1540 },
    tip: "",
  },
  {
    name: "YouTube",
    width: 1920,
    height: 1080,
    safe: { left: 80, top: 80, right: 1840, bottom: 930 },
    tip: `It is the thumbnail of a video. ${wide} Make the headline very large.`,
  },
  {
    name: "Portrait",
    width: 1080,
    height: 1440,
    safe: { left: 80, top: 80, right: 1000, bottom: 1360 },
    tip: "",
  },
  {
    name: "Square",
    width: 1080,
    height: 1080,
    safe: { left: 80, top: 80, right: 1000, bottom: 1000 },
    tip: "There is little height, so keep it to few, large elements.",
  },
  {
    name: "Landscape",
    width: 1920,
    height: 1080,
    safe: { left: 80, top: 80, right: 1840, bottom: 1000 },
    tip: wide,
  },
] as const;

export type SizeName = (typeof sizes)[number]["name"];
export type PosterSize = (typeof sizes)[number];

export const findSize = (name: SizeName) =>
  sizes.find((size) => size.name === name) ?? sizes[0];
