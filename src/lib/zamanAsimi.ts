import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";

import {
  IptalHatasi,
  YapilandirmaHatasi,
  ZamanAsimiHatasi,
  type Asama,
} from "@/lib/hata";

/* ---------------------------------------------------------------------------
 * ZAMAN AŞIMI
 *
 * Her aşama kendisine ayrılan süreyle sınırlıdır. Süre dolarsa ya da istemci
 * isteği iptal ederse:
 *   - rota beklemeyi HEMEN bırakır ve kullanıcıya aşamayı söyleyen kısa bir
 *     mesaj döner,
 *   - içerideki sağlayıcı isteği (Azure ya da sahte) de iptal edilir; arka
 *     planda çalışmaya devam etmez.
 *
 * Süreler .env.local'den tek satırla değişir (saniye cinsinden):
 *     ZAMAN_ASIMI_TRANSKRIPSIYON_SN=180
 *     ZAMAN_ASIMI_ANALIZ_SN=90
 * Analiz süresi not üretimine ve eksiklik kontrolüne AYRI AYRI uygulanır.
 *
 * İptal sinyali sağlayıcı katmanına bir "istek bağlamı" üzerinden ulaşır;
 * böylece transcribe(audio) ve generateNote(...) imzaları değişmez.
 * ------------------------------------------------------------------------- */

export type SureTuru = "transkripsiyon" | "analiz";

const DEGISKENLER: Record<SureTuru, string> = {
  transkripsiyon: "ZAMAN_ASIMI_TRANSKRIPSIYON_SN",
  analiz: "ZAMAN_ASIMI_ANALIZ_SN",
};

/**
 * Varsayılanlar. Transkripsiyon: 10 dakikalık kayıt için geniş pay.
 * Analiz: tek bir LLM çağrısı için geniş pay.
 */
const VARSAYILAN_SN: Record<SureTuru, number> = {
  transkripsiyon: 180,
  analiz: 90,
};

/** Ayarlı süre (saniye). Geçersiz değer sessizce varsayılana düşmez, hata verir. */
export function zamanAsimiSn(tur: SureTuru): number {
  const ad = DEGISKENLER[tur];
  const ham = process.env[ad]?.trim();
  if (!ham) return VARSAYILAN_SN[tur];
  const sayi = Number(ham);
  if (!Number.isFinite(sayi) || sayi <= 0 || sayi > 3600) {
    throw new YapilandirmaHatasi(
      `${ad} geçersiz. 0'dan büyük, 3600'den küçük bir saniye değeri yazın.`,
    );
  }
  return sayi;
}

const baglam = new AsyncLocalStorage<AbortSignal>();

/**
 * Şu an çalışan aşamanın iptal sinyali. Sağlayıcı çağrıları bunu fetch'e
 * verir. Aşama dışında çağrılırsa undefined döner.
 */
export function etkinSinyal(): AbortSignal | undefined {
  return baglam.getStore();
}

/**
 * Bir aşamayı süre sınırıyla çalıştırır.
 *
 * @param istekSinyali  gelen HTTP isteğinin sinyali: istemci bağlantıyı
 *                      keserse aşama da iptal edilir.
 */
export function sinirli<T>(
  asama: Asama,
  sureSn: number,
  istekSinyali: AbortSignal,
  is: () => Promise<T>,
): Promise<T> {
  const zaman = AbortSignal.timeout(Math.round(sureSn * 1000));
  const sinyal = AbortSignal.any([zaman, istekSinyali]);

  const hata = () =>
    zaman.aborted ? new ZamanAsimiHatasi(asama, sureSn) : new IptalHatasi(asama);

  if (sinyal.aborted) return Promise.reject(hata());

  return new Promise<T>((coz, reddet) => {
    const kes = () => reddet(hata());
    sinyal.addEventListener("abort", kes, { once: true });
    baglam
      .run(sinyal, is)
      // İptal anında içerideki iş de reddedilir; o ikinci ret burada yutulur,
      // çünkü söz zaten kes() ile sonuçlandı.
      .then(coz, reddet)
      .finally(() => sinyal.removeEventListener("abort", kes));
  });
}
