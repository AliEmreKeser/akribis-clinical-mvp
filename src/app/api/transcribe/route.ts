import { durumKodu, kullaniciMesaji } from "@/lib/hata";
import { aktifSaglayici } from "@/lib/saglayici";
import { transcribe } from "@/lib/stt";
import type { TranskripsiyonYaniti } from "@/lib/types";
import { sinirli, zamanAsimiSn } from "@/lib/zamanAsimi";
import { boyutReddi, hataYaniti, jsonYanit, kaynakReddi } from "@/lib/yanit";

/* ---------------------------------------------------------------------------
 * POST /api/transcribe — ses -> transkript
 *
 * Ses bellekte alınır, sağlayıcıya iletilir ve istek bitince bellekten
 * düşer. Diske yazılmaz. Bu dosyada ve çağırdığı hiçbir yerde log yoktur.
 * ------------------------------------------------------------------------- */

/** Transkripsiyon API'sinin dosya sınırı. */
const AZAMI_BOYUT = 25 * 1024 * 1024;

export async function POST(request: Request): Promise<Response> {
  // Form sarmalayıcısı için küçük bir pay bırakılır.
  const ret = kaynakReddi(request) ?? boyutReddi(request, AZAMI_BOYUT + 64 * 1024);
  if (ret) return ret;

  try {
    const saglayici = aktifSaglayici();

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return hataYaniti(400, "İstek biçimi geçersiz.");
    }
    const ses = form.get("ses");

    if (!(ses instanceof File) || ses.size === 0) {
      return hataYaniti(400, "Ses kaydı alınamadı. Kaydı yeniden yapın.");
    }
    if (ses.size > AZAMI_BOYUT) {
      return hataYaniti(413, "Kayıt 25 MB sınırını aşıyor.");
    }
    if (!ses.type.startsWith("audio/")) {
      return hataYaniti(415, "Gönderilen dosya bir ses kaydı değil.");
    }

    const transkript = await sinirli(
      "transkripsiyon",
      zamanAsimiSn("transkripsiyon"),
      request.signal,
      () => transcribe(ses),
    );
    if (transkript.length === 0) {
      return hataYaniti(
        422,
        "Kayıtta konuşma algılanamadı. Mikrofonu kontrol edip yeniden kaydedin.",
      );
    }

    const yanit: TranskripsiyonYaniti = { saglayici, transkript };
    return jsonYanit(yanit);
  } catch (hata) {
    // Hatanın kendi mesajı kullanılmaz; yalnızca güvenli, sabit bir cümle döner.
    return hataYaniti(durumKodu(hata), kullaniciMesaji(hata, "transkripsiyon"));
  }
}
