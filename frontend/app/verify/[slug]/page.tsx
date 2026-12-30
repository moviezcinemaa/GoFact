"use client";

import { useEffect, useState, useRef, use } from "react";
import Link from "next/link";
import Image from "next/image";
import { PortableText } from "@portabletext/react";
import { sanityClient, urlFor } from "@/lib/sanity";
import type { MovieItem, MovieNews } from "@/types/sanity";
import {
  MOVIE_CARD_PROJECTION,
  normalizeMovie,
  rankRecommendedMovies,
} from "@/lib/movies";
import MovieCard from "@/components/MovieCard";

interface VerifyPageProps {
  params: Promise<{ slug: string }>;
}

const COUNTDOWN_SECONDS = 5;

export default function VerifyPage({ params }: VerifyPageProps) {
  const { slug } = use(params);
  const [movie, setMovie] = useState<MovieNews | null>(null);
  const [relatedMovies, setRelatedMovies] = useState<MovieItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [secondsLeft, setSecondsLeft] = useState(COUNTDOWN_SECONDS);
  const [timerDone, setTimerDone] = useState(false);
  const redirectedRef = useRef(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!slug) return;
    redirectedRef.current = false;
    setSecondsLeft(COUNTDOWN_SECONDS);
    setTimerDone(false);
    setLoading(true);

    const query = `*[_type == "movieNews" && slug.current == $slug][0]{
      _id, title, slug, poster, youtubeReactions, telegramLink, financialNews, genre, genres, category, categories, tags, releaseYear, year
    }`;
    const allMoviesQuery = `*[_type == "movieNews"] | order(_createdAt desc) ${MOVIE_CARD_PROJECTION}`;

    Promise.all([
      sanityClient.fetch<MovieNews | null>(query, { slug }),
      sanityClient.fetch<MovieNews[]>(allMoviesQuery),
    ]).then(([movieData, allData]) => {
      setMovie(movieData);
      if (movieData) {
        const candidates = (allData || []).map(normalizeMovie);
        setRelatedMovies(rankRecommendedMovies(candidates, movieData, 4));
      } else {
        setRelatedMovies([]);
      }
      setLoading(false);
    });
  }, [slug]);

  useEffect(() => {
    if (loading || !movie?.telegramLink || secondsLeft <= 0) return;

    const timerId = setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => {
      clearTimeout(timerId);
    };
  }, [loading, movie?.telegramLink, secondsLeft]);

  useEffect(() => {
    const telegramLink = movie?.telegramLink;
    if (loading || !telegramLink || secondsLeft > 0) return;

    setTimerDone(true);
    if (!redirectedRef.current) {
      redirectedRef.current = true;
      window.location.href = telegramLink;
    }
  }, [loading, movie?.telegramLink, secondsLeft]);

  if (loading) {
    return (
      <section className="verify-page" style={{ maxWidth: "760px", margin: "0 auto" }}>
        <div className="skeleton-block" style={{ width: "65%", height: "28px", marginBottom: "20px" }} />
        <div className="skeleton-block" style={{ width: "100%", height: "260px", marginBottom: "24px" }} />
        <div className="skeleton-block" style={{ width: "45%", height: "18px" }} />
      </section>
    );
  }

  if (!movie) {
    return (
      <section className="verify-page">
        <h1>Not Found</h1>
        <p>This entry does not exist.</p>
        <Link href="/movies" className="back-link">
          ← Back to movies
        </Link>
      </section>
    );
  }

  return (
    <section className="verify-page" style={{ maxWidth: "760px", margin: "0 auto" }}>
      <h1 className="verify-title" style={{ fontFamily: "Georgia, serif", fontSize: "26px", marginBottom: "20px" }}>
        {movie.title}
      </h1>

      <div className="verify-timer-section">
        {!movie.telegramLink ? (
          <button type="button" className="verify-btn verify-btn-disabled" disabled>
            Link Unavailable
          </button>
        ) : timerDone ? (
          <div className="verify-fallback">
            <p className="verify-countdown">
              If you were not redirected automatically, use the link below:
            </p>
            <a
              href={movie.telegramLink}
              rel="noopener noreferrer"
              className="verify-btn verify-btn-active"
            >
              Click Here for Movie
            </a>
          </div>
        ) : (
          <p className="verify-countdown" role="status" aria-live="polite">
            Please wait {secondsLeft} {secondsLeft === 1 ? "second" : "seconds"}...
          </p>
        )}
      </div>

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
        <div className="movie-entry-body" style={{ marginTop: "24px", marginBottom: "24px" }}>
          <PortableText value={movie.financialNews} />
        </div>
      )}

      {movie.youtubeReactions && (
        <div className="verify-reactions" style={{ margin: "24px 0" }}>
          <h2 style={{ fontFamily: "Georgia, serif", fontSize: "20px", marginBottom: "8px" }}>
            Reactions
          </h2>
          <p style={{ color: "var(--text-secondary)", lineHeight: 1.6 }}>
            {movie.youtubeReactions}
          </p>
        </div>
      )}

      {relatedMovies.length > 0 && (
        <div className="related-section" style={{ marginTop: "32px" }}>
          <h2 className="related-heading">Recommended Movies</h2>
          <div className="news-grid-dynamic">
            {relatedMovies.map((relMovie, idx) => {
              const rowIdx = Math.floor(idx / 3);
              const itemsInThisRow = Math.min(3, relatedMovies.length - rowIdx * 3);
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

      <div style={{ height: "32px" }} />

      <div className="verify-footer-action">
        {!movie.telegramLink ? (
          <button
            type="button"
            className="verify-btn verify-btn-disabled"
            disabled
            style={{ width: "100%" }}
          >
            Link Unavailable
          </button>
        ) : timerDone ? (
          <a
            href={movie.telegramLink}
            rel="noopener noreferrer"
            className="verify-btn verify-btn-active"
            style={{ width: "100%", display: "block" }}
          >
            Click Here for Movie
          </a>
        ) : (
          <p className="verify-countdown">
            Redirecting in {secondsLeft}s...
          </p>
        )}
      </div>
    </section>
  );
}
