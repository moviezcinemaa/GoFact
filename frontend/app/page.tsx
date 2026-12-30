import type { Metadata } from "next";
import { Suspense } from "react";
import { fetchAllMovies } from "@/lib/movies";
import MoviesBrowser from "@/components/MoviesBrowser";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "GoFact | Movies Catalog & Latest Releases",
  description:
    "Browse and search the GoFact movies catalog. Discover the latest releases, details, and community links.",
  alternates: { canonical: "https://gofact.in" },
};

export default async function HomePage() {
  const movies = await fetchAllMovies();

  return (
    <section>
      <h1 className="page-heading">Movies</h1>
      <p className="page-subheading">
        Browse the latest movies, search by title or genre, and find community links.
      </p>

      <Suspense fallback={null}>
        <MoviesBrowser movies={movies} />
      </Suspense>
    </section>
  );
}
