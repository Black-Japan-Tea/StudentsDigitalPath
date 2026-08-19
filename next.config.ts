import type { NextConfig } from "next";

const skipDockerTypecheck = process.env.DOCKER_BUILD_SKIP_TYPECHECK === "1";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Docker собирает образ только после отдельного обязательного typecheck-gate.
  typescript: { ignoreBuildErrors: skipDockerTypecheck },
  experimental: {
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
};

export default nextConfig;
