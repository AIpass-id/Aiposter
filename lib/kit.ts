/**
 * Ready-made drawing tools for the programs Claude writes: text that always
 * fits, photo frames, ribbons, pine branches, lights and so on. They run in the
 * sandbox of lib/draw.ts before Claude's program, so this is JavaScript as
 * text. lib/prompt.ts explains them to Claude: change both together.
 * W and H are the size of the poster: lib/draw.ts sets them.
 * Small mistakes are solved here, because an error costs another request.
 */
export const kit = String.raw`
let seed = 12, ids = 0;
const defs = [], written = [], placed = [], made = {};
// Remembers where a part is: lib/overlap.ts looks for text that is covered.
const mark = (part, svg) => '<g data-mark="' + (placed.push(part) - 1) + '">' + svg + "</g>";
const rnd = (a, b) => a + ((seed = (seed * 16807) % 2147483647) / 2147483647) * (b - a);
const pick = (from) => { const all = Array.isArray(from) ? from : [from]; return all[Math.floor(rnd(0, all.length))]; };
const n1 = (v) => Math.round(v * 10) / 10;
const rad = (deg) => (deg * Math.PI) / 180;
const at = (x, y, deg, d) => [x + Math.cos(rad(deg)) * d, y + Math.sin(rad(deg)) * d];
const line = (points) => "M" + points.map((p) => n1(p[0]) + " " + n1(p[1])).join("L");
const times = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join("");
function def(key, build) {
  if (!made[key]) { made[key] = "k" + ++ids; defs.push(build(made[key])); }
  return "url(#" + made[key] + ")";
}

// Colors
const names = { white: "ffffff", black: "000000", gold: "c0923e", silver: "c0c0c0", cream: "fff6e0", ivory: "fffff0", beige: "f5f5dc", red: "d32f2f", maroon: "800000", orange: "f28c28", yellow: "f6c945", green: "2e7d32", blue: "1f5fbf", navy: "1b2a4a", teal: "0f7f80", purple: "6a3d9a", pink: "f08fb0", brown: "6b4a2c", gray: "808080", grey: "808080" };
const tones = {};
const list = (colors) => (Array.isArray(colors) ? colors : [colors]);
function rgb(color) {
  // A gradient counts as its first color.
  const plain = String(tones[color] ?? color).trim().toLowerCase(), parts = plain.match(/^rgba?\(([^)]*)\)$/);
  if (parts) return parts[1].split(/[\s,\/]+/).filter(Boolean).slice(0, 3).map((v) => Math.min(255, Math.max(0, Math.round(parseFloat(v)) || 0)));
  let h = names[plain] ?? plain.replace("#", "");
  if (h.length === 4) h = h.slice(0, 3);
  if (h.length === 8) h = h.slice(0, 6);
  if (h.length === 3) h = h.replace(/./g, "$&$&");
  if (!/^[0-9a-f]{6}$/.test(h)) h = names.gold;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
function mix(a, b, part) {
  const p = rgb(a), q = rgb(b);
  return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * part).toString(16).padStart(2, "0")).join("");
}
const shade = (color, by) => mix(color, by < 0 ? "#000000" : "#ffffff", Math.abs(by));
const stops = (list) => list.map((s) => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>').join("");
const toned = (fill, color) => { tones[fill] = tones[color] ?? color; return fill; };
const linear = (from, to, deg = 90) => toned(def("l" + from + to + deg, (id) => {
  const a = at(0.5, 0.5, deg + 180, 0.5), b = at(0.5, 0.5, deg, 0.5);
  return '<linearGradient id="' + id + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '">' + stops([[0, from], [1, to]]) + "</linearGradient>";
}), from);
const metal = (color = "#c0923e") => toned(def("m" + color, (id) => '<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1">' + stops([[0, shade(color, -0.3)], [0.35, shade(color, 0.6)], [0.6, color], [1, shade(color, -0.4)]]) + "</linearGradient>"), color);
const round = (color) => toned(def("r" + color, (id) => '<radialGradient id="' + id + '" cx=".35" cy=".3" r=".8">' + stops([[0, shade(color, 0.4)], [0.45, shade(color, 0)], [1, shade(color, -0.55)]]) + "</radialGradient>"), color);
const paint = (color) => (color === "gold" ? metal() : color);
const shadow = (size = 8) => def("s" + size, (id) => '<filter id="' + id + '" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="' + size * 0.4 + '" dy="' + size + '" stdDeviation="' + size * 0.9 + '" flood-color="#1a0c06" flood-opacity=".42"/></filter>');
const lifted = (svg, size) => (size ? '<g filter="' + shadow(size) + '">' + svg + "</g>" : svg);

// Text
const faces = {
  "P400": "25 26 30 64 52 74 84 19 33 33 49 59 26 48 25 37 60 37 48 45 49 42 52 41 52 51 27 29 61 65 61 46 88 61 62 68 71 61 57 70 76 34 33 66 59 87 71 73 59 73 65 54 62 68 63 91 63 59 59 32 37 32 54 59 28 49 55 47 56 48 38 52 59 29 27 55 29 89 60 51 55 54 43 43 35 57 46 74 52 48 48 34 22 34 65",
  "P700": "23 29 37 62 57 73 90 21 33 35 48 57 27 46 27 37 65 38 52 49 53 46 56 46 56 55 29 30 60 64 60 51 88 65 67 70 77 63 59 73 80 38 36 71 61 93 72 78 64 78 69 58 67 69 67 97 69 62 60 34 37 33 53 59 30 51 57 47 58 47 42 55 61 32 29 59 31 91 61 53 57 56 45 45 34 59 47 75 54 48 47 37 25 35 67",
  "P900": "22 31 42 61 61 72 94 22 33 37 47 57 28 45 28 37 68 39 55 51 55 49 59 49 59 58 31 30 60 63 60 54 89 67 70 71 80 65 61 75 83 40 39 75 63 97 73 81 67 81 72 61 70 69 69 101 73 64 61 35 37 34 52 59 30 52 58 48 59 47 45 56 62 33 31 61 33 92 63 54 58 57 46 45 34 61 48 76 55 49 46 40 27 35 68",
  "R400": "25 26 32 62 56 73 62 17 34 35 43 57 20 28 26 41 56 56 56 56 56 56 56 56 56 56 24 21 51 55 52 47 90 66 62 65 66 57 55 68 71 27 55 63 54 87 71 69 63 69 62 59 58 65 64 89 64 59 60 27 41 27 42 45 31 54 56 52 56 53 35 56 55 24 24 51 24 88 55 57 56 57 34 52 33 55 48 75 50 47 50 34 24 34 68",
  "R500": "25 26 32 60 57 74 64 17 35 35 44 56 22 34 28 39 57 57 57 57 57 57 57 57 57 57 26 24 51 56 52 49 90 67 63 65 65 56 55 68 71 28 56 63 54 87 71 69 64 69 63 61 60 65 65 88 64 60 60 27 42 27 43 45 32 54 56 52 56 54 35 57 56 25 25 52 25 87 56 57 56 57 35 51 33 56 50 74 50 49 50 33 25 33 66",
  "R700": "25 27 32 59 57 74 66 16 35 35 45 54 25 39 29 37 57 57 57 57 57 57 57 57 57 57 28 26 51 57 52 50 90 68 64 65 65 56 55 68 71 29 56 64 54 88 71 69 64 69 64 62 61 66 65 88 64 61 61 28 42 28 44 44 33 54 56 52 56 54 36 57 56 26 26 53 26 87 56 56 56 56 37 51 34 56 51 73 51 50 51 33 25 33 65",
  "R900": "25 28 32 58 58 74 67 15 35 35 47 53 27 45 30 35 58 58 58 58 58 58 58 58 58 58 30 29 51 59 51 51 90 69 65 66 65 56 55 68 70 30 56 64 54 88 70 69 65 69 65 63 62 66 66 87 65 61 61 28 43 28 45 44 34 53 56 52 56 54 36 58 56 27 27 55 27 86 56 56 56 56 38 51 34 56 52 73 52 52 52 33 26 33 63"
};
for (const f in faces) faces[f] = faces[f].split(" ").map(Number);
// The closest weight that the font has.
function heavy(font, weight) {
  const number = weight === "bold" ? 700 : Number(weight) || 400;
  return (String(font)[0] === "P" ? [400, 700, 900] : [400, 500, 700, 900]).reduce((a, b) => (Math.abs(b - number) < Math.abs(a - number) ? b : a));
}
function measure(value, size, font = "Roboto", weight = 700, spacing = 0) {
  const face = faces[(String(font)[0] === "P" ? "P" : "R") + heavy(font, weight)];
  let sum = 0;
  for (const c of String(value)) sum += face[c.charCodeAt(0) - 32] ?? 62;
  return (sum * size) / 100 + String(value).length * spacing;
}
function text(value, o) {
  const { x = 80, y, w = W - 80 - x, h = 160, font = "Roboto", fill = "#000000", align = "center", caps = false, italic = false, spacing = 0, size = 400, leading = 1.12, lines = 9, outline, outlineWidth = 10, depth, lift = 0, rotate = 0 } = o ?? {};
  const weight = heavy(font, o?.weight ?? 700);
  const color = (!rotate && colors[written.length]) || fill;
  const words = (caps ? String(value).toUpperCase() : String(value)).trim().split(/\s+/);
  if (![x, y, w, h].every(Number.isFinite)) throw new Error("text() needs x, y, w and h: " + value);
  const wide = (t, s) => measure(t, s, font, weight, spacing * s);
  const wrap = (s, width) => words.reduce((rows, word) => {
    const last = rows[rows.length - 1];
    if (last !== undefined && wide(last + " " + word, s) <= width) rows[rows.length - 1] = last + " " + word;
    else rows.push(word);
    return rows;
  }, []);
  const down = caps || !/[gjpqy,;Q]/.test(value) ? 0.74 : 0.95;
  let s = Math.floor(size) || 400, most = lines, rows;
  for (; ; s -= s > 80 ? 2 : 1) {
    // Too long for its box: use more lines first, then smaller letters.
    if (s < 30 && most < 9) { most = 9; s = Math.floor(size) || 400; }
    rows = wrap(s, w);
    if (s <= 20 || (rows.length <= most && rows.every((r) => wide(r, s) <= w) && ((rows.length - 1) * leading + down) * s <= h)) break;
  }
  for (let width = w - 10; width > w * 0.4; width -= 10) {
    const even = wrap(s, width);
    if (even.length > rows.length || even.some((r) => wide(r, s) > width)) break;
    rows = even;
  }
  const high = ((rows.length - 1) * leading + down) * s;
  const top = y + (h - high) / 2;
  const longest = Math.max(...rows.map((r) => wide(r, s)));
  const left = align === "left" ? x : align === "right" ? x + w - longest : x + (w - longest) / 2;
  if (!rotate) written.push({ value: words.join(" "), x: left, y: top, w: longest, h: high, fill: fill !== "gold" && names[fill] ? "#" + names[fill] : fill, size: s });
  const tx = (align === "left" ? x : align === "right" ? x + w : x + w / 2) + (align === "left" ? 0 : (spacing * s) / (align === "right" ? 1 : 2));
  const svg = '<g font-family="' + (String(font)[0] === "P" ? "Playfair Display" : "Roboto") + '" font-weight="' + weight + '" font-size="' + s + '" text-anchor="' + { left: "start", center: "middle", right: "end" }[align] + '"' + (italic ? ' font-style="italic"' : "") + (spacing ? ' letter-spacing="' + n1(spacing * s) + '"' : "") + (rotate ? ' transform="rotate(' + rotate + " " + (x + w / 2) + " " + (y + h / 2) + ')"' : "") + ">" +
    rows.map((r, i) => {
      const row = 'x="' + n1(tx) + '" y="' + n1(top + (i * leading + 0.72) * s) + '"', t = r.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</text>";
      // A solid shadow: copies in one color, down to the right.
      const [deep, far = s * 0.06] = depth ? list(depth) : [], copies = deep ? Math.max(1, Math.min(8, Math.ceil(far / 3))) : 0;
      const solid = times(copies, (c) => { const d = n1((far * (copies - c)) / copies); return '<text transform="translate(' + d + " " + d + ')" ' + row + ' fill="' + deep + '"' + (outline ? ' stroke="' + deep + '" stroke-width="' + outlineWidth * 2 + '" stroke-linejoin="round"' : "") + ">" + t; });
      return solid + (outline ? "<text " + row + ' fill="none" stroke="' + outline + '" stroke-width="' + outlineWidth * 2 + '" stroke-linejoin="round">' + t : "") + "<text " + row + ' fill="' + paint(color) + '">' + t;
    }).join("") + "</g>";
  const boxes = rows.map((r, i) => {
    const long = wide(r, s);
    return { x: align === "left" ? x : align === "right" ? x + w - long : x + (w - long) / 2, y: top + i * leading * s, w: long, h: 0.74 * s, rotate, cx: x + w / 2, cy: y + h / 2 };
  });
  return mark({ kind: "text", value: words.join(" "), rows: boxes }, lift ? lifted(svg, lift) : svg);
}
// Large lettering: every row is as wide as the box, so the rows make one block.
function title(rows, o) {
  const { x = 80, y, w = W - 80 - x, h = 500, gap, size = 400, ...rest } = o ?? {};
  if (![x, y, w, h].every(Number.isFinite)) throw new Error("title() needs x, y, w and h");
  const all = list(rows).slice(0, 6).map((row) => { const [value, own] = Array.isArray(row) ? row : [row]; return { weight: 900, caps: true, ...rest, ...own, value: String(value) }; });
  const natural = all.map((r) => Math.min(r.size ?? size, w / Math.max(0.01, measure(r.caps ? r.value.toUpperCase() : r.value, 1, r.font, r.weight, r.spacing ?? 0))));
  const space = Math.max(26, gap ?? 0), high = natural.reduce((sum, s) => sum + s * 0.74, 0);
  const fit = Math.min(1, Math.max(0.1, (h - space * (all.length - 1)) / high));
  let top = y + (h - high * fit - space * (all.length - 1)) / 2;
  return all.map(({ value, ...r }, i) => {
    const s = natural[i] * fit, part = text(value, { ...r, x, y: top, w: w + 2, h: s * (r.caps ? 0.74 : 0.95) + 2, lines: 1, size: s });
    top += s * 0.74 + space;
    return part;
  }).join("");
}

// Backgrounds
function background(center, edge, { texture = "paper", y = 0.5 } = {}) {
  const all = 'width="' + W + '" height="' + H + '"';
  const fill = def("b" + center + edge + y, (id) => '<radialGradient id="' + id + '" cx=".5" cy="' + y + '" r=".78">' + stops([[0, center], [0.55, mix(center, edge, 0.35)], [1, edge]]) + "</radialGradient>");
  let svg = "<rect " + all + ' fill="' + fill + '"/>';
  if (texture === "paper") svg += "<rect " + all + ' filter="' + def("stain" + edge, (id) => noise(id, ".004 .006", 4, shade(edge, -0.25), 1.5, -0.66)) + '" opacity=".7"/>';
  if (texture === "wood") svg += times(Math.ceil(W / 120), (i) => {
    const x = i * 120, c = rnd(-0.12, 0.12);
    return '<rect x="' + x + '" width="120" height="' + H + '" fill="' + (c < 0 ? "#000" : "#fff") + '" opacity="' + Math.abs(c) + '"/><path d="M' + x + ' 0V' + H + '" stroke="' + shade(edge, -0.6) + '" stroke-width="5"/>';
  }) + "<rect " + all + ' filter="' + def("wood" + edge, (id) => noise(id, ".05 .0025", 4, shade(edge, -0.55), 1.9, -0.75)) + '" opacity=".8"/>';
  return svg;
}
function noise(id, frequency, octaves, color, gain, offset) {
  const c = rgb(color).map((v) => n1(v / 25.5) / 10);
  return '<filter id="' + id + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="' + frequency + '" numOctaves="' + octaves + '" seed="8"/><feColorMatrix values="0 0 0 0 ' + c[0] + " 0 0 0 0 " + c[1] + " 0 0 0 0 " + c[2] + " 0 0 0 " + gain + " " + offset + '"/></filter>';
}
const grain = (opacity = 0.35, color = "#4a3018") => '<rect width="' + W + '" height="' + H + '" filter="' + def("grain" + color, (id) => noise(id, ".75", 3, color, 0.9, -0.36)) + '" opacity="' + opacity + '"/>';
function rays(x, y, color, { count = 24, length = Math.max(1500, W), opacity = 0.2 } = {}) {
  let d = "";
  for (let i = 0; i < count; i++) d += line([[x, y], at(x, y, (i * 360) / count, length), at(x, y, ((i + 0.5) * 360) / count, length)]) + "Z";
  return '<path d="' + d + '" fill="' + color + '" opacity="' + opacity + '"/>';
}
const glow = (x, y, r, color = "#ffd98a", opacity = 0.8) => '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + r + '" opacity="' + opacity + '" fill="' + def("g" + color, (id) => '<radialGradient id="' + id + '"><stop offset="0" stop-color="' + color + '"/><stop offset=".3" stop-color="' + color + '" stop-opacity=".5"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></radialGradient>') + '"/>';
const bokeh = (colors, { count = 26, x = 0, y = 0, w = W, h = H } = {}) => times(count, () => '<circle cx="' + n1(x + rnd(0, w)) + '" cy="' + n1(y + rnd(0, h)) + '" r="' + n1(rnd(14, 70)) + '" fill="' + pick(colors) + '" opacity="' + n1(rnd(0.1, 0.32)) + '"/>');
const confetti = (colors, { count = 90, x = 0, y = 0, w = W, h = H } = {}) => times(count, () => {
  const a = n1(x + rnd(0, w)), b = n1(y + rnd(0, h)), s = rnd(8, 20);
  return '<g transform="translate(' + a + " " + b + ") rotate(" + Math.floor(rnd(0, 360)) + ')" fill="' + pick(colors) + '">' + pick(['<rect width="' + n1(s) + '" height="' + n1(s * 0.5) + '" rx="2"/>', '<circle r="' + n1(s * 0.4) + '"/>', '<path d="M0 0q' + n1(s * 0.5) + " " + n1(-s) + " " + n1(s) + " 0t" + n1(s) + ' 0v5q' + n1(-s * 0.5) + " " + n1(s) + " " + n1(-s) + " 0t" + n1(-s) + ' 0z"/>']) + "</g>";
});
function waves(y, colors, { step = 80, height = 50, up = false } = {}) {
  return list(colors).map((color, i) => {
    const base = y + i * step * (up ? -1 : 1), end = up ? -80 : H + 80, p = rnd(0, 6);
    const points = Array.from({ length: Math.ceil((W + 20) / 28) + 1 }, (_, j) => [j * 28 - 20, base + Math.sin(j / 6 + p) * height + Math.sin(j / 2.7 + p) * height * 0.25]);
    return lifted('<path d="' + line([[-20, end], ...points, [W + 20, end]]) + 'Z" fill="' + color + '"/>', 10);
  }).join("");
}
function tiles(color, { x = 0, y = 0, w = W, h = H, size = 120, opacity = 0.16 } = {}) {
  const fill = def("t" + color + size, (id) => '<pattern id="' + id + '" width="' + size + '" height="' + size + '" patternUnits="userSpaceOnUse"><g fill="none" stroke="' + color + '" stroke-width="3" transform="translate(' + size / 2 + " " + size / 2 + ')"><path d="M' + [0, 45].map((r) => line([0, 1, 2, 3].map((i) => at(0, 0, r + i * 90, size * 0.36))).slice(1) + "Z").join("M") + '"/><path d="M' + [0, 90, 180, 270].map((r) => line([at(0, 0, r, size * 0.36), at(0, 0, r, size / 2)]).slice(1)).join("M") + '"/><circle r="' + size * 0.12 + '"/></g></pattern>');
  return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '" opacity="' + opacity + '"/>';
}

// Frames, photos and labels
const border = (inset, color, width = 4, radius = 0) => '<rect x="' + inset + '" y="' + inset + '" width="' + (W - inset * 2) + '" height="' + (H - inset * 2) + '" rx="' + radius + '" fill="none" stroke="' + paint(color) + '" stroke-width="' + width + '"/>';
function outline(shape, x, y, w, h, radius = 28) {
  if (shape === "circle") return "M" + x + " " + (y + h / 2) + "a" + w / 2 + " " + h / 2 + " 0 1 1 " + w + " 0a" + w / 2 + " " + h / 2 + " 0 1 1 " + -w + " 0Z";
  if (shape === "arch") return "M" + x + " " + (y + h) + "V" + (y + Math.min(w / 2, h)) + "a" + w / 2 + " " + Math.min(w / 2, h) + " 0 0 1 " + w + " 0V" + (y + h) + "Z";
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  return "M" + (x + r) + " " + y + "h" + (w - 2 * r) + "a" + r + " " + r + " 0 0 1 " + r + " " + r + "v" + (h - 2 * r) + "a" + r + " " + r + " 0 0 1 " + -r + " " + r + "h" + -(w - 2 * r) + "a" + r + " " + r + " 0 0 1 " + -r + " " + -r + "v" + -(h - 2 * r) + "a" + r + " " + r + " 0 0 1 " + r + " " + -r + "Z";
}
function photo(number, { x, y, w, h = w, shape = "rect", radius = 28, frame: rim = [["#ffffff", 14]], dots, flat = false, cut = false, focus = "xMidYMid", rotate = 0 }) {
  if (![x, y, w, h].every(Number.isFinite)) throw new Error("photo() needs x, y, w and h");
  const turned = (svg) => (rotate ? '<g transform="rotate(' + rotate + " " + (x + w / 2) + " " + (y + h / 2) + ')">' + svg + "</g>" : svg);
  if (cut) return mark({ kind: "photo", x, y, w, h, rotate, round: true }, turned(lifted('<image href="PRODUCT_PHOTO_' + number + '_CUT" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" preserveAspectRatio="' + focus + ' meet"/>', flat ? 0 : 12)));
  // One ring may come as [color, width] or as only a color.
  const frame = (Array.isArray(rim) ? (Array.isArray(rim[0]) || !rim.length ? rim : [rim]) : rim ? [[rim, 14]] : []).map(([color, width]) => [color, Number(width) || 14]);
  let out = frame.reduce((sum, f) => sum + f[1], 0), svg = "";
  const box = { kind: "photo", x: x - out, y: y - out, w: w + out * 2, h: h + out * 2, rotate, round: shape === "circle" };
  const rings = frame.map(([color, width], i) => {
    const d = outline(shape, x - out, y - out, w + out * 2, h + out * 2, radius + out);
    const ring = '<path d="' + d + '" fill="' + paint(color) + '"/>';
    const middle = out - width / 2;
    out -= width;
    const dotted = dots && width >= 14 && i === (frame.length > 1 ? 1 : 0) ? '<path d="' + outline(shape, x - middle, y - middle, w + middle * 2, h + middle * 2, radius + middle) + '" fill="none" stroke="' + dots + '" stroke-width="6" stroke-linecap="round" stroke-dasharray="0 22"/>' : "";
    return (i ? ring : lifted(ring, flat ? 0 : 12)) + dotted;
  });
  const d = outline(shape, x, y, w, h, radius), clip = def("c" + d, (id) => '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath>');
  svg = rings.join("") + '<g clip-path="' + clip + '"><image href="PRODUCT_PHOTO_' + number + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" preserveAspectRatio="' + focus + ' slice"/></g>';
  return mark(box, turned(svg));
}
function card(x, y, w, h, { fill = "#fffaf0", radius = 32, edge, edgeWidth = 4, inset = 12, opacity = 1, flat = false } = {}) {
  return mark({ kind: "card", x, y, w, h }, lifted('<path d="' + outline("rect", x, y, w, h, radius) + '" fill="' + paint(fill) + '" opacity="' + opacity + '"/>', flat ? 0 : 12) + (edge ? '<path d="' + outline("rect", x + inset, y + inset, w - inset * 2, h - inset * 2, radius - inset) + '" fill="none" stroke="' + paint(edge) + '" stroke-width="' + edgeWidth + '"/>' : ""));
}
function ribbon(x, y, w, h, color, { edge = "gold", tail = 70, label, ...rest } = {}) {
  const dark = shade(color, -0.42), t = y + h * 0.18, b = t + h, c = h / 2;
  return mark({ kind: "ribbon", x, y, w, h, tail }, lifted('<path d="M' + (x - tail) + " " + t + "H" + (x + 48) + "V" + b + "H" + (x - tail) + "l" + tail * 0.5 + " " + -c + "zM" + (x + w + tail) + " " + t + "H" + (x + w - 48) + "V" + b + "H" + (x + w + tail) + "l" + -tail * 0.5 + " " + -c + 'z" fill="' + dark + '"/><path d="M' + x + " " + (y + h) + "l48 " + h * 0.18 + "v" + -h * 0.18 + "zM" + (x + w) + " " + (y + h) + "l-48 " + h * 0.18 + "v" + -h * 0.18 + 'z" fill="' + shade(color, -0.65) + '"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + linear(shade(color, 0.12), shade(color, -0.12)) + '"/>', 8) +
    '<path d="M' + x + " " + (y + 9) + "h" + w + "M" + x + " " + (y + h - 9) + "h" + w + '" stroke="' + paint(edge === "gold" ? "#d9b560" : edge) + '" stroke-width="3"/>') +
    (label ? text(label, { fill: "#ffffff", lines: 1, ...rest, x: x + 24, y: y + h * 0.18, w: w - 48, h: h * 0.64 }) : "");
}
function button(value, { x, y, w, h = 110, fill = "#1f422b", color = "#ffffff", edge = "gold", flat = false, ...rest }) {
  return mark({ kind: "button", x, y, w, h }, flat ? '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + h / 2 + '" fill="' + paint(fill) + '"/>' : lifted('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + h / 2 + '" fill="' + paint(edge) + '"/><rect x="' + (x + 5) + '" y="' + (y + 5) + '" width="' + (w - 10) + '" height="' + (h - 10) + '" rx="' + (h / 2 - 5) + '" fill="' + linear(shade(fill, 0.14), shade(fill, -0.14)) + '"/>', 10)) +
    text(value, { x: x + h * 0.45, y: y + h * 0.2, w: w - h * 0.9, h: h * 0.6, fill: color, lines: 1, size: h * 0.46, ...rest });
}
function tag(x, y, w, h, color, { label, rotate = 0, fill = "#ffffff", hole = "#ffffff", ...rest } = {}) {
  const c = h * 0.42, r = h * 0.1, cx = x + w / 2, cy = y + h / 2;
  return mark({ kind: "tag", x, y, w, h, rotate }, lifted('<g transform="rotate(' + rotate + " " + cx + " " + cy + ')"><path d="M' + (x + c) + " " + y + "H" + (x + w - 18) + "q18 0 18 18V" + (y + h - 18) + "q0 18 -18 18H" + (x + c) + "L" + x + " " + (y + h * 0.7) + "V" + (y + h * 0.3) + 'Z" fill="' + paint(color) + '" stroke-linejoin="round"/><circle cx="' + (x + c * 0.62) + '" cy="' + cy + '" r="' + r + '" fill="' + hole + '"/></g>', 8)) +
    (label ? rotated(text(label, { weight: 900, lines: 1, ...rest, fill, x: x + c + 6, y: y + h * 0.23, w: w - c - 36, h: h * 0.6 }), rotate, cx, cy) : "");
}
const rotated = (svg, deg, x, y) => (deg ? '<g transform="rotate(' + deg + " " + x + " " + y + ')">' + svg + "</g>" : svg);
function brush(x, y, w, h, color, { rotate = -1.5 } = {}) {
  const edge = (side) => Array.from({ length: 13 }, (_, i) => [x + (w * i) / 12, y + (side ? h : 0) + rnd(-0.05, 0.05) * h]);
  const end = (k) => Array.from({ length: 5 }, (_, i) => [x + (k ? w : 0) + (k ? 1 : -1) * (i % 2 ? rnd(0.02, 0.1) : rnd(0.16, 0.34)) * h, y + h * (0.1 + i * 0.2)]);
  return rotated('<path d="' + line([...edge(0), ...end(1), ...edge(1).reverse(), ...end(0).reverse()]) + 'Z" fill="' + paint(color) + '" stroke="' + paint(color) + '" stroke-width="8" stroke-linejoin="round"/>', rotate, x + w / 2, y + h / 2);
}
function burst(x, y, r, color, { points = 18, depth = 0.86, edge, rotate = 0 } = {}) {
  const shape = (q) => line(Array.from({ length: points * 2 }, (_, i) => at(x, y, rotate + (i * 180) / points, i % 2 ? q * depth : q))) + "Z";
  return mark({ kind: "burst", x: x - r, y: y - r, w: r * 2, h: r * 2, round: true }, lifted('<path d="' + shape(r) + '" fill="' + paint(edge ?? color) + '" stroke-linejoin="round"/>' + (edge ? '<path d="' + shape(r - 10) + '" fill="' + color + '"/>' : ""), 8));
}
function divider(x, y, w, color = "#a97f33") {
  const s = w / 2;
  return '<g transform="translate(' + x + " " + y + ')" fill="none" stroke="' + color + '" stroke-width="3" stroke-linecap="round">' + [1, -1].map((k) => '<g transform="scale(' + k + ' 1)"><path d="M34 0H' + (s - 40) + "c22-20 44-12 40 4s-28 10-22-4\"/><path d=\"M60 0c14-18 34-18 44-14c-6 12-24 18-44 14zM60 0c14 18 34 18 44 14c-6-12-24-18-44-14z\" fill=\"" + color + '" stroke="none"/></g>').join("") + '<path d="M0-14L12 0 0 14-12 0z" fill="' + color + '" stroke="none"/></g>';
}

// Nature
function stem(x, y, deg, length, bend, step) {
  const count = Math.max(2, Math.round(length / step)), points = [];
  for (let i = 0; i <= count; i++) { points.push([x, y, deg]); [x, y] = at(x, y, deg, step); deg += bend / count; }
  return points;
}
function pine(x, y, deg, length = 260, { bend = 20, needles = 48, color = "#2c5a38", twigs = true } = {}) {
  const points = stem(x, y, deg, length, bend, 5), n = points.length - 1;
  let svg = "";
  if (twigs) for (let i = Math.floor(n * 0.2), k = 1, gap = Math.max(6, Math.floor(n / 6)); i < n * 0.8; i += gap, k = -k) svg += pine(points[i][0], points[i][1], points[i][2] + k * 38, length * 0.42 * (1 - (i / n) * 0.5), { bend: k * -14, needles: needles * 0.8, color, twigs: false });
  svg += '<path d="' + line(points) + '" fill="none" stroke="#4a3320" stroke-width="5" stroke-linecap="round"/>';
  for (const [by, width, size] of [[-0.5, 3.4, 1.08], [-0.15, 2.8, 1], [0.14, 2, 0.92], [0.4, 1.2, 0.8]]) {
    let d = "";
    points.forEach(([px, py, a], i) => {
      for (const side of [-1, 1]) {
        const angle = a + side * rnd(28, 62), l = needles * size * Math.min(1, 0.45 + (1 - i / n) * 1.1) * rnd(0.75, 1.1);
        const e = at(px, py, angle, l), c = at(px, py, angle + side * 7, l * 0.5);
        d += "M" + n1(px) + " " + n1(py) + "Q" + n1(c[0]) + " " + n1(c[1]) + " " + n1(e[0]) + " " + n1(e[1]);
      }
    });
    svg += '<path d="' + d + '" fill="none" stroke="' + shade(color, by) + '" stroke-width="' + width + '" stroke-linecap="round"/>';
  }
  return svg;
}
function pineBorder(side = "top", { color, balls = ["#8b1e2b", "#c99b45", "#23492f"], lamps = true } = {}) {
  const top = side === "top", k = top ? 1 : -1, y = (v) => (top ? v : H - v);
  balls = list(balls || []);
  // A wide poster gets the garland twice.
  const parts = Math.round(W / 1080), wide = W / 1080 / parts;
  const all = (spots) => Array.from({ length: parts }, (_, i) => spots.map(([x, ...rest]) => [(x + i * 1080) * wide, ...rest])).flat();
  let svg = all([[-20, 18, 330], [1100, 162, 330], [180, 30, 240], [900, 150, 240], [390, 18, 230], [690, 162, 230]]).map(([x, deg, l], i) => pine(x, y(35), deg * k, l, { bend: (i % 2 ? 24 : -24) * k, needles: 50, color })).join("");
  if (balls.length) svg += all([[130, 178, 48], [252, 214, 31], [420, 142, 30], [660, 142, 30], [828, 214, 31], [950, 178, 48]]).map(([x, v, r], i) => bauble(x, top ? v : y(v - 70), r, balls[(i % 6 < 3 ? i % 6 : 5 - (i % 6)) % balls.length], { string: top ? 50 : undefined })).join("");
  if (lamps) svg += all([[70], [200], [330], [480], [600], [750], [880], [1010]]).map(([x], i) => lamp(x, y(i % 2 ? 90 : 118))).join("");
  return svg;
}
const lamp = (x, y, color = "#ffcf6b", r = 7) => glow(x, y, r * 6, color, 0.95) + '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + r + '" fill="#fffbe6"/>';
function lights(x1, y1, x2, y2, { sag = 90, count = 11, colors = ["#ffcf6b"], r = 9 } = {}) {
  const spot = (t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + sag * 4 * t * (1 - t)];
  return '<path d="' + line(Array.from({ length: 31 }, (_, i) => spot(i / 30))) + '" fill="none" stroke="#3a2a1c" stroke-width="4"/>' + times(count, (i) => { const p = spot((i + 0.5) / count); return '<rect x="' + n1(p[0] - 5) + '" y="' + n1(p[1] - 2) + '" width="10" height="12" rx="2" fill="#3a2a1c"/>' + lamp(p[0], p[1] + 18, list(colors)[i % list(colors).length], r); });
}
function bauble(x, y, r, color, { string, band = r > 40, trim = "#e9cc85" } = {}) {
  let svg = string === undefined ? "" : '<path d="M' + x + " " + string + "V" + (y - r) + '" stroke="#b08a3e" stroke-width="3"/>';
  svg += lifted('<rect x="' + n1(x - r * 0.2) + '" y="' + n1(y - r * 1.2) + '" width="' + n1(r * 0.4) + '" height="' + n1(r * 0.3) + '" rx="4" fill="' + metal() + '"/><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + round(color) + '"/>', 7);
  if (band) svg += [-0.28, 0.28].map((v) => { const e = r * Math.sqrt(1 - v * v); return '<path d="M' + n1(x - e) + " " + n1(y + v * r) + "Q" + x + " " + n1(y + v * r + r * 0.22) + " " + n1(x + e) + " " + n1(y + v * r) + '" fill="none" stroke="' + trim + '" stroke-width="' + n1(r * 0.06) + '"/>'; }).join("") + '<path d="' + [-2, -1, 0, 1, 2].map((i) => "M" + n1(x + i * r * 0.31) + " " + n1(y + r * 0.11 * (1 - (i / 3.4) ** 2) - r * 0.17) + "l" + n1(r * 0.1) + " " + n1(r * 0.17) + " " + n1(-r * 0.1) + " " + n1(r * 0.17) + " " + n1(-r * 0.1) + " " + n1(-r * 0.17) + "z").join("") + '" fill="' + trim + '"/>';
  return svg + '<ellipse cx="' + n1(x - r * 0.35) + '" cy="' + n1(y - r * 0.42) + '" rx="' + n1(r * 0.24) + '" ry="' + n1(r * 0.15) + '" fill="#fff" opacity=".6" transform="rotate(-35 ' + n1(x - r * 0.35) + " " + n1(y - r * 0.42) + ')"/>';
}
function leaf(x, y, deg, length, color = "#3f7a4a", { width = 0.36, kind = "leaf" } = {}) {
  const l = length, w = l * width, dark = shade(color, -0.3), light = shade(color, 0.25);
  let shape;
  if (kind === "palm") {
    shape = times(15, (i) => [-1, 1].map((k) => { const p = l * (0.1 + i * 0.06), q = l * 0.42 * Math.sin(0.5 + i * 0.17), a = at(p, 0, k * (62 - i * 2.4), q); return '<path d="M' + n1(p) + " 0Q" + n1((p + a[0]) / 2 - 6) + " " + n1(a[1] * 0.72) + " " + n1(a[0]) + " " + n1(a[1]) + "Q" + n1((p + a[0]) / 2 + 14) + " " + n1(a[1] * 0.4) + " " + n1(p + l * 0.04) + ' 0z" fill="' + shade(color, k * 0.09 + (i % 2) * 0.06) + '"/>'; }).join("")) + '<path d="M0 0H' + n1(l) + '" stroke="' + dark + '" stroke-width="5" stroke-linecap="round"/>';
  } else if (kind === "monstera") {
    // Rounded fingers on both sides of the middle, with gaps between them.
    const fingers = [[0.06, 118, 0.36], [0.16, 84, 0.46], [0.34, 66, 0.46], [0.52, 52, 0.4], [0.68, 34, 0.33]];
    const side = (k, fill) => '<path d="' + fingers.map(([p, turn, q]) => {
      const tip = at(l * p, 0, k * turn, l * q), a1 = at(l * p, 0, k * (turn + 24), l * q * 0.72), a2 = at(l * p, 0, k * (turn - 24), l * q * 0.72);
      return "M" + n1(l * (p - 0.06)) + " 0Q" + n1(a1[0]) + " " + n1(a1[1]) + " " + n1(tip[0]) + " " + n1(tip[1]) + "Q" + n1(a2[0]) + " " + n1(a2[1]) + " " + n1(l * (p + 0.14)) + " 0Z";
    }).join("") + "M0 0Q" + n1(l * 0.4) + " " + n1(k * l * 0.34) + " " + n1(l) + ' 0Z" fill="' + fill + '"/>';
    shape = side(1, shade(color, -0.16)) + side(-1, color) + '<path d="M' + n1(-l * 0.2) + " 0H" + n1(l * 0.93) + fingers.map(([p, turn, q]) => [1, -1].map((k) => { const e = at(l * p, 0, k * turn, l * q * 0.75); return "M" + n1(l * p) + " 0L" + n1(e[0]) + " " + n1(e[1]); }).join("")).join("") + '" fill="none" stroke="' + light + '" stroke-width="3" stroke-linecap="round" opacity=".7"/>';
  } else {
    const half = (k) => "M0 0C" + n1(l * 0.25) + " " + n1(k * w * 0.75) + " " + n1(l * 0.7) + " " + n1(k * w * 0.6) + " " + n1(l) + " 0Z";
    shape = '<path d="' + half(1) + '" fill="' + dark + '"/><path d="' + half(-1) + '" fill="' + color + '"/><path d="M0 0H' + n1(l * 0.95) + times(4, (i) => { const p = l * (0.2 + i * 0.17); return "M" + n1(p) + " 0l" + n1(l * 0.13) + " " + n1(-w * 0.32) + "M" + n1(p) + " 0l" + n1(l * 0.13) + " " + n1(w * 0.32); }) + '" fill="none" stroke="' + light + '" stroke-width="' + n1(Math.max(1.2, l / 90)) + '" opacity=".7"/>';
  }
  return '<g transform="translate(' + n1(x) + " " + n1(y) + ") rotate(" + n1(deg) + ')">' + shape + "</g>";
}
function branch(x, y, deg, length = 260, { bend = 30, leaves = 11, size = 70, color = "#3f7a4a", wood = "#6b4a2c", flowers = [], width, blooms = 4 } = {}) {
  const points = stem(x, y, deg, length, bend, 6), n = points.length - 1;
  let svg = '<path d="' + line(points) + '" fill="none" stroke="' + wood + '" stroke-width="5" stroke-linecap="round"/>';
  svg += times(leaves, (i) => { const p = points[Math.floor(n * (0.12 + (0.86 * i) / leaves))]; return leaf(p[0], p[1], p[2] + (i % 2 ? 1 : -1) * rnd(35, 60), size * (1 - (i / leaves) * 0.45) * rnd(0.85, 1.1), shade(color, rnd(-0.15, 0.15)), { width }); });
  if (leaves) svg += leaf(points[n][0], points[n][1], points[n][2], size * 0.6, color, { width });
  if (list(flowers).length) svg += times(blooms, (i) => { const p = points[Math.floor(n * (0.15 + (0.8 * i) / blooms))]; return flower(p[0] + rnd(-14, 14), p[1] + rnd(-14, 14), size * rnd(0.34, 0.5), pick(flowers)); });
  return svg;
}
function flower(x, y, r, color, { petals = 5, center = "#e8b83c", kind = "simple" } = {}) {
  if (kind === "rose") return lifted([1, 0.8, 0.6, 0.4, 0.22].map((q, i) => times(i > 3 ? 1 : 5, (j) => { const p = at(x, y, j * 72 + i * 37, i > 3 ? 0 : r * q * 0.5); return '<circle cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + n1(r * q * 0.52) + '" fill="' + shade(color, -0.3 + i * 0.12 + (j % 2) * 0.05) + '"/>'; })).join(""), 5);
  const width = Math.min(0.5, 1.9 / petals);
  return lifted(times(petals, (i) => '<g transform="rotate(' + n1((i * 360) / petals) + " " + n1(x) + " " + n1(y) + ')"><ellipse cx="' + n1(x + r * 0.56) + '" cy="' + n1(y) + '" rx="' + n1(r * 0.5) + '" ry="' + n1(r * width) + '" fill="' + round(color) + '"/></g>') + '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + n1(r * 0.24) + '" fill="' + round(center) + '"/>', 4);
}

// Small shapes
function star(x, y, r, color = "gold", { points = 5, inner = 0.45, rotate = 0 } = {}) {
  return '<path d="' + line(Array.from({ length: points * 2 }, (_, i) => at(x, y, rotate - 90 + (i * 180) / points, i % 2 ? r * inner : r))) + 'Z" fill="' + paint(color) + '" stroke="' + paint(color) + '" stroke-width="' + n1(r * 0.08) + '" stroke-linejoin="round"/>';
}
const sparkle = (x, y, r, color = "#ffffff") => '<path d="M' + x + " " + (y - r) + "Q" + x + " " + y + " " + (x + r) + " " + y + "Q" + x + " " + y + " " + x + " " + (y + r) + "Q" + x + " " + y + " " + (x - r) + " " + y + "Q" + x + " " + y + " " + x + " " + (y - r) + 'Z" fill="' + paint(color) + '"/>';
const heart = (x, y, r, color, rotate = 0) => '<path transform="translate(' + x + " " + y + ") rotate(" + rotate + ") scale(" + r / 50 + ')" d="M0 46C-70 0-48-46-22-44C-8-43 0-32 0-24C0-32 8-43 22-44C48-46 70 0 0 46Z" fill="' + round(color) + '"/>';
const moon = (x, y, r, color = "gold", rotate = -25) => '<path transform="rotate(' + rotate + " " + x + " " + y + ')" d="M' + x + " " + (y - r) + "a" + r + " " + r + " 0 1 0 0 " + r * 2 + "a" + n1(r * 1.12) + " " + n1(r * 1.12) + " 0 0 1 0 " + -r * 2 + 'Z" fill="' + paint(color) + '"/>';
const cloud = (x, y, w, color = "#ffffff", opacity = 1) => '<path transform="translate(' + x + " " + y + ") scale(" + w / 200 + ')" opacity="' + opacity + '" d="M40 100a34 34 0 0 1-2-68a50 50 0 0 1 92-12a38 38 0 0 1 44 80z" fill="' + color + '"/>';
function lantern(x, y, s, color, { style = "round", string } = {}) {
  const gold = metal(), rope = string === undefined ? "" : '<path d="M' + x + " " + string + "V" + (y - s) + '" stroke="#b08a3e" stroke-width="4"/>';
  const body = style === "round"
    ? '<ellipse rx="100" ry="78" fill="' + round(color) + '"/><path d="M-62-61Q-104 0-62 61M-26-75Q-44 0-26 75M26-75Q44 0 26 75M62-61Q104 0 62 61" fill="none" stroke="#e9cc85" stroke-width="3" opacity=".8"/><rect x="-46" y="-94" width="92" height="22" rx="5" fill="' + gold + '"/><rect x="-46" y="72" width="92" height="22" rx="5" fill="' + gold + '"/><path d="M0 94v40M-16 134l-8 70M-6 134l-3 78M6 134l3 78M16 134l8 70" stroke="' + color + '" stroke-width="6" stroke-linecap="round"/><circle cy="128" r="13" fill="' + gold + '"/>'
    : '<path d="M-20-100a20 20 0 1 1 40 0" fill="none" stroke="#c0923e" stroke-width="7"/><path d="M-52-50Q-46-92 0-104Q46-92 52-50z" fill="' + gold + '"/><path d="M-60-50H60L44 78H-44z" fill="' + shade(color, -0.35) + '"/><path d="M-32 66V-8Q-32-34 0-46Q32-34 32-8V66z" fill="#ffe7a3"/><path d="M0-46V66M-32 10H32" stroke="' + color + '" stroke-width="5"/><path d="M-60-50H60L44 78H-44z" fill="none" stroke="#d9b560" stroke-width="7" stroke-linejoin="round"/><path d="M-54 78H54L40 98H-40z" fill="' + gold + '"/>';
  return rope + glow(x, y, s * 1.9, "#ffcf6b", 0.6) + lifted('<g transform="translate(' + x + " " + y + ") scale(" + s / 100 + ')">' + body + "</g>", 7);
}
const ketupat = (x, y, s, color = "#5f8f3a", rotate = 0) => lifted('<g transform="translate(' + x + " " + y + ") rotate(" + rotate + ") scale(" + s / 100 + ')"><path d="M0-100V-150M-8 98q-30 40-22 80M8 98q30 40 22 80" fill="none" stroke="' + shade(color, 0.25) + '" stroke-width="9" stroke-linecap="round"/><g transform="rotate(45)">' + times(25, (i) => { const c = i % 5, r = Math.floor(i / 5); return '<rect x="' + (c * 28 - 70) + '" y="' + (r * 28 - 70) + '" width="27" height="27" rx="3" fill="' + shade(color, (c + r) % 2 ? 0.32 : -0.08) + '"/>'; }) + "</g></g>", 7);
function bunting(x1, y1, x2, y2, colors, { sag = 80, count = 12, size = 74 } = {}) {
  const spot = (t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + sag * 4 * t * (1 - t)];
  return lifted(times(count, (i) => { const a = spot((i + 0.08) / count), b = spot((i + 0.92) / count); return '<path d="' + line([a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + size]]) + 'Z" fill="' + list(colors)[i % list(colors).length] + '"/>'; }) + '<path d="' + line(Array.from({ length: 31 }, (_, i) => spot(i / 30))) + '" fill="none" stroke="#fff8ea" stroke-width="5"/>', 6);
}
function firework(x, y, r, colors) {
  return glow(x, y, r, list(colors)[0], 0.35) + times(22, (i) => { const deg = i * (360 / 22), l = r * rnd(0.75, 1), a = at(x, y, deg, r * 0.22), b = at(x, y, deg, l); return '<path d="' + line([a, b]) + '" stroke="' + pick(colors) + '" stroke-width="4" stroke-linecap="round"/><circle cx="' + n1(b[0]) + '" cy="' + n1(b[1]) + '" r="6" fill="#fff"/>'; });
}
function splash(x, y, r, color) {
  const points = Array.from({ length: 28 }, (_, i) => at(x, y, (i * 360) / 28, r * (i % 2 ? rnd(0.62, 0.8) : rnd(0.8, 1.15))));
  return '<path d="' + points.map((p, i) => { const q = points[(i + 1) % 28], m = [n1((p[0] + q[0]) / 2), n1((p[1] + q[1]) / 2)]; return (i ? "" : "M" + n1((p[0] + points[27][0]) / 2) + " " + n1((p[1] + points[27][1]) / 2)) + "Q" + n1(p[0]) + " " + n1(p[1]) + " " + m[0] + " " + m[1]; }).join("") + 'Z" fill="' + color + '"/>' + times(9, () => { const p = at(x, y, rnd(0, 360), r * rnd(1.15, 1.5)); return '<circle cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + n1(r * rnd(0.02, 0.09)) + '" fill="' + color + '"/>'; });
}
const poster = (...parts) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + " " + H + '">' + parts.flat(9).filter(Boolean).join("") + "</svg>";
`;
