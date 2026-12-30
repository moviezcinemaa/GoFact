"use client";

import { useMemo, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import type { MovieItem } from "@/types/sanity";
import { extractMovieFacets, filterMovies } from "@/lib/movies";
import MovieCard from "@/components/MovieCard";

interface MoviesBrowserProps {
  movies: MovieItem[];
  initialQuery?: string;
}

export default function MoviesBrowser({
  movies,
  initialQuery = "",
}: MoviesBrowserProps) {
  const searchParams = useSearchParams();
  const urlQuery = searchParams?.get("q") || "";
  const [query, setQuery] = useState(initialQuery || urlQuery);
  const [selectedGenre, setSelectedGenre] = useState<string>("All");
  const [selectedYear, setSelectedYear] = useState<string>("All");

  useEffect(() => {
    if (urlQuery) {
      setQuery(urlQuery);
    }
  }, [urlQuery]);

  const { genres, years } = useMemo(() => extractMovieFacets(movies), [movies]);

  const filteredMovies = useMemo(
    () =>
      filterMovies(movies, {
        query,
        genre: selectedGenre,
        year: selectedYear,
      }),
    [movies, query, selectedGenre, selectedYear]
  );

  const hasActiveFilter =
    Boolean(query.trim()) || selectedGenre !== "All" || selectedYear !== "All";

  function handleReset() {
    setQuery("");
    setSelectedGenre("All");
    setSelectedYear("All");
  }

  return (
    <>
      {/* Movie-Only Search Bar */}
      <form
        className="search-bar"
        onSubmit={(e) => e.preventDefault()}
        role="search"
        aria-label="Search movies"
      >
        <input
          type="text"
          className="search-input"
          placeholder="Search movies by title, genre, or description..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search movies"
        />
        <button type="submit" className="search-button">
          Search
        </button>
        {hasActiveFilter && (
          <button
            type="button"
            className="search-clear"
            onClick={handleReset}
          >
            Clear
          </button>
        )}
      </form>

      {/* Genre / Tag / Release Year Filter Pills (when available on movies) */}
      {(genres.length > 0 || years.length > 0) && (
        <div
          className="category-chips"
          style={{
            paddingTop: 0,
            marginBottom: "24px",
            overflowX: "auto",
            WebkitOverflowScrolling: "touch",
          }}
        >
          <button
            type="button"
            className={`category-chip${
              selectedGenre === "All" && selectedYear === "All" ? " active" : ""
            }`}
            onClick={() => {
              setSelectedGenre("All");
              setSelectedYear("All");
            }}
          >
            All
          </button>
          {genres.map((g) => (
            <button
              key={`genre-${g}`}
              type="button"
              className={`category-chip${selectedGenre === g ? " active" : ""}`}
              onClick={() =>
                setSelectedGenre((prev) => (prev === g ? "All" : g))
              }
            >
              {g}
            </button>
          ))}
          {years.map((y) => (
            <button
              key={`year-${y}`}
              type="button"
              className={`category-chip${selectedYear === y ? " active" : ""}`}
              onClick={() =>
                setSelectedYear((prev) => (prev === y ? "All" : y))
              }
            >
              {y}
            </button>
          ))}
        </div>
      )}

      {hasActiveFilter && (
        <p className="search-result-info">
          {filteredMovies.length} movie{filteredMovies.length !== 1 ? "s" : ""}{" "}
          found
          {query.trim() ? ` for "${query.trim()}"` : ""}
        </p>
      )}

      {filteredMovies.length === 0 ? (
        <div className="empty-state">
          <p>No movies match your search.</p>
          <p>
            {hasActiveFilter
              ? "Try a different title, keyword, or reset your filters."
              : "No movie entries published yet."}
          </p>
          {hasActiveFilter && (
            <div style={{ marginTop: "16px" }}>
              <button
                type="button"
                className="search-button"
                onClick={handleReset}
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="news-grid-dynamic">
          {filteredMovies.map((movie, idx) => {
            const rowIdx = Math.floor(idx / 3);
            const itemsInThisRow = Math.min(3, filteredMovies.length - rowIdx * 3);
            let span = 2;
            if (itemsInThisRow === 1) span = 6;
            else if (itemsInThisRow === 2) span = 3;

            return (
              <div
                key={movie.id}
                className="news-grid-item-dynamic"
                style={{ "--dynamic-span": span } as React.CSSProperties}
              >
                <MovieCard movie={movie} priority={idx === 0} />
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
