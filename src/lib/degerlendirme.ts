import {
  KOSULLAR,
  icerikMaddeleri,
  type AnamnezSablonu,
  type KosulTanimi,
} from "@/config/anamnez.config";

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
