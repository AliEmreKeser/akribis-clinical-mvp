"use client";

/* ---------------------------------------------------------------------------
 * SAHTE SAĞLAYICI UYARI ŞERİDİ
 *
 * SAGLAYICI=mock iken sayfanın üstünde durur ve kaydırınca da görünür kalır.
 * Amacı tek: sahte çıktıyla yanlışlıkla demo yapılmasın.
 * ------------------------------------------------------------------------- */

export interface SahteVakaOzeti {
  id: string;
  ad: string;
  aciklama: string;
}

interface SahteSeritProps {
  vakalar: SahteVakaOzeti[];
  seciliId: string;
  onSec: (id: string) => void;
  kilitli: boolean;
}

export default function SahteSerit({
  vakalar,
  seciliId,
  onSec,
  kilitli,
}: SahteSeritProps) {
  const secili = vakalar.find((v) => v.id === seciliId);

  return (
    <aside
      role="alert"
      // Çizgili desen satır içi stil yerine sınıfla veriliyor: CSP satır içi
      // stil özniteliklerine izin vermiyor (D38).
      className="sticky top-0 z-20 flex flex-col gap-3 border-2 border-fuchsia-800 bg-fuchsia-100 bg-[repeating-linear-gradient(135deg,transparent_0_14px,rgba(134,25,143,0.07)_14px_28px)] px-5 py-4 text-fuchsia-950"
    >
      <div>
        <p className="text-sm font-bold uppercase tracking-wide">
          Sahte sağlayıcı aktif — demo için kullanmayın
        </p>
        <p className="mt-1 text-sm">
          Bu ekrandaki transkript, not ve eksikler kaydınızdan{" "}
          <strong>üretilmiyor</strong>. Kaydınız dinlenmez; yerine önceden
          yazılmış kurgu bir örnek vaka ve ona ait sabit çıktı gösterilir. Notu
          düzenleyip yeniden kontrol etmek de sonucu değiştirmez.
        </p>
      </div>

      <label className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold">Örnek vaka:</span>
        <select
          value={seciliId}
          onChange={(e) => onSec(e.target.value)}
          disabled={kilitli}
          className="border border-fuchsia-800 bg-white px-2 py-1 text-sm text-slate-900 disabled:bg-slate-100"
        >
          {vakalar.map((v) => (
            <option key={v.id} value={v.id}>
              {v.ad}
            </option>
          ))}
        </select>
        {secili && <span className="text-fuchsia-900">{secili.aciklama}</span>}
      </label>
    </aside>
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
