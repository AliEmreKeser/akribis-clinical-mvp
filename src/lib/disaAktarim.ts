/* ---------------------------------------------------------------------------
 * DIŞA AKTARIM — yalnızca tarayıcıda çalışır
 *
 * İki yol var: panoya kopyala ve .txt indir. Başka biçim yok.
 * Hiçbiri sunucuya gitmez; metin tarayıcıdan doğrudan panoya ya da
 * kullanıcının indirme klasörüne geçer.
 * ------------------------------------------------------------------------- */

const SAHTE_BASLIGI =
  "SAHTE SAĞLAYICI ÇIKTISI — gerçek bir kayıttan üretilmedi, kullanmayın.";

const TASLAK_BASLIGI =
  "ANAMNEZ NOTU TASLAĞI — otomatik üretildi; hekim tarafından gözden geçirilmeden kullanılamaz.";

function bugun(): string {
  const t = new Date();
  const iki = (n: number) => String(n).padStart(2, "0");
  return `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`;
}

/**
 * Panoya giden metin. Not olduğu gibi kopyalanır: hekim onu başka bir
 * sisteme yapıştıracak, başına satır eklemek işini zorlaştırır. Tek istisna
 * sahte moddur: sahte çıktı ekrandan çıkarken etiketini de götürür.
 */
export function panoMetni(not: string, sahte: boolean): string {
  return sahte ? `${SAHTE_BASLIGI}\n\n${not}` : not;
}

/**
 * İndirilen dosyanın içeriği. Dosya ekrandan ayrılıp tek başına kalır ve
 * ekrandaki "taslak" çerçevesini kaybeder; bu yüzden çerçeveyi ilk satırında
 * kendisi taşır (değişmez kural 4).
 */
export function dosyaMetni(not: string, sahte: boolean): string {
  const basliklar = [
    ...(sahte ? [SAHTE_BASLIGI] : []),
    TASLAK_BASLIGI,
    `Tarih: ${bugun()}`,
  ];
  return `${basliklar.join("\n")}\n\n${not}\n`;
}

/** Dosya adında kişiye ait hiçbir bilgi yoktur; yalnızca tarih. */
export function dosyaAdi(): string {
  return `anamnez-taslagi-${bugun()}.txt`;
}

export function txtIndir(not: string, sahte: boolean): void {
  const blob = new Blob([dosyaMetni(not, sahte)], {
    type: "text/plain;charset=utf-8",
  });
  const adres = URL.createObjectURL(blob);
  const baglanti = document.createElement("a");
  baglanti.href = adres;
  baglanti.download = dosyaAdi();
  document.body.appendChild(baglanti);
  baglanti.click();
  baglanti.remove();
  URL.revokeObjectURL(adres);
}

/** Başarılıysa true. Tarayıcı izin vermezse false; hata nesnesi kullanılmaz. */
export async function panoyaKopyala(not: string, sahte: boolean): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(panoMetni(not, sahte));
    return true;
  } catch {
    return false;
  }
}
