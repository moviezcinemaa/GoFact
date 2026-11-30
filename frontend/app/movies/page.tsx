import type { Metadata } from "next";
import { fetchAllMovies } from "@/lib/movies";
import MoviesBrowser from "@/components/MoviesBrowser";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Movies | GoFact",
  description: "Browse and search the GoFact movies catalog and box office insights.",
  alternates: { canonical: "https://gofact.in/movies" },
};

interface MoviesFeedPageProps {
  searchParams?: Promise<{ q?: string }>;
}

export default async function MoviesFeedPage({ searchParams }: MoviesFeedPageProps) {
  const params = searchParams ? await searchParams : undefined;
  const initialQuery = params?.q || "";
  const movies = await fetchAllMovies();

  return (
    <section>
      <h1 className="page-heading">Movies</h1>
      <p className="page-subheading">
        Browse movies, box office breakdowns, and community links.
      </p>

      <MoviesBrowser movies={movies} initialQuery={initialQuery} />
    </section>
  );
}
