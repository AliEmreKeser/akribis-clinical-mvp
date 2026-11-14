"use client";

import { SahteEtiket } from "@/components/SahteSerit";

/* ---------------------------------------------------------------------------
 * NOT DÜZENLEYİCİ — sol panel
 *
 * Not düz metindir ve tamamı düzenlenebilir. Metin yalnızca üst bileşenin
 * belleğinde tutulur.
 * ------------------------------------------------------------------------- */

interface NoteEditorProps {
  deger: string;
  onDegis: (yeni: string) => void;
  sahte: boolean;
  kilitli: boolean;
}

export default function NoteEditor({
  deger,
  onDegis,
  sahte,
  kilitli,
}: NoteEditorProps) {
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
        onChange={(e) => onDegis(e.target.value)}
        disabled={kilitli}
        aria-label="Anamnez notu taslağı"
        // Tarayıcının yazım denetimi kapalı: bazı tarayıcılar denetlenen
        // metni kendi sunucularına gönderir.
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        className="min-h-[34rem] w-full resize-y border border-slate-300 bg-white px-4 py-3 font-mono text-[13px] leading-relaxed text-slate-900 focus:border-slate-900 focus:outline-none disabled:bg-slate-50"
      />
    </section>
  );
}
