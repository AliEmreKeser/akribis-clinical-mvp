import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Her yanıta eklenen tarayıcı güvenlik başlıkları.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Sayfa başka bir sitenin içine gömülemez.
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Dışarı giden hiçbir isteğe bu sayfanın adresi eklenmez.
          { key: "Referrer-Policy", value: "no-referrer" },
          // Mikrofon yalnızca bu sayfaya; kamera ve konum kimseye.
          {
            key: "Permissions-Policy",
            value: "microphone=(self), camera=(), geolocation=()",
          },
        ],
      },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
