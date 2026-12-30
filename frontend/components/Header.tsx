"use client";

import Link from "next/link";
import Image from "next/image";

export default function Header() {
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="site-title">
          <Image
            src="/logo.webp"
            alt="GoFact Logo"
            width={28}
            height={28}
            priority
            className="site-logo"
          />
          <span>GoFact</span>
        </Link>
      </div>
    </header>
  );
}
