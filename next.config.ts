import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  // One public address: www.byashara.com → https://byashara.com (permanent, keeps the path)
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.byashara.com" }],
        destination: "https://byashara.com/:path*",
        permanent: true,
      },
    ];
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "framer-motion"],
    useWasmBinary: true,
  },
};

export default nextConfig;
