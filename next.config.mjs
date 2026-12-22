const api = (process.env.CONTENT_API_URL || "http://127.0.0.1:4000").replace(/\/$/, "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  async rewrites() {
    return [{ source: "/api/:path*", destination: api + "/api/:path*" }];
  },
};

export default nextConfig;
