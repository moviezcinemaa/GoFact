import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Article, Category, FeedItem } from "@/types";
import type { MovieItem } from "@/types/sanity";
import {
  feedItemToArticle,
  MAJOR_CATEGORIES,
  normalizeCategory,
} from "@/types";
import ArticleCard from "@/components/ArticleCard";
import ArticleListItem from "@/components/ArticleListItem";
import MovieCard from "@/components/MovieCard";
import CategoryBar from "@/components/CategoryBar";
import SearchBar from "@/components/SearchBar";
import PaginationControls from "@/components/PaginationControls";
import { fetchArticles, fetchWithTimeout } from "@/lib/api";
import { fetchAllMovies, filterMovies } from "@/lib/movies";

// Always render dynamically so newly published Sanity movies appear immediately
// and transient Render backend failures are never cached into the homepage HTML.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "GoFact | Global Financial Intelligence & Real-Time Market News",
  description:
    "Aggregated and verified global market data, stock analysis, and economic insights distilled for modern investors.",
  alternates: { canonical: "https://gofact.in" },
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "https://gofact-backend.onrender.com";

const PER_PAGE = 18;

function safeTimestamp(dateStr: string | null | undefined): number {
  if (!dateStr) return 0;
  const ts = new Date(dateStr).getTime();
  return Number.isFinite(ts) ? ts : 0;
}

/** Normalize a FastAPI Article into a FeedItem. */
function normalizeArticle(a: Article): FeedItem {
  const cat = normalizeCategory(a.category);
  const id = a.id || a.slug || a.original_url || "article";
  return {
    id,
    title: typeof a.original_headline === "string" ? a.original_headline : "",
    slug: a.slug || id,
    publishedAt: a.published_at || a.created_at || new Date(0).toISOString(),
    imageUrl: a.image_url || null,
    category: cat,
    type: "article",
    aiSummary: a.ai_summary || null,
    detailedSummary: a.detailed_summary || null,
    sourceDomain: a.source_domain || "",
    imageSource: a.image_source || null,
    tags: Array.isArray(a.tags) ? a.tags : [],
    originalUrl: a.original_url,
    additionalSources: a.additional_sources,
  };
}

async function fetchActiveCategories(): Promise<Category[]> {
  try {
    const res = await fetchWithTimeout(
      `${API_BASE}/api/categories`,
      { cache: "no-store" },
      5000
    );
    if (!res.ok) {
      console.error(
        `[fetchActiveCategories] Non-OK response from Render API: ${res.status} ${res.statusText}`
      );
      return ["All", ...MAJOR_CATEGORIES];
    }
    const data: unknown = await res.json();
    if (!Array.isArray(data)) {
      console.error("[fetchActiveCategories] Unexpected non-array response");
      return ["All", ...MAJOR_CATEGORIES];
    }
    const valid = data.filter(
      (c): c is Category =>
        typeof c === "string" && MAJOR_CATEGORIES.includes(c as Category)
    );
    return valid.length > 0 ? ["All", ...valid] : ["All", ...MAJOR_CATEGORIES];
  } catch (err) {
    console.error("[fetchActiveCategories] Failed to fetch categories", err);
    return ["All", ...MAJOR_CATEGORIES];
  }
}

type GridEntry =
  | { kind: "movie"; key: string; movie: MovieItem }
  | { kind: "article"; key: string; item: FeedItem };

// ─── Page component ─────────────────────────────────────────

interface HomeProps {
  searchParams: Promise<{ page?: string; category?: string; q?: string }>;
}

export default async function HomePage({ searchParams }: HomeProps) {
  const params = (await searchParams) || {};

  // Redirect legacy /?category=Movies links to the standalone /movies catalog
  if (params.category?.toLowerCase() === "movies") {
    redirect("/movies");
  }

  const parsedPage = parseInt(params.page || "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const rawCategory = params.category;
  const category: Category =
    rawCategory && MAJOR_CATEGORIES.includes(rawCategory as Category)
      ? (rawCategory as Category)
      : "All";
  const q = (params.q || "").trim();

  // Include pinned Sanity movies on the default frontpage (Page 1, All) and on homepage search
  const shouldIncludeMovies = category === "All" && (Boolean(q) || page === 1);

  // Fetch categories, financial news, and Sanity movies independently so one failure never crashes SSR
  const [categoriesResult, articlesResult, moviesResult] =
    await Promise.allSettled([
      fetchActiveCategories(),
      fetchArticles(page, PER_PAGE, category),
      shouldIncludeMovies ? fetchAllMovies({ fresh: true }) : Promise.resolve([]),
    ]);

  const dynamicCategories: Category[] =
    categoriesResult.status === "fulfilled"
      ? categoriesResult.value
      : (console.error("[HomePage] categories promise rejected", categoriesResult.reason),
        ["All", ...MAJOR_CATEGORIES]);

  const paginated =
    articlesResult.status === "fulfilled"
      ? articlesResult.value
      : (console.error("[HomePage] articles promise rejected", articlesResult.reason),
        { items: [], total: 0, page, size: PER_PAGE, total_pages: 1 });

  const allMovies: MovieItem[] =
    moviesResult.status === "fulfilled"
      ? moviesResult.value
      : (console.error("[HomePage] movies promise rejected", moviesResult.reason),
        []);

  const pinnedMovies: MovieItem[] = shouldIncludeMovies
    ? q
      ? filterMovies(allMovies, { query: q })
      : allMovies
    : [];

  let currentPageItems: FeedItem[] = (paginated.items || []).map(normalizeArticle);
  const total = paginated.total;
  const total_pages = Math.max(1, paginated.total_pages);

  // Filter financial news by search query if provided
  if (q) {
    const ql = q.toLowerCase();
    currentPageItems = currentPageItems.filter(
      (item) =>
        item.title.toLowerCase().includes(ql) ||
        item.aiSummary?.toLowerCase().includes(ql) ||
        item.detailedSummary?.toLowerCase().includes(ql)
    );
  }

  const queryObj: Record<string, string> = {};
  if (params.page) queryObj.page = params.page;
  if (params.category) queryObj.category = params.category;
  if (params.q) queryObj.q = params.q;
  const fromQuery = new URLSearchParams(queryObj).toString();

  // Page-Level Image Sorting Algorithm:
  // Anchors items with images to top, without images to bottom, strictly chronological within groups
  const withImage = currentPageItems
    .filter((item) => Boolean(item.imageUrl))
    .sort((a, b) => safeTimestamp(b.publishedAt) - safeTimestamp(a.publishedAt));

  const withoutImage = currentPageItems
    .filter((item) => !item.imageUrl)
    .sort((a, b) => safeTimestamp(b.publishedAt) - safeTimestamp(a.publishedAt));

  // Pin Sanity movies first at the very top of the main homepage image grid,
  // followed by financial news articles with images.
  const topGridEntries: GridEntry[] = [
    ...pinnedMovies.map(
      (movie): GridEntry => ({
        kind: "movie",
        key: `movie-${movie.id}`,
        movie,
      })
    ),
    ...withImage.map(
      (item): GridEntry => ({
        kind: "article",
        key: `article-${item.id}`,
        item,
      })
    ),
  ];

  const totalVisibleCount = pinnedMovies.length + currentPageItems.length;

  return (
    <>
      <h1 className="page-heading">Global Financial Intelligence</h1>
      <p className="page-subheading">
        Raw market data distilled into actionable insights. Powered by a resilient 17-model AI chain, stripping the noise from global financial coverage.
      </p>

      <Suspense fallback={null}>
        <SearchBar initialQuery={q} />
      </Suspense>

      <Suspense fallback={null}>
        <CategoryBar active={category} categories={dynamicCategories} />
      </Suspense>

      {q && (
        <p className="search-result-info">
          {totalVisibleCount} result{totalVisibleCount !== 1 ? "s" : ""} for &quot;{q}&quot;
        </p>
      )}

      {totalVisibleCount === 0 ? (
        <div className="empty-state">
          <p>No articles found.</p>
          <p>
            {q
              ? "Try a different search term."
              : "The scraper runs once daily. Check back shortly for the latest digest."}
          </p>
        </div>
      ) : (
        <>
          {/* Top section: Pinned Sanity movies first, then news articles with images */}
          {topGridEntries.length > 0 && (
            <div className="news-grid-dynamic">
              {topGridEntries.map((entry, idx) => {
                const rowIdx = Math.floor(idx / 3);
                const itemsInThisRow = Math.min(
                  3,
                  topGridEntries.length - rowIdx * 3
                );
                let span = 2; // defaults to 3 per row (6/3=2)
                if (itemsInThisRow === 1) span = 6;
                else if (itemsInThisRow === 2) span = 3;

                return (
                  <div
                    key={entry.key}
                    className="news-grid-item-dynamic"
                    style={{ "--dynamic-span": span } as React.CSSProperties}
                  >
                    {entry.kind === "movie" ? (
                      <MovieCard
                        movie={entry.movie}
                        priority={idx === 0}
                        showMovieBadge
                      />
                    ) : (
                      <ArticleCard
                        article={feedItemToArticle(entry.item)}
                        priority={idx === 0}
                        fromQuery={fromQuery}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Bottom section: Articles without images (Anchored to Bottom, strictly chronological) */}
          {withoutImage.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              {withoutImage.map((item) => (
                <ArticleListItem
                  key={item.id}
                  article={feedItemToArticle(item)}
                  fromQuery={fromQuery}
                />
              ))}
            </div>
          )}

          {total_pages > 1 && total > 0 && (
            <Suspense fallback={null}>
              <PaginationControls
                page={page}
                total_pages={total_pages}
                totalPages={total_pages}
                category={category}
                q={q}
              />
            </Suspense>
          )}
        </>
      )}
    </>
  );
}
