import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "404 — Page Not Found | GoFact",
  description: "The requested movie or page could not be found.",
  alternates: { canonical: "https://gofact.in" },
};

export default function NotFound() {
  return (
    <div className="static-page">
      <div className="static-doc-header">
        <div className="doc-meta">
          <strong>STATUS</strong> 404 NOT FOUND
        </div>
        <div className="doc-meta">
          <strong>ROUTE</strong> UNRESOLVED URI
        </div>
      </div>

      <div className="static-doc-content">
        <p>
          The requested movie or page could not be found. It may have been
          removed or the address may be mistyped.
        </p>

        <div style={{ marginTop: "24px", marginBottom: "32px" }}>
          <Link href="/" className="btn-golden-return">
            ← Back to Movies
          </Link>
        </div>

        <h2>Search Movies</h2>
        <form
          action="/"
          method="GET"
          className="search-bar"
          style={{ maxWidth: "480px", marginBottom: "28px" }}
        >
          <input
            type="text"
            name="q"
            className="search-input"
            placeholder="Search movies by title or genre..."
          />
          <button type="submit" className="search-button">
            Search
          </button>
        </form>

        <h2>Navigation</h2>
        <ul>
          <li>
            <Link href="/">Movies Catalog</Link> — Browse and search movies
          </li>
          <li>
            <Link href="/about">About GoFact</Link>
          </li>
          <li>
            <Link href="/contact">Contact</Link>
          </li>
          <li>
            <Link href="/disclaimer">Disclaimer</Link>
          </li>
        </ul>
      </div>
    </div>
  );
}
