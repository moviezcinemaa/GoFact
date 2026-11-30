import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PortableText } from "@portabletext/react";
import { urlFor } from "@/lib/sanity";
import {
  fetchMovieBySlug,
  fetchMovieSlugs,
  getRecommendedMovies,
} from "@/lib/movies";
import BackToFeed from "@/components/BackToFeed";
import MovieCard from "@/components/MovieCard";

interface MoviePageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ from?: string }>;
}

export const revalidate = 300; // 5-minute cache alignment
export const dynamicParams = true;

export async function generateStaticParams() {
  const slugs = await fetchMovieSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: MoviePageProps): Promise<Metadata> {
  const { slug } = await params;
  const movie = await fetchMovieBySlug(slug);
  if (!movie) return { title: "Movie not found" };

  const description = (movie.summaryPreview || movie.title).slice(0, 160);
  const posterUrl = movie.poster ? urlFor(movie.poster).width(800).url() : "";

  return {
    title: movie.title,
    description,
    alternates: { canonical: `https://gofact.in/movies/${slug}` },
    openGraph: {
      title: movie.title,
      description,
      url: `https://gofact.in/movies/${slug}`,
      images: posterUrl ? [{ url: posterUrl, alt: movie.title }] : [],
    },
  };
}

export default async function MovieEntryPage({ params }: MoviePageProps) {
  const { slug } = await params;
  const movie = await fetchMovieBySlug(slug);

  if (!movie) notFound();

  const recommendedMovies = await getRecommendedMovies(movie, 4);

  return (
    <section className="movie-entry">
      <BackToFeed href="/movies" label="← Back to movies" />

      <h1
        className="movie-entry-title"
        style={{ fontFamily: "Georgia, serif", fontSize: "28px", margin: "16px 0" }}
      >
        {movie.title}
      </h1>

      {movie.poster && (
        <div
          className="article-hero-image"
          style={{
            position: "relative",
            width: "100%",
            aspectRatio: "16 / 9",
            marginBottom: "24px",
            overflow: "hidden",
          }}
        >
          <Image
            src={urlFor(movie.poster).width(800).url()}
            alt={movie.title}
            fill
            priority
            quality={75}
            sizes="(max-width: 768px) 100vw, 800px"
            style={{ objectFit: "cover" }}
          />
        </div>
      )}

      {movie.financialNews && (
        <div className="article-body" style={{ margin: "24px 0" }}>
          <PortableText value={movie.financialNews} />
        </div>
      )}

      <div className="movie-entry-cta" style={{ margin: "32px 0", textAlign: "center" }}>
        <Link
          href={`/verify/${movie.slug.current}`}
          className="verify-btn verify-btn-active"
          style={{ display: "inline-block", padding: "14px 28px" }}
        >
          Join Telegram Community
        </Link>
      </div>

      {recommendedMovies.length > 0 && (
        <div className="related-section">
          <h2 className="related-heading">Recommended Movies</h2>
          <div className="news-grid-dynamic">
            {recommendedMovies.map((relMovie, idx) => {
              const rowIdx = Math.floor(idx / 3);
              const itemsInThisRow = Math.min(3, recommendedMovies.length - rowIdx * 3);
              const span = itemsInThisRow === 1 ? 6 : itemsInThisRow === 2 ? 3 : 2;

              return (
                <div
                  key={relMovie.id}
                  className="news-grid-item-dynamic"
                  style={{ "--dynamic-span": span } as React.CSSProperties}
                >
                  <MovieCard movie={relMovie} />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
