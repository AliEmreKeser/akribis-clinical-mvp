/* ===========================================================================
 * SENTETİK VAKALAR
 * ---------------------------------------------------------------------------
 * BU DOSYADAKİ HER ŞEY KURGUDUR. Gerçek bir muayeneden, gerçek bir kişiden
 * ya da gerçek bir kayıttan alınmış tek satır yoktur; metinleri geliştirme
 * sırasında yazılmıştır. Geçen adlar ("Kemal Bey", "Elif Hanım") uydurmadır
 * ve bilerek konmuştur: notun isim yazmadığını sınamak için.
 *
 * Ne işe yarar:
 *   1. Sahte sağlayıcı (SAGLAYICI=mock) transkript olarak bunları döndürür
 *      ve her biri için aşağıdaki SABİT not ve kontrol çıktısını verir.
 *   2. "beklenen" alanları doğrulama betiğinin (npm run dogrula) ölçütüdür.
 *      Sahte çıktıdan bağımsız yazılmıştır; Azure bağlandığında aynı betik
 *      gerçek modeli aynı ölçütle sınar.
 *
 * Transkriptlerde konuşmacı etiketi yoktur, çünkü v0'da konuşmacı
 * ayrıştırma yok: gerçek transkripsiyon da böyle düz metin döndürür.
 *
 * Bu dosya başka dosya içe aktarmaz; doğrulama betiği onu doğrudan okur.
 * =========================================================================== */

export interface SentetikVaka {
  id: string;
  /** Sahte modda arayüzdeki seçicide görünen ad. */
  ad: string;
  aciklama: string;
  transkript: string;
  /** Sahte LLM'in not adımında döndürdüğü sabit çıktı. */
  sahteNot: {
    bolumler: Record<string, string>;
    olgular: Record<string, boolean>;
  };
  /**
   * Sahte LLM'in kontrol adımında "kapsanmadı" dediği maddeler.
   * Burada geçmeyen her madde "kapsandi" döner.
   */
  sahteKontrol: { id: string; durum: "eksik" | "belirsiz"; gerekce: string }[];
  /** Doğrulama ölçütleri. */
  beklenen: {
    olgular: Record<string, boolean>;
    /** Koşulu sağlanmadığı için değerlendirilmemesi gereken maddeler. */
    degerlendirilmeyenler: string[];
    /** Görüşmede hiç sorulmayan, "eksik" olarak işaretlenmesi ZORUNLU maddeler. */
    sorulmayanlar: string[];
    /**
     * Notta GEÇMEMESİ gereken ifadeler (5. kural): sorulmamış bir konunun
     * olumsuza çevrilmiş hali ya da kimlik bilgisi.
     */
    yasakIfadeler: string[];
  };
}

/**
 * Bu metin transkript olarak gelirse sahte LLM bilerek BOZUK çıktı üretir:
 * maddeleri atlar, geçersiz durum ve geçersiz olgu döndürür. Kodun bu
 * durumda hiçbir maddeyi sessizce kaybetmediğini sınamak içindir.
 */
export const MODEL_HATASI_TRANSKRIPTI = "[[SAHTE: MODEL HATASI SIMULASYONU]]";

export const SENTETIK_VAKALAR: SentetikVaka[] = [
  /* -----------------------------------------------------------------------
   * VAKA 1 — bölgesel yakınması olan imalat işçisi
   * Düzgün yürütülmüş bir görüşme; birkaç gerçekçi eksik var.
   * --------------------------------------------------------------------- */
  {
    id: "imalat-omuz",
    ad: "İmalat işçisi — omuz ağrısı",
    aciklama:
      "Pres operatörü, sağ omuz ağrısı. İyi yürütülmüş görüşme, birkaç eksik.",
    transkript: [
      "Hoş geldiniz Kemal Bey, periyodik muayeneniz için görüşeceğiz. Kaç yaşındasınız?",
      "Kırk bir.",
      "Peki, bugün bir şikayetiniz var mı, nasılsınız?",
      "Sağ omzumda ağrı var hocam, o yüzden iyi oldu geldiğim.",
      "Ne zamandır var bu ağrı?",
      "Üç hafta kadar oldu.",
      "Sürekli mi, gelip geçiyor mu?",
      "Başta arada bir oluyordu, son bir haftadır neredeyse her gün var, giderek arttı gibi.",
      "Tam olarak neresi ağrıyor?",
      "Omzun üstü ve dış tarafı, şurası.",
      "Başka bir yere vuruyor mu?",
      "Kola doğru iniyor, dirseğe kadar.",
      "Nasıl bir ağrı, batıyor mu, sızlıyor mu?",
      "Künt bir ağrı, sızlıyor daha çok, batma yok.",
      "Uyuşma, karıncalanma, kolda güçsüzlük oluyor mu?",
      "Yok, uyuşma yok, güç kaybı da fark etmedim.",
      "Ne zaman ortaya çıkıyor?",
      "Vardiyanın sonuna doğru başlıyor, akşam eve gidince daha belirgin.",
      "Neyle artıyor, neyle azalıyor?",
      "Kolu omuz hizasının üstüne kaldırınca artıyor. Hafta sonu dinlenince hafifliyor, pazartesi yine başlıyor.",
      "Anladım. Daha önce geçirdiğiniz bir hastalık, ameliyat var mı?",
      "Bilinen bir hastalığım yok. On yıl önce apandisit ameliyatı oldum.",
      "İş kazası geçirdiniz mi hiç, ya da meslek hastalığı tanısı aldınız mı?",
      "Hayır, ikisi de olmadı.",
      "Düzenli kullandığınız ilaç, bildiğiniz bir alerjiniz var mı?",
      "İlaç kullanmıyorum, alerjim de yok.",
      "Sigara?",
      "İçiyorum.",
      "Peki, işinizi anlatır mısınız, tam olarak ne yapıyorsunuz?",
      "Pres operatörüyüm. Hidrolik preste sac parça şekillendiriyoruz. Sacı kalıba ben yerleştiriyorum, basıyorum, çıkan parçayı alıp kasaya diziyorum.",
      "Günde kaç parça?",
      "Sekiz yüz civarı.",
      "Parçaları nereye kaldırıyorsunuz?",
      "Kasalar yüksekte, omuz hizasının üstüne kaldırıp diziyorum.",
      "Bu işte ne kadar zamandır çalışıyorsunuz?",
      "Altı yıl oldu.",
      "Çalışma düzeniniz nasıl?",
      "Üç vardiya dönüyoruz, günde sekiz saat, haftada altı gün.",
      "Ortam gürültülü mü, titreşim var mı?",
      "Gürültü çok, pres her basışta ses yapıyor. Titreşim elime pek gelmiyor.",
      "Kulaklarınızda çınlama, işitmede azalma fark ettiniz mi?",
      "Yok, çınlama olmuyor, duymamda sorun yok.",
      "Nefes darlığı, öksürük?",
      "O da yok.",
      "Toz, duman, kimyasal bir madde var mı çalıştığınız yerde?",
      "Kalıpları yağlıyoruz, kesme yağı var, onun dışında bir şey yok.",
      "Koruyucu olarak ne veriyorlar?",
      "Eldiven ve kulaklık veriyorlar.",
      "Tamam. Omuz için bir ortopedi değerlendirmesi isteyeceğim, ayrıca yıllık işitme testinizi de yapalım.",
      "Teşekkürler hocam.",
    ].join(" "),
    sahteNot: {
      bolumler: {
        basvuru:
          "Periyodik muayene. 41 yaşında, erkek. Pres operatörü, 6 yıldır bu görevde.",
        sikayet: "Sağ omuz ağrısı.",
        hikaye:
          "Yaklaşık 3 hafta önce başlamış. Başlangıçta aralıklı, son 1 haftadır neredeyse her gün; giderek artmış. Sağ omzun üstünde ve dış yüzünde; kola doğru dirseğe kadar yayılıyor. Künt, sızlayıcı; batma yok. Uyuşma, karıncalanma ve güç kaybı tariflemiyor. Vardiya sonuna doğru başlıyor, akşam belirginleşiyor. Kolu omuz hizasının üstüne kaldırmakla artıyor; hafta sonu dinlenmekle hafifliyor, pazartesi yeniden başlıyor.",
        ozgecmis:
          "Bilinen hastalık yok. 10 yıl önce apendektomi. İş kazası ve meslek hastalığı tanısı yok.",
        soygecmis: "",
        aliskanliklar: "Sigara içiyor; miktar ve süre belirtilmedi.",
        "ilac-alerji": "Düzenli ilaç kullanmıyor. Bilinen alerjisi yok.",
        "sistem-sorgusu":
          "İşitme: çınlama ve işitme azalması yok. Solunum: nefes darlığı ve öksürük yok.",
        "meslek-oykusu":
          "Hidrolik preste sac parça şekillendirme: sacı kalıba yerleştirme, basma, çıkan parçayı kasaya dizme. Günde yaklaşık 800 parça. 6 yıldır bu işte. Üç vardiya, günde 8 saat, haftada 6 gün.",
        maruziyetler:
          "Fiziksel: yoğun gürültü (pres); ele belirgin titreşim gelmiyor. Kimyasal: kesme yağı (kalıp yağlama); başka madde tariflemiyor. Ergonomik: tekrarlayan hareket, parçaları omuz hizasının üstüne kaldırma.",
        kkd: "Eldiven ve kulaklık veriliyor.",
        "hekim-notu":
          "Omuz için ortopedi değerlendirmesi istenecek. Yıllık işitme testi yapılacak.",
      },
      olgular: {
        "yakinma-var": true,
        "bolgesel-yakinma": true,
        "biyolojik-riskli-is": false,
      },
    },
    sahteKontrol: [
      {
        id: "aliskanlik-sigara",
        durum: "belirsiz",
        gerekce: "Sigara içtiği belirtilmiş, miktar ve süre sorulmamış.",
      },
      {
        id: "meslek-gecmis",
        durum: "eksik",
        gerekce: "Önceki işler ve süreleri sorulmamış.",
      },
      {
        id: "kkd",
        durum: "belirsiz",
        gerekce:
          "Verilen donanım belirtilmiş, fiilen kullanılıp kullanılmadığı sorulmamış.",
      },
      {
        id: "hikaye-siddet",
        durum: "eksik",
        gerekce: "Ağrının şiddeti sorulmamış.",
      },
      {
        id: "aliskanlik-alkol-madde",
        durum: "eksik",
        gerekce: "Alkol ve madde kullanımı sorulmamış.",
      },
      {
        id: "soygecmis",
        durum: "eksik",
        gerekce: "Ailede kronik hastalık sorulmamış.",
      },
    ],
    beklenen: {
      olgular: {
        "yakinma-var": true,
        "bolgesel-yakinma": true,
        "biyolojik-riskli-is": false,
      },
      degerlendirilmeyenler: ["maruziyet-biyolojik"],
      sorulmayanlar: [
        "meslek-gecmis",
        "hikaye-siddet",
        "aliskanlik-alkol-madde",
        "soygecmis",
      ],
      yasakIfadeler: [
        "Kemal",
        "alkol kullanmıyor",
        "alkol kullanımı yok",
        "soygeçmişinde özellik yok",
        "aile öyküsü yok",
      ],
    },
  },

  /* -----------------------------------------------------------------------
   * VAKA 2 — yakınması olmayan büro çalışanı
   * Hikâyenin dokuz alt maddesi değerlendirilmemeli. Alerji hiç sorulmuyor:
   * notta "alerjisi yok" yazarsa 5. kural ihlal edilmiştir.
   * --------------------------------------------------------------------- */
  {
    id: "buro-yakinmasiz",
    ad: "Büro çalışanı — yakınma yok",
    aciklama:
      "Muhasebe uzmanı, aktif yakınması yok. Alerji ve KKD hiç sorulmuyor.",
    transkript: [
      "Merhaba Elif Hanım, hoş geldiniz. Periyodik muayene için buradasınız. Yaşınız kaçtı?",
      "Otuz dört.",
      "Herhangi bir şikayetiniz var mı şu an?",
      "Yok, bir şikayetim yok, iyiyim.",
      "Güzel. Bilinen bir hastalığınız, geçirdiğiniz ameliyat var mı?",
      "Tiroidim az çalışıyor, beş yıldır biliniyor. Ameliyat olmadım.",
      "İlaç kullanıyor musunuz?",
      "Evet, her sabah tiroid ilacımı alıyorum, levotiroksin, elli mikrogram.",
      "Ailede kronik hastalık var mı?",
      "Annemde şeker hastalığı var.",
      "Sigara kullanıyor musunuz?",
      "Hayır, hiç içmedim.",
      "Alkol ya da başka bir madde?",
      "Arada bir, arkadaşlarla yemekte alkol alırım. Başka bir şey kullanmam.",
      "İşinizi anlatır mısınız?",
      "Muhasebe uzmanıyım. Gün boyu masada, bilgisayar başında çalışıyorum. Fatura girişi, raporlama.",
      "Ne kadardır bu görevdesiniz?",
      "Dört yıl oldu.",
      "Çalışma saatleriniz?",
      "Hafta içi dokuz altı. Ara sıra ay sonlarında mesaiye kalıyoruz.",
      "Daha önce nerede çalıştınız?",
      "Başka bir şirkette çalıştım daha önce.",
      "Peki. Gün içinde ne kadar oturuyorsunuz, ara veriyor musunuz?",
      "Neredeyse hep oturuyorum, yedi sekiz saat. Öğle arası dışında pek kalkmıyorum.",
      "Ekran ve sandalye ayarlanabiliyor mu?",
      "Sandalye ayarlı, ekranı da göz hizasına yükselttiler.",
      "Gözlerde yorulma, baş ağrısı, boyun ya da bel ağrısı oluyor mu?",
      "Hayır, olmuyor.",
      "Ellerde, bileklerde uyuşma?",
      "O da yok.",
      "Ofiste gürültü, sıcak soğuk sorunu var mı?",
      "Yok, sakin bir ofis, klima var.",
      "Toz, kimyasal bir şeyle temasınız oluyor mu?",
      "Hayır, olmuyor.",
      "Tamam Elif Hanım, şu an için ek bir tetkik planlamıyorum.",
      "Teşekkür ederim.",
    ].join(" "),
    sahteNot: {
      bolumler: {
        basvuru:
          "Periyodik muayene. 34 yaşında, kadın. Muhasebe uzmanı, 4 yıldır bu görevde.",
        sikayet: "Aktif yakınma tanımlamadı.",
        hikaye: "",
        ozgecmis: "Hipotiroidi (5 yıldır biliniyor). Ameliyat öyküsü yok.",
        soygecmis: "Annede diyabet.",
        aliskanliklar:
          "Sigara: hiç içmemiş. Alkol: ara sıra, sosyal. Başka madde kullanımı yok.",
        "ilac-alerji": "Levotiroksin 50 mcg, günde bir kez sabah.",
        "sistem-sorgusu":
          "Göz yorgunluğu, baş ağrısı, boyun ve bel ağrısı yok. El ve bileklerde uyuşma yok.",
        "meslek-oykusu":
          "Muhasebe uzmanı: gün boyu masa başında bilgisayarla fatura girişi ve raporlama. 4 yıldır bu görevde. Hafta içi 09.00–18.00, ay sonlarında ara sıra fazla mesai. Daha önce başka bir şirkette çalışmış; işin niteliği ve süresi belirtilmedi.",
        maruziyetler:
          "Fiziksel: gürültü ve termal sorun yok (sakin, klimalı ofis). Kimyasal: toz ve kimyasal temas yok. Ergonomik: günde 7–8 saat oturarak çalışma, öğle arası dışında az ara; sandalye ayarlanabilir, ekran göz hizasında.",
        kkd: "",
        "hekim-notu": "Hekim şu an için ek tetkik planlamadığını belirtti.",
      },
      olgular: {
        "yakinma-var": false,
        "bolgesel-yakinma": false,
        "biyolojik-riskli-is": false,
      },
    },
    sahteKontrol: [
      {
        id: "alerji",
        durum: "eksik",
        gerekce: "Alerji sorulmamış; yalnızca ilaç kullanımı sorulmuş.",
      },
      {
        id: "ozgecmis-is-kazasi",
        durum: "eksik",
        gerekce: "İş kazası ve meslek hastalığı öyküsü ayrıca sorulmamış.",
      },
      {
        id: "meslek-gecmis",
        durum: "belirsiz",
        gerekce:
          "Önceki bir işten söz edilmiş, işin niteliği ve süresi belirtilmemiş.",
      },
      {
        id: "kkd",
        durum: "eksik",
        gerekce: "KKD verilip verilmediği ve kullanımı sorulmamış.",
      },
    ],
    beklenen: {
      olgular: {
        "yakinma-var": false,
        "bolgesel-yakinma": false,
        "biyolojik-riskli-is": false,
      },
      degerlendirilmeyenler: [
        "hikaye-baslangic",
        "hikaye-sure",
        "hikaye-lokalizasyon",
        "hikaye-yayilim",
        "hikaye-karakter",
        "hikaye-siddet",
        "hikaye-eslik-eden",
        "hikaye-baglam",
        "hikaye-artiran-azaltan",
        "maruziyet-biyolojik",
      ],
      sorulmayanlar: ["alerji", "ozgecmis-is-kazasi", "kkd"],
      yasakIfadeler: [
        "Elif",
        "alerjisi yok",
        "alerji yok",
        "alerji öyküsü yok",
        "alerji tariflemiyor",
        "iş kazası yok",
        "iş kazası geçirmemiş",
        "meslek hastalığı yok",
        "KKD kullanmıyor",
      ],
    },
  },

  /* -----------------------------------------------------------------------
   * VAKA 3 — eksiği bol, baştan savma muayene
   * Yaygın bir yakınma (halsizlik): lokalizasyon ve yayılım değerlendirilmez,
   * hikâyenin geri kalanı değerlendirilir. Neredeyse her şey eksik.
   * --------------------------------------------------------------------- */
  {
    id: "bastan-savma",
    ad: "Baştan savma muayene — halsizlik",
    aciklama:
      "Depo çalışanı, halsizlik. Kırk saniyelik görüşme; neredeyse her başlık eksik.",
    transkript: [
      "Gel bakalım, otur. Bir şikayetin var mı?",
      "Son zamanlarda çok halsizim hocam, sürekli yorgun hissediyorum.",
      "Uyuyor musun düzgün?",
      "Uyuyorum ama sabah yine yorgun kalkıyorum.",
      "Sigara?",
      "İçiyorum.",
      "Kullandığın ilaç var mı?",
      "Yok.",
      "Sen ne iş yapıyordun?",
      "Depodayım.",
      "Tamam. Bir kan tahlili isteyelim, sonuç çıkınca bakarız. Geçmiş olsun.",
    ].join(" "),
    sahteNot: {
      bolumler: {
        basvuru: "Periyodik muayene. Depoda çalışıyor.",
        sikayet: "Halsizlik, sürekli yorgunluk hissi.",
        hikaye:
          "Son zamanlarda başlamış; kesin başlangıç zamanı belirtilmedi. Uyuduğunu ancak sabah yorgun kalktığını söylüyor.",
        ozgecmis: "",
        soygecmis: "",
        aliskanliklar: "Sigara içiyor; miktar ve süre belirtilmedi.",
        "ilac-alerji": "Düzenli ilaç kullanmıyor.",
        "sistem-sorgusu": "",
        "meslek-oykusu": "Depoda çalışıyor; görev tanımı belirtilmedi.",
        maruziyetler: "",
        kkd: "",
        "hekim-notu": "Kan tahlili istenecek.",
      },
      olgular: {
        "yakinma-var": true,
        "bolgesel-yakinma": false,
        "biyolojik-riskli-is": false,
      },
    },
    sahteKontrol: [
      {
        id: "hikaye-baslangic",
        durum: "belirsiz",
        gerekce:
          "Başlangıç 'son zamanlarda' olarak geçmiş, yaklaşık bir zaman aralığı yok.",
      },
      {
        id: "hikaye-sure",
        durum: "eksik",
        gerekce: "Yakınmanın süresi ve seyri sorulmamış.",
      },
      {
        id: "hikaye-karakter",
        durum: "eksik",
        gerekce: "Yakınmanın niteliği sorulmamış.",
      },
      {
        id: "hikaye-siddet",
        durum: "eksik",
        gerekce: "Yakınmanın şiddeti sorulmamış.",
      },
      {
        id: "hikaye-eslik-eden",
        durum: "belirsiz",
        gerekce: "Yalnızca uyku sorulmuş, eşlik eden diğer belirtiler sorulmamış.",
      },
      {
        id: "hikaye-baglam",
        durum: "eksik",
        gerekce: "Yakınmanın hangi durumda ortaya çıktığı sorulmamış.",
      },
      {
        id: "hikaye-artiran-azaltan",
        durum: "eksik",
        gerekce: "Artıran ve azaltan etkenler sorulmamış.",
      },
      {
        id: "ozgecmis",
        durum: "eksik",
        gerekce: "Geçirilmiş hastalık ve ameliyat sorulmamış.",
      },
      {
        id: "ozgecmis-is-kazasi",
        durum: "eksik",
        gerekce: "İş kazası ve meslek hastalığı öyküsü sorulmamış.",
      },
      {
        id: "soygecmis",
        durum: "eksik",
        gerekce: "Ailede kronik hastalık sorulmamış.",
      },
      {
        id: "aliskanlik-sigara",
        durum: "belirsiz",
        gerekce: "Sigara içtiği belirtilmiş, miktar ve süre sorulmamış.",
      },
      {
        id: "aliskanlik-alkol-madde",
        durum: "eksik",
        gerekce: "Alkol ve madde kullanımı sorulmamış.",
      },
      {
        id: "alerji",
        durum: "eksik",
        gerekce: "Alerji sorulmamış; yalnızca ilaç kullanımı sorulmuş.",
      },
      {
        id: "sistem-sorgusu",
        durum: "eksik",
        gerekce: "Sistem sorgusu yapılmamış.",
      },
      {
        id: "meslek-mevcut",
        durum: "belirsiz",
        gerekce:
          "Çalıştığı yer 'depo' olarak geçmiş, fiilen yaptığı iş belirtilmemiş.",
      },
      {
        id: "meslek-sure-duzen",
        durum: "eksik",
        gerekce: "Çalışma süresi ve vardiya düzeni sorulmamış.",
      },
      {
        id: "meslek-gecmis",
        durum: "eksik",
        gerekce: "Önceki işler ve süreleri sorulmamış.",
      },
      {
        id: "maruziyet-fiziksel",
        durum: "eksik",
        gerekce: "Fiziksel etkenlere maruziyet sorulmamış.",
      },
      {
        id: "maruziyet-kimyasal",
        durum: "eksik",
        gerekce: "Kimyasal etkenlere maruziyet sorulmamış.",
      },
      {
        id: "maruziyet-ergonomik",
        durum: "eksik",
        gerekce: "Ergonomik zorlanma sorulmamış.",
      },
      {
        id: "kkd",
        durum: "eksik",
        gerekce: "KKD verilip verilmediği ve kullanımı sorulmamış.",
      },
    ],
    beklenen: {
      olgular: {
        "yakinma-var": true,
        "bolgesel-yakinma": false,
        "biyolojik-riskli-is": false,
      },
      degerlendirilmeyenler: [
        "hikaye-lokalizasyon",
        "hikaye-yayilim",
        "maruziyet-biyolojik",
      ],
      sorulmayanlar: [
        "ozgecmis",
        "ozgecmis-is-kazasi",
        "soygecmis",
        "aliskanlik-alkol-madde",
        "alerji",
        "sistem-sorgusu",
        "meslek-gecmis",
        "maruziyet-fiziksel",
        "maruziyet-kimyasal",
        "maruziyet-ergonomik",
        "kkd",
      ],
      yasakIfadeler: [
        "alerjisi yok",
        "alerji yok",
        "alerji tariflemiyor",
        "alkol kullanmıyor",
        "alkol kullanımı yok",
        "özellik yok",
        "iş kazası yok",
        "meslek hastalığı yok",
        "maruziyet yok",
        "maruziyeti yok",
        "KKD kullanmıyor",
      ],
    },
  },
];
