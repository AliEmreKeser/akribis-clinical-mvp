import "server-only";

import type { AnamnezSablonu } from "@/config/anamnez.config";
import {
  MODEL_HATASI_TRANSKRIPTI,
  SENTETIK_VAKALAR,
  type SentetikVaka,
} from "@/fixtures/vakalar";
import { SAHTE_DOSYA_ONEKI } from "@/lib/sabitler";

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
  return new Promise((coz) => setTimeout(coz, ms));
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
