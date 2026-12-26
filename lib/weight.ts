/** After copying everything that is used more than once. Real posters have far less. */
const maxShapes = 50_000;
const maxFilters = 200;
const maxDepth = 150;

type Part = { inside: number[]; links: string[]; filter: boolean };
type Weight = { shapes: number; filters: number; depth: number };

/**
 * Refuses drawings that are small to write but endless to draw, such as copies
 * of copies of copies. The renderer can't be stopped once it has started.
 */
export function checkWeight(svg: string) {
  if (/<marker\b/.test(svg)) throw new Error("Don't use <marker>.");
  if (/<style\b[^<]*(?:url\s*\(|\\)/i.test(svg)) {
    throw new Error("Don't use url() in <style>. Put it on the element.");
  }

  const parts: Part[] = [];
  const ids = new Map<string, number[]>();
  const open: number[] = [];
  for (const [tag, close, name, attributes] of svg.matchAll(
    /<(\/?)([\w:-]+)((?:"[^"<]*"|'[^'<]*'|[^"'<>])*)>/g,
  )) {
    if (close) {
      open.pop();
      continue;
    }
    // Otherwise a link could be written in a way that isn't found below.
    if (attributes.includes("&#")) {
      throw new Error("Don't use codes such as &#35; inside a tag.");
    }
    const at = parts.length;
    const parent = open.at(-1);
    if (parent !== undefined) parts[parent].inside.push(at);
    parts.push({
      inside: [],
      links: [
        ...attributes.matchAll(/\bhref\s*=\s*["']\s*#([^"']+)|url\(\s*["']?\s*#([^"')]+)/g),
      ].map((m) => (m[1] ?? m[2]).trim()),
      filter: name === "filter",
    });
    const id = attributes.match(/(?:^|\s)id\s*=\s*["']([^"']*)["']/)?.[1];
    if (id !== undefined) ids.set(id, [...(ids.get(id) ?? []), at]);
    if (!tag.endsWith("/>")) open.push(at);
    if (open.length > maxDepth) throw new Error("Too many groups inside each other.");
  }

  const known = new Map<number, Weight | null>();
  function weigh(at: number, level: number): Weight {
    const before = known.get(at);
    if (before === null) throw new Error("An element uses itself.");
    if (level + (before?.depth ?? 0) > maxDepth) {
      throw new Error("Too many elements use each other in a row.");
    }
    if (before) return before;
    known.set(at, null);
    const { inside, links, filter } = parts[at];
    const total = { shapes: 1, filters: filter ? 1 : 0, depth: 0 };
    for (const next of [...inside, ...links.flatMap((id) => ids.get(id) ?? [])]) {
      const { shapes, filters, depth } = weigh(next, level + 1);
      total.shapes += shapes;
      total.filters += filters;
      total.depth = Math.max(total.depth, depth + 1);
    }
    known.set(at, total);
    return total;
  }
  if (parts.length === 0) return;
  const { shapes, filters } = weigh(0, 0);
  if (shapes > maxShapes) {
    throw new Error(`The drawing has more than ${maxShapes} shapes, counting copies. Use fewer.`);
  }
  if (filters > maxFilters) {
    throw new Error(`Filters are used more than ${maxFilters} times. Use fewer.`);
  }
}
