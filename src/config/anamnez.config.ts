/* ===========================================================================
 * ANAMNEZ YAPILANDIRMASI
 * ---------------------------------------------------------------------------
 * Bu dosya, ürünün klinik içeriğini tutan TEK dosyadır. Not şablonları ve
 * eksiklik kontrol listeleri burada yaşar. Burayı değiştirmek için kod bilmek
 * gerekmez: tırnak içindeki Türkçe metinleri düzeltin, satır ekleyin, satır
 * silin. Başka hiçbir dosyaya dokunmanız gerekmez.
 *
 * ---------------------------------------------------------------------------
 * BU TURDA NEYE BAKIN
 *
 * Ağırlıklar artık elle yazılmıyor, maddenin önceliğinden türetiliyor
 * (VARSAYILAN_AGIRLIKLAR). Bakmanız gereken iki şey var:
 *
 *   1. MADDE ETİKETLERİ  — "baslik" alanları. Doğru şeyi mi soruyoruz?
 *                           Eksik madde var mı? Fazlalık var mı?
 *   2. KAPSAMA AÇIKLAMALARI — "kapsama" alanları. Bir maddenin "yeterince
 *                           kapsanmış" sayılması için ne gerektiğini
 *                           anlatırlar. Eksiklik kontrolünün sertliğini asıl
 *                           bu metinler belirler.
 *
 * Ağırlıkların klinik validasyonu ayrı bir iştir, sonraki turda yapılacak.
 *
 * ---------------------------------------------------------------------------
 * KAYNAKLAR
 *
 * İSG şablonu üç kaynağın birleşimidir:
 *   - İSG Hizmetleri Yönetmeliği Ek-2 İşe Giriş / Periyodik Muayene Formu
 *     yapısı (meslek öyküsü, maruziyet grupları, KKD, çalışma düzeni)
 *   - Kurucunun ilk zorunlu alan listesi
 *   - Clinical Skills Companion, Problem Oriented Medical Interview
 *     (şikayet hikâyesinin alt kırılımı)
 *
 * Bu taslağı hekim kurucu ortağın üzerinden geçmesi beklenir.
 *
 * ---------------------------------------------------------------------------
 * BİLEREK DIŞARIDA BIRAKILANLAR — silmeden önce okuyun
 *
 *   - Ad, soyad, TC kimlik numarası, doğum tarihi gibi kimlik bilgileri.
 *     Not şablonu bunları İSTEMİYOR. Gerekmeyen kimlik verisini hiç
 *     toplamamak en ucuz gizlilik önlemidir. Yaş, cinsiyet ve meslek klinik
 *     olarak gerekli olduğu için var; isim değil.
 *   - Çalışabilirlik kararı ("çalışabilir / çalışamaz" kanaati). Bu bağımsız
 *     bir klinik karardır, v0 kapsamı dışındadır ve ürünün tıbbi cihaz
 *     sınırına yaklaşmaması için bilerek yoktur.
 *   - Tanı, ayırıcı tanı, tedavi ve reçete. Aynı gerekçe.
 * =========================================================================== */

/** Bir kontrol maddesinin ne tür bir şeyi denetlediği. */
export type MaddeTipi =
  /** Bilgi toplandı mı? v0'da YALNIZCA bunlar değerlendirilir. */
  | "içerik"
  /** Görüşme nasıl yürütüldü? v0'da değerlendirilmez, kapalı bekler. */
  | "iletişim";

/** Maddenin klinik önemi. Ağırlık bundan türetilir. */
export type MaddeOnceligi = "kritik" | "önemli" | "opsiyonel";

/* ---------------------------------------------------------------------------
 * KOŞULLAR
 * ---------------------------------------------------------------------------
 * Bazı maddeler her görüşmede anlamlı değildir. Yakınması olmayan bir
 * çalışanda "yakınmanın şiddeti" sorulmamış olabilir ve bu bir eksik değildir.
 *
 * Böyle maddelere bir koşul bağlanır. Koşulun sağlanıp sağlanmadığına
 * KOD karar verir, yapay zekâ değil. Çıkarım adımı yalnızca bir olgu
 * bildirir ("çalışan yakınma tanımladı: evet/hayır"); hangi maddenin
 * değerlendirileceğine kurallar karar verir. Böylece eksiklik kontrolü katı
 * kalır: model "bu madde bu vakayla ilgisiz" diye kendi başına madde eleyemez.
 *
 * Yeni koşul eklemek isterseniz: aşağıya bir KosulTanimi ekleyin, sonra ilgili
 * maddelere "kosul" alanını yazın. Var olmayan bir koşul kimliği yazarsanız
 * uygulama açılışta anlaşılır bir hata verir.
 * ------------------------------------------------------------------------- */

export interface KosulTanimi {
  id: string;
  /** İnsan için açıklama. */
  aciklama: string;
  /**
   * Çıkarım adımına verilecek tespit kuralı. Ne zaman "evet", ne zaman
   * "hayır" olduğunu olabildiğince somut anlatın.
   */
  tespitKurali: string;
}

export const KOSULLAR: KosulTanimi[] = [
  {
    id: "yakinma-var",
    aciklama: "Çalışan aktif bir sağlık yakınması tanımladı mı?",
    tespitKurali:
      "Çalışan görüşmede en az bir aktif yakınma dile getirdiyse EVET. " +
      "'Şikayetim yok' dediyse veya görüşmede hiç yakınma geçmediyse HAYIR. " +
      "Geçmişte yaşanıp şu anda sürmeyen bir rahatsızlık tek başına EVET " +
      "saydırmaz.",
  },
  {
    id: "bolgesel-yakinma",
    aciklama:
      "Yakınma vücutta belirli bir bölgeye yerleştirilebilir türden mi? " +
      "(Lokalizasyon ve yayılım yalnızca bu durumda anlamlıdır.)",
    tespitKurali:
      "Ağrı, şişlik, kızarıklık, uyuşma, kısıtlılık gibi bir bölgeye " +
      "bağlanabilen yakınmalarda EVET. Halsizlik, baş dönmesi, çarpıntı, " +
      "ateş, uyku bozukluğu gibi yaygın veya sistemik yakınmalarda HAYIR. " +
      "Aktif yakınma yoksa HAYIR.",
  },
  {
    id: "biyolojik-riskli-is",
    aciklama:
      "İşin niteliği biyolojik etkenlere maruziyet içeriyor mu?",
    tespitKurali:
      "Sağlık hizmeti, laboratuvar, atık ve kanalizasyon işleri, hayvancılık " +
      "ve veterinerlik, gıda üretimi, temizlik, tarım gibi işlerde EVET. " +
      "Büro, imalat, inşaat, lojistik gibi işlerde, görüşmede biyolojik bir " +
      "etken açıkça geçmediyse HAYIR.",
  },
];

export interface KontrolMaddesi {
  /** Kodun içeride kullandığı sabit kimlik. Türkçe karakter ve boşluk yok. */
  id: string;
  /** Hekimin eksikler panelinde göreceği ad. */
  baslik: string;
  tip: MaddeTipi;
  oncelik: MaddeOnceligi;
  /**
   * Varsa, bu madde yalnızca koşul sağlandığında değerlendirilir.
   * KOSULLAR listesindeki bir "id" olmalı. Yazılmazsa madde her görüşmede
   * değerlendirilir.
   */
  kosul?: string;
  /**
   * Bu madde ne zaman "yeterince kapsanmış" sayılır? Eksiklik kontrolü bu
   * metne göre karar verir. Ne kadar somut yazarsanız sonuç o kadar
   * tutarlı olur.
   *
   * Buraya "şu durumda bu madde aranmaz" türü bir koşul YAZMAYIN; onun yeri
   * yukarıdaki "kosul" alanıdır. Kapsama metni yalnızca kapsamanın ölçüsünü
   * anlatır.
   */
  kapsama: string;
}

export interface NotBolumu {
  id: string;
  /** Üretilen notta görünecek başlık. */
  baslik: string;
  /** Bu bölüme ne yazılacağının tarifi. Prompt'a aynen aktarılır. */
  aciklama: string;
}

export interface AnamnezSablonu {
  id: string;
  /** Şablonun insan tarafından okunan adı. */
  ad: string;
  aciklama: string;
  /** Notun bölümleri, çıktıda görünecekleri sırayla. */
  notBolumleri: NotBolumu[];
  kontrolListesi: KontrolMaddesi[];
}

/* ---------------------------------------------------------------------------
 * ÖNCELİK -> AĞIRLIK
 * Ağırlığın tek kaynağı burasıdır. Maddelerde ayrıca yazılmaz.
 * Bu turda dokunmayın.
 * ------------------------------------------------------------------------- */
export const VARSAYILAN_AGIRLIKLAR: Record<MaddeOnceligi, number> = {
  kritik: 5,
  önemli: 3,
  opsiyonel: 1,
};

/** Bir maddenin ağırlığı. Önceliğinden türetilir. */
export function maddeAgirligi(madde: KontrolMaddesi): number {
  return VARSAYILAN_AGIRLIKLAR[madde.oncelik];
}

/* ---------------------------------------------------------------------------
 * EKSİKLİK ETİKETLERİ
 * Hekimin sağ panelde göreceği iki durum. Metinleri buradan değiştirin.
 * ------------------------------------------------------------------------- */
export const EKSIKLIK_ETIKETLERI = {
  eksik: {
    etiket: "Eksik",
    tarif: "Bu başlık görüşmede hiç ele alınmamış.",
  },
  belirsiz: {
    etiket: "Belirsiz",
    tarif:
      "Başlık ele alınmış ama klinik olarak kullanılabilecek kadar belirgin değil.",
  },
} as const;

/* ===========================================================================
 * ŞABLON 1 — İSG PERİYODİK MUAYENE                      [v0'da aktif olan]
 * ---------------------------------------------------------------------------
 * v0 yalnızca PERİYODİK muayeneye kilitlidir. Kapsama metinleri çalışanın bu
 * işte bir süredir çalışıyor olduğunu varsayar ("bu işte ne kadar süredir",
 * "önceki işler", "KKD düzenli kullanılıyor mu").
 *
 * İŞE GİRİŞ MUAYENESİ AYRI BİR ŞABLON OLACAK. Orada odak farklıdır: işe
 * uygunluk öncesi temel durum tespiti, geçmiş maruziyet yükü, mevcut işte
 * henüz bir deneyim yok. Aynı kapsama metinleri oraya uymaz; bu yüzden
 * şablon bölünecek, bu şablona işe giriş maddesi eklenmeyecek.
 * =========================================================================== */
const isgPeriyodik: AnamnezSablonu = {
  id: "isg-periyodik",
  ad: "İSG — Periyodik Muayene",
  aciklama:
    "İşyeri hekiminin periyodik muayenede aldığı anamnez. Meslek öyküsü ve " +
    "işyeri maruziyetleri bu şablonun ağırlık merkezidir. İşe giriş ve işe " +
    "dönüş muayeneleri kapsam dışıdır; ileride ayrı şablon olacaklar.",

  notBolumleri: [
    {
      id: "basvuru",
      baslik: "Başvuru Bilgisi",
      aciklama:
        "Periyodik muayene. Yaş, cinsiyet, mevcut görev ve bu görevdeki " +
        "çalışma süresi. İsim, TC kimlik numarası veya doğum tarihi " +
        "YAZILMAZ; konuşmada geçse bile nota alınmaz.",
    },
    {
      id: "sikayet",
      baslik: "Şikayet",
      aciklama:
        "Çalışanın kendi ifadesine en yakın biçimde ana yakınma. Yakınma " +
        "yoksa 'Aktif yakınma tanımlamadı' yazılır.",
    },
    {
      id: "hikaye",
      baslik: "Hikaye",
      aciklama:
        "Yakınmanın öyküsü: ne zaman başladı, ne kadar sürüyor, nerede, " +
        "yayılıyor mu, nasıl bir ağrı/his, şiddeti, eşlik eden belirtiler, " +
        "hangi bağlamda ortaya çıkıyor, neyle artıyor, neyle azalıyor. " +
        "Aktif yakınma yoksa bu bölüm boş bırakılır.",
    },
    {
      id: "ozgecmis",
      baslik: "Özgeçmiş",
      aciklama:
        "Geçirilmiş hastalıklar, ameliyatlar, hastane yatışları, iş kazası " +
        "ve daha önce tanı almış meslek hastalığı.",
    },
    {
      id: "soygecmis",
      baslik: "Soygeçmiş",
      aciklama: "Ailede bilinen kronik hastalıklar.",
    },
    {
      id: "aliskanliklar",
      baslik: "Alışkanlıklar",
      aciklama:
        "Sigara (mümkünse paket-yıl), alkol, madde kullanımı. Bırakılmışsa " +
        "ne zaman bırakıldığı.",
    },
    {
      id: "ilac-alerji",
      baslik: "İlaç ve Alerji",
      aciklama:
        "Düzenli kullanılan ilaçlar ve bilinen alerjiler. Alerji " +
        "sorgulanmış ve yoksa 'Bilinen alerjisi yok' yazılır; hiç " +
        "sorulmadıysa bu bölüm boş bırakılır.",
    },
    {
      id: "sistem-sorgusu",
      baslik: "Sistem Sorgusu",
      aciklama:
        "Solunum, kardiyovasküler, sindirim, ürogenital, nörolojik, " +
        "kas-iskelet, cilt, KBB ve göz. Yalnızca görüşmede geçen sistemler " +
        "yazılır.",
    },
    {
      id: "meslek-oykusu",
      baslik: "Meslek Öyküsü",
      aciklama:
        "Mevcut iş: görev tanımı, ne kadar süredir, çalışma düzeni (vardiya, " +
        "günlük süre). Önceki işler: işin niteliği ve süresi. Meslek " +
        "hastalıklarında latent dönem uzun olabildiği için geçmiş işler " +
        "mevcut iş kadar önemlidir.",
    },
    {
      id: "maruziyetler",
      baslik: "İşyeri Maruziyetleri",
      aciklama:
        "Fiziksel (gürültü, titreşim, sıcak/soğuk, radyasyon), kimyasal " +
        "(toz, gaz, buhar, çözücü, ağır metal), biyolojik ve ergonomik " +
        "(tekrarlayan hareket, ağır kaldırma, zorlayıcı duruş) etkenler. " +
        "Mümkünse süre ve yoğunluk.",
    },
    {
      id: "kkd",
      baslik: "KKD Kullanımı",
      aciklama:
        "Hangi kişisel koruyucu donanım veriliyor, düzenli kullanılıyor mu, " +
        "kullanılmıyorsa nedeni.",
    },
    {
      id: "hekim-notu",
      baslik: "Hekim Notu",
      aciklama:
        "Görüşmede hekimin söylediği planlanan tetkik veya takip. Hekim " +
        "söylemediyse bu bölüm boş bırakılır; öneri ÜRETİLMEZ.",
    },
  ],

  kontrolListesi: [
    /* --- Şikayet ---------------------------------------------------------- */
    {
      id: "sikayet",
      baslik: "Şikayet",
      tip: "içerik",
      oncelik: "kritik",
      kapsama:
        "Çalışanın ana yakınması belirtilmiş olmalı. 'Yakınması yok' ifadesi " +
        "de geçerli bir kapsamadır; hiç sorulmamış olması değildir.",
    },

    /* --- Hikâye ----------------------------------------------------------
     * Tamamı yakınma varlığına bağlı. Yakınması olmayan çalışanda bu
     * maddeler hiç değerlendirilmez.
     * -------------------------------------------------------------------- */
    {
      id: "hikaye-baslangic",
      baslik: "Yakınmanın başlangıcı",
      tip: "içerik",
      oncelik: "kritik",
      kosul: "yakinma-var",
      kapsama:
        "Yakınmanın ne zaman başladığı. 'Uzun zamandır' yetersizdir; " +
        "yaklaşık bir zaman aralığı gerekir.",
    },
    {
      id: "hikaye-sure",
      baslik: "Süre ve seyir",
      tip: "içerik",
      oncelik: "kritik",
      kosul: "yakinma-var",
      kapsama:
        "Yakınmanın ne kadar sürdüğü ve sürekli mi aralıklı mı olduğu, " +
        "artıyor mu azalıyor mu.",
    },
    {
      id: "hikaye-lokalizasyon",
      baslik: "Lokalizasyon",
      tip: "içerik",
      oncelik: "önemli",
      kosul: "bolgesel-yakinma",
      kapsama: "Yakınmanın vücutta nerede olduğu belirtilmiş olmalı.",
    },
    {
      id: "hikaye-yayilim",
      baslik: "Yayılım",
      tip: "içerik",
      oncelik: "opsiyonel",
      kosul: "bolgesel-yakinma",
      kapsama: "Yakınmanın başka bir bölgeye yayılıp yayılmadığı.",
    },
    {
      id: "hikaye-karakter",
      baslik: "Karakter",
      tip: "içerik",
      oncelik: "önemli",
      kosul: "yakinma-var",
      kapsama:
        "Yakınmanın niteliği: batıcı, baskı tarzında, yanıcı, zonklayıcı gibi.",
    },
    {
      id: "hikaye-siddet",
      baslik: "Şiddet",
      tip: "içerik",
      oncelik: "önemli",
      kosul: "yakinma-var",
      kapsama:
        "Şiddet derecesi. Sayısal skala şart değil; 'işimi aksatacak kadar' " +
        "gibi işlevsel bir tarif de yeterlidir.",
    },
    {
      id: "hikaye-eslik-eden",
      baslik: "Eşlik eden belirtiler",
      tip: "içerik",
      oncelik: "önemli",
      kosul: "yakinma-var",
      kapsama:
        "Yakınmaya eşlik eden diğer belirtiler sorulmuş olmalı (bulantı, " +
        "ateş, nefes darlığı gibi).",
    },
    {
      id: "hikaye-baglam",
      baslik: "Bağlam",
      tip: "içerik",
      oncelik: "opsiyonel",
      kosul: "yakinma-var",
      kapsama:
        "Yakınmanın hangi durumda ortaya çıktığı: iş sırasında mı, vardiya " +
        "sonrası mı, istirahatte mi.",
    },
    {
      id: "hikaye-artiran-azaltan",
      baslik: "Artıran / azaltan faktörler",
      tip: "içerik",
      oncelik: "önemli",
      kosul: "yakinma-var",
      kapsama:
        "Neyin arttırdığı ve neyin azalttığı. İSG'de kritik bir ipucu: " +
        "yakınma işte artıp izinde geçiyorsa bu açıkça not edilmelidir.",
    },

    /* --- Tıbbi geçmiş ----------------------------------------------------- */
    {
      id: "ozgecmis",
      baslik: "Özgeçmiş",
      tip: "içerik",
      oncelik: "kritik",
      kapsama:
        "Geçirilmiş hastalık, ameliyat veya kronik tanı sorulmuş olmalı.",
    },
    {
      id: "ozgecmis-is-kazasi",
      baslik: "Geçirilmiş iş kazası / meslek hastalığı",
      tip: "içerik",
      oncelik: "kritik",
      kapsama:
        "Daha önce iş kazası geçirip geçirmediği ve tanı almış meslek " +
        "hastalığı olup olmadığı ayrıca sorulmuş olmalı. Genel özgeçmiş " +
        "sorusu bunun yerine geçmez.",
    },
    {
      id: "soygecmis",
      baslik: "Soygeçmiş",
      tip: "içerik",
      oncelik: "opsiyonel",
      kapsama: "Ailede bilinen kronik hastalık sorulmuş olmalı.",
    },
    {
      id: "aliskanlik-sigara",
      baslik: "Sigara",
      tip: "içerik",
      oncelik: "kritik",
      kapsama:
        "İçip içmediği. İçiyorsa miktar ve süre (paket-yıl hesaplanabilecek " +
        "kadar) olmalı. Yalnızca 'içiyor' belirsiz sayılır. Solunumsal " +
        "maruziyetle birlikte değerlendirileceği için kritiktir.",
    },
    {
      id: "aliskanlik-alkol-madde",
      baslik: "Alkol ve madde",
      tip: "içerik",
      oncelik: "önemli",
      kapsama: "Alkol ve madde kullanımı sorulmuş olmalı.",
    },
    {
      id: "ilac",
      baslik: "Kullandığı ilaçlar",
      tip: "içerik",
      oncelik: "kritik",
      kapsama:
        "Düzenli kullandığı ilaçlar sorulmuş olmalı. 'İlaç kullanmıyor' " +
        "geçerli kapsamadır.",
    },
    {
      id: "alerji",
      baslik: "Alerji",
      tip: "içerik",
      oncelik: "kritik",
      kapsama:
        "Bilinen alerji sorulmuş olmalı. İlaç sorusuyla birlikte sorulmuş " +
        "olması yeterlidir, ayrı cümle şart değil.",
    },
    {
      id: "sistem-sorgusu",
      baslik: "Sistem sorgusu",
      tip: "içerik",
      oncelik: "önemli",
      kapsama:
        "Ana yakınmanın dışında en az bir sistem taranmış olmalı. İşyerindeki " +
        "maruziyetle ilgili sistem mutlaka sorgulanmış olmalı (gürültüde " +
        "işitme, tozda solunum gibi).",
    },

    /* --- Mesleki bölüm ---------------------------------------------------- */
    {
      id: "meslek-mevcut",
      baslik: "Mevcut iş ve görev tanımı",
      tip: "içerik",
      oncelik: "kritik",
      kapsama:
        "Fiilen ne iş yaptığı. Unvan tek başına yetersizdir: 'operatör' " +
        "belirsiz, 'CNC tezgâhında talaşlı imalat' kapsanmış sayılır.",
    },
    {
      id: "meslek-sure-duzen",
      baslik: "Çalışma süresi ve düzeni",
      tip: "içerik",
      oncelik: "önemli",
      kapsama:
        "Bu işte ne kadar süredir çalıştığı, günlük/haftalık süre ve vardiya " +
        "düzeni.",
    },
    {
      id: "meslek-gecmis",
      baslik: "Önceki işler",
      tip: "içerik",
      oncelik: "kritik",
      kapsama:
        "Daha önce çalıştığı işler ve süreleri sorulmuş olmalı. Meslek " +
        "hastalıklarında latent dönem yıllarca sürebildiği için mevcut iş " +
        "kadar önemlidir; atlanması sık görülen bir eksiktir.",
    },

    /* --- Maruziyetler ----------------------------------------------------- */
    {
      id: "maruziyet-fiziksel",
      baslik: "Fiziksel maruziyet",
      tip: "içerik",
      oncelik: "kritik",
      kapsama:
        "Gürültü, titreşim, sıcak/soğuk ortam, radyasyon sorulmuş olmalı. " +
        "Varsa süre ve yoğunluk.",
    },
    {
      id: "maruziyet-kimyasal",
      baslik: "Kimyasal maruziyet",
      tip: "içerik",
      oncelik: "kritik",
      kapsama:
        "Toz, gaz, buhar, çözücü, ağır metal sorulmuş olmalı. Mümkünse " +
        "maddenin adı.",
    },
    {
      id: "maruziyet-biyolojik",
      baslik: "Biyolojik maruziyet",
      tip: "içerik",
      oncelik: "önemli",
      kosul: "biyolojik-riskli-is",
      kapsama:
        "Biyolojik etkenlere maruziyet sorulmuş olmalı; mümkünse etkenin " +
        "türü ve korunma yöntemi.",
    },
    {
      id: "maruziyet-ergonomik",
      baslik: "Ergonomik zorlanma",
      tip: "içerik",
      oncelik: "önemli",
      kapsama:
        "Tekrarlayan hareket, ağır kaldırma, zorlayıcı duruş, uzun süre ayakta " +
        "veya oturarak çalışma sorulmuş olmalı.",
    },
    {
      id: "kkd",
      baslik: "KKD kullanımı",
      tip: "içerik",
      oncelik: "kritik",
      kapsama:
        "Hangi koruyucu donanımın verildiği ve düzenli kullanılıp " +
        "kullanılmadığı. 'KKD veriliyor' tek başına belirsizdir; fiilen " +
        "kullanım sorulmuş olmalı.",
    },

    /* --- İletişim maddeleri ----------------------------------------------
     * v0'da DEĞERLENDİRİLMEZ. tip: "iletişim" oldukları için eksiklik
     * kontrolü bunlara hiç bakmaz. Burada duruyorlar ki ileride açmak
     * istediğinizde yeniden yazmak gerekmesin.
     * -------------------------------------------------------------------- */
    {
      id: "iletisim-tanitma",
      baslik: "Hekim kendini tanıttı",
      tip: "iletişim",
      oncelik: "önemli",
      kapsama: "Hekim adını ve rolünü söylemiş olmalı.",
    },
    {
      id: "iletisim-acik-uclu",
      baslik: "Açık uçlu soruyla başlandı",
      tip: "iletişim",
      oncelik: "önemli",
      kapsama:
        "Görüşme 'anlatın' tarzı açık uçlu bir soruyla açılmış olmalı.",
    },
    {
      id: "iletisim-kesmeden-dinleme",
      baslik: "Sözü kesilmeden dinlendi",
      tip: "iletişim",
      oncelik: "önemli",
      kapsama: "Çalışana ilk anlatımını tamamlama fırsatı verilmiş olmalı.",
    },
    {
      id: "iletisim-anlasilir-dil",
      baslik: "Anlaşılır dil kullanıldı",
      tip: "iletişim",
      oncelik: "opsiyonel",
      kapsama: "Tıbbi terimler açıklanmadan bırakılmamış olmalı.",
    },
    {
      id: "iletisim-ozetleme",
      baslik: "Toplanan bilgi özetlendi",
      tip: "iletişim",
      oncelik: "opsiyonel",
      kapsama: "Hekim anladıklarını çalışana geri özetlemiş olmalı.",
    },
    {
      id: "iletisim-hasta-sorulari",
      baslik: "Eklemek istediği soruldu",
      tip: "iletişim",
      oncelik: "opsiyonel",
      kapsama:
        "Görüşme kapanırken çalışana eklemek istediği bir şey olup olmadığı " +
        "sorulmuş olmalı.",
    },
  ],
};

/* ===========================================================================
 * ŞABLON 2 — HASTANE / POLİKLİNİK                            [v0'da BOŞ]
 * ---------------------------------------------------------------------------
 * İskelet olarak duruyor. Doldurulmadan aktif edilemez: aktifSablon()
 * boş şablon seçildiğinde anlaşılır bir hata verir.
 * =========================================================================== */
const hastaneGenel: AnamnezSablonu = {
  id: "hastane-genel",
  ad: "Hastane / Poliklinik — Genel Anamnez",
  aciklama:
    "Genel poliklinik anamnezi. Henüz doldurulmadı; v0 kapsamı dışında.",
  notBolumleri: [],
  kontrolListesi: [],
};

/* ===========================================================================
 * ŞABLON 3 — MUAYENEHANE                                     [v0'da BOŞ]
 * =========================================================================== */
const muayenehaneGenel: AnamnezSablonu = {
  id: "muayenehane-genel",
  ad: "Muayenehane — Genel Anamnez",
  aciklama:
    "Özel muayenehane anamnezi. Henüz doldurulmadı; v0 kapsamı dışında.",
  notBolumleri: [],
  kontrolListesi: [],
};

/* ===========================================================================
 * ŞABLON LİSTESİ VE AKTİF SEÇİM
 * =========================================================================== */

export const SABLONLAR: AnamnezSablonu[] = [
  isgPeriyodik,
  hastaneGenel,
  muayenehaneGenel,
];

/**
 * ŞU AN KULLANILAN ŞABLON.
 * Değiştirmek için aşağıdaki değeri SABLONLAR listesindeki başka bir "id"
 * ile değiştirin. Başka hiçbir yere dokunmanız gerekmez.
 */
export const AKTIF_SABLON_ID = "isg-periyodik";

/** Aktif şablonu döndürür. Seçim hatalıysa sebebini söyleyerek durur. */
export function aktifSablon(): AnamnezSablonu {
  const sablon = SABLONLAR.find((s) => s.id === AKTIF_SABLON_ID);

  if (!sablon) {
    throw new Error(
      `anamnez.config.ts: AKTIF_SABLON_ID "${AKTIF_SABLON_ID}" hiçbir ` +
        `şablonla eşleşmiyor. Mevcut kimlikler: ` +
        SABLONLAR.map((s) => s.id).join(", "),
    );
  }

  if (sablon.notBolumleri.length === 0 || sablon.kontrolListesi.length === 0) {
    throw new Error(
      `anamnez.config.ts: "${sablon.ad}" şablonu henüz boş. Aktif edilmeden ` +
        `önce notBolumleri ve kontrolListesi doldurulmalı.`,
    );
  }

  const bilinenKosullar = new Set(KOSULLAR.map((k) => k.id));
  const tanimsiz = sablon.kontrolListesi.filter(
    (m) => m.kosul !== undefined && !bilinenKosullar.has(m.kosul),
  );
  if (tanimsiz.length > 0) {
    throw new Error(
      `anamnez.config.ts: tanımsız koşul kullanan maddeler var: ` +
        tanimsiz.map((m) => `${m.id} -> "${m.kosul}"`).join(", ") +
        `. Tanımlı koşullar: ${[...bilinenKosullar].join(", ")}`,
    );
  }

  return sablon;
}

/** Şablondaki tüm içerik maddeleri, koşullara bakılmaksızın. */
export function icerikMaddeleri(sablon: AnamnezSablonu): KontrolMaddesi[] {
  return sablon.kontrolListesi.filter((m) => m.tip === "içerik");
}

/**
 * Bu görüşmede DEĞERLENDİRİLECEK maddeler.
 *
 * Kararı bu fonksiyon verir, yapay zekâ değil. "durum", çıkarım adımının
 * bildirdiği olgulardır: { "yakinma-var": true, ... }
 *
 * Bir koşulun durumu bildirilmemişse madde DEĞERLENDİRİLİR. Sebep: bilinmeyen
 * bir koşul yüzünden maddeyi sessizce atlamak, gerçek bir eksiği gizler.
 * Fazladan sorulmuş bir madde görünür ve zararsızdır; gizlenmiş bir eksik
 * değildir.
 */
export function degerlendirilecekMaddeler(
  sablon: AnamnezSablonu,
  durum: Record<string, boolean> = {},
): KontrolMaddesi[] {
  return icerikMaddeleri(sablon).filter(
    (m) => m.kosul === undefined || durum[m.kosul] !== false,
  );
}
