import { redirect } from "next/navigation";
import { fetchMovieBySlug } from "@/lib/movies";

export const dynamic = "force-dynamic";

interface DownloadOptionsProps {
  params: Promise<{ slug: string }>;
}

export default async function DownloadOptionsPage({
  params,
}: DownloadOptionsProps) {
  const { slug } = await params;
  const movie = await fetchMovieBySlug(slug);

  if (movie?.telegramLink) {
    redirect(movie.telegramLink);
  }

  redirect(`/movies/${slug}`);
}
