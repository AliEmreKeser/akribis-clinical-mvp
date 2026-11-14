"use client";

import { useCallback, useState } from "react";

import Recorder, { type BitmisKayit } from "@/components/Recorder";
import SahteSerit, { type SahteVakaOzeti } from "@/components/SahteSerit";
import { SAHTE_DOSYA_ONEKI } from "@/lib/sabitler";
import type {
  HataYaniti,
  Saglayici,
  TranskripsiyonYaniti,
} from "@/lib/types";

/* ---------------------------------------------------------------------------
 * ÇALIŞMA ALANI
 *
 * Kayıttan transkripte akışı yürütür. Ses, transkript ve not yalnızca bu
 * bileşenin belleğinde durur; tarayıcı deposuna (localStorage vb.) hiçbir
 * şey yazılmaz, konsola hiçbir şey basılmaz.
 * ------------------------------------------------------------------------- */

type Islem = "yok" | "transkripsiyon";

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

export default function Calisma({ saglayici, sahteVakalar }: CalismaProps) {
  const sahteMod = saglayici === "mock";

  const [kayit, setKayit] = useState<BitmisKayit | null>(null);
  const [islem, setIslem] = useState<Islem>("yok");
  const [hata, setHata] = useState<string | null>(null);
  const [transkript, setTranskript] = useState<string | null>(null);
  const [sahteVakaId, setSahteVakaId] = useState(sahteVakalar[0]?.id ?? "");

  const mesgul = islem !== "yok";

  const kayitDegisti = useCallback((yeni: BitmisKayit | null) => {
    setKayit(yeni);
    setHata(null);
  }, []);

  const transkripteCevir = useCallback(async () => {
    if (!kayit) return;
    setHata(null);
    setIslem("transkripsiyon");

    try {
      const dosyaAdi = sahteMod
        ? `${SAHTE_DOSYA_ONEKI}${sahteVakaId}.${uzanti(kayit.bicim)}`
        : `muayene.${uzanti(kayit.bicim)}`;

      const form = new FormData();
      form.append("ses", kayit.blob, dosyaAdi);

      const sonuc = await istek<TranskripsiyonYaniti>("/api/transcribe", {
        method: "POST",
        body: form,
      });
      setTranskript(sonuc.transkript);
    } catch (e) {
      setHata(e instanceof Error ? e.message : "İşlem başarısız oldu.");
    } finally {
      setIslem("yok");
    }
  }, [kayit, sahteMod, sahteVakaId]);

  return (
    <div className="flex flex-col gap-8">
      {sahteMod && (
        <SahteSerit
          vakalar={sahteVakalar}
          seciliId={sahteVakaId}
          onSec={setSahteVakaId}
          kilitli={mesgul}
        />
      )}

      <Recorder onKayitDegisti={kayitDegisti} kilitli={mesgul} />

      {kayit && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={transkripteCevir}
            disabled={mesgul}
            className="bg-teal-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-900 disabled:bg-slate-400"
          >
            {islem === "transkripsiyon"
              ? "Transkripsiyon yapılıyor…"
              : "Transkripte çevir"}
          </button>
        </div>
      )}

      {hata && (
        <p
          role="alert"
          className="border-l-[3px] border-red-700 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {hata}
        </p>
      )}

      {transkript !== null && (
        <section className="flex flex-col gap-2 border border-slate-200 bg-white px-6 py-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            Transkript
            {sahteMod && <SahteEtiket />}
          </h2>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
            {transkript}
          </p>
        </section>
      )}
    </div>
  );
}

/** Sahte sağlayıcıdan gelen her çıktının başlığında görünen küçük etiket. */
export function SahteEtiket() {
  return (
    <span className="border border-fuchsia-800 bg-fuchsia-100 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-fuchsia-900">
      Sahte çıktı
    </span>
  );
}
