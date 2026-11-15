import {
  aktifSablon,
  icerikMaddeleri,
  type AnamnezSablonu,
} from "@/config/anamnez.config";
import {
  maddeleriAyir,
  notuMetneCevir,
  olgulariTemizle,
  sonuclariBirlestir,
} from "@/lib/degerlendirme";
import { durumKodu, kullaniciMesaji } from "@/lib/hata";
import { checkCompleteness, generateNote } from "@/lib/llm";
import { aktifSaglayici } from "@/lib/saglayici";
import type { AnalizYaniti, Eksik, Saglayici } from "@/lib/types";
import { sinirli, zamanAsimiSn } from "@/lib/zamanAsimi";
import { boyutReddi, hataYaniti, jsonYanit, kaynakReddi } from "@/lib/yanit";

/* ---------------------------------------------------------------------------
 * POST /api/analyze
 *
 *   { islem: "uret", transkript }
 *       transkript -> not taslağı -> eksiklik kontrolü
 *   { islem: "kontrol", transkript, not, olgular }
 *       hekimin düzenlediği not için yalnızca eksiklik kontrolü
 *
 * Transkript ve not istek gövdesinde gelir, bellekte işlenir, yanıtla
 * birlikte bellekten düşer. Diske yazılmaz. Bu dosyada ve çağırdığı hiçbir
 * yerde log yoktur.
 *
 * Akış her iki işlemde aynıdır ve sırası önemlidir:
 *   1. Olgular temizlenir (yalnızca gerçek true/false).
 *   2. Hangi maddelerin değerlendirileceğine KOD karar verir (D14).
 *   3. Model yalnızca o maddeler için durum bildirir.
 *   4. Modelin atladığı ya da geçersiz yanıtladığı madde EKSİK sayılır (D3).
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
  // Transkript + not, karakter başına en çok 4 bayt.
  const ret = kaynakReddi(request) ?? boyutReddi(request, AZAMI_KARAKTER * 8);
  if (ret) return ret;

  let govde: Record<string, unknown>;
  try {
    const ham: unknown = await request.json();
    if (typeof ham !== "object" || ham === null) throw new Error();
    govde = ham as Record<string, unknown>;
  } catch {
    return hataYaniti(400, "İstek biçimi geçersiz.");
  }

  const islem = govde.islem === "kontrol" ? "kontrol" : "uret";
  const transkript = govde.transkript;
  if (!metinMi(transkript)) {
    return hataYaniti(400, "Transkript boş ya da çok uzun.");
  }
  if (islem === "kontrol" && !metinMi(govde.not)) {
    return hataYaniti(400, "Not boş ya da çok uzun.");
  }

  let saglayici: Saglayici;
  let sureSn: number;
  let sablon: AnamnezSablonu;
  let notMetni: string;
  let olgular: Record<string, boolean>;
  try {
    saglayici = aktifSaglayici();
    sablon = aktifSablon();
    sureSn = zamanAsimiSn("analiz");

    if (islem === "uret") {
      const s = sablon;
      const notCiktisi = await sinirli("not", sureSn, request.signal, () =>
        generateNote(transkript, s),
      );
      notMetni = notuMetneCevir(sablon, notCiktisi.bolumler);
      olgular = notCiktisi.olgular;
    } else {
      notMetni = govde.not as string;
      olgular = olgulariTemizle(sablon, govde.olgular);
    }
  } catch (hata) {
    // Hatanın kendi mesajı kullanılmaz; yalnızca güvenli, sabit bir cümle döner.
    return hataYaniti(durumKodu(hata), kullaniciMesaji(hata, "not"));
  }

  const { degerlendirilecek, degerlendirilmeyenler } = maddeleriAyir(
    sablon,
    olgular,
  );

  // Kontrol başarısız olursa üretilen not yine de döner; hekim on dakikalık
  // görüşmenin notunu kontrol hatası yüzünden kaybetmez. Boş "eksikler"
  // listesi bu durumda "eksik yok" anlamına gelmez; kontrolHatasi bunu söyler.
  let eksikler: Eksik[] = [];
  let kontrolHatasi: string | null = null;
  try {
    const girdi = {
      transkript,
      not: notMetni,
      maddeler: degerlendirilecek,
      sablon,
    };
    const hamSonuclar = await sinirli("kontrol", sureSn, request.signal, () =>
      checkCompleteness(girdi),
    );
    eksikler = sonuclariBirlestir(degerlendirilecek, hamSonuclar);
  } catch (hata) {
    kontrolHatasi = kullaniciMesaji(hata, "kontrol");
  }

  const yanit: AnalizYaniti = {
    saglayici,
    not: islem === "uret" ? notMetni : null,
    olgular,
    eksikler,
    degerlendirilmeyenler,
    degerlendirilenSayisi: degerlendirilecek.length,
    toplamMaddeSayisi: icerikMaddeleri(sablon).length,
    kontrolHatasi,
  };
  return jsonYanit(yanit);
}
