"use client";

import { useCallback, useState } from "react";

import GapPanel from "@/components/GapPanel";
import NoteEditor from "@/components/NoteEditor";
import Recorder, { type BitmisKayit } from "@/components/Recorder";
import SahteSerit, {
  SahteEtiket,
  type SahteVakaOzeti,
} from "@/components/SahteSerit";
import { SAHTE_DOSYA_ONEKI } from "@/lib/sabitler";
import type {
  AnalizYaniti,
  HataYaniti,
  Saglayici,
  TranskripsiyonYaniti,
} from "@/lib/types";

/* ---------------------------------------------------------------------------
 * ÇALIŞMA ALANI
 *
 * Kayıttan nota ve eksiklik kontrolüne akışı yürütür. Ses, transkript ve not yalnızca bu bileşenin
 * belleğinde durur; tarayıcı deposuna (localStorage vb.) hiçbir şey yazılmaz,
 * konsola hiçbir şey basılmaz.
 *
 * Ses, transkripsiyon başarıyla bittiği anda bellekten atılır. Not üretimi
 * başarısız olursa transkript elde kalır ve yeniden kayıt gerekmeden tekrar
 * denenebilir.
 * ------------------------------------------------------------------------- */

type Islem = "yok" | "transkripsiyon" | "analiz" | "kontrol";

interface CalismaProps {
  saglayici: Saglayici;
  sahteVakalar: SahteVakaOzeti[];
}

function uzanti(bicim: string): string {
  if (bicim.includes("mp4")) return "mp4";
  if (bicim.includes("ogg")) return "ogg";
  return "webm";
}

/**
 * API çağrısı. Başarısızlıkta yalnızca sunucunun gönderdiği güvenli cümleyi
 * ya da buradaki sabit metni taşıyan bir hata fırlatır.
 */
async function istek<T>(adres: string, secenekler: RequestInit): Promise<T> {
  let yanit: Response;
  try {
    yanit = await fetch(adres, { ...secenekler, cache: "no-store" });
  } catch {
    throw new Error(
      "Sunucuya ulaşılamadı. Uygulamanın çalıştığından emin olup tekrar deneyin.",
    );
  }

  let veri: unknown = null;
  try {
    veri = await yanit.json();
  } catch {
    veri = null;
  }

  if (!yanit.ok) {
    const mesaj = (veri as HataYaniti | null)?.hata;
    throw new Error(
      typeof mesaj === "string" ? mesaj : "İşlem başarısız oldu.",
    );
  }
  return veri as T;
}

function jsonIstegi(govde: unknown): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(govde),
  };
}

const ISLEM_METNI: Record<Exclude<Islem, "yok">, string> = {
  transkripsiyon: "1 / 2 — Kayıt yazıya dökülüyor…",
  analiz: "2 / 2 — Not taslağı ve eksiklik kontrolü hazırlanıyor…",
  kontrol: "Düzenlenen not yeniden kontrol ediliyor…",
};

export default function Calisma({ saglayici, sahteVakalar }: CalismaProps) {
  const sahteMod = saglayici === "mock";

  const [kayit, setKayit] = useState<BitmisKayit | null>(null);
  const [kayitAnahtari, setKayitAnahtari] = useState(0);
  const [islem, setIslem] = useState<Islem>("yok");
  const [hata, setHata] = useState<string | null>(null);
  const [transkript, setTranskript] = useState<string | null>(null);
  const [analiz, setAnaliz] = useState<AnalizYaniti | null>(null);
  const [notMetni, setNotMetni] = useState("");
  /** Eksiklik kontrolünün en son hangi not metni üzerinde çalıştığı. */
  const [kontrolEdilenNot, setKontrolEdilenNot] = useState("");
  const [sahteVakaId, setSahteVakaId] = useState(sahteVakalar[0]?.id ?? "");

  const mesgul = islem !== "yok";

  const kayitDegisti = useCallback((yeni: BitmisKayit | null) => {
    setKayit(yeni);
    setHata(null);
  }, []);

  /** Transkriptten not üretir. Ses gerekmez. */
  const analizEt = useCallback(async (metin: string) => {
    setIslem("analiz");
    const sonuc = await istek<AnalizYaniti>(
      "/api/analyze",
      jsonIstegi({ islem: "uret", transkript: metin }),
    );
    setAnaliz(sonuc);
    setNotMetni(sonuc.not ?? "");
    setKontrolEdilenNot(sonuc.not ?? "");
  }, []);

  const notuOlustur = useCallback(async () => {
    setHata(null);
    try {
      let metin = transkript;

      if (metin === null) {
        if (!kayit) return;
        setIslem("transkripsiyon");

        const dosyaAdi = sahteMod
          ? `${SAHTE_DOSYA_ONEKI}${sahteVakaId}.${uzanti(kayit.bicim)}`
          : `muayene.${uzanti(kayit.bicim)}`;
        const form = new FormData();
        form.append("ses", kayit.blob, dosyaAdi);

        const sonuc = await istek<TranskripsiyonYaniti>("/api/transcribe", {
          method: "POST",
          body: form,
        });
        metin = sonuc.transkript;
        setTranskript(metin);

        // Ses artık gerekmiyor: kayıt bileşeni yeniden kurulur, bellekteki
        // ses ve oynatıcı adresi serbest kalır.
        setKayit(null);
        setKayitAnahtari((a) => a + 1);
      }

      await analizEt(metin);
    } catch (e) {
      setHata(e instanceof Error ? e.message : "İşlem başarısız oldu.");
    } finally {
      setIslem("yok");
    }
  }, [analizEt, kayit, sahteMod, sahteVakaId, transkript]);

  /**
   * Hekimin düzenlediği not için eksiklik kontrolünü yeniden çalıştırır.
   * Elle tetiklenir (D5). Not metnine dokunmaz; yalnızca sağ panel yenilenir.
   */
  const tekrarKontrol = useCallback(async () => {
    if (!analiz || transkript === null) return;
    setHata(null);
    setIslem("kontrol");
    const gonderilenNot = notMetni;
    try {
      const sonuc = await istek<AnalizYaniti>(
        "/api/analyze",
        jsonIstegi({
          islem: "kontrol",
          transkript,
          not: gonderilenNot,
          olgular: analiz.olgular,
        }),
      );
      setAnaliz(sonuc);
      setKontrolEdilenNot(gonderilenNot);
    } catch (e) {
      setHata(e instanceof Error ? e.message : "İşlem başarısız oldu.");
    } finally {
      setIslem("yok");
    }
  }, [analiz, notMetni, transkript]);

  const yeniMuayene = useCallback(() => {
    if (
      analiz &&
      !window.confirm(
        "Ekrandaki not ve transkript silinecek. Kopyalamadıysanız ya da indirmediyseniz geri getirilemez. Devam edilsin mi?",
      )
    ) {
      return;
    }
    setKayit(null);
    setKayitAnahtari((a) => a + 1);
    setTranskript(null);
    setAnaliz(null);
    setNotMetni("");
    setKontrolEdilenNot("");
    setHata(null);
  }, [analiz]);

  return (
    <div className="flex flex-col gap-8">
      {sahteMod && (
        <SahteSerit
          vakalar={sahteVakalar}
          seciliId={sahteVakaId}
          onSec={setSahteVakaId}
          kilitli={mesgul || transkript !== null}
        />
      )}

      {transkript === null ? (
        <>
          <Recorder
            key={kayitAnahtari}
            onKayitDegisti={kayitDegisti}
            kilitli={mesgul}
          />
          {kayit && (
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={notuOlustur}
                disabled={mesgul}
                className="bg-teal-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-900 disabled:bg-slate-400"
              >
                Notu oluştur
              </button>
              {mesgul && <IslemGostergesi metin={ISLEM_METNI[islem]} />}
            </div>
          )}
        </>
      ) : (
        <section className="flex flex-wrap items-center gap-4 border border-slate-200 bg-white px-6 py-4">
          <p className="text-sm text-slate-700">
            Kayıt yazıya döküldü ve ses bellekten silindi.
          </p>
          {!analiz && (
            <button
              type="button"
              onClick={notuOlustur}
              disabled={mesgul}
              className="bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900 disabled:bg-slate-400"
            >
              Notu yeniden dene
            </button>
          )}
          <button
            type="button"
            onClick={yeniMuayene}
            disabled={mesgul}
            className="border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:text-slate-400"
          >
            Yeni muayene
          </button>
          {mesgul && <IslemGostergesi metin={ISLEM_METNI[islem]} />}
        </section>
      )}

      {hata && (
        <p
          role="alert"
          className="border-l-[3px] border-red-700 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {hata}
        </p>
      )}

      {analiz && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <NoteEditor
            deger={notMetni}
            onDegis={setNotMetni}
            sahte={analiz.saglayici === "mock"}
            kilitli={mesgul}
          />
          <GapPanel
            analiz={analiz}
            eskimis={notMetni !== kontrolEdilenNot}
            onTekrarKontrol={tekrarKontrol}
            mesgul={mesgul}
          />
        </div>
      )}

      {transkript !== null && (
        <details className="border border-slate-200 bg-white px-6 py-4">
          <summary className="cursor-pointer text-sm font-semibold text-slate-900">
            <span className="inline-flex items-center gap-2">
              Transkript
              {sahteMod && <SahteEtiket />}
            </span>
          </summary>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
            {transkript}
          </p>
        </details>
      )}
    </div>
  );
}

function IslemGostergesi({ metin }: { metin: string }) {
  return (
    <span role="status" className="flex items-center gap-2 text-sm text-slate-700">
      <span
        aria-hidden
        className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-teal-700"
      />
      {metin}
    </span>
  );
}
