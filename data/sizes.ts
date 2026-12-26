export type PosterSize = {
  name: string;
  /** The size Claude draws in. */
  width: number;
  height: number;
  safe: { left: number; top: number; right: number; bottom: number };
  tip: string;
  /** Custom only: the size of the finished picture. */
  output?: { width: number; height: number };
};

/** The part of the choices that says how large the poster is. */
export type SizeChoice = {
  /** A name from the list below, or "Custom". */
  size: string;
  /** In pixels, as typed. */
  customWidth: string;
  customHeight: string;
};

/**
 * The poster sizes. The short side is always 1080, so the drawing kit fits all.
 * "safe" is where text and photos stay: apps cover the rest with their buttons.
 */
const story = { left: 80, top: 250, right: 1000, bottom: 1670 };
const wide = "Use the width: for example the product on one side and the text on the other. It is shown small on a phone, so no text is smaller than 48.";

export const sizes: PosterSize[] = [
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
];

export const custom = "Custom";
/** Larger ones take too long to draw. */
const [minSide, maxSide, maxRatio] = [300, 2000, 3];

/** What is wrong with a custom size, or null. */
export function findSizeProblem(c: SizeChoice) {
  if (c.size !== custom) return null;
  const typed = [c.customWidth, c.customHeight];
  const sides = typed.map((side) => (/^\d+$/.test(side) ? Number(side) : 0));
  if (!sides.every((side) => side >= minSide && side <= maxSide)) {
    return `Use a width and height from ${minSide} to ${maxSide} px.`;
  }
  return Math.max(...sides) > Math.min(...sides) * maxRatio
    ? `The long side can be at most ${maxRatio} times the short side.`
    : null;
}

export function findSize(c: SizeChoice): PosterSize {
  if (c.size !== custom || findSizeProblem(c)) {
    return sizes.find((size) => size.name === c.size) ?? sizes[0];
  }
  const output = { width: Number(c.customWidth), height: Number(c.customHeight) };
  const scale = 1080 / Math.min(output.width, output.height);
  const width = Math.round(output.width * scale);
  const height = Math.round(output.height * scale);
  const tips = [
    width > height * 1.3 && wide,
    scale > 1.5 &&
      `The finished picture is only ${output.width} by ${output.height} pixels, so use few words and no text smaller than ${Math.min(60, Math.round(16 * scale))}.`,
  ];
  return {
    name: "a size the customer chose",
    width,
    height,
    safe: { left: 80, top: 80, right: width - 80, bottom: height - 80 },
    tip: tips.filter(Boolean).join(" "),
    output,
  };
}

/** The size of the finished picture, such as "1080 x 1920". */
export function formatSize(c: SizeChoice) {
  const size = findSize(c);
  const { width, height } = size.output ?? size;
  return `${width} x ${height}`;
}
