import type { HataYaniti } from "@/lib/types";

/* API yanıtları için ortak yardımcılar. Her yanıt "no-store" taşır:
 * transkript ve not hiçbir ara katmanda ya da tarayıcı önbelleğinde
 * saklanmamalı. */

const BASLIKLAR = { "Cache-Control": "no-store" };

export function jsonYanit<T>(veri: T, durum = 200): Response {
  return Response.json(veri, { status: durum, headers: BASLIKLAR });
}

export function hataYaniti(durum: number, mesaj: string): Response {
  const govde: HataYaniti = { hata: mesaj };
  return Response.json(govde, { status: durum, headers: BASLIKLAR });
}

/**
 * İsteğin bu uygulamanın kendi sayfasından geldiğini denetler.
 *
 * Uygulama yalnızca bu makinede dinler ama hekimin tarayıcısında açık
 * başka bir site, tarayıcıya "localhost'a şu isteği gönder" diyebilir.
 * Tarayıcılar her isteğe nereden geldiğini yazar (Sec-Fetch-Site); başka
 * siteden gelen istek burada reddedilir. Başlık hiç yoksa (komut satırı
 * araçları, doğrulama betiği) istek kabul edilir: o araçlar zaten bu
 * makinede çalışıyordur.
 */
export function kaynakReddi(request: Request): Response | null {
  const kaynak = request.headers.get("sec-fetch-site");
  if (kaynak === null || kaynak === "same-origin" || kaynak === "none") {
    return null;
  }
  return hataYaniti(403, "Bu istek uygulamanın kendi sayfasından gelmiyor.");
}

/**
 * Gövdeyi belleğe almadan önce bildirilen boyuta bakar. Sınırı aşan istek
 * hiç okunmadan reddedilir.
 */
export function boyutReddi(request: Request, azamiBayt: number): Response | null {
  const bildirilen = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(bildirilen) && bildirilen > azamiBayt) {
    return hataYaniti(413, "İstek izin verilen boyutu aşıyor.");
  }
  return null;
}
