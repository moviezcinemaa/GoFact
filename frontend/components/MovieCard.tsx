"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { MovieItem } from "@/types/sanity";

interface MovieCardProps {
  movie: MovieItem;
  priority?: boolean;
  showMovieBadge?: boolean;
}

export default function MovieCard({
  movie,
  priority = false,
  showMovieBadge = false,
}: MovieCardProps) {
  const [imgError, setImgError] = useState(false);

  const safeTitle = movie.title || "Untitled Movie";
  const summary = movie.summaryPreview || "";
  const truncated =
    summary.length > 120 ? summary.slice(0, 120).trimEnd() + "..." : summary;

  const secondaryLabel = movie.genres?.[0] || movie.tags?.[0] || null;
  const badgeLabel = secondaryLabel || "Movie";

  return (
    <div className="news-card">
      <Link href={`/movies/${movie.slug}`} className="news-card-image-link">
        {movie.posterUrl && !imgError ? (
          <div
            className="news-card-image"
            style={{ position: "relative", width: "100%", aspectRatio: "16 / 9" }}
          >
            <Image
              src={movie.posterUrl}
              alt={safeTitle}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 340px"
              style={{ objectFit: "cover" }}
              priority={priority}
              loading={priority ? "eager" : "lazy"}
              quality={70}
              onError={() => setImgError(true)}
            />
          </div>
        ) : (
          <div className="movie-poster-placeholder" style={{ aspectRatio: "16 / 9" }}>
            {safeTitle[0] || "M"}
          </div>
        )}
      </Link>
      <div className="news-card-body">
        <div className="news-card-meta">
          {showMovieBadge ? (
            <>
              <span
                className="category-badge"
                style={{
                  backgroundColor: "var(--accent)",
                  borderColor: "var(--accent)",
                  color: "#ffffff",
                }}
              >
                MOVIE
              </span>
              {secondaryLabel && secondaryLabel.toLowerCase() !== "movie" && (
                <span className="article-source">{secondaryLabel}</span>
              )}
            </>
          ) : (
            <span className="category-badge">{badgeLabel}</span>
          )}
          {movie.releaseYear && (
            <span className="article-source">{movie.releaseYear}</span>
          )}
        </div>
        <h2 className="news-card-headline">
          <Link href={`/movies/${movie.slug}`}>{safeTitle}</Link>
        </h2>
        {truncated && <p className="news-card-preview">{truncated}</p>}
      </div>
    </div>
  );
}
