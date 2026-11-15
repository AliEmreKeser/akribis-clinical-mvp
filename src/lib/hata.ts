/* ---------------------------------------------------------------------------
 * HATA SINIFLARI
 *
 * Değişmez kural 3: ses, transkript ve not hiçbir hata yoluyla dışarı
 * sızamaz. Sağlayıcıdan dönen hata gövdeleri çoğu zaman gönderdiğimiz
 * içeriği geri taşır; bu yüzden o gövdeler HİÇ okunmaz.
 *
 * Buradaki iki sınıfın mesajları elle yazılmış sabit metinlerdir ve
 * kullanıcıya gösterilmeleri güvenlidir. Bunların dışındaki her hata,
 * rotalarda tek bir genel cümleye indirgenir.
 * ------------------------------------------------------------------------- */

/** Kurulum/ayar hatası. Mesaj yalnızca değişken ADI içerir, değer içermez. */
export class YapilandirmaHatasi extends Error {
  constructor(mesaj: string) {
    super(mesaj);
    this.name = "YapilandirmaHatasi";
  }
}

export type Asama = "transkripsiyon" | "not" | "kontrol";

const ASAMA_ADLARI: Record<Asama, string> = {
  transkripsiyon: "Transkripsiyon",
  not: "Not üretimi",
  kontrol: "Eksiklik kontrolü",
};

/**
 * Sağlayıcı çağrısı başarısız. Yalnızca aşamayı ve (varsa) HTTP durum
 * kodunu taşır; yanıt gövdesi bilerek alınmaz.
 */
export class SaglayiciHatasi extends Error {
  constructor(
    readonly asama: Asama,
    readonly httpDurumu?: number,
  ) {
    super(guvenliMesaj(asama, httpDurumu));
    this.name = "SaglayiciHatasi";
  }
}

function guvenliMesaj(asama: Asama, httpDurumu?: number): string {
  const ad = ASAMA_ADLARI[asama];
  if (httpDurumu === undefined) {
    return `${ad} başarısız oldu. Sağlayıcıya ulaşılamadı ya da yanıt beklenen biçimde değildi.`;
  }
  const ipucu =
    httpDurumu === 401 || httpDurumu === 403
      ? " API anahtarını kontrol edin."
      : httpDurumu === 404
        ? " Endpoint adresini ve deployment adını kontrol edin."
        : httpDurumu === 429
          ? " Kota ya da hız sınırına takıldı; biraz sonra tekrar deneyin."
          : "";
  return `${ad} başarısız oldu (sağlayıcı yanıt kodu: ${httpDurumu}).${ipucu}`;
}

/**
 * Aşama, kendisine ayrılan süre içinde bitmedi. İçerideki sağlayıcı isteği
 * de iptal edildi. Mesaj yalnızca aşamayı ve süreyi söyler.
 */
export class ZamanAsimiHatasi extends Error {
  constructor(
    readonly asama: Asama,
    readonly sureSn: number,
  ) {
    super(
      `${ASAMA_ADLARI[asama]} ${sureSn} saniye içinde tamamlanmadı ve iptal edildi. Tekrar deneyebilirsiniz.`,
    );
    this.name = "ZamanAsimiHatasi";
  }
}

/** İstemci isteği kendisi iptal etti (hekim "İptal et"e bastı ya da sayfadan ayrıldı). */
export class IptalHatasi extends Error {
  constructor(readonly asama: Asama) {
    super(`${ASAMA_ADLARI[asama]} iptal edildi.`);
    this.name = "IptalHatasi";
  }
}

/** Hatanın HTTP durum kodu. Zaman aşımı 504, istemci iptali 499, geri kalanı 500. */
export function durumKodu(hata: unknown): number {
  if (hata instanceof ZamanAsimiHatasi) return 504;
  if (hata instanceof IptalHatasi) return 499;
  return 500;
}

/**
 * Herhangi bir hatayı kullanıcıya gösterilebilir tek bir cümleye çevirir.
 * Tanınmayan hataların kendi mesajı ASLA kullanılmaz.
 */
export function kullaniciMesaji(hata: unknown, asama: Asama): string {
  if (
    hata instanceof YapilandirmaHatasi ||
    hata instanceof SaglayiciHatasi ||
    hata instanceof ZamanAsimiHatasi ||
    hata instanceof IptalHatasi
  ) {
    return hata.message;
  }
  return `${ASAMA_ADLARI[asama]} başarısız oldu.`;
}
