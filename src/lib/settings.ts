export type ColorMode = "full" | "limited" | "bw";

export type VectorSettings = {
  colorMode: ColorMode;
  colorCount: number;
  detail: number;
  removeBackground: boolean;
};

export function parseSettings(input: unknown): VectorSettings {
  const raw = (input ?? {}) as Record<string, unknown>;
  const colorMode: ColorMode =
    raw.colorMode === "limited" || raw.colorMode === "bw" ? raw.colorMode : "full";
  const colorCount = clampInt(
    raw.colorCount,
    colorMode === "limited" ? 2 : 4,
    colorMode === "limited" ? 8 : 32,
    colorMode === "bw" ? 2 : colorMode === "limited" ? 4 : 16,
  );
  const detail = clampInt(raw.detail, 1, 3, 2);
  return {
    colorMode,
    colorCount,
    detail,
    removeBackground: Boolean(raw.removeBackground),
  };
}

function clampInt(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}
