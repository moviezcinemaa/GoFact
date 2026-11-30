export interface MovieNews {
  _id: string;
  title: string;
  slug: { current: string };
  poster?: {
    asset: { _ref: string };
    hotspot?: { x: number; y: number };
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  financialNews?: any[];
  summaryPreview?: string;
  youtubeReactions?: string;
  telegramLink: string;
  genre?: string | null;
  genres?: string[] | null;
  category?: string | null;
  categories?: string[] | null;
  tags?: string[] | null;
  releaseYear?: number | null;
  year?: number | null;
  _createdAt?: string;
}

export interface MovieItem {
  id: string;
  slug: string;
  title: string;
  posterUrl: string | null;
  summaryPreview: string | null;
  publishedAt: string;
  genres: string[];
  tags: string[];
  releaseYear: number | null;
}
