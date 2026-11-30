"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

interface BackToFeedProps {
  fromParam?: string | null;
  category?: string | null;
  href?: string;
  label?: string;
}

export default function BackToFeed({
  fromParam,
  category,
  href,
  label = "← Back to feed",
}: BackToFeedProps) {
  const router = useRouter();

  function handleClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (typeof window !== "undefined" && window.history.length > 1) {
      e.preventDefault();
      router.back();
    }
  }

  let fallbackHref = href || "/";
  if (!href) {
    if (fromParam) {
      const decoded = decodeURIComponent(fromParam);
      fallbackHref = decoded.startsWith("?") ? `/${decoded}` : `/?${decoded}`;
    } else if (category && category !== "All") {
      fallbackHref = `/?category=${encodeURIComponent(category)}`;
    }
  }

  return (
    <Link href={fallbackHref} onClick={handleClick} className="back-link">
      {label}
    </Link>
  );
}
