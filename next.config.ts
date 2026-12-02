import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["isomorphic-dompurify", "mammoth"],
  poweredByHeader: false,
};

export default nextConfig;
