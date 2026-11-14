"use client";

import { SahteEtiket } from "@/components/SahteSerit";
import { EKSIKLIK_ETIKETLERI } from "@/config/anamnez.config";
import type { AnalizYaniti, Eksik } from "@/lib/types";

/* ---------------------------------------------------------------------------
 * EKSİKLER PANELİ — sağ panel
 *
 * Üç grup, bu sırayla:
 *   1. Kritik maddeler: her zaman açık, görsel olarak ayrı.
 *   2. Önemli ve opsiyonel maddeler: katlanabilir.
 *   3. Bu muayenede değerlendirilmeyenler: katlanabilir, gerekçeli.
 *
 * Üçüncü grup bilerek gizlenmiyor. Bir madde, modelin bildirdiği bir olgu
 * yüzünden kapsam dışı kaldıysa ve o olgu yanlışsa, hekimin bunu görebileceği
 * tek yer burasıdır.
 *
 * Skor ya da yüzde gösterilmez (D12). Maddeler ağırlığa göre sıralı gelir.
 * ------------------------------------------------------------------------- */

interface GapPanelProps {
  analiz: AnalizYaniti;
  /** Not, son kontrolden sonra değiştirildiyse true. */
  eskimis: boolean;
  onTekrarKontrol: () => void;
  mesgul: boolean;
}

export default function GapPanel({
  analiz,
  eskimis,
  onTekrarKontrol,
  mesgul,
}: GapPanelProps) {
  const kritikler = analiz.eksikler.filter((e) => e.oncelik === "kritik");
  const digerleri = analiz.eksikler.filter((e) => e.oncelik !== "kritik");

  return (
    <section className="flex flex-col gap-4 border border-slate-200 bg-white px-6 py-5">
      <div className="flex flex-col gap-1">
        <h2 className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
          Eksiklik kontrolü
          <span className="border border-amber-600 bg-amber-50 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-900">
            Öneri
          </span>
          {analiz.saglayici === "mock" && <SahteEtiket />}
        </h2>
        <p className="text-sm text-slate-600">
          Yalnızca dokümantasyonun tamlığına bakar. Klinik değerlendirme
          değildir; neyin gerekli olduğuna siz karar verirsiniz.
        </p>
      </div>

      {/* Yeniden kontrol elle tetiklenir (D5): yazarken liste kendi kendine
          değişmez. Not değiştiyse listenin eskidiği açıkça söylenir. */}
      <div className="flex flex-col gap-2">
        {eskimis && (
          <p className="border-l-[3px] border-amber-500 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Not, son kontrolden sonra değiştirildi. Aşağıdaki liste eski nota
            ait olabilir.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onTekrarKontrol}
            disabled={mesgul}
            className={
              eskimis || analiz.kontrolHatasi
                ? "bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900 disabled:bg-slate-400"
                : "border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:text-slate-400"
            }
          >
            {mesgul ? "Kontrol ediliyor…" : "Tekrar kontrol et"}
          </button>
        </div>
      </div>

      {analiz.kontrolHatasi ? (
        <p
          role="alert"
          className="border-l-[3px] border-red-700 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <strong>Eksiklik kontrolü çalışmadı.</strong> {analiz.kontrolHatasi}{" "}
          Aşağıda liste olmaması eksik olmadığı anlamına gelmez.
        </p>
      ) : (
        <>
          <p className="text-xs text-slate-500">
            Değerlendirilen madde: {analiz.degerlendirilenSayisi} /{" "}
            {analiz.toplamMaddeSayisi} · İşaretlenen: {analiz.eksikler.length}
          </p>

          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-red-900">
              Kritik maddeler ({kritikler.length})
            </h3>
            {kritikler.length === 0 ? (
              <p className="text-sm text-slate-600">
                Kritik maddelerde işaretlenen yok.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {kritikler.map((e) => (
                  <EksikSatiri key={e.maddeId} eksik={e} kritik />
                ))}
              </ul>
            )}
          </div>

          <details className="border-t border-slate-200 pt-3">
            <summary className="cursor-pointer text-xs font-bold uppercase tracking-wide text-slate-700">
              Önemli ve opsiyonel maddeler ({digerleri.length})
            </summary>
            {digerleri.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">
                Bu grupta işaretlenen yok.
              </p>
            ) : (
              <ul className="mt-2 flex flex-col gap-2">
                {digerleri.map((e) => (
                  <EksikSatiri key={e.maddeId} eksik={e} />
                ))}
              </ul>
            )}
          </details>
        </>
      )}

      <details className="border-t border-slate-200 pt-3">
        <summary className="cursor-pointer text-xs font-bold uppercase tracking-wide text-slate-700">
          Bu muayenede değerlendirilmedi ({analiz.degerlendirilmeyenler.length})
        </summary>
        {analiz.degerlendirilmeyenler.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">
            Kontrol listesindeki tüm maddeler değerlendirildi.
          </p>
        ) : (
          <>
            <p className="mt-2 text-sm text-slate-600">
              Bu maddeler, görüşmeden otomatik çıkarılan aşağıdaki tespitlere
              dayanarak kapsam dışı bırakıldı. Tespit yanlışsa bu maddeleri
              kendiniz kontrol edin.
            </p>
            <ul className="mt-2 flex flex-col gap-2">
              {analiz.degerlendirilmeyenler.map((d) => (
                <li
                  key={d.maddeId}
                  className="border-l-[3px] border-slate-300 bg-slate-50 px-3 py-2"
                >
                  <p className="text-sm font-medium text-slate-800">
                    {d.baslik}
                  </p>
                  <p className="text-xs text-slate-600">
                    {d.kosulAciklama} <strong>Tespit: Hayır.</strong>
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </details>
    </section>
  );
}

function EksikSatiri({ eksik, kritik = false }: { eksik: Eksik; kritik?: boolean }) {
  const etiket = EKSIKLIK_ETIKETLERI[eksik.durum];
  return (
    <li
      className={
        kritik
          ? "border-l-[3px] border-red-700 bg-red-50 px-3 py-2"
          : "border-l-[3px] border-slate-400 bg-slate-50 px-3 py-2"
      }
    >
      <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-900">
        {eksik.baslik}
        <span
          title={etiket.tarif}
          className={
            eksik.durum === "eksik"
              ? "bg-red-700 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white"
              : "bg-amber-500 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-900"
          }
        >
          {etiket.etiket}
        </span>
        {!kritik && (
          <span className="text-[11px] uppercase tracking-wide text-slate-500">
            {eksik.oncelik}
          </span>
        )}
      </p>
      <p className="mt-0.5 text-sm text-slate-700">{eksik.gerekce}</p>
    </li>
  );
}
