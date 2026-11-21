"use client";

import { useEffect } from "react";

export default function MonetagScript() {
  useEffect(() => {
    // Inject Monetag MultiTag (Zone 312669) site-wide.
    // MultiTag already includes OnClick/Popunder, Vignette, and In-Page Push —
    // no need for a separate Popunder script.
    if (!document.getElementById("monetag-multitag")) {
      const s = document.createElement("script");
      s.id = "monetag-multitag";
      s.src = "https://quge5.com/88/tag.min.js";
      s.setAttribute("data-zone", "312669");
      s.async = true;
      s.setAttribute("data-cfasync", "false");
      document.head.appendChild(s);
    }
  }, []);

  return null;
}
