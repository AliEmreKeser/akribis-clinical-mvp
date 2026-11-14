import { aktifSablon, icerikMaddeleri } from "@/config/anamnez.config";
import { notuMetneCevir } from "@/lib/degerlendirme";
import { kullaniciMesaji } from "@/lib/hata";
import { generateNote } from "@/lib/llm";
import { aktifSaglayici } from "@/lib/saglayici";
import type { AnalizYaniti } from "@/lib/types";
import { hataYaniti, jsonYanit } from "@/lib/yanit";

/* ---------------------------------------------------------------------------
 * POST /api/analyze — transkript -> not taslağı
 *
 * Transkript istek gövdesinde gelir, bellekte işlenir, yanıtla birlikte
 * bellekten düşer. Diske yazılmaz. Bu dosyada ve çağırdığı hiçbir yerde log
 * yoktur.
 * ------------------------------------------------------------------------- */

/** 10 dakikalık görüşme ~10 bin karakter eder; sınır bunun çok üstünde. */
const AZAMI_KARAKTER = 200_000;

function metinMi(deger: unknown): deger is string {
  return (
    typeof deger === "string" &&
    deger.trim().length > 0 &&
    deger.length <= AZAMI_KARAKTER
  );
}

export async function POST(request: Request): Promise<Response> {
  let govde: unknown;
  try {
    govde = await request.json();
  } catch {
    return hataYaniti(400, "İstek biçimi geçersiz.");
  }

  const transkript = (govde as { transkript?: unknown } | null)?.transkript;
  if (!metinMi(transkript)) {
    return hataYaniti(400, "Transkript boş ya da çok uzun.");
  }

  try {
    const saglayici = aktifSaglayici();
    const sablon = aktifSablon();

    const notCiktisi = await generateNote(transkript, sablon);

    const yanit: AnalizYaniti = {
      saglayici,
      not: notuMetneCevir(sablon, notCiktisi.bolumler),
      olgular: notCiktisi.olgular,
      eksikler: [],
      degerlendirilmeyenler: [],
      degerlendirilenSayisi: 0,
      toplamMaddeSayisi: icerikMaddeleri(sablon).length,
    };
    return jsonYanit(yanit);
  } catch (hata) {
    // Hatanın kendi mesajı kullanılmaz; yalnızca güvenli, sabit bir cümle döner.
    return hataYaniti(500, kullaniciMesaji(hata, "not"));
  }
}
