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
