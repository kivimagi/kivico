export const TRACE_VIEW_MODES = ["filled", "outlines", "filled-outlines"] as const;
export type TraceViewMode = (typeof TRACE_VIEW_MODES)[number];

export const TRACE_ZOOM_LEVELS = [1, 2, 4] as const;
export type TraceZoom = (typeof TRACE_ZOOM_LEVELS)[number];

export function traceViewClass(mode: TraceViewMode): string {
  if (mode === "outlines") return "trace-view-outlines";
  if (mode === "filled-outlines") return "trace-view-filled-outlines";
  return "trace-view-filled";
}

export function traceViewLabel(mode: TraceViewMode): string {
  if (mode === "outlines") return "Outlines (Wireframe)";
  if (mode === "filled-outlines") return "Filled + Outlines";
  return "Filled";
}
