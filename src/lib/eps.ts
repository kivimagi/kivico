type Point = { x: number; y: number };

export function svgToEps(svg: string): string {
  const width = Number(/width="([\d.]+)"/i.exec(svg)?.[1] ?? 0) || 512;
  const height = Number(/height="([\d.]+)"/i.exec(svg)?.[1] ?? 0) || 512;
  const paths = [...svg.matchAll(/<path\b([^>]*)\/?>/gi)];
  const body: string[] = [];

  for (const match of paths) {
    const attrs = match[1] ?? "";
    const d = /(?:^|\s)d="([^"]+)"/i.exec(attrs)?.[1];
    if (!d) continue;
    const fill = parseFill(/(?:^|\s)fill="([^"]+)"/i.exec(attrs)?.[1] ?? "#000000");
    if (!fill) continue;
    const commands = pathToPostScript(d, height);
    if (!commands) continue;
    body.push(`${fill.r} ${fill.g} ${fill.b} setrgbcolor`);
    body.push("newpath");
    body.push(commands);
    body.push("fill");
  }

  return [
    "%!PS-Adobe-3.0 EPSF-3.0",
    `%%BoundingBox: 0 0 ${Math.ceil(width)} ${Math.ceil(height)}`,
    "%%Creator: KiviCo Vectorizer",
    "%%EndComments",
    "gsave",
    ...body,
    "grestore",
    "showpage",
    "%%EOF",
    "",
  ].join("\n");
}

function parseFill(value: string): { r: string; g: string; b: string } | null {
  const raw = value.trim().toLowerCase();
  if (raw === "none" || raw === "transparent") return null;
  const hex = raw.startsWith("#") ? raw.slice(1) : "";
  if (hex.length === 3) {
    return {
      r: channel(parseInt(hex[0] + hex[0], 16)),
      g: channel(parseInt(hex[1] + hex[1], 16)),
      b: channel(parseInt(hex[2] + hex[2], 16)),
    };
  }
  if (hex.length === 6) {
    return {
      r: channel(parseInt(hex.slice(0, 2), 16)),
      g: channel(parseInt(hex.slice(2, 4), 16)),
      b: channel(parseInt(hex.slice(4, 6), 16)),
    };
  }
  const rgb = /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i.exec(raw);
  if (rgb) {
    return {
      r: channel(Number(rgb[1])),
      g: channel(Number(rgb[2])),
      b: channel(Number(rgb[3])),
    };
  }
  return { r: "0", g: "0", b: "0" };
}

function channel(value: number): string {
  return (Math.min(255, Math.max(0, value)) / 255).toFixed(4);
}

function pathToPostScript(d: string, height: number): string | null {
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g);
  if (!tokens) return null;
  const out: string[] = [];
  let i = 0;
  let cx = 0;
  let cy = 0;
  let start: Point = { x: 0, y: 0 };
  let lastCubic: Point | null = null;
  let command = "";

  const next = () => Number(tokens[i++]);
  const y = (value: number) => height - value;

  while (i < tokens.length) {
    const token = tokens[i];
    if (/^[a-zA-Z]$/.test(token)) {
      command = token;
      i += 1;
    }
    const relative = command === command.toLowerCase();
    const op = command.toUpperCase();

    if (op === "M") {
      const x = next();
      const yy = next();
      cx = relative ? cx + x : x;
      cy = relative ? cy + yy : yy;
      start = { x: cx, y: cy };
      out.push(`${cx.toFixed(2)} ${y(cy).toFixed(2)} moveto`);
      command = relative ? "l" : "L";
      lastCubic = null;
    } else if (op === "L") {
      const x = next();
      const yy = next();
      cx = relative ? cx + x : x;
      cy = relative ? cy + yy : yy;
      out.push(`${cx.toFixed(2)} ${y(cy).toFixed(2)} lineto`);
      lastCubic = null;
    } else if (op === "H") {
      const x = next();
      cx = relative ? cx + x : x;
      out.push(`${cx.toFixed(2)} ${y(cy).toFixed(2)} lineto`);
      lastCubic = null;
    } else if (op === "V") {
      const yy = next();
      cy = relative ? cy + yy : yy;
      out.push(`${cx.toFixed(2)} ${y(cy).toFixed(2)} lineto`);
      lastCubic = null;
    } else if (op === "C") {
      const x1 = next();
      const y1 = next();
      const x2 = next();
      const y2 = next();
      const x = next();
      const yy = next();
      const p1 = relative ? { x: cx + x1, y: cy + y1 } : { x: x1, y: y1 };
      const p2 = relative ? { x: cx + x2, y: cy + y2 } : { x: x2, y: y2 };
      cx = relative ? cx + x : x;
      cy = relative ? cy + yy : yy;
      out.push(
        `${p1.x.toFixed(2)} ${y(p1.y).toFixed(2)} ${p2.x.toFixed(2)} ${y(p2.y).toFixed(2)} ${cx.toFixed(2)} ${y(cy).toFixed(2)} curveto`,
      );
      lastCubic = p2;
    } else if (op === "Q") {
      const x1 = next();
      const y1 = next();
      const x = next();
      const yy = next();
      const q = relative ? { x: cx + x1, y: cy + y1 } : { x: x1, y: y1 };
      const end = relative ? { x: cx + x, y: cy + yy } : { x, y: yy };
      const p1 = {
        x: cx + (2 / 3) * (q.x - cx),
        y: cy + (2 / 3) * (q.y - cy),
      };
      const p2 = {
        x: end.x + (2 / 3) * (q.x - end.x),
        y: end.y + (2 / 3) * (q.y - end.y),
      };
      cx = end.x;
      cy = end.y;
      out.push(
        `${p1.x.toFixed(2)} ${y(p1.y).toFixed(2)} ${p2.x.toFixed(2)} ${y(p2.y).toFixed(2)} ${cx.toFixed(2)} ${y(cy).toFixed(2)} curveto`,
      );
      lastCubic = p2;
    } else if (op === "S") {
      const x2 = next();
      const y2 = next();
      const x = next();
      const yy = next();
      const reflected = lastCubic
        ? { x: 2 * cx - lastCubic.x, y: 2 * cy - lastCubic.y }
        : { x: cx, y: cy };
      const p2 = relative ? { x: cx + x2, y: cy + y2 } : { x: x2, y: y2 };
      cx = relative ? cx + x : x;
      cy = relative ? cy + yy : yy;
      out.push(
        `${reflected.x.toFixed(2)} ${y(reflected.y).toFixed(2)} ${p2.x.toFixed(2)} ${y(p2.y).toFixed(2)} ${cx.toFixed(2)} ${y(cy).toFixed(2)} curveto`,
      );
      lastCubic = p2;
    } else if (op === "Z") {
      out.push("closepath");
      cx = start.x;
      cy = start.y;
      lastCubic = null;
    } else {
      break;
    }
  }

  return out.length > 0 ? out.join("\n") : null;
}
