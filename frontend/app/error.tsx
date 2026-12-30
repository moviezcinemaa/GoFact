"use client";

import Link from "next/link";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ reset }: ErrorProps) {
  return (
    <section className="static-page">
      <div className="error-state">
        <p style={{ fontWeight: 700, marginBottom: "8px" }}>
          Something went wrong while loading this page.
        </p>
        <p style={{ color: "var(--text-secondary)", marginBottom: "16px" }}>
          Please try again or return to the movies catalog.
        </p>
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="search-button"
            onClick={() => reset()}
          >
            Try Again
          </button>
          <Link href="/" className="btn-golden-return">
            ← Back to Movies
          </Link>
        </div>
      </div>
    </section>
  );
}
