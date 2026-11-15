import "server-only";

import { aktifSablon, icerikMaddeleri } from "@/config/anamnez.config";
import { SaglayiciHatasi } from "@/lib/hata";
import { aktifSaglayici, azureAyarlari } from "@/lib/saglayici";
import { sahteTranskript } from "@/lib/sahte";
import { etkinSinyal } from "@/lib/zamanAsimi";

/* ---------------------------------------------------------------------------
 * TRANSKRİPSİYON — sağlayıcı değiştirme noktası
 *
 * Uygulamanın geri kalanı yalnızca transcribe(audio) fonksiyonunu bilir.
 * Sağlayıcıyı değiştirmek bu dosyanın içinde kalır.
 *
 * Ses bu fonksiyonda diske yazılmaz, loglanmaz; bellekte gelir, bellekte
 * gider.
 * ------------------------------------------------------------------------- */

export async function transcribe(audio: File): Promise<string> {
  if (aktifSaglayici() === "mock") return sahteTranskript(audio);
  return azureTranskript(audio);
}

/**
 * Transkripsiyon modeline verilen sözcük ipucu. Model, burada geçen
 * terimleri duyduğunda doğru yazmaya yatkın olur.
 *
 * İpucu koda gömülü değildir: aktif şablonun bölüm ve madde başlıklarından
 * türetilir (D9). Şablon değişince ipucu da değişir.
 */
function sozcukIpucu(): string {
  const sablon = aktifSablon();
  const terimler = [
    ...sablon.notBolumleri.map((b) => b.baslik),
    ...icerikMaddeleri(sablon).map((m) => m.baslik),
  ];
  const tekil = [...new Set(terimler)];
  // Transkripsiyon modelleri ipucunun yalnızca son kısmını dikkate alır;
  // uzun ipucu işe yaramaz.
  return `${sablon.ad}. ${tekil.join(", ")}.`.slice(0, 800);
}

/* ---------------------------------------------------------------------------
 * AZURE OPENAI
 * Bu yol yazıldı ama gerçek Azure'a karşı ÇALIŞTIRILMADI (erişim bekleniyor).
 * ------------------------------------------------------------------------- */
async function azureTranskript(audio: File): Promise<string> {
  const ayar = azureAyarlari();
  const adres =
    `${ayar.endpoint}/openai/deployments/` +
    `${encodeURIComponent(ayar.transcribeDeployment)}/audio/transcriptions` +
    `?api-version=${encodeURIComponent(ayar.apiVersion)}`;

  const govde = new FormData();
  // Dosya adındaki uzantı önemli: sağlayıcı ses biçimini uzantıdan anlar.
  govde.append("file", audio, audio.name);
  govde.append("language", "tr");
  govde.append("response_format", "json");
  govde.append("prompt", sozcukIpucu());

  let yanit: Response;
  try {
    yanit = await fetch(adres, {
      method: "POST",
      headers: { "api-key": ayar.apiKey },
      body: govde,
      cache: "no-store",
      // Süre sınırı ve istemci iptali rotadan gelir (zamanAsimi.ts).
      signal: etkinSinyal(),
    });
  } catch {
    // Ağ hatası ya da zaman aşımı. Hata nesnesi bilerek kullanılmıyor.
    throw new SaglayiciHatasi("transkripsiyon");
  }

  if (!yanit.ok) {
    // Hata gövdesi OKUNMAZ: gönderdiğimiz içeriği geri taşıyabilir.
    await yanit.body?.cancel().catch(() => undefined);
    throw new SaglayiciHatasi("transkripsiyon", yanit.status);
  }

  let veri: unknown;
  try {
    veri = await yanit.json();
  } catch {
    throw new SaglayiciHatasi("transkripsiyon");
  }

  const metin =
    typeof veri === "object" && veri !== null
      ? (veri as { text?: unknown }).text
      : undefined;
  if (typeof metin !== "string") throw new SaglayiciHatasi("transkripsiyon");

  return metin.trim();
}
