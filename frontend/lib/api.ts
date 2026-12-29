import type { Article, PaginatedResponse } from "@/types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "https://gofact-backend.onrender.com";

const DEFAULT_API_TIMEOUT_MS = 5000;

export async function fetchWithTimeout(
  url: string,
  opts?: RequestInit,
  timeoutMs: number = DEFAULT_API_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...opts,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function apiFetch<T>(
  path: string,
  opts?: RequestInit
): Promise<T> {
  const res = await fetchWithTimeout(`${API_BASE}/api${path}`, {
    next: { revalidate: 300 }, // ISR: revalidate every 5 min server-side
    ...opts,
  });
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export async function fetchArticles(
  page: number = 1,
  limit: number = 18,
  category?: string
): Promise<PaginatedResponse<Article>> {
  const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
  const safeLimit = Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 18;
  const empty: PaginatedResponse<Article> = {
    items: [],
    total: 0,
    page: safePage,
    size: safeLimit,
    total_pages: 1,
  };

  try {
    const params = new URLSearchParams({
      page: safePage.toString(),
      limit: safeLimit.toString(),
    });
    if (category && category !== "All") {
      params.set("category", category);
    }

    const res = await fetchWithTimeout(
      `${API_BASE}/api/articles?${params.toString()}`,
      { cache: "no-store" },
      DEFAULT_API_TIMEOUT_MS
    );

    if (!res.ok) {
      console.error(
        `[fetchArticles] Non-OK response from Render API: ${res.status} ${res.statusText}`
      );
      return empty;
    }

    const data: unknown = await res.json();
    if (!data || typeof data !== "object") {
      console.error("[fetchArticles] Malformed JSON payload from Render API");
      return empty;
    }

    const payload = data as Record<string, unknown>;
    const rawItems = Array.isArray(payload.items)
      ? payload.items
      : Array.isArray(payload.articles)
      ? payload.articles
      : [];
    const items = rawItems.filter(
      (item): item is Article => Boolean(item) && typeof item === "object"
    );

    const total =
      typeof payload.total === "number" && Number.isFinite(payload.total)
        ? Math.max(0, payload.total)
        : items.length;
    const size =
      typeof payload.size === "number" && payload.size > 0
        ? payload.size
        : typeof payload.per_page === "number" && payload.per_page > 0
        ? payload.per_page
        : safeLimit;
    const total_pages =
      typeof payload.total_pages === "number" && payload.total_pages > 0
        ? payload.total_pages
        : Math.max(1, Math.ceil(total / size));

    return {
      items,
      total,
      page:
        typeof payload.page === "number" && payload.page > 0
          ? payload.page
          : safePage,
      size,
      total_pages,
    };
  } catch (err) {
    console.error("[fetchArticles] Failed to fetch articles from Render API", err);
    return empty;
  }
}

