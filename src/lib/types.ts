/* Uygulamanın ortak tipleri. Klinik içerik tipleri anamnez.config.ts içinde. */

import type { MaddeOnceligi } from "@/config/anamnez.config";

/** Transkripsiyon ve LLM çağrılarının arkasındaki sağlayıcı. */
export type Saglayici = "mock" | "azure";

/** Bir kontrol maddesinin değerlendirme sonucu. */
export type MaddeDurumu = "kapsandi" | "belirsiz" | "eksik";

/** Not üretim adımının çıktısı. */
export interface NotCiktisi {
  /** Şablondaki her bölüm kimliği için metin. Görüşmede geçmeyen bölüm "". */
  bolumler: Record<string, string>;
  /**
   * Koşul olguları (D14). Model yalnızca olgu bildirir; hangi maddenin
   * değerlendirileceğine kod karar verir. Bildirilmeyen olgu burada YOKTUR
   * ve o koşula bağlı maddeler değerlendirilir.
   */
  olgular: Record<string, boolean>;
}

/** Eksiklik kontrolünün madde başına ham çıktısı. */
export interface HamSonuc {
  id: string;
  durum: string;
  gerekce: string;
}

/** Sağ panelde gösterilen, işaretlenmiş bir madde. */
export interface Eksik {
  maddeId: string;
  baslik: string;
  oncelik: MaddeOnceligi;
  agirlik: number;
  durum: "eksik" | "belirsiz";
  gerekce: string;
  /**
   * true ise bu sonuç modelden gelmedi: model maddeyi atladı ya da geçersiz
   * bir durum döndürdü ve madde güvenli tarafta kalmak için eksik sayıldı.
   */
  sistemNotu: boolean;
}

/** Koşulu sağlanmadığı için bu görüşmede değerlendirilmeyen madde. */
export interface Degerlendirilmeyen {
  maddeId: string;
  baslik: string;
  oncelik: MaddeOnceligi;
  kosulId: string;
  kosulAciklama: string;
}

export interface TranskripsiyonYaniti {
  saglayici: Saglayici;
  transkript: string;
}

export interface AnalizYaniti {
  saglayici: Saglayici;
  /** Düz metin not taslağı. Yalnızca "uret" işleminde dolu gelir. */
  not: string | null;
  olgular: Record<string, boolean>;
  eksikler: Eksik[];
  degerlendirilmeyenler: Degerlendirilmeyen[];
  degerlendirilenSayisi: number;
  toplamMaddeSayisi: number;
  /**
   * Doluysa eksiklik kontrolü ÇALIŞMADI ve "eksikler" boş gelir. Boş liste
   * bu durumda "eksik yok" demek değildir; arayüz listeyi değil bu mesajı
   * gösterir.
   */
  kontrolHatasi: string | null;
}

/** API hata gövdesi. Hiçbir zaman ses, transkript ya da not içeriği taşımaz. */
export interface HataYaniti {
  hata: string;
}
