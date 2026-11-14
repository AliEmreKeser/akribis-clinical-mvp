import {
  KOSULLAR,
  degerlendirilecekMaddeler,
  icerikMaddeleri,
  maddeAgirligi,
  type AnamnezSablonu,
  type KontrolMaddesi,
  type KosulTanimi,
} from "@/config/anamnez.config";
import type { Degerlendirilmeyen, Eksik, HamSonuc } from "@/lib/types";

/* ---------------------------------------------------------------------------
 * DEĞERLENDİRME KURALLARI — saf kod, model yok
 *
 * Modelin çıktısı burada denetlenir ve kurallar burada uygulanır. Model
 * yalnızca metin ve olgu üretir; neyin gösterileceğine, neyin
 * değerlendirileceğine bu dosya karar verir.
 * ------------------------------------------------------------------------- */

/** Görüşmede geçmeyen bölümün notta görünen yer tutucusu. */
export const BOS_BOLUM = "[Görüşmede geçmedi]";

/** Şablonun maddelerinde fiilen kullanılan koşullar. */
export function sablonKosullari(sablon: AnamnezSablonu): KosulTanimi[] {
  const kullanilan = new Set(
    icerikMaddeleri(sablon)
      .map((m) => m.kosul)
      .filter((k): k is string => k !== undefined),
  );
  return KOSULLAR.filter((k) => kullanilan.has(k.id));
}

/**
 * Bölümleri düz metin nota çevirir. Başlıklar şablondan gelir.
 * Görüşmede geçmeyen bölüm boş bırakılmaz, açıkça işaretlenir: hekim neyin
 * konuşulmadığını bir bakışta görsün ve boşluğu "yok" diye okumasın.
 */
export function notuMetneCevir(
  sablon: AnamnezSablonu,
  bolumler: Record<string, string>,
): string {
  return sablon.notBolumleri
    .map((b) => {
      const icerik = (bolumler[b.id] ?? "").trim();
      return `${b.baslik.toLocaleUpperCase("tr-TR")}\n${icerik || BOS_BOLUM}`;
    })
    .join("\n\n");
}

/**
 * Dışarıdan gelen olgu nesnesini temizler: yalnızca tanımlı koşullar ve
 * yalnızca gerçek true/false kalır. Geri kalan her şey "bildirilmemiş"tir.
 */
export function olgulariTemizle(
  sablon: AnamnezSablonu,
  ham: unknown,
): Record<string, boolean> {
  const temiz: Record<string, boolean> = {};
  if (typeof ham !== "object" || ham === null) return temiz;
  for (const kosul of sablonKosullari(sablon)) {
    const deger = (ham as Record<string, unknown>)[kosul.id];
    if (typeof deger === "boolean") temiz[kosul.id] = deger;
  }
  return temiz;
}

/**
 * İçerik maddelerini ikiye ayırır: bu görüşmede değerlendirilecekler ve
 * koşulu sağlanmadığı için değerlendirilmeyecekler.
 *
 * Değerlendirilmeyenler ATILMAZ; gerekçeleriyle birlikte döner ve arayüzde
 * ayrı bir grupta gösterilir. Model bir olguyu yanlış bildirirse elenen
 * madde böylece sessizce kaybolmaz, hekimin gözünün önünde kalır.
 */
export function maddeleriAyir(
  sablon: AnamnezSablonu,
  olgular: Record<string, boolean>,
): {
  degerlendirilecek: KontrolMaddesi[];
  degerlendirilmeyenler: Degerlendirilmeyen[];
} {
  const degerlendirilecek = degerlendirilecekMaddeler(sablon, olgular);
  const secilen = new Set(degerlendirilecek.map((m) => m.id));

  const degerlendirilmeyenler = icerikMaddeleri(sablon)
    .filter((m) => !secilen.has(m.id))
    .map((m) => ({
      maddeId: m.id,
      baslik: m.baslik,
      oncelik: m.oncelik,
      kosulId: m.kosul ?? "",
      kosulAciklama:
        KOSULLAR.find((k) => k.id === m.kosul)?.aciklama ?? "Koşul tanımı yok.",
    }));

  return { degerlendirilecek, degerlendirilmeyenler };
}

const SISTEM_GEREKCESI =
  "Otomatik kontrol bu madde için geçerli bir sonuç üretmedi. Madde güvenli tarafta kalmak için eksik sayıldı; lütfen kendiniz kontrol edin.";

/** Aynı madde için birden çok sonuç gelirse en katısı geçerlidir. */
const KATILIK: Record<string, number> = { kapsandi: 0, belirsiz: 1, eksik: 2 };

/**
 * Modelin madde sonuçlarını kontrol listesiyle birleştirir. D3'ün koddaki
 * karşılığı burasıdır:
 *
 *   - Listedeki HER madde için bir karar çıkar. Model bir maddeyi atladıysa
 *     ya da tanınmayan bir durum ("ilgisiz", "uygulanamaz" vb.) döndürdüyse
 *     madde kaybolmaz, EKSİK sayılır ve bunun modelden gelmediği belirtilir.
 *   - Modelin listede olmayan bir madde uydurması yok sayılır.
 *   - Yalnızca açıkça "kapsandi" denmiş maddeler listeden düşer.
 *
 * Dönen liste ağırlığa göre sıralıdır: önce kritikler; aynı ağırlıkta önce
 * eksikler, sonra belirsizler; eşitlikte kontrol listesindeki sıra.
 */
export function sonuclariBirlestir(
  maddeler: KontrolMaddesi[],
  hamSonuclar: HamSonuc[],
): Eksik[] {
  const eksikler: Eksik[] = [];

  for (const madde of maddeler) {
    const gecerli = hamSonuclar.filter(
      (s) => s.id === madde.id && s.durum in KATILIK,
    );

    if (gecerli.length === 0) {
      eksikler.push({
        maddeId: madde.id,
        baslik: madde.baslik,
        oncelik: madde.oncelik,
        agirlik: maddeAgirligi(madde),
        durum: "eksik",
        gerekce: SISTEM_GEREKCESI,
        sistemNotu: true,
      });
      continue;
    }

    const enKati = gecerli.reduce((a, b) =>
      KATILIK[b.durum] > KATILIK[a.durum] ? b : a,
    );
    if (enKati.durum === "kapsandi") continue;

    eksikler.push({
      maddeId: madde.id,
      baslik: madde.baslik,
      oncelik: madde.oncelik,
      agirlik: maddeAgirligi(madde),
      durum: enKati.durum === "eksik" ? "eksik" : "belirsiz",
      gerekce: enKati.gerekce.trim().slice(0, 300) || "Gerekçe belirtilmedi.",
      sistemNotu: false,
    });
  }

  const sira = new Map(maddeler.map((m, i) => [m.id, i]));
  return eksikler.sort(
    (a, b) =>
      b.agirlik - a.agirlik ||
      KATILIK[b.durum] - KATILIK[a.durum] ||
      (sira.get(a.maddeId) ?? 0) - (sira.get(b.maddeId) ?? 0),
  );
}
