import type { NextConfig } from "next";

// Tailwind runs through PostCSS (postcss.config.mjs) rather than a Turbopack
// CSS rule, because `@import "shadcn/tailwind.css"` has to resolve from
// node_modules before Tailwind scans it.
const nextConfig: NextConfig = {};

export default nextConfig;
