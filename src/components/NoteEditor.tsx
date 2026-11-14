"use client";

import { useState } from "react";

import { SahteEtiket } from "@/components/SahteSerit";
import { panoyaKopyala, txtIndir } from "@/lib/disaAktarim";

/* ---------------------------------------------------------------------------
 * NOT DÜZENLEYİCİ — sol panel
 *
 * Not düz metindir ve tamamı düzenlenebilir. Metin yalnızca üst bileşenin
 * belleğinde tutulur. Dışa aktarım iki yolla: panoya kopyala ve .txt indir.
 * ------------------------------------------------------------------------- */

interface NoteEditorProps {
  deger: string;
  onDegis: (yeni: string) => void;
  sahte: boolean;
  kilitli: boolean;
}

type Bildirim = { tur: "tamam" | "hata"; metin: string } | null;

export default function NoteEditor({
  deger,
  onDegis,
  sahte,
  kilitli,
}: NoteEditorProps) {
  const [bildirim, setBildirim] = useState<Bildirim>(null);
  const bos = deger.trim().length === 0;

  async function kopyala() {
    const oldu = await panoyaKopyala(deger, sahte);
    setBildirim(
      oldu
        ? { tur: "tamam", metin: "Not panoya kopyalandı." }
        : {
            tur: "hata",
            metin:
              "Tarayıcı panoya yazmaya izin vermedi. Metni elle seçip kopyalayın.",
          },
    );
  }

  function indir() {
    txtIndir(deger, sahte);
    setBildirim({ tur: "tamam", metin: "Not .txt dosyası olarak indirildi." });
  }

  return (
    <section className="flex flex-col gap-3 border border-slate-200 bg-white px-6 py-5">
      <div className="flex flex-col gap-1">
        <h2 className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
          Anamnez notu
          <span className="border border-amber-600 bg-amber-50 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-900">
            Taslak
          </span>
          {sahte && <SahteEtiket />}
        </h2>
        <p className="text-sm text-slate-600">
          Görüşmeden otomatik çıkarıldı; okuyup düzeltmeden kullanmayın.
          &quot;[Görüşmede geçmedi]&quot; yazan bölümler konuşulmadı; bu,
          bulgunun olmadığı anlamına gelmez.
        </p>
      </div>

      <textarea
        value={deger}
        onChange={(e) => {
          onDegis(e.target.value);
          setBildirim(null);
        }}
        disabled={kilitli}
        aria-label="Anamnez notu taslağı"
        // Tarayıcının yazım denetimi kapalı: bazı tarayıcılar denetlenen
        // metni kendi sunucularına gönderir.
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        className="min-h-[34rem] w-full resize-y border border-slate-300 bg-white px-4 py-3 font-mono text-[13px] leading-relaxed text-slate-900 focus:border-slate-900 focus:outline-none disabled:bg-slate-50"
      />

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={kopyala}
          disabled={bos}
          className="bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:bg-slate-400"
        >
          Panoya kopyala
        </button>
        <button
          type="button"
          onClick={indir}
          disabled={bos}
          className="border border-slate-900 px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50 disabled:border-slate-300 disabled:text-slate-400"
        >
          .txt indir
        </button>
        {bildirim && (
          <span
            role="status"
            className={
              bildirim.tur === "tamam"
                ? "text-sm text-teal-800"
                : "text-sm text-red-800"
            }
          >
            {bildirim.metin}
          </span>
        )}
      </div>
      <p className="text-xs text-slate-500">
        Not bu sayfada saklanmaz. Sayfayı kapatmadan ya da yeni muayeneye
        geçmeden önce kopyalayın ya da indirin. İndirilen dosyanın ilk satırı
        bunun bir taslak olduğunu belirtir.
      </p>
    </section>
  );
}
