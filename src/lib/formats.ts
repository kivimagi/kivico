import { Resvg } from "@resvg/resvg-js";
import PDFDocument from "pdfkit";
import SVGtoPDF from "svg-to-pdfkit";
import sharp from "sharp";
import { site } from "@config/site";
import { svgToEps } from "@/lib/eps";
import { readSvgSize } from "@/lib/svg";

export async function svgToPng(svg: string): Promise<Buffer> {
  const { width, height } = readSvgSize(svg);
  const longest = Math.max(width, height);
  const target = Math.min(site.limits.maxPngEdge, Math.max(1200, longest * 2));
  const fit =
    width >= height
      ? { mode: "width" as const, value: Math.round((target * width) / longest) }
      : { mode: "height" as const, value: Math.round((target * height) / longest) };
  const resvg = new Resvg(svg, {
    fitTo: fit,
    background: "rgba(0,0,0,0)",
  });
  return Buffer.from(resvg.render().asPng());
}

export async function svgToPdf(svg: string): Promise<Buffer> {
  const { width, height } = readSvgSize(svg);
  const doc = new PDFDocument({
    size: [width, height],
    margin: 0,
    info: { Title: "KiviCo vector graphic", Creator: "KiviCo" },
  });
  const chunks: Buffer[] = [];
  doc.on("data", (chunk: Buffer) => chunks.push(chunk));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  SVGtoPDF(doc, svg, 0, 0, { assumePt: true, width, height });
  doc.end();
  return done;
}

export function svgToEpsBuffer(svg: string): Buffer {
  return Buffer.from(svgToEps(svg), "utf8");
}

export async function watermarkPng(png: Buffer): Promise<Buffer> {
  const image = sharp(png);
  const meta = await image.metadata();
  const width = meta.width ?? 800;
  const height = meta.height ?? 800;
  const overlay = Buffer.from(`
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="rgba(255,255,255,0.08)"/>
      <text x="50%" y="48%" text-anchor="middle" font-size="${Math.max(28, width * 0.06)}"
        font-family="Arial, sans-serif" font-weight="700" fill="rgba(17,17,17,0.38)"
        transform="rotate(-18 ${width / 2} ${height / 2})">KiviCo preview</text>
      <text x="50%" y="58%" text-anchor="middle" font-size="${Math.max(18, width * 0.035)}"
        font-family="Arial, sans-serif" fill="rgba(17,17,17,0.38)"
        transform="rotate(-18 ${width / 2} ${height / 2})">Pay to unlock downloads</text>
    </svg>
  `);
  return image.composite([{ input: overlay }]).png().toBuffer();
}
