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
 * Bu turda AĞIRLIKLARA BAKMAYIN. Her maddeye önceliğine göre varsayılan bir
 * sayı konuldu (kritik=5, önemli=3, opsiyonel=1) ve bu sayılar v0 arayüzünde
 * hiçbir yerde kullanılmıyor. İnceleme dikkatiniz iki şeye gitsin:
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

export interface KontrolMaddesi {
  /** Kodun içeride kullandığı sabit kimlik. Türkçe karakter ve boşluk yok. */
  id: string;
  /** Hekimin eksikler panelinde göreceği ad. */
  baslik: string;
  tip: MaddeTipi;
  oncelik: MaddeOnceligi;
  /**
   * Skor hesabı için ağırlık. BU TURDA BAKMAYIN — v0 arayüzünde
   * kullanılmıyor, varsayılan değerlerle duruyor.
   */
  agirlik: number;
  /**
   * Bu madde ne zaman "yeterince kapsanmış" sayılır? Eksiklik kontrolü bu
   * metne göre karar verir. Ne kadar somut yazarsanız sonuç o kadar
   * tutarlı olur.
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
 * ÖNCELİK -> VARSAYILAN AĞIRLIK
 * Bu turda dokunmayın.
 * ------------------------------------------------------------------------- */
export const VARSAYILAN_AGIRLIKLAR: Record<MaddeOnceligi, number> = {
  kritik: 5,
  önemli: 3,
  opsiyonel: 1,
};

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
 * ŞABLON 1 — İSG PERİYODİK / İŞE GİRİŞ MUAYENESİ        [v0'da aktif olan]
 * =========================================================================== */
const isgPeriyodik: AnamnezSablonu = {
  id: "isg-periyodik",
  ad: "İSG — İşe Giriş / Periyodik Muayene",
  aciklama:
    "İşyeri hekiminin işe giriş veya periyodik muayenede aldığı anamnez. " +
    "Meslek öyküsü ve işyeri maruziyetleri bu şablonun ağırlık merkezidir.",

  notBolumleri: [
    {
      id: "basvuru",
      baslik: "Başvuru Bilgisi",
      aciklama:
        "Muayene türü (işe giriş / periyodik / işe dönüş), yaş, cinsiyet, " +
        "mevcut görev ve bu görevdeki çalışma süresi. İsim, TC kimlik " +
        "numarası veya doğum tarihi YAZILMAZ; konuşmada geçse bile nota " +
        "alınmaz.",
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
        "hangi bağlamda ortaya çıkıyor, neyle artıyor, neyle azalıyor.",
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
    /* --- Şikayet ve hikâye ------------------------------------------------ */
    {
      id: "sikayet",
      baslik: "Şikayet",
      tip: "içerik",
      oncelik: "kritik",
      agirlik: 5,
      kapsama:
        "Çalışanın ana yakınması belirtilmiş olmalı. 'Yakınması yok' ifadesi " +
        "de geçerli bir kapsamadır; hiç sorulmamış olması değildir.",
    },
    {
      id: "hikaye-baslangic",
      baslik: "Yakınmanın başlangıcı",
      tip: "içerik",
      oncelik: "kritik",
      agirlik: 5,
      kapsama:
        "Yakınmanın ne zaman başladığı. 'Uzun zamandır' yetersizdir; " +
        "yaklaşık bir zaman aralığı gerekir.",
    },
    {
      id: "hikaye-sure",
      baslik: "Süre ve seyir",
      tip: "içerik",
      oncelik: "kritik",
      agirlik: 5,
      kapsama:
        "Yakınmanın ne kadar sürdüğü ve sürekli mi aralıklı mı olduğu, " +
        "artıyor mu azalıyor mu.",
    },
    {
      id: "hikaye-lokalizasyon",
      baslik: "Lokalizasyon",
      tip: "içerik",
      oncelik: "önemli",
      agirlik: 3,
      kapsama:
        "Yakınmanın vücutta nerede olduğu. Ağrı dışı yakınmalarda (örneğin " +
        "baş dönmesi) bu madde doğal olarak kapsanamaz.",
    },
    {
      id: "hikaye-yayilim",
      baslik: "Yayılım",
      tip: "içerik",
      oncelik: "opsiyonel",
      agirlik: 1,
      kapsama: "Yakınmanın başka bir bölgeye yayılıp yayılmadığı.",
    },
    {
      id: "hikaye-karakter",
      baslik: "Karakter",
      tip: "içerik",
      oncelik: "önemli",
      agirlik: 3,
      kapsama:
        "Yakınmanın niteliği: batıcı, baskı tarzında, yanıcı, zonklayıcı gibi.",
    },
    {
      id: "hikaye-siddet",
      baslik: "Şiddet",
      tip: "içerik",
      oncelik: "önemli",
      agirlik: 3,
      kapsama:
        "Şiddet derecesi. Sayısal skala şart değil; 'işimi aksatacak kadar' " +
        "gibi işlevsel bir tarif de yeterlidir.",
    },
    {
      id: "hikaye-eslik-eden",
      baslik: "Eşlik eden belirtiler",
      tip: "içerik",
      oncelik: "önemli",
      agirlik: 3,
      kapsama:
        "Yakınmaya eşlik eden diğer belirtiler sorulmuş olmalı (bulantı, " +
        "ateş, nefes darlığı gibi).",
    },
    {
      id: "hikaye-baglam",
      baslik: "Bağlam",
      tip: "içerik",
      oncelik: "opsiyonel",
      agirlik: 1,
      kapsama:
        "Yakınmanın hangi durumda ortaya çıktığı: iş sırasında mı, vardiya " +
        "sonrası mı, istirahatte mi.",
    },
    {
      id: "hikaye-artiran-azaltan",
      baslik: "Artıran / azaltan faktörler",
      tip: "içerik",
      oncelik: "önemli",
      agirlik: 3,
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
      agirlik: 5,
      kapsama:
        "Geçirilmiş hastalık, ameliyat veya kronik tanı sorulmuş olmalı.",
    },
    {
      id: "ozgecmis-is-kazasi",
      baslik: "Geçirilmiş iş kazası / meslek hastalığı",
      tip: "içerik",
      oncelik: "kritik",
      agirlik: 5,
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
      agirlik: 1,
      kapsama: "Ailede bilinen kronik hastalık sorulmuş olmalı.",
    },
    {
      id: "aliskanlik-sigara",
      baslik: "Sigara",
      tip: "içerik",
      oncelik: "kritik",
      agirlik: 5,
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
      agirlik: 3,
      kapsama: "Alkol ve madde kullanımı sorulmuş olmalı.",
    },
    {
      id: "ilac",
      baslik: "Kullandığı ilaçlar",
      tip: "içerik",
      oncelik: "kritik",
      agirlik: 5,
      kapsama:
        "Düzenli kullandığı ilaçlar sorulmuş olmalı. 'İlaç kullanmıyor' " +
        "geçerli kapsamadır.",
    },
    {
      id: "alerji",
      baslik: "Alerji",
      tip: "içerik",
      oncelik: "kritik",
      agirlik: 5,
      kapsama:
        "Bilinen alerji sorulmuş olmalı. İlaç sorusuyla birlikte sorulmuş " +
        "olması yeterlidir, ayrı cümle şart değil.",
    },
    {
      id: "sistem-sorgusu",
      baslik: "Sistem sorgusu",
      tip: "içerik",
      oncelik: "önemli",
      agirlik: 3,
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
      agirlik: 5,
      kapsama:
        "Fiilen ne iş yaptığı. Unvan tek başına yetersizdir: 'operatör' " +
        "belirsiz, 'CNC tezgâhında talaşlı imalat' kapsanmış sayılır.",
    },
    {
      id: "meslek-sure-duzen",
      baslik: "Çalışma süresi ve düzeni",
      tip: "içerik",
      oncelik: "önemli",
      agirlik: 3,
      kapsama:
        "Bu işte ne kadar süredir çalıştığı, günlük/haftalık süre ve vardiya " +
        "düzeni.",
    },
    {
      id: "meslek-gecmis",
      baslik: "Önceki işler",
      tip: "içerik",
      oncelik: "kritik",
      agirlik: 5,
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
      agirlik: 5,
      kapsama:
        "Gürültü, titreşim, sıcak/soğuk ortam, radyasyon sorulmuş olmalı. " +
        "Varsa süre ve yoğunluk.",
    },
    {
      id: "maruziyet-kimyasal",
      baslik: "Kimyasal maruziyet",
      tip: "içerik",
      oncelik: "kritik",
      agirlik: 5,
      kapsama:
        "Toz, gaz, buhar, çözücü, ağır metal sorulmuş olmalı. Mümkünse " +
        "maddenin adı.",
    },
    {
      id: "maruziyet-biyolojik",
      baslik: "Biyolojik maruziyet",
      tip: "içerik",
      oncelik: "önemli",
      agirlik: 3,
      kapsama:
        "İşin niteliği gerektiriyorsa biyolojik etkenlere maruziyet " +
        "sorulmuş olmalı.",
    },
    {
      id: "maruziyet-ergonomik",
      baslik: "Ergonomik zorlanma",
      tip: "içerik",
      oncelik: "önemli",
      agirlik: 3,
      kapsama:
        "Tekrarlayan hareket, ağır kaldırma, zorlayıcı duruş, uzun süre ayakta " +
        "veya oturarak çalışma sorulmuş olmalı.",
    },
    {
      id: "kkd",
      baslik: "KKD kullanımı",
      tip: "içerik",
      oncelik: "kritik",
      agirlik: 5,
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
      agirlik: 3,
      kapsama: "Hekim adını ve rolünü söylemiş olmalı.",
    },
    {
      id: "iletisim-acik-uclu",
      baslik: "Açık uçlu soruyla başlandı",
      tip: "iletişim",
      oncelik: "önemli",
      agirlik: 3,
      kapsama:
        "Görüşme 'anlatın' tarzı açık uçlu bir soruyla açılmış olmalı.",
    },
    {
      id: "iletisim-kesmeden-dinleme",
      baslik: "Sözü kesilmeden dinlendi",
      tip: "iletişim",
      oncelik: "önemli",
      agirlik: 3,
      kapsama: "Çalışana ilk anlatımını tamamlama fırsatı verilmiş olmalı.",
    },
    {
      id: "iletisim-anlasilir-dil",
      baslik: "Anlaşılır dil kullanıldı",
      tip: "iletişim",
      oncelik: "opsiyonel",
      agirlik: 1,
      kapsama: "Tıbbi terimler açıklanmadan bırakılmamış olmalı.",
    },
    {
      id: "iletisim-ozetleme",
      baslik: "Toplanan bilgi özetlendi",
      tip: "iletişim",
      oncelik: "opsiyonel",
      agirlik: 1,
      kapsama: "Hekim anladıklarını çalışana geri özetlemiş olmalı.",
    },
    {
      id: "iletisim-hasta-sorulari",
      baslik: "Eklemek istediği soruldu",
      tip: "iletişim",
      oncelik: "opsiyonel",
      agirlik: 1,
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

  return sablon;
}

/** v0'da değerlendirilen maddeler: yalnızca "içerik" tipinde olanlar. */
export function degerlendirilecekMaddeler(
  sablon: AnamnezSablonu,
): KontrolMaddesi[] {
  return sablon.kontrolListesi.filter((m) => m.tip === "içerik");
}
