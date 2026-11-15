import "server-only";

import type {
  AnamnezSablonu,
  KontrolMaddesi,
} from "@/config/anamnez.config";
import { sablonKosullari } from "@/lib/degerlendirme";
import { SaglayiciHatasi, type Asama } from "@/lib/hata";
import { kontrolPromptu, notPromptu, type Prompt } from "@/lib/prompts";
import { aktifSaglayici, azureAyarlari } from "@/lib/saglayici";
import { sahteKontrol, sahteNot } from "@/lib/sahte";
import type { HamSonuc, NotCiktisi } from "@/lib/types";
import { etkinSinyal } from "@/lib/zamanAsimi";

/* ---------------------------------------------------------------------------
 * LLM ÇAĞRILARI — sağlayıcı değiştirme noktası
 *
 * Uygulamanın geri kalanı yalnızca buradaki fonksiyonları bilir. Sağlayıcı
 * ne döndürürse döndürsün, çıktı burada biçim denetiminden geçer; denetimi
 * geçmeyen alan sessizce "doğru" sayılmaz.
 * ------------------------------------------------------------------------- */

function nesneMi(deger: unknown): deger is Record<string, unknown> {
  return typeof deger === "object" && deger !== null && !Array.isArray(deger);
}

/* ---------------------------------------------------------------------------
 * 1. ÇAĞRI — transkript -> yapılandırılmış not + olgular
 * ------------------------------------------------------------------------- */
export async function generateNote(
  transkript: string,
  sablon: AnamnezSablonu,
): Promise<NotCiktisi> {
  const kosullar = sablonKosullari(sablon);

  const ham =
    aktifSaglayici() === "mock"
      ? await sahteNot(transkript, sablon)
      : await azureJson(notPromptu(sablon, kosullar, transkript), "not");

  if (!nesneMi(ham) || !nesneMi(ham.bolumler)) {
    throw new SaglayiciHatasi("not");
  }

  // Yalnızca şablonda tanımlı bölümler alınır; metin olmayan değer boş sayılır.
  const bolumler: Record<string, string> = {};
  for (const bolum of sablon.notBolumleri) {
    const deger = ham.bolumler[bolum.id];
    bolumler[bolum.id] = typeof deger === "string" ? deger.trim() : "";
  }

  // Yalnızca tanımlı koşullar ve yalnızca gerçek true/false kabul edilir.
  // "evet", 1, null gibi değerler ALINMAZ: olgu bildirilmemiş sayılır ve o
  // koşula bağlı maddeler değerlendirilir (D14).
  const olgular: Record<string, boolean> = {};
  const hamOlgular = nesneMi(ham.olgular) ? ham.olgular : {};
  for (const kosul of kosullar) {
    const deger = hamOlgular[kosul.id];
    if (typeof deger === "boolean") olgular[kosul.id] = deger;
  }

  return { bolumler, olgular };
}

/* ---------------------------------------------------------------------------
 * 2. ÇAĞRI — eksiklik kontrolü
 *
 * "maddeler" değerlendirilecek maddelerin TAMAMIDIR; seçimi kod yaptı.
 * Dönen ham sonuçlar burada yalnızca biçim olarak temizlenir. Atlanan ya da
 * geçersiz sonuçların ne olacağına sonuclariBirlestir() karar verir (D3).
 * ------------------------------------------------------------------------- */
export async function checkCompleteness(girdi: {
  transkript: string;
  not: string;
  maddeler: KontrolMaddesi[];
  sablon: AnamnezSablonu;
}): Promise<HamSonuc[]> {
  if (girdi.maddeler.length === 0) return [];

  const ham =
    aktifSaglayici() === "mock"
      ? await sahteKontrol(girdi.transkript, girdi.maddeler)
      : await azureJson(
          kontrolPromptu(
            girdi.sablon,
            girdi.maddeler,
            girdi.transkript,
            girdi.not,
          ),
          "kontrol",
        );

  // Yanıtın tamamı okunamıyorsa bu bir hatadır; 26 maddeyi sessizce "eksik"
  // ya da "tamam" saymak yerine kontrolün çalışmadığı söylenir.
  if (!nesneMi(ham) || !Array.isArray(ham.sonuclar)) {
    throw new SaglayiciHatasi("kontrol");
  }

  const sonuclar: HamSonuc[] = [];
  for (const oge of ham.sonuclar as unknown[]) {
    if (!nesneMi(oge) || typeof oge.id !== "string") continue;
    sonuclar.push({
      id: oge.id,
      durum: typeof oge.durum === "string" ? oge.durum : "",
      gerekce: typeof oge.gerekce === "string" ? oge.gerekce : "",
    });
  }
  return sonuclar;
}

/* ---------------------------------------------------------------------------
 * AZURE OPENAI
 * Bu yol yazıldı ama gerçek Azure'a karşı ÇALIŞTIRILMADI (erişim bekleniyor).
 * ------------------------------------------------------------------------- */
async function azureJson(prompt: Prompt, asama: Asama): Promise<unknown> {
  const ayar = azureAyarlari();
  const adres =
    `${ayar.endpoint}/openai/deployments/` +
    `${encodeURIComponent(ayar.chatDeployment)}/chat/completions` +
    `?api-version=${encodeURIComponent(ayar.apiVersion)}`;

  let yanit: Response;
  try {
    yanit = await fetch(adres, {
      method: "POST",
      headers: { "api-key": ayar.apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [
          { role: "system", content: prompt.sistem },
          { role: "user", content: prompt.kullanici },
        ],
        response_format: { type: "json_object" },
        temperature: 0,
      }),
      cache: "no-store",
      // Süre sınırı ve istemci iptali rotadan gelir (zamanAsimi.ts).
      signal: etkinSinyal(),
    });
  } catch {
    // Ağ hatası ya da zaman aşımı. Hata nesnesi bilerek kullanılmıyor.
    throw new SaglayiciHatasi(asama);
  }

  if (!yanit.ok) {
    // Hata gövdesi OKUNMAZ: gönderdiğimiz transkripti geri taşıyabilir.
    await yanit.body?.cancel().catch(() => undefined);
    throw new SaglayiciHatasi(asama, yanit.status);
  }

  try {
    const veri: unknown = await yanit.json();
    const icerik = (
      veri as { choices?: { message?: { content?: unknown } }[] }
    ).choices?.[0]?.message?.content;
    if (typeof icerik !== "string") throw new Error();
    return JSON.parse(icerik) as unknown;
  } catch {
    throw new SaglayiciHatasi(asama);
  }
}
