import type { NextConfig } from "next";
import { HIDDEN_PAGES } from "./lib/hidden-pages.ts";

const nextConfig: NextConfig = {
  // Pages are still pre-rendered as static HTML. Articles, spotlights and the
  // research page are refreshed from Sanity when something is published.
  images: { unoptimized: true },
  // Hidden pages (lib/hidden-pages.ts) send visitors to the home page.
  // Temporary redirects, so search engines expect them back.
  async redirects() {
    return HIDDEN_PAGES.flatMap((p) => [
      { source: p, destination: "/", permanent: false },
      { source: `${p}/:path*`, destination: "/", permanent: false },
    ]);
  },
};

export default nextConfig;
