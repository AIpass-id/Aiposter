import "server-only";
import sharp from "sharp";

/** How different a pixel may be from the background color, from 0 to 442. */
const tolerance = 34;
/** A shadow gets darker in smaller steps than this. The edge of a product doesn't. */
const softStep = 5;

/**
 * Takes a plain background, such as white, out of a photo. Gives a PNG as large
 * as the product, or null when the background isn't plain.
 */
export async function cutOut(photo: Buffer) {
  const { data, info } = await sharp(photo)
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const total = width * height;

  const border: number[] = [];
  for (let x = 0; x < width; x++) border.push(x, total - 1 - x);
  for (let y = 0; y < height; y++) border.push(y * width, y * width + width - 1);
  const middle = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1];
  const back = [0, 1, 2].map((n) => middle(border.map((i) => data[i * 3 + n])));
  const isBack = (i: number) =>
    Math.hypot(...back.map((v, n) => data[i * 3 + n] - v)) <= tolerance;
  // A dark photo is rarely a product on a plain background: it's mood and shadow.
  if (Math.max(...back) < 90) return null;
  /** The background color, only darker, and without an edge from the pixel before. */
  const isShadow = (i: number, from: number) => {
    const [r, g, b] = [0, 1, 2].map((n) => data[i * 3 + n]);
    const light = (r + g + b) / (back[0] + back[1] + back[2]);
    return (
      light > 0.75 &&
      Math.hypot(r - back[0] * light, g - back[1] * light, b - back[2] * light) < 14 &&
      Math.hypot(r - data[from * 3], g - data[from * 3 + 1], b - data[from * 3 + 2]) < softStep
    );
  };
  // The product may touch an edge, but most of the border has to be plain.
  if (border.filter(isBack).length < border.length * 0.8) return null;

  // Spreads from the border, so the same color inside the product stays.
  const mask = Buffer.alloc(total, 255);
  const next = new Int32Array(total);
  let count = 0;
  const visit = (i: number, from = i) => {
    if (mask[i] === 0 || !(isBack(i) || (from !== i && isShadow(i, from)))) return;
    mask[i] = 0;
    next[count++] = i;
  };
  border.forEach((i) => visit(i));
  for (let at = 0; at < count; at++) {
    const i = next[at];
    const x = i % width;
    if (x > 0) visit(i - 1, i);
    if (x < width - 1) visit(i + 1, i);
    if (i >= width) visit(i - width, i);
    if (i < total - width) visit(i + width, i);
  }
  if (count < total * 0.08 || count > total * 0.96) return null;

  // A soft edge, a little inside the product, without the background color.
  const soft = await sharp(mask, { raw: { width, height, channels: 1 } })
    .blur(1.2)
    .extractChannel(0)
    .raw()
    .toBuffer();
  const pixels = Buffer.alloc(total * 4);
  for (let i = 0; i < total; i++) {
    const alpha = Math.min(1, Math.max(0, (soft[i] / 255 - 0.4) / 0.5));
    if (alpha === 0) continue;
    for (let n = 0; n < 3; n++) {
      const color = (data[i * 3 + n] - back[n] * (1 - alpha)) / alpha;
      pixels[i * 4 + n] = Math.min(255, Math.max(0, color));
    }
    pixels[i * 4 + 3] = Math.round(alpha * 255);
  }
  return sharp(pixels, { raw: { width, height, channels: 4 } })
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 10 })
    .png()
    .toBuffer({ resolveWithObject: true });
}
