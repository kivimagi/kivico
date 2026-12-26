declare module "svg-to-pdfkit" {
  import type PDFDocument from "pdfkit";

  export default function SVGtoPDF(
    doc: PDFDocument,
    svg: string,
    x?: number,
    y?: number,
    options?: Record<string, unknown>,
  ): void;
}

declare module "@visioncortex/vtracer" {
  export interface Options {
    preset?: "bw" | "poster" | "photo";
    clustering?: "color-cluster" | "bw" | "watershed";
    hierarchical?: "stacked" | "cutout";
    mode?: "pixel" | "polygon" | "spline" | "lineart";
    filterSpeckle?: number;
    colorPrecision?: number;
    layerDifference?: number;
    cornerThreshold?: number;
    lengthThreshold?: number;
    maxIterations?: number;
    spliceThreshold?: number;
    simplify?: number;
    pathPrecision?: number;
    palette?: string[];
    maxColors?: number;
    optimize?: 0 | 1 | 2;
    binaryThreshold?: number;
    adaptive?: boolean;
    adaptiveWindow?: number;
    adaptiveT?: number;
    watershedDetail?: number;
  }

  export function convertBuffer(buffer: Uint8Array, options?: Options): string;
  export function convertPixels(
    rgba: Uint8Array,
    width: number,
    height: number,
    options?: Options,
  ): string;

  const vtracer: {
    convertBuffer: typeof convertBuffer;
    convertPixels: typeof convertPixels;
  };
  export default vtracer;
}
