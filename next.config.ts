import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents ve partialPrefetching KAPALI (D38). Sayfanın statik bir
  // kabuğu önceden üretilirse içindeki betiklere istek başına nonce
  // verilemez ve sıkı CSP mümkün olmaz. Uygulama hiçbir önbelleğe ihtiyaç
  // duymuyor; sayfa her istekte üretiliyor.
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
      {
        // API yanıtları yalnızca JSON'dur: hiçbir şey yükleyemez, gömülemez.
        // Sayfanın politikası src/proxy.ts'te.
        source: "/api/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; frame-ancestors 'none'",
          },
        ],
      },
    ];
  },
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
