import vtracer from "@visioncortex/vtracer";
import { site } from "@config/site";
import { svgToEpsBuffer, svgToPdf, svgToPng, watermarkPng } from "@/lib/formats";
import { decodeRaster, detectImageMime, removeEdgeBackground } from "@/lib/image";
import type { VectorSettings } from "@/lib/settings";
import {
  countPaths,
  ensureViewBox,
  sanitizeSvg,
  watermarkSvg,
} from "@/lib/svg";

export type VectorOutputs = {
  originalPng: Buffer;
  svg: string;
  previewSvg: string;
  pdf: Buffer;
  eps: Buffer;
  png: Buffer;
  previewPng: Buffer;
  pathCount: number;
  width: number;
  height: number;
  mime: string;
};

export async function vectorizeRaster(
  buffer: Buffer,
  settings: VectorSettings,
): Promise<VectorOutputs> {
  if (buffer.byteLength > site.limits.maxUploadBytes) {
    throw new Error("File is larger than 8 MB.");
  }
  const mime = detectImageMime(buffer);
  if (!mime) {
    throw new Error("Upload a PNG, JPG, WEBP, or GIF image.");
  }

  const decoded = await decodeRaster(buffer);
  const rgba = settings.removeBackground
    ? removeEdgeBackground(decoded.rgba, decoded.width, decoded.height)
    : decoded.rgba;

  const traced = vtracer.convertPixels(
    new Uint8Array(rgba),
    decoded.width,
    decoded.height,
    tracerOptions(settings),
  );
  const svg = ensureViewBox(
    sanitizeSvg(traced),
    decoded.width,
    decoded.height,
  );
  const pathCount = countPaths(svg);
  if (pathCount < 1) {
    throw new Error("Tracing did not produce vector paths. Try a clearer image.");
  }

  const png = await svgToPng(svg);
  const pdf = await svgToPdf(svg);
  const eps = svgToEpsBuffer(svg);
  const previewSvg = watermarkSvg(svg, decoded.width, decoded.height);
  const previewPng = await watermarkPng(png);

  return {
    originalPng: decoded.png,
    svg,
    previewSvg,
    pdf,
    eps,
    png,
    previewPng,
    pathCount,
    width: decoded.width,
    height: decoded.height,
    mime,
  };
}

function tracerOptions(settings: VectorSettings) {
  const detail = settings.detail;
  const simplify = detail === 1 ? 2.2 : detail === 3 ? 0.7 : 1.3;
  const filterSpeckle = detail === 1 ? 8 : detail === 3 ? 2 : 4;

  if (settings.colorMode === "bw") {
    return {
      preset: "bw" as const,
      clustering: "bw" as const,
      mode: "spline" as const,
      hierarchical: "stacked" as const,
      filterSpeckle,
      simplify,
      pathPrecision: 3,
      optimize: 1 as const,
    };
  }

  return {
    preset: "poster" as const,
    clustering: "color-cluster" as const,
    mode: "spline" as const,
    hierarchical: "stacked" as const,
    maxColors: settings.colorCount,
    colorPrecision: settings.colorMode === "limited" ? 5 : 6,
    filterSpeckle,
    simplify,
    pathPrecision: 3,
    optimize: 1 as const,
  };
}
