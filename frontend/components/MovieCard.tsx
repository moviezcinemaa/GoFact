"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { MovieItem } from "@/types/sanity";

interface MovieCardProps {
  movie: MovieItem;
  priority?: boolean;
}

export default function MovieCard({ movie, priority = false }: MovieCardProps) {
  const [imgError, setImgError] = useState(false);

  const summary = movie.summaryPreview || "";
  const truncated =
    summary.length > 120 ? summary.slice(0, 120).trimEnd() + "..." : summary;

  const badgeLabel = movie.genres[0] || movie.tags[0] || "Movie";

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
              alt={movie.title}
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
            {movie.title[0] || "M"}
          </div>
        )}
      </Link>
      <div className="news-card-body">
        <div className="news-card-meta">
          <span className="category-badge">{badgeLabel}</span>
          {movie.releaseYear && (
            <span className="article-source">{movie.releaseYear}</span>
          )}
        </div>
        <h2 className="news-card-headline">
          <Link href={`/movies/${movie.slug}`}>{movie.title}</Link>
        </h2>
        {truncated && <p className="news-card-preview">{truncated}</p>}
      </div>
    </div>
  );
}
