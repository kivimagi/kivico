export function sanitizeSvg(svg: string): string {
  return svg
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
}

export function ensureViewBox(svg: string, width: number, height: number): string {
  if (/viewBox=/i.test(svg)) return svg;
  return svg.replace(
    /<svg\b/i,
    `<svg viewBox="0 0 ${width} ${height}"`,
  );
}

export function countPaths(svg: string): number {
  return (svg.match(/<path\b/gi) ?? []).length;
}

export function watermarkSvg(svg: string, width: number, height: number): string {
  const overlay = `
  <g opacity="0.28" fill="#111111" font-family="Arial, sans-serif" font-weight="700">
    <text x="${width * 0.08}" y="${height * 0.52}" font-size="${Math.max(18, width * 0.08)}" transform="rotate(-18 ${width * 0.08} ${height * 0.52})">KiviCo preview</text>
    <text x="${width * 0.18}" y="${height * 0.78}" font-size="${Math.max(14, width * 0.05)}" transform="rotate(-18 ${width * 0.18} ${height * 0.78})">Pay to unlock</text>
  </g>`;
  if (svg.includes("</svg>")) {
    return svg.replace("</svg>", `${overlay}</svg>`);
  }
  return `${svg}${overlay}`;
}

export function readSvgSize(svg: string): { width: number; height: number } {
  const width = Number(/width="([\d.]+)"/i.exec(svg)?.[1] ?? 0);
  const height = Number(/height="([\d.]+)"/i.exec(svg)?.[1] ?? 0);
  const view = /viewBox="([\d.\s-]+)"/i.exec(svg)?.[1]?.trim().split(/\s+/);
  return {
    width: width || Number(view?.[2] ?? 0) || 512,
    height: height || Number(view?.[3] ?? 0) || 512,
  };
}
