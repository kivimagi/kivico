export const VECTORIZE_PATH = "/vectorize";

export const VECTORIZE_QUERY_KEYS = [
  "job",
  "session_id",
  "checkout",
  "canceled",
  "cancelled",
] as const;

export type SearchParamValue = string | string[] | undefined;
export type SearchParamRecord = Record<string, SearchParamValue>;

export function searchParamsToQuery(params: SearchParamRecord): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) search.append(key, item);
    } else {
      search.set(key, value);
    }
  }
  return search.toString();
}

export function hasVectorizeQuery(params: SearchParamRecord): boolean {
  return VECTORIZE_QUERY_KEYS.some((key) => {
    const value = params[key];
    if (Array.isArray(value)) return value.length > 0;
    return value !== undefined;
  });
}

export function vectorizeHref(query = ""): string {
  const trimmed = query.startsWith("?") ? query.slice(1) : query;
  return trimmed ? `${VECTORIZE_PATH}?${trimmed}` : VECTORIZE_PATH;
}

export function vectorizeHrefFromSearchParams(params: SearchParamRecord): string {
  return vectorizeHref(searchParamsToQuery(params));
}

export function jobVectorizePath(jobId: string, extra?: Record<string, string>): string {
  const search = new URLSearchParams({ job: jobId, ...extra });
  return vectorizeHref(search.toString());
}
