/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  // Keep the long-running dev server isolated from a concurrent production
  // build; otherwise Next can mix manifests and produce webpack runtime 500s.
  distDir: process.env.NEXT_DIST_DIR || '.next',
};

export default nextConfig;

