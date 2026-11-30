import { sanityClient, urlFor } from "@/lib/sanity";
import type { MovieItem, MovieNews } from "@/types/sanity";

export const MOVIE_CARD_PROJECTION = `{
  _id,
  title,
  slug,
  poster,
  "summaryPreview": pt::text(financialNews),
  _createdAt,
  genre,
  genres,
  category,
  categories,
  tags,
  releaseYear,
  year
}`;

function dedupeStrings(values: Array<string | null | undefined>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const val of values) {
    const trimmed = typeof val === "string" ? val.trim() : "";
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

/** Normalize a raw Sanity movieNews document into an isolated MovieItem. */
export function normalizeMovie(raw: MovieNews): MovieItem {
  const slug = raw.slug?.current || raw._id;
  const genres = dedupeStrings([
    raw.genre,
    raw.category,
    ...(Array.isArray(raw.genres) ? raw.genres : []),
    ...(Array.isArray(raw.categories) ? raw.categories : []),
  ]);
  const tags = dedupeStrings(Array.isArray(raw.tags) ? raw.tags : []);
  const yearVal = raw.releaseYear ?? raw.year ?? null;
  const releaseYear =
    typeof yearVal === "number" && Number.isFinite(yearVal) ? yearVal : null;

  return {
    id: raw._id || slug,
    slug,
    title: raw.title,
    posterUrl: raw.poster ? urlFor(raw.poster).width(800).url() : null,
    summaryPreview: raw.summaryPreview ? raw.summaryPreview.trim() : null,
    publishedAt: raw._createdAt || new Date().toISOString(),
    genres,
    tags,
    releaseYear,
  };
}

/** Fetch all movies from Sanity (server/ISR cached for 5 minutes). */
export async function fetchAllMovies(): Promise<MovieItem[]> {
  try {
    const query = `*[_type == "movieNews"] | order(_createdAt desc) ${MOVIE_CARD_PROJECTION}`;
    const raw = await sanityClient.fetch<MovieNews[]>(
      query,
      {},
      { next: { revalidate: 300 } }
    );
    return (raw || []).map(normalizeMovie);
  } catch (err) {
    console.error("Failed to fetch movies from Sanity", err);
    return [];
  }
}

/** Fetch all movie slugs for static route generation. */
export async function fetchMovieSlugs(): Promise<string[]> {
  try {
    const rows = await sanityClient.fetch<Array<{ slug?: string }>>(
      `*[_type == "movieNews" && defined(slug.current)]{ "slug": slug.current }`,
      {},
      { next: { revalidate: 300 } }
    );
    return (rows || []).map((r) => r.slug).filter((s): s is string => Boolean(s));
  } catch (err) {
    console.error("Failed to fetch movie slugs from Sanity", err);
    return [];
  }
}

/** Fetch a single full movie entry by slug. */
export async function fetchMovieBySlug(slug: string): Promise<MovieNews | null> {
  try {
    const query = `*[_type == "movieNews" && slug.current == $slug][0]{
      _id,
      title,
      slug,
      poster,
      financialNews,
      "summaryPreview": pt::text(financialNews),
      youtubeReactions,
      telegramLink,
      genre,
      genres,
      category,
      categories,
      tags,
      releaseYear,
      year,
      _createdAt
    }`;
    const movie = await sanityClient.fetch<MovieNews | null>(
      query,
      { slug },
      { next: { revalidate: 300 } }
    );
    return movie || null;
  } catch (err) {
    console.error("Failed to load movie from Sanity", err);
    return null;
  }
}

/**
 * Rank other movies by shared genre/category/tags, falling back to latest movies.
 * Guarantees the current movie is always excluded and only movies are returned.
 */
export function rankRecommendedMovies(
  candidates: MovieItem[],
  current: {
    _id?: string;
    id?: string;
    slug?: string | { current?: string };
    genres?: string[] | null;
    genre?: string | null;
    categories?: string[] | null;
    category?: string | null;
    tags?: string[] | null;
  },
  limit = 4
): MovieItem[] {
  const currentId = current._id || current.id;
  const currentSlug =
    typeof current.slug === "string" ? current.slug : current.slug?.current;

  const targetTerms = new Set(
    dedupeStrings([
      current.genre,
      current.category,
      ...(Array.isArray(current.genres) ? current.genres : []),
      ...(Array.isArray(current.categories) ? current.categories : []),
      ...(Array.isArray(current.tags) ? current.tags : []),
    ]).map((t) => t.toLowerCase())
  );

  return candidates
    .filter((m) => m.id !== currentId && m.slug !== currentSlug)
    .map((m) => {
      const candidateTerms = [...m.genres, ...m.tags].map((t) => t.toLowerCase());
      let overlap = 0;
      for (const term of candidateTerms) {
        if (targetTerms.has(term)) overlap++;
      }
      return { movie: m, overlap };
    })
    .sort((a, b) => {
      if (b.overlap !== a.overlap) return b.overlap - a.overlap;
      return (
        new Date(b.movie.publishedAt).getTime() -
        new Date(a.movie.publishedAt).getTime()
      );
    })
    .slice(0, limit)
    .map((entry) => entry.movie);
}

/** Server helper: fetch movie-only recommendations for a movie entry page. */
export async function getRecommendedMovies(
  current: MovieNews,
  limit = 4
): Promise<MovieItem[]> {
  const all = await fetchAllMovies();
  return rankRecommendedMovies(all, current, limit);
}

/** Extract available filter pills (genres/tags and release years) from movies. */
export function extractMovieFacets(movies: MovieItem[]): {
  genres: string[];
  years: string[];
} {
  const genres = dedupeStrings(
    movies.flatMap((m) => [...m.genres, ...m.tags])
  ).sort((a, b) => a.localeCompare(b));

  const yearSet = new Set<number>();
  for (const m of movies) {
    if (m.releaseYear) yearSet.add(m.releaseYear);
  }
  const years = Array.from(yearSet)
    .sort((a, b) => b - a)
    .map((y) => y.toString());

  return { genres, years };
}

/** Client-side instant filter across title, genres/tags, and description. */
export function filterMovies(
  movies: MovieItem[],
  opts: { query?: string; genre?: string; year?: string }
): MovieItem[] {
  const q = opts.query?.trim().toLowerCase() || "";
  const activeGenre = opts.genre?.trim().toLowerCase() || "";
  const activeYear = opts.year?.trim().toLowerCase() || "";

  return movies.filter((m) => {
    if (activeGenre && activeGenre !== "all") {
      const terms = [...m.genres, ...m.tags].map((t) => t.toLowerCase());
      if (!terms.includes(activeGenre)) return false;
    }

    if (activeYear && activeYear !== "all") {
      if (m.releaseYear?.toString() !== activeYear) return false;
    }

    if (q) {
      const inTitle = m.title.toLowerCase().includes(q);
      const inSummary = m.summaryPreview?.toLowerCase().includes(q) || false;
      const inTerms = [...m.genres, ...m.tags].some((t) =>
        t.toLowerCase().includes(q)
      );
      if (!inTitle && !inSummary && !inTerms) return false;
    }

    return true;
  });
}
