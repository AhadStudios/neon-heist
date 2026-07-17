/** @type {import('next').NextConfig} */
const nextConfig = {
  // Avoid double-mounting the canvas game loop in development.
  reactStrictMode: false,
  poweredByHeader: false
};

export default nextConfig;
