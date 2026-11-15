import "server-only";

import type {
  AnamnezSablonu,
  KontrolMaddesi,
} from "@/config/anamnez.config";
import {
  MODEL_HATASI_TRANSKRIPTI,
  SENTETIK_VAKALAR,
  type SentetikVaka,
} from "@/fixtures/vakalar";
import { SAHTE_DOSYA_ONEKI } from "@/lib/sabitler";
import { etkinSinyal } from "@/lib/zamanAsimi";

/* ---------------------------------------------------------------------------
 * SAHTE SAĞLAYICI
 *
 * SAGLAYICI=mock iken transkripsiyon ve LLM çağrılarının yerine geçer.
 * Hiçbir ağ isteği yapmaz. Çıktıları src/fixtures/vakalar.ts içindeki
 * kurgu vakalardan gelir ve her çalıştırmada aynıdır.
 *
 * Gerçek modeli taklit etmeye çalışmaz. Amaç, kayıttan dışa aktarıma kadar
 * akışın uçtan uca çalıştığını Azure olmadan görebilmektir.
 * ------------------------------------------------------------------------- */

/** Akışın aşamaları ekranda görülebilsin diye kısa, sabit bir bekleme. */
export function sahteGecikme(ms = 600): Promise<void> {
  // Gerçek sağlayıcı gibi iptal sinyaline uyar: süre dolarsa ya da istemci
  // iptal ederse bekleme yarıda kesilir.
  const sinyal = etkinSinyal();
  return new Promise((coz, reddet) => {
    if (sinyal?.aborted) return reddet(new Error("iptal"));
    const zamanlayici = setTimeout(coz, ms);
    sinyal?.addEventListener(
      "abort",
      () => {
        clearTimeout(zamanlayici);
        reddet(new Error("iptal"));
      },
      { once: true },
    );
  });
}

function vakayiBul(dosyaAdi: string): SentetikVaka {
  const eslesme = SENTETIK_VAKALAR.find((v) =>
    dosyaAdi.startsWith(`${SAHTE_DOSYA_ONEKI}${v.id}.`),
  );
  return eslesme ?? SENTETIK_VAKALAR[0];
}

/**
 * Sesin içeriğine bakmaz. Dosya adında istenen vaka yazıyorsa onun,
 * yazmıyorsa ilk vakanın transkriptini döndürür.
 */
export async function sahteTranskript(audio: File): Promise<string> {
  await sahteGecikme();
  return vakayiBul(audio.name).transkript;
}

/**
 * Not adımının sahte karşılığı. Transkript bilinen bir örnek vakaysa onun
 * sabit çıktısını döndürür. Dönüş tipi bilerek "unknown": gerçek sağlayıcı
 * gibi, çıktısı llm.ts içinde biçim denetiminden geçer.
 */
export async function sahteNot(
  transkript: string,
  sablon: AnamnezSablonu,
): Promise<unknown> {
  await sahteGecikme();

  if (transkript === MODEL_HATASI_TRANSKRIPTI) {
    // Bozuk model: bölümlerin çoğu yok, olgular geçersiz biçimde.
    return {
      bolumler: { [sablon.notBolumleri[0].id]: "Bozuk model simülasyonu." },
      olgular: { "yakinma-var": "evet", "olmayan-kosul": true },
    };
  }

  const vaka = SENTETIK_VAKALAR.find((v) => v.transkript === transkript);
  if (vaka) return vaka.sahteNot;

  return {
    bolumler: {
      [sablon.notBolumleri[0].id]:
        "Sahte sağlayıcı: bu transkript için hazır örnek çıktı yok.",
    },
    olgular: {},
  };
}

/**
 * Kontrol adımının sahte karşılığı. Örnek vakada "kapsanmadı" diye yazılı
 * maddeleri öyle, geri kalanını "kapsandi" döndürür. Notun içeriğine bakmaz:
 * notu düzenleyip yeniden kontrol etmek sahte modda sonucu değiştirmez.
 */
export async function sahteKontrol(
  transkript: string,
  maddeler: KontrolMaddesi[],
): Promise<unknown> {
  await sahteGecikme();

  if (transkript === MODEL_HATASI_TRANSKRIPTI) {
    // Bozuk model: ilk maddeyi kapsanmış sayar, ikincisine geçersiz bir
    // durum verir, geri kalan maddeleri hiç döndürmez, üstüne listede
    // olmayan bir madde uydurur.
    return {
      sonuclar: [
        { id: maddeler[0]?.id, durum: "kapsandi", gerekce: "" },
        { id: maddeler[1]?.id, durum: "ilgisiz", gerekce: "Bu vakada gerekmez." },
        { id: "uydurma-madde", durum: "eksik", gerekce: "Listede olmayan madde." },
      ],
    };
  }

  const vaka = SENTETIK_VAKALAR.find((v) => v.transkript === transkript);
  if (!vaka) {
    return {
      sonuclar: maddeler.map((m) => ({
        id: m.id,
        durum: "belirsiz",
        gerekce: "Sahte sağlayıcı: bu transkript için hazır örnek çıktı yok.",
      })),
    };
  }

  return {
    sonuclar: maddeler.map((m) => {
      const isaret = vaka.sahteKontrol.find((k) => k.id === m.id);
      return isaret ?? { id: m.id, durum: "kapsandi", gerekce: "" };
    }),
  };
}
