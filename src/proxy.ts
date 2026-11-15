import { NextResponse, type NextRequest } from "next/server";

/* ---------------------------------------------------------------------------
 * İÇERİK GÜVENLİK POLİTİKASI (CSP)
 *
 * Tarayıcıya "bu sayfa yalnızca şunları yükleyebilir ve çalıştırabilir"
 * listesini verir. Sayfaya bir yolla yabancı bir betik sızsa bile tarayıcı
 * onu çalıştırmaz; transkript ve not başka bir adrese gönderilemez.
 *
 * Her istekte yeni, tahmin edilemez bir "nonce" üretilir. Next.js kendi
 * betiklerine bu değeri ekler; değeri taşımayan hiçbir betik çalışmaz.
 * Bu yüzden sayfa her istekte yeniden üretilir (next.config.ts, D38).
 *
 * Varsayılan her şey kapalıdır (default-src 'none'); yalnızca aşağıda
 * açıkça izin verilenler çalışır. Geliştirme modundaki gevşetmeler
 * CLAUDE.md D38'de gerekçeleriyle yazılı.
 * ------------------------------------------------------------------------- */

function politika(nonce: string, gelistirme: boolean): string {
  const direktifler = [
    "default-src 'none'",
    // Betik: yalnızca nonce'u taşıyanlar ve onların yüklediği Next.js paketleri.
    // Geliştirmede React hata ayıklama için eval kullanıyor.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${gelistirme ? " 'unsafe-eval'" : ""}`,
    // Stil: kendi CSS dosyalarımız ve Next.js'in nonce'lu stilleri.
    // Geliştirmede Next.js araç çubuğu nonce'suz satır içi stil basıyor.
    // (Nonce ile 'unsafe-inline' birlikte yazılırsa tarayıcı 'unsafe-inline'ı
    // yok sayar; bu yüzden geliştirmede nonce yerine geçiyor.)
    `style-src 'self' ${gelistirme ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    "img-src 'self'",
    "font-src 'self'",
    // Yalnızca kendi API'mize istek; dışarı hiçbir adrese veri gidemez.
    // Geliştirmede anlık yenileme bağlantısı da 'self' kapsamında (ws://).
    "connect-src 'self'",
    // Kayıt oynatıcısı bellekteki sesi blob: adresinden çalar.
    "media-src blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
    // 127.0.0.1'de etkisiz; ileride https'te sunulursa sayfanın http
    // üzerinden bir şey yüklemesini engeller.
    "upgrade-insecure-requests",
  ];
  if (!gelistirme) {
    // Sayfada metin HTML olarak basılırsa tarayıcı onu betik olarak
    // çalıştırmayı reddeder (DOM tabanlı XSS'e karşı). Geliştirmede kapalı:
    // Turbopack'in anlık yenileme kodu buna uymuyor.
    direktifler.push("require-trusted-types-for 'script'");
  }
  return direktifler.join("; ");
}

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const deger = politika(nonce, process.env.NODE_ENV === "development");

  // Next.js nonce'u istekteki başlıktan okuyup kendi betiklerine ekler.
  const istekBasliklari = new Headers(request.headers);
  istekBasliklari.set("x-nonce", nonce);
  istekBasliklari.set("Content-Security-Policy", deger);

  const yanit = NextResponse.next({ request: { headers: istekBasliklari } });
  yanit.headers.set("Content-Security-Policy", deger);
  return yanit;
}

export const config = {
  matcher: [
    {
      // API yanıtları JSON'dur; onların politikası next.config.ts'te.
      // Statik dosyalar politika gerektirmez.
      source: "/((?!api|_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
