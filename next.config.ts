import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ...({ agentRules: false, experimental: { agentUpgrade: false } } as any),
  serverExternalPackages: ["pg", "exceljs"],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
