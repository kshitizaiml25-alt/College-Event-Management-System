/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  images: {
    domains: ["images.unsplash.com"],
  },
  outputFileTracingRoot: "C:/Users/HP/OneDrive/New folder/Campus Hub",
};

export default nextConfig;
