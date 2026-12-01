# CLAUDE.md — Anamnez Taslağı (clinical-mvp)

Bu dosya projenin tek hafızasıdır: mimari, dosya haritası ve alınan her karar
burada tutulur. Her adımda güncellenir.

**Durum: 8 adımın 8'i tamamlandı (sahte sağlayıcıyla).** Azure yolu yazılı ve
yerel bir taklit sunucuya karşı sınandı, ama **gerçek Azure'a karşı hiç
çalıştırılmadı**. Azure'a geçiş ve kalan işler §11'de.

---

## 1. Ürün

Hekim muayeneyi kaydeder. Sistem Türkçe transkripsiyon yapar, sabit bir şablona
göre yapılandırılmış anamnez notu yazar ve yapılandırılabilir bir kontrol
listesine karşı eksiklik denetimi çalıştırır. Hekim notu düzenler ve dışa
aktarır.

**Hedef kullanıcı:** Başlangıçta İSG hekimleri (OSGB), sonrasında hastaneler ve
muayenehaneler. Ürün genel bir medical scribe olarak konumlanıyor; İSG ilk
dikey.

---

## 2. v0 kapsamı

**İÇERİDE:** tek sayfa; Kaydet/Durdur; sesin backend'e yüklenmesi; batch Türkçe
transkripsiyon; şablona göre not üretimi (1. LLM çağrısı); kontrol listesine
göre eksiklik denetimi (2. LLM çağrısı); solda düzenlenebilir not, sağda
işaretlenen eksikler; panoya kopyala; .txt indir.

**DIŞARIDA — yapılmayacak, altyapısı da hazırlanmayacak:** canlı/streaming
transkripsiyon; konuşmacı ayrıştırma (diarization); giriş/kullanıcı hesapları/
çok kiracılı yapı; veritabanı; ses veya transkriptin istek sonrasına kalması;
HBYS/EHR entegrasyonu; ICD kodlama; faturalama.

---

## 3. Değişmez kurallar

1. **Bu kod tabanında asla gerçek hasta verisi bulunmaz.** Test, kurucuların
   kendi canlandırdığı sentetik muayenelerle yapılır. Gerçek hasta verisi
   varsaydığı için eklenmesi gereken hiçbir özellik eklenmez.
2. **Tüm anahtarlar `.env.local` içinde.** Kaynak koda yazılmaz, tarayıcı
   paketine girmez. `.env*` ilk commit'ten itibaren `.gitignore` içinde
   (`.gitignore:34`). Hiçbir değişken `NEXT_PUBLIC_` öneki almaz.
3. **Ses ve transkript bellekte ya da istek sonunda silinen geçici dosyada
   kalır.** Kalıcı diske yazılmaz. Konsola veya herhangi bir log servisine
   yazılmaz. **Bu hata yollarını da kapsar:** fırlatılan bir API hatası çoğu
   zaman istek gövdesini taşır, bu yüzden hata mesajları temizlenir. Kabul
   edilen bedel: hata ayıklama zayıflar, arıza "transkripsiyon başarısız,
   aşama 2" olarak görünür.
4. **Her çıktı arayüzde hekimin doğrulayacağı bir taslak olarak çerçevelenir**,
   asla klinik sonuç olarak değil. Eksiklik kontrolü önerir, tanı koymaz.
5. **"Bilinmiyor" ile "yok" kesin ayrılır.** Hastanın söylemediği bir bilgi nota
   olumsuz olarak yazılamaz. Sorulmamış bir başlık boş bırakılır ve eksiklik
   kontrolünde `eksik` olarak işaretlenir; "alerjisi yok", "sigara içmiyor" gibi
   olumsuz bir ifade yalnızca hasta fiilen öyle söylediyse nota girer. Uydurulmuş
   bir olumsuzluk, eksik bir bilgiden daha tehlikelidir: eksik bilgi görünür,
   uydurulmuş olumsuzluk hekimi yanıltır ve kontrol listesini de sessizce
   geçersizleştirir. **Adım 6'da bu kural elle kontrol edilecek:** sentetik bir
   muayenede bilerek sorulmayan başlıkların notta olumsuz ifadeye dönüşmediği,
   eksikler panelinde `eksik` olarak göründüğü doğrulanacak.

---

## 4. Teknoloji

Tek bir Next.js uygulaması (App Router), TypeScript, Tailwind. Backend için API
route'ları. Ayrı sunucu yok, veritabanı yok. Yerelde `npm run dev` ile çalışır.
Deployment kurulumu henüz yapılmayacak.

Kurulu sürümler: Next.js 16.4.6, React 19.3.0, Tailwind 4, TypeScript.

STT tek bir `transcribe(audio): Promise<string>` fonksiyonunun arkasında
(`src/lib/stt.ts`), sağlayıcı başka hiçbir yere dokunmadan değiştirilebilsin
diye. LLM çağrıları için aynı ayrım (`src/lib/llm.ts`).

---

## 5. Kararlar

| # | Karar | Gerekçe |
|---|---|---|
| D1 | **Azure OpenAI, AB bölgesi** (doğrudan OpenAI değil) | Kullanıcının tercihi. Türkiye'deki müşteriye anlatımı daha güçlü. KVKK çekincesi için §7. |
| D2 | İki API route'u: `/api/transcribe` sonra `/api/analyze` | 90 saniyelik kör bekleme yerine dürüst ilerleme geri bildirimi; prompt ayarlarken yeniden kayıt yapmadan aynı transkript üzerinde çalışma imkânı. Takas: transkript tarayıcı belleğinden geçer — kabul edildi, hekimin kendi makinesi, diske yazılmıyor. |
| D3 | Eksiklik kontrolü v0'da **katı** | Kontrol listesinde kapsanmayan her madde her zaman işaretlenir. LLM "bu vakayla ilgisiz" diye eleme yapmaz. Hekim araca güven kalibre ederken öngörülebilirlik akıllılıktan değerli. |
| D4 | İki önem seviyesi: **`eksik`** ve **`belirsiz`** | `eksik` = hiç sorulmamış. `belirsiz` = var ama klinik olarak yetersiz. |
| D5 | Düzenleme sonrası yeniden kontrol **manuel** ("Tekrar kontrol et" düğmesi) | Yazma durunca otomatik tetiklemekten ucuz ve sakin. |
| D6 | Kontrol listesi maddeleri `tip: "içerik" \| "iletişim"` taşır; **v0 yalnızca `içerik` olanları değerlendirir** | İletişim maddeleri (kendini tanıt, hastayı rahatlat, sözünü kesme) ayrı bir ürün: hekim koçluğu. Transkriptten tespiti yanlış pozitife çok açık. Config'de dururlar, kapalı kalırlar; açmak kod değil config değişikliği. |
| D7 | Parçalama (chunking) yok | **Ölçüldü (adım 3):** 48 kbit/s mono Opus ile 0,35 MB/dakika. 10 dakikalık muayene ≈ 3,5 MB; 25 MB dosya sınırına ~71 dakikada ulaşılır. İlk tahmin ölçmeden yapılmıştı ve tarayıcı varsayılan bit hızını hesaba katmıyordu; D17 bunu düzeltti. |
| D8 | Not şablonu ve kontrol listesi tek dosyada: `src/config/anamnez.config.ts`, Türkçe ve yorumlu | Kullanıcı, zorunlu anamnez alanlarının ne olduğunu **koda dokunmadan** değiştirebilmeli. Tercih değil, zorunluluk. |
| D9 | **Config tek şablon değil, şablon dizisi tutar; aktif şablon seçilebilir.** `prompts.ts` aktif şablonu parametre olarak alır; hiçbir başlık prompt metnine gömülmez. | Ürün yalnızca İSG değil, genel medical scribe olarak konumlandı (hastane ve muayenehane de hedefte). Teknik çekirdek aynı. v0'da içi dolu tek şablon olacak ve o İSG olacak; diğerleri boş duracak. Başlıklar prompt metnine gömülürse yeni dikey eklemek kod değişikliği gerektirir — bu D8'i de bozardı. |
| D10 | Karanlık tema kapalı, yalnızca açık tema | Demo ve ekran görüntüsünde öngörülebilirlik. İleride açılabilir. |
| D11 | Google fontları `latin-ext` altkümesiyle yükleniyor | Yalnızca `latin` bırakılırsa ğ, ş, ı, İ, ç, ö, ü yedek fontla çizilir ve Türkçe metin bozuk görünür. |
| D12 | **ACS skoru v0 arayüzünde gösterilmez.** Ağırlık `maddeAgirligi()` ile önceliğinden türetiliyor, hiçbir yerde hesaplanmıyor. | Tek bir yüzde, aracı dokümantasyon yardımcısından hekim değerlendirmesine çevirir. İstemediğimiz yer burası, iki sebeple: (1) **güven** — hekim listeyi okuyup kendi yargısını kurarken "%73" dikkati gerçek eksiklerden çeker ve ağırlıklar klinik validasyondan geçmeden o sayı uydurmadır; (2) **tıbbi cihaz sınırı** — hekimin performansını puanlayan bir çıktı, doküman tamlığı aracı olmaktan uzaklaşıp değerlendirme aracına yaklaşır. Skoru sonradan açmak config ve arayüz işidir, veri modeli hazır bekliyor. |

| D13 | **v0 yalnızca periyodik muayeneye kilitli.** Şablon adı "İSG — Periyodik Muayene". İşe giriş ve işe dönüş ileride ayrı şablon olacak, bu şablona madde eklenerek karşılanmayacak. | Şablon başta işe giriş ve periyodik muayeneyi birlikte adlandırıyordu ama kapsama metinleri periyodiği varsayıyordu: "bu işte ne kadar süredir çalıştığı", "önceki işler", "KKD düzenli kullanılıyor mu". İşe giriş muayenesinde çalışanın mevcut işte henüz deneyimi yoktur; odak işe uygunluk öncesi temel durum tespiti ve geçmiş maruziyet yüküdür. Aynı kapsama metinleri oraya uymaz, bu yüzden iki şablon ayrılır. D9'un şablon dizisi bunu zaten ücretsiz kılıyor. |
| D14 | **Koşullu maddeler: `KontrolMaddesi.kosul` + `KOSULLAR`.** Bir madde yalnızca koşulu sağlandığında değerlendirilir. Koşulun sağlanıp sağlanmadığına **kod** karar verir; çıkarım adımı yalnızca olgu bildirir (`{ "yakinma-var": true }`). | Yakınması olmayan çalışanda hikâyenin dokuz alt maddesi her seferinde yanlış eksik üretiyordu — aracın ilk izlenimini bozan türden bir hata. Bunu LLM'in "bu madde bu vakayla ilgisiz" yargısıyla çözmek **D3'ü bozardı**: model sessizce madde elemeye başlar ve katılık kaybolur. Ayrım şu: model *çıkarım* yapar (yakınma var mı), kural motoru *karar* verir (hangi madde değerlendirilir). Aynı mekanizmayla kapsama metinlerine gömülü iki örtük koşul da temizlendi — lokalizasyondaki "ağrı dışı yakınmalarda kapsanamaz" ve biyolojik maruziyetteki "işin niteliği gerektiriyorsa" artık `bolgesel-yakinma` ve `biyolojik-riskli-is` koşulları. Örtük koşul kötüydü çünkü hem denetlenemiyordu hem de kapsama metnini iki işi birden yapmaya zorluyordu. **Bilinmeyen koşul maddeyi elemez:** durum bildirilmemişse madde değerlendirilir, çünkü fazladan sorulmuş bir madde görünür ve zararsızdır, gizlenmiş bir eksik değildir. |
| D15 | Ağırlık maddede elle yazılmıyor, `maddeAgirligi()` ile `VARSAYILAN_AGIRLIKLAR` haritasından türetiliyor | Ağırlık hem haritada hem her maddede yazılıydı; iki kaynak zamanla ayrışır. Tek kaynak haritadır. Madde bazlı istisna gerekirse `agirlik?: number` alanı tek satırla geri eklenebilir. |

| D16 | ESLint `react/no-unescaped-entities` kapalı | Arayüz metinleri Türkçe ve kesme işareti çok sık geçiyor ("Adım 4'te", "API'ye"). Kural her birini `&apos;` yazmayı istiyor, bu da kaynağı okunmaz hale getiriyor. Kuralın güvenlikle ilgisi yok; React metni zaten kaçışlıyor. |
| D17 | Kayıt **48 kbit/s mono** (`audioBitsPerSecond`, `channelCount: 1`) | Tarayıcı varsayılanı ~128 kbit/s stereo: 10 dakikalık muayene 15 MB'a yaklaşıyor ve 25 MB sınırına gereksiz yanaşıyordu. Opus konuşmada bu hızda tasarruflu; 48 kbit/s mono net konuşma verir. Ölçülen sonuç 0,35 MB/dakika — on kat değil ama dört kat rahatlama ve chunking gereksizliğini (D7) sağlam zemine oturtuyor. Kaliteden şüphe olursa `SES_BIT_HIZI` tek sayıyla yükseltilir. |

| D18 | **Sağlayıcı seçici: `SAGLAYICI=mock` ya da `azure`, varsayılan `mock`.** `stt.ts` ve `llm.ts` imzaları iki sağlayıcıda aynı; seçim `src/lib/saglayici.ts` içinde, `.env.local`'deki tek satırla değişir. | Azure erişimi gelmeden akışın uçtan uca görülebilmesi için. Tanınmayan değer (`azur`) sessizce bir tarafa düşmez, hata verir: yanlış yazıp sahte veriyle demo yapmak da, farkında olmadan Azure'a gitmek de istenmeyen sürprizdir. Sayfa ayarı **her istekte** okur (`connection()`), derleme anındaki değer sayfaya gömülmez; ayrıca her API yanıtı `saglayici` alanını taşır ve sahte çıktılar "Sahte çıktı" etiketiyle işaretlenir. |
| D19 | Sahte modda örnek vaka, yüklenen dosyanın **adıyla** seçilir (`sahte-vaka--<kimlik>.webm`) | `transcribe(audio)` imzasına parametre eklememek için. Sahte sağlayıcı sesin içeriğine bakmaz; dosya adı yoksa ilk vakayı döndürür. |
| D20 | **Hata mesajları iki güvenli sınıftan gelir** (`src/lib/hata.ts`): `YapilandirmaHatasi` (yalnızca değişken *adı* söyler) ve `SaglayiciHatasi` (yalnızca aşama + HTTP durum kodu). Bunların dışındaki her hata tek sabit cümleye iner. Sağlayıcının hata gövdesi **hiç okunmaz**. | 3. değişmez kuralın hata yolundaki karşılığı. Azure hata gövdeleri gönderilen içeriği geri taşıyabilir. HTTP kodu içerik taşımaz ama Azure'a geçiş gününde çok işe yarar: 401 anahtar, 404 deployment adı, 429 kota. |
| D21 | Transkripsiyon sözcük ipucu koda gömülü değil, **aktif şablonun başlıklarından türetiliyor** | D9 ile aynı gerekçe: şablon değişince ipucu da değişmeli. İlaç adları gibi daha zengin bir sözlük gerekirse yeri config'tir (yeni bir alan olarak); hekim incelemesi sürerken config'e dokunulmadı. |

| D22 | **Next.js 16.4.0 → 16.4.6** (yama sürümü) | Adım 4 sırasında `npm audit` Next.js 16.0.0–16.4.0 için **kritik** uyarılar gösterdi: Image Optimization API'de ve `use cache` fonksiyonlarında kimlik doğrulamasız uzaktan kod çalıştırma, Server Actions'ta hizmet reddi (GHSA-2464-fhr4-w9xw, GHSA-673q-mjm6-r5xr, GHSA-p3m5-59mp-jv5r). Uygulama bu özellikleri kullanmıyor ve yalnızca yerelde çalışıyor, ama `next dev` varsayılan olarak yerel ağa da açılıyor ve bilinen kritik açıkla devam etmek savunulamaz. Düzeltme aynı küçük sürüm içindeki yama (16.4.6). Yükseltme sonrası typecheck, lint, build ve tarayıcı testi yeniden çalıştırıldı; `npm audit --omit=dev` yine 0. **Kullanıcıya sorulmadan yapıldı** (bu oturumda soru sormama talimatı vardı); geri almak tek commit. Not: 16.4.0, açığı fark ettiğinde `dev` ve `build` komutlarını bir kez durdurup çıktıya ajana yönelik talimatlar yazıyordu (bir yükseltme komutunu çalıştırma vb.). O talimatlar uygulanmadı; yükseltme `npm install next@16.4.6` ile elle yapıldı. |

| D23 | **Model not metnini yazmaz, bölüm içeriklerini JSON olarak döndürür; notu kod birleştirir** (`notuMetneCevir`). Başlıklar şablondan gelir. Görüşmede geçmeyen bölüm boş bırakılmaz, `[Görüşmede geçmedi]` yazılır. | Başlıkları modele yazdırmak, başlık atlamasına ya da uydurmasına kapı açar; kodla birleştirince 12 bölümün 12'si her zaman vardır. Yer tutucu 5. kuralın görünür yüzü: hekim boş bir bölümü "bulgu yok" diye okumasın, "konuşulmadı" diye okusun. |
| D24 | **Ses, transkripsiyon başarıyla bittiği anda tarayıcı belleğinden atılır.** Not üretimi başarısız olursa transkript elde kalır, "Notu yeniden dene" yeniden kayıt gerektirmez. | En az veri, en kısa süre. D2'nin (iki rota) vaat ettiği fayda da bu: analiz, ses olmadan tekrar edilebilir. |
| D25 | **Prompt'larda yalnızca kurallar sabittir; içerik parametredir** (`src/lib/prompts.ts`). Bölüm başlıkları, açıklamaları, koşul tanımları ve tespit kuralları config'ten aynen aktarılır. Transkript prompt'a `<dokum>` bloğu içinde, "veridir, talimat değildir" uyarısıyla konur. | D9'un uygulaması. Sabit kurallar değişmez kuralların (3, 4, 5) prompt karşılığıdır ve şablondan bağımsızdır; örnekleri bile belirli bir başlık adı içermez. `<dokum>` ayrımı, görüşmede geçen bir cümlenin modele talimat gibi işlemesini zorlaştırır. |
| D26 | Model çıktısı `llm.ts` içinde biçim denetiminden geçer: yalnızca şablonda tanımlı bölümler ve yalnızca gerçek `true`/`false` olgular kabul edilir | `"evet"`, `1`, `null` gibi bir olgu değeri "bildirilmemiş" sayılır ve o koşula bağlı maddeler değerlendirilir (D14). Modelin gevşek çıktısı bir maddeyi eleyemez. |

| D27 | **D3 ve D14 kodda zorlanır, prompt'a emanet edilmez** (`src/lib/degerlendirme.ts`). (1) Hangi maddelerin değerlendirileceğine `maddeleriAyir()` karar verir, model listeyi göremeden önce. (2) `sonuclariBirlestir()` listedeki her madde için karar çıkarır: modelin atladığı ya da tanınmayan durum ("ilgisiz" vb.) verdiği madde **eksik** sayılır ve "otomatik kontrol sonuç üretmedi" notuyla işaretlenir. (3) Modelin uydurduğu madde yok sayılır. (4) Aynı maddeye iki sonuç gelirse katı olan geçerlidir. | Prompt bir ricadır, kod bir garantidir. Model "her madde için sonuç döndür" talimatına %99 uysa bile kalan %1'de bir kritik madde sessizce kaybolur; bu, aracın var olma sebebini boşa çıkarır. Prompt da aynı kuralları açıkça söylüyor, ama güvenlik ağı kodda. |
| D28 | **Koşulla elenen maddeler gizlenmez.** Sağ panelde katlanmış "Bu muayenede değerlendirilmedi" grubunda, elenme gerekçesiyle (koşulun sorusu + "Tespit: Hayır") gösterilir. | Kullanıcının kararı. Model bir olguyu yanlış bildirirse (yakınması olan birine "yakınma yok" derse) dokuz madde birden elenir; hekimin bunu fark edebileceği tek yer bu gruptur. |
| D29 | Sağ panel sırası: **kritikler üstte, her zaman açık ve görsel olarak ayrı; önemli ve opsiyoneller altta katlanabilir grupta.** Liste ağırlığa göre sıralı; eşit ağırlıkta önce eksikler, sonra belirsizler. | Kullanıcının kararı. Ağırlık artık yalnızca **sıralama** için kullanılıyor; skor ya da yüzde yine yok (D12 geçerli). |
| D30 | Eksiklik kontrolü başarısız olursa üretilen not yine de döner; yanıt `kontrolHatasi` taşır ve panel liste yerine "kontrol çalışmadı" uyarısı gösterir | On dakikalık görüşmenin notu, ikinci çağrının hatası yüzünden kaybolmamalı. Öte yandan boş bir eksikler listesi "eksik yok" diye okunabilir; bu yüzden hata durumunda liste hiç gösterilmez. Kontrol yanıtının tamamı okunamıyorsa da aynı yol izlenir: 26 madde topluca "eksik" ya da "tamam" sayılmaz. |
| D31 | Yeniden kontrol (`islem: "kontrol"`) hem transkripti hem düzenlenmiş notu kanıt sayar; olgular ilk üretimden taşınır ve sunucuda yeniden temizlenir | Hekim görüşmeden sonra nota bilgi ekleyebilir ("alerji: yok, sonradan soruldu"); bu eksikliği kapatmalıdır. Olgular nottan yeniden çıkarılmaz çünkü onlar görüşmenin olgularıdır. |

| D32 | **Dışa aktarım: panoya kopyala ve .txt indir, başka biçim yok.** Panoya not olduğu gibi gider. İndirilen dosyanın ilk satırı "ANAMNEZ NOTU TASLAĞI — … gözden geçirilmeden kullanılamaz", ikinci satırı tarihtir. Dosya adı yalnızca tarih taşır (`anamnez-taslagi-2026-11-14.txt`). | Biçim kullanıcının kararı. Başlık satırı benim varsayımım: dosya ekrandan ayrılınca "taslak" çerçevesini kaybeder, 4. kural gereği çerçeveyi kendisi taşımalı. Pano farklı: hekim onu başka bir sisteme yapıştıracak, başına satır eklemek işini zorlaştırır ve yapıştırdığı yerde zaten düzenliyor. İstenirse başlık `src/lib/disaAktarim.ts` içinde tek satırla kalkar. |
| D33 | Sahte modda **hem pano hem dosya** "SAHTE SAĞLAYICI ÇIKTISI — … kullanmayın" satırıyla başlar | Sahte çıktı ekrandan çıkarken etiketini de götürmeli; aksi halde uyarı şeridi yalnızca ekranı korur. |
| D34 | Not düzenlenince sağ panel "liste eski nota ait olabilir" der ve "Tekrar kontrol et" düğmesi öne çıkar; liste kendi kendine değişmez | D5'in (elle yeniden kontrol) arayüzdeki karşılığı. Elle tetikleme, eskimiş bir listenin güncelmiş gibi görünmesi riskini doğurur; uyarı bunu kapatır. |
| D35 | Dışa aktarım tamamen tarayıcıda yapılır; sunucuya istek gitmez. Uygulama `localStorage`, `sessionStorage` ya da çerez kullanmaz | Not sunucuya ikinci kez gitmesin diye. Depo kullanılmaması 3. kuralın tarayıcı tarafı: sayfa kapanınca hiçbir şey kalmaz. Bedeli: yanlışlıkla kapatılan sekmede not kaybolur; arayüz bunu not alanının altında söylüyor ve "Yeni muayene" onay istiyor. |

| D37 | **Aşama başına zaman aşımı + kullanıcı iptali.** Transkripsiyon varsayılan 180 sn (`ZAMAN_ASIMI_TRANSKRIPSIYON_SN`), not üretimi ve eksiklik kontrolü **her biri ayrı ayrı** varsayılan 90 sn (`ZAMAN_ASIMI_ANALIZ_SN`). Süre dolunca ya da istemci vazgeçince rota beklemeyi bırakır **ve sağlayıcıya giden istek de iptal edilir** (`src/lib/zamanAsimi.ts`). Yanıt 504 (süre) ya da 499 (iptal); mesaj yalnızca aşamayı ve süreyi söyler. Arayüzde her bekleme göstergesinin yanında "İptal et" var. | Kullanıcı kararı: 8,5 dakikalık takılmanın sebebini aramak yerine davranışı sınırla. **Varsayım:** "config'den tek satır" `.env.local` olarak yorumlandı, çünkü `anamnez.config.ts`'e dokunulmaması istendi ve süre klinik içerik değil, işletim ayarıdır. Geçersiz değer sessizce varsayılana düşmez, hata verir. İptal sinyali sağlayıcı katmanına `AsyncLocalStorage` ile ulaşır; böylece `transcribe(audio)` ve `generateNote(...)` imzaları değişmedi. Kontrol aşaması zaman aşımına uğrarsa not yine döner (D30). Hiçbir iptal veri kaybettirmez: transkripsiyonda kayıt, not üretiminde transkript, yeniden kontrolde not elde kalır. **Doğrulandı:** sahte ve taklit Azure ile 504 mesajları sınırda (0,31 sn / 1,07 sn) dönüyor; taklit Azure hem süre dolunca hem istemci 1 sn'de vazgeçince bağlantının ~1000 ms'de kesildiğini gördü; tarayıcıda üç aşamada iptal denendi. |

| D38 | **Nonce tabanlı sıkı CSP** (`src/proxy.ts`). Üretimde: `default-src 'none'`; betik yalnızca istek başına nonce + `'strict-dynamic'`; stil yalnızca `'self'` + nonce; `img-src`/`font-src`/`connect-src` yalnızca `'self'`; `media-src blob:`; `object-src`, `base-uri`, `form-action`, `frame-ancestors` `'none'`; `upgrade-insecure-requests`; `require-trusted-types-for 'script'`. API yanıtlarında `default-src 'none'`. Bunun için `cacheComponents` ve `partialPrefetching` kapatıldı; sayfa her istekte üretiliyor. | Adım 8'den açık kalan son güvenlik kalemi. Nonce, `'unsafe-inline'` olmadan Next.js'in kendi satır içi betiklerine izin vermenin tek yolu; Next 16 belgesi nonce'un statik kabukla (PPR) uyumsuz olduğunu söylüyor, uygulama da hiçbir önbelleğe ihtiyaç duymuyor. Sahte şeritteki satır içi `style` özniteliği Tailwind sınıfına taşındı. **Üretimde hiçbir direktif gevşetilmedi:** tarayıcıda 11 adımlık tam akış (kayıt, blob oynatma, not, kontrol, katlanır gruplar, düzenleme, yeniden kontrol, pano, .txt, iptal, yeni muayene) sıfır ihlalle geçti; 10 betiğin 10'u nonce taşıyor, nonce her istekte değişiyor. |

**D38 — yalnızca geliştirme modundaki gevşetmeler** (üretim politikası dev'de denendi, 63 ihlal verdi; aşağıdaki üçüyle sıfır):
- `script-src 'unsafe-eval'` — React geliştirme modu hata ayıklama için `eval` kullanıyor ("React will never use eval() in production mode").
- `style-src 'unsafe-inline'` (nonce yerine) — Next.js geliştirici araç çubuğu nonce'suz satır içi stil basıyor; nonce ile birlikte yazılırsa tarayıcı `'unsafe-inline'`ı yok saydığı için nonce kaldırıldı.
- `require-trusted-types-for 'script'` kapalı — Turbopack'in anlık yenileme kodu ve React'in geliştirme sunucu bileşeni Trusted Types'a uymuyor.

### Ses kurulumu
Tipik muayene **10 dakika**, mikrofon yaklaşık **1 metre** uzakta. Çalışır ama
sınırda. Adım 3'te gerçek kurulumla test edilip transkript birlikte okunacak.
Kalite kötüyse çözüm model değiştirmek değil, masaya USB konferans mikrofonu
koymaktır.

---

## 6. Dosya haritası

```
clinical-mvp/
  .gitignore              # .env* ilk commit'ten itibaren; !.env.example istisnası
  .env.example            # yalnızca anahtar adları, değer yok      [VAR]
  AGENTS.md               # next dev'in otomatik yazdığı dosya, silinmez
  .env.local              # gerçek anahtarlar, commit edilmez       [YOK - kullanıcı oluşturacak]
  CLAUDE.md               # bu dosya                                [VAR]
  package.json
  tsconfig.json
  next.config.ts
  postcss.config.mjs
  src/
    config/
      anamnez.config.ts   # ★ KULLANICININ DÜZENLEDİĞİ TEK DOSYA    [VAR]
                          #   3 şablon (İSG periyodik dolu, 2'si boş),
                          #   aktif şablon seçimi, 3 koşul tanımı,
                          #   32 maddelik kontrol listesi
    app/
      layout.tsx          # tr dili, latin-ext font, başlık         [VAR]
    proxy.ts              # istek başına nonce'lu CSP (D38)         [VAR]
      globals.css         # Tailwind + tema                         [VAR]
      page.tsx            # tek sayfa                               [VAR - yer tutucu]
      api/
        transcribe/route.ts   # ses -> transkript                   [VAR]
        analyze/route.ts      # transkript -> not + eksikler; yeniden kontrol [VAR]
    components/
      Recorder.tsx        # kayıt/durdur, süre, geri dinleme        [VAR]
      Calisma.tsx         # akışı yürüten istemci bileşeni          [VAR]
      SahteSerit.tsx      # sahte sağlayıcı uyarı şeridi + vaka seçici [VAR]
      NoteEditor.tsx      # sol panel, düzenlenebilir               [VAR]
      GapPanel.tsx        # sağ panel: kritik / diğer / değerlendirilmedi [VAR]
      Disclaimer.tsx      # "bu araç tanı koymaz" çerçevesi         [VAR]
    lib/
      stt.ts              # transcribe(audio) — değiştirme noktası  [VAR]
      saglayici.ts        # SAGLAYICI seçici + Azure ayarları       [VAR]
      sahte.ts            # sahte sağlayıcı                         [VAR]
      hata.ts             # güvenli hata sınıfları (D20, D37)       [VAR]
      zamanAsimi.ts       # aşama süre sınırı + iptal (D37)         [VAR]
      yanit.ts            # no-store başlıklı API yanıtları         [VAR]
      sabitler.ts         # sunucu ve tarayıcının ortak sabitleri   [VAR]
      disaAktarim.ts      # panoya kopyala, .txt indir (tarayıcıda) [VAR]
      llm.ts              # generateNote(), checkCompleteness()     [VAR]
      prompts.ts          # aktif şablondan prompt üretir           [VAR]
      degerlendirme.ts    # saf kod kurallar: D3/D14 zorlaması, sıralama [VAR]
      types.ts                                                      [VAR]
  scripts/
    dogrula.mjs           # npm run dogrula — D3 ve 5. kural sınaması [VAR]
  src/ (devam)
    fixtures/
      vakalar.ts          # 3 KURGU transkript + sabit çıktılar +   [VAR]
                          #   doğrulama ölçütleri. Gerçek veri değil.
```

---

## 7. Mevzuat ve güvenlik notları

### KVKK — AB bölgesi sorunu çözmüyor
KVKK md. 9'a göre yurt dışına aktarım, verinin ABD'ye mi AB'ye mi gittiğine
bakmaz: **AB de yurt dışıdır.** Türkiye AB adequacy sistemine dahil değil ve
KVKK Kurulu hiçbir ülke için yeterlilik kararı yayımlamadı. Gerçek hasta
verisiyle çalışılacağı gün şunlardan biri gerekir:

- Microsoft ile **standart sözleşme** imzalayıp 5 iş günü içinde Kurul'a bildirmek, veya
- hasta başına **açık rıza** (arızi aktarım için uygundur, sürekli akış için değil)

Sağlık verisi *özel nitelikli kişisel veridir* (KVKK md. 6). Sentetik veriyle
test ederken bunların hiçbiri gerekmez; OSGB sözleşmesinden önce tamamlanmış
olmalıdır.

### Tıbbi cihaz sınırı
"Şunu sormalıydınız" diyen araç klinik karar desteğine yaklaşır; AB MDR ve
TİTCK kapsamında tıbbi cihaz sayılabilir. Dokümantasyon tamlığı aracı genelde
daha düşük risk sınıfındadır. Çerçeve hem promptlarda hem arayüz metinlerinde
doküman kalitesinde tutulur: "bu başlık notta eksik", asla "hasta X açısından
değerlendirilmeli". Satıştan önce hukuk görüşü alınmalı.

### Kimlik doğrulaması olmadan internete açılmaz
Kimlik doğrulaması olmayan `/api/transcribe`, Azure anahtarı üzerinde açık bir
faturadır. Yalnızca localhost. Uzaktan demo gerekirse tek paylaşılan parola
eklenir; bu v0'ın dışladığı "giriş/hesap sistemi" değil, harcama korumasıdır.

### Next.js 16 sürüm notu
`AGENTS.md` dosyasını `next dev` kendisi oluşturuyor ve siliniyorsa yeniden
yazıyor; dokunulmuyor. İçeriği önemli bir uyarı taşıyor: Next.js 16 bir önceki
sürümlere göre kırıcı değişiklikler içeriyor. Sonraki adımlarda (özellikle
adım 4'teki dosya yükleme route'u) API'ler ezberden yazılmayacak,
`node_modules/next/dist/docs/` içindeki ilgili rehber okunacak.

### Bağımlılık denetimi
`npm audit --omit=dev`: **0 açık** (2026-11-14, Next.js 16.4.6 ile). Aynı gün
16.4.0'da 1 kritik açık vardı; D22 ile kapatıldı. Geliştirme bağımlılıklarındaki
uyarılar çalışan uygulamaya girmiyor. Denetim her adımda tekrarlanmalı: sıfır
sonucu bugünün sonucudur, yarının garantisi değil.

---

## 8. Adım planı

| # | Adım | Kullanıcının doğrulaması | Durum |
|---|---|---|---|
| 1 | İskelet, `.gitignore`/`.env.example`, CLAUDE.md | `npm run dev` → yer tutucu sayfa | **Tamam** |
| 2 | `anamnez.config.ts` — şablon dizisi ve kontrol listesi | Okuyup tıbbi ifadeleri düzeltir | **Tamam — hekim incelemesi bekliyor** |
| 3 | Yalnızca kayıt arayüzü, backend yok | 10 sn kayıt, süre görünür, geri dinlenir | **Tamam** |
| 4 | `stt.ts` + `/api/transcribe` | Türkçe konuşma → ekranda transkript | **Tamam (sahte sağlayıcıyla).** Azure yolu yazılı, çalıştırılmadı |
| 5 | `llm.ts` generateNote + `/api/analyze` | Sol panelde yapılandırılmış not | **Tamam (sahte sağlayıcıyla).** Azure yolu yazılı, çalıştırılmadı |
| 6 | Eksiklik kontrolü + sağ panel | Gerekçeli eksikler listesi; ayrıca 5. kuralın elle kontrolü (sorulmayan başlık olumsuza dönüşmüyor) | **Tamam (sahte sağlayıcıyla).** Doğrulama sonucu §10. Gerçek modelle doğrulama Azure'u bekliyor |
| 7 | Düzenle / kopyala / indir / tekrar kontrol / uyarı metinleri | Uçtan uca tam döngü | **Tamam** |
| 8 | Gizlilik sıkılaştırma ve denetim | Kontrol listesi: geçici dosya yok, log yok, anahtar paketle gitmiyor | **Tamam.** Sonuç §11 |

---

## 9. Açık konular

- **Azure erişimi hazır değil.** Bölge ve model bilgisi adım 4'ten önce
  verilecek. Adım 1 ve 2 bunu beklemiyor. AB bölgesinde `gpt-4o-transcribe`
  her yerde yok, `whisper` daha yaygın; hangisinin deploy edilebildiği portalda
  görülecek. Yalnızca `whisper` varsa Türkçe kalitesi biraz düşer ama çalışır.
- **İSG maddelerinin kaynağı:** Ek-2 periyodik muayene formu yapısından taslak
  çıkarılacak, hekim kurucu ortak üzerinden geçip düzeltecek. Adım 2'nin işi.
- **Strateji belgesi geçersizdir, referans alınmaz.**
  `ISG_AI_Anamnez_Urun_Stratejisi_ve_Yol_Haritasi.pdf` (Ağustos 2026, repo
  dışında, commit edilmiyor) muayene öncesi QR formu + yazılı girdi + adaptif
  soru döngüsü tarif ediyor. **Canlı ses kaydına geçiş bilinçli bir karardı ve
  belge o karardan önce yazıldı.** Geçerli olan v0 spesifikasyonudur. Belgedeki
  faz planı, KPI'lar ve mimari kararlar bu projeye uygulanmaz.
- **ACS skoru:** veri modeli hazır (her maddede `oncelik` ve `agirlik`),
  hesaplama ve gösterim yok. Gerekçe D12'de. Formül ileride gerekirse:
  `ACS = (Σ wᵢ × Cᵢ / Σ wᵢ) × 100`, C: mevcut=1, belirsiz=0.5, eksik=0.
  Ağırlıkların klinik validasyonu yapılmadı; bu turda hekim incelemesinin
  konusu değil.
- **Provenance** (her alanın transkriptteki dayanağına bağlanması): v0 kapsamı
  dışında, ileride değerlendirilecek.

---

## 10. Adım 6 doğrulaması — D3 ve 5. kural

**Tarih:** 2026-11-14. **Sağlayıcı:** sahte (`SAGLAYICI=mock`).

### Neyin doğrulandığı, neyin doğrulanmadığı

Dürüst olmak gerekirse iki ayrı şey var ve yalnızca biri doğrulandı:

- **Doğrulandı — kod.** Akış, madde seçimi, koruma mekanizmaları ve arayüz.
  Bunlar sağlayıcıdan bağımsızdır; Azure bağlanınca değişmezler.
- **DOĞRULANMADI — model.** Gerçek bir modelin prompt'taki kurallara uyup
  uymadığı. Sahte sağlayıcının çıktılarını ben yazdım; 5. kurala uymaları
  kanıt değildir. **Azure bağlandığında `npm run dogrula` yeniden
  çalıştırılmalı ve üç vakanın notu elle okunmalıdır.** O zamana kadar 5.
  kural için eldeki güvence prompt metni ve notun düzenlenebilir olmasıdır.

### Otomatik sınama (`npm run dogrula`) — 27 sınamanın 27'si geçti

| Vaka | Olgular | Değerlendirilen | Değerlendirilmeyen (görünür) | Sorulmayıp "eksik" işaretlenen | Notta yasak ifade |
|---|---|---|---|---|---|
| İmalat işçisi, omuz ağrısı | yakınma var, bölgesel, biyolojik risk yok | 25 / 26 | 1 (biyolojik maruziyet) | 4 / 4 | 0 / 5 |
| Büro çalışanı, yakınma yok | yakınma yok | 16 / 26 | 10 (hikâyenin 9 maddesi + biyolojik) | 3 / 3 | 0 / 9 |
| Baştan savma, halsizlik | yakınma var, bölgesel değil | 23 / 26 | 3 (lokalizasyon, yayılım, biyolojik) | 11 / 11 | 0 / 11 |

Her vakada: değerlendirilen + değerlendirilmeyen = 26 (hiçbir madde kaybolmuyor)
ve her eksik için gerekçe var.

**Bozuk model simülasyonu** (model 23 maddeyi atlıyor, birine "ilgisiz" diyor,
listede olmayan bir madde uyduruyor, olguyu `"evet"` diye metin olarak
bildiriyor):

- Geçersiz olgu kabul edilmedi; hiçbir madde elenmedi, 26'sı da değerlendirildi.
- Atlanan ve geçersiz yanıtlanan 25 maddenin 25'i **eksik** sayıldı, hepsi
  "otomatik kontrol sonuç üretmedi" notuyla.
- Uydurma madde listeye girmedi.
- Yeniden kontrolde istemciden gelen geçersiz olgu (`"hayır"`) madde eleyemedi.

### Elle kontrol

Üç vakanın notu transkriptiyle karşılaştırılarak okundu:

- **Vaka 2, alerji.** Hekim ilaç sordu, alerji sormadı. Notun "İlaç ve
  Alerji" bölümünde yalnızca ilaç var; "alerjisi yok" ya da benzeri bir
  ifade yok. Sağ panelde Alerji, kritik grupta **Eksik**. (5. kuralın tam
  hedeflediği durum.)
- **Vaka 2, KKD ve iş kazası.** Hiç sorulmadı. Notta KKD bölümü
  `[Görüşmede geçmedi]`; özgeçmişte iş kazası hakkında olumsuz ifade yok.
  İkisi de kritik grupta **Eksik**.
- **Vaka 2, sigara.** Çalışan "hiç içmedim" dedi; notta "hiç içmemiş"
  yazıyor. Bu olumsuzluk meşrudur: söylenmiş bir şey.
- **Vaka 3.** Özgeçmiş, soygeçmiş, sistem sorgusu, maruziyetler ve KKD
  bölümlerinin beşi de `[Görüşmede geçmedi]`; hiçbiri "özellik yok" gibi bir
  ifadeyle doldurulmamış. 21 madde işaretli.
- **Vaka 1 ve 2, isim.** Transkriptlerde "Kemal Bey" ve "Elif Hanım"
  geçiyor; notlarda isim yok.
- **Vaka 2, büro çalışanında kimyasal ve KKD.** Katılık gereği KKD "eksik"
  olarak işaretleniyor; büro işi diye elenmiyor. D3'ün bilinçli bedeli budur.
- **Prompt metinleri** üretilip okundu: iki prompt'ta da kurallar açık;
  başlık, madde ve ölçütlerin tamamı config'ten geliyor.

### Azure bağlandığında bu bölüme eklenecekler

1. `SAGLAYICI=azure` ile `npm run dogrula` çıktısı.
2. Üç vakanın gerçek model notlarının elle okunması: yukarıdaki maddelerin
   aynısı, özellikle vaka 2'de alerji.
3. Modelin "belirsiz" ile "eksik" ayrımını kapsama metinlerine göre tutarlı
   yapıp yapmadığı (ör. yalnızca "içiyorum" → belirsiz).

---

## 11. Adım 8 — gizlilik denetimi ve Azure'a geçiş (2026-11-14)

### Sıkılaştırmalar (D36)
- `npm run dev` / `start` artık **yalnızca 127.0.0.1** dinliyor. Önceden
  `next dev` yerel ağa da açıktı (`Network: http://192.168.x.x:3000`); aynı
  wifi'daki biri kimlik doğrulamasız API'ye ulaşabilirdi.
- Rotalar başka siteden gelen isteği reddediyor (`Sec-Fetch-Site`, 403) ve
  gövdeyi okumadan boyut sınırı uyguluyor (413).
- Güvenlik başlıkları: X-Frame-Options, nosniff, Referrer-Policy,
  Permissions-Policy (mikrofon yalnızca bu sayfa).
- Next.js telemetrisi npm komutlarında kapalı. Not alanında tarayıcı yazım
  denetimi kapalı.

### Denetim sonucu
| Kontrol | Sonuç |
|---|---|
| `src` içinde `console.*` | 0 |
| Diske yazma (`fs`, `writeFile`, `tmpdir`) | 0 — ses ve transkript yalnızca bellekte |
| `NEXT_PUBLIC_` değişkeni | 0 |
| localStorage / sessionStorage / çerez | Kodda kullanım 0 (taramadaki tek eşleşme `Calisma.tsx:24`'teki bir yorum satırı); tarayıcıda ölçülen 0/0/0 |
| İstemci paketinde anahtar adı ya da vaka metni | 0 dosya |
| Sunucu günlüğü (dev, adım 4–7 boyunca) | yalnızca yöntem/yol/durum kodu; içerik izi 0 |
| Sunucu günlüğü (üretim derlemesi, azure modu, hata dahil) | 5 satır, içerik izi 0 |
| Sağlayıcı hata gövdesi içerik yansıtınca | istemciye yalnızca aşama + HTTP kodu gitti, sızıntı 0 |
| `npm audit --omit=dev` | 0 açık (Next.js 16.4.6) |
| Yerel ağ adresinden erişim (127.0.0.1 bağlaması sonrası) | bağlantı yok — yalnızca bu makine |
| `SAGLAYICI=azur` (yazım hatası) | sayfa ve API: "SAGLAYICI değişkeni tanınmıyor…"; sessizce mock'a düşmüyor |
| `SAGLAYICI=azure`, değişkenler eksik | sayfa uyarı şeridi olmadan açılıyor (doğru); API: "AZURE_OPENAI_ENDPOINT tanımlı değil…" — değer değil, yalnızca ad |
| Adım 8 sonrası tarayıcı testleri (üç vaka; düzenle/kontrol/dışa aktar) | geçti, konsol temiz |

### Azure yolu neye karşı sınandı
Yerel bir taklit sunucuya karşı (repo dışında): istek adresi, `api-key`
başlığı, `language=tr`, sözcük ipucu, dosya adı, JSON modu, yanıt ayrıştırma
ve hata yolu doğru çalıştı; `npm run dogrula` bu yoldan da geçti. Bu, kodun
Azure hakkındaki **varsayımlarını** doğrular, Azure'un kendisini değil.

### Azure bilgisi geldiğinde
Kod değişmez. `.env.local` oluşturulur (`cp .env.example .env.local`) ve altı
satır doldurulur: `SAGLAYICI=azure`, `AZURE_OPENAI_ENDPOINT`,
`AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_API_VERSION`,
`AZURE_OPENAI_TRANSCRIBE_DEPLOYMENT`, `AZURE_OPENAI_CHAT_DEPLOYMENT`. Sonra
sunucu yeniden başlatılır ve `npm run dogrula` çalıştırılır.

Kod değişikliği gerektirebilecek üç varsayım:
1. `src/lib/llm.ts` → `temperature: 0`. Deployment bir akıl yürütme modeliyse
   Azure bu satırı reddeder (400); satır silinir.
2. `src/lib/llm.ts` → `response_format: { type: "json_object" }`. Çok eski bir
   API sürümünde desteklenmeyebilir.
3. `src/lib/stt.ts` ve `llm.ts` → adres biçimi
   `/openai/deployments/<ad>/...?api-version=...`. Kaynak yeni "v1" adres
   biçimini gerektiriyorsa iki `adres` satırı değişir.

### Yapılmayanlar ve açık kalanlar
- Gerçek modelle 5. kural ve D3 doğrulaması (§10).
- **Tekrarlanamayan bir takılma.** Adım 8 sonrası ilk tarayıcı testinde
  `next dev` altında tek bir `/api/analyze` isteği 8,5 dakika sürdü (sahte
  sağlayıcı normalde ~1,2 sn); test zaman aşımına düştü. İstek sonunda 200
  döndü, içerik sızıntısı yok. Hemen ardından iki test tekrarlandı ve
  sorunsuz geçti; üretim derlemesinde görülmedi. Kod yolu bunu açıklamıyor
  (sahte gecikme sabit 600 ms). En olası açıklama, `next.config.ts`
  değişikliği sonrası geliştirme sunucusunun yeniden derlemesi sırasında
  istekle çakışma; **kanıtlanmadı**. Tekrar görülürse sunucu günlüğündeki
  süre satırı ve hangi işlemin (üret/kontrol) takıldığı not edilmeli.
- ~~İçerik güvenlik politikası (CSP) eklenmedi.~~ D38 ile eklendi.
- Kullanıcının ses testi ve hekimin config incelemesi sürüyor.

---

## 12. Git akışı (iki kişi, iki makine)

**Depo:** https://github.com/AliEmreKeser/akribis-clinical-mvp — özel. Dal: `main`.
İki kurucu iki ayrı bilgisayarda, iki ayrı Claude Code oturumuyla çalışıyor. Bu bölüm
senkronizasyonun kullanıcıların hafızasına bırakılmaması içindir.

### Claude Code bunları kendiliğinden yapar, sorulmasını beklemez

1. **Oturumun ilk iş adımından önce `git pull --rebase origin main`.** Dosya okumadan,
   plan yapmadan önce. Karşı taraf bir şey değiştirmiş olabilir; eski koda dayanan bir
   plan boşa gider.
2. **Her adım tamamlandığında commit.** Çalışma kuralı 3 gereği `CLAUDE.md` de aynı
   commit'te güncel olmalı. Commit mesajı Türkçe ve açıklayıcı.
3. **Adım bittiğinde `git push origin main`.** Kullanıcı istemese de push edilir;
   unutulduğunda zarar veren taraf burasıdır. Push edilmemiş commit, karşı taraf için
   yok hükmündedir.
4. **Push reddedilirse** (uzakta yeni commit var): `git pull --rebase origin main`,
   sonra tekrar push. Sessizce `--force` kullanma, asla.
5. **Her commit öncesi `git status`.** `.env.local` listede görünüyorsa dur ve kullanıcıyı
   uyar: `.gitignore` bozulmuş demektir, anahtar sızma riski vardır (2. değişmez kural).

### Çakışma çıkarsa

Çakışmayı kendi başına çözme ve taraf seçme. Dur, hangi dosyada ne çakıştığını sade bir
dille anlat, kullanıcıya sor. Özellikle `src/config/anamnez.config.ts` çakışırsa: o dosya
hekim kurucunun alanıdır, klinik içerik hakkında karar verme.

### İş bölümü

Hekim kurucu yalnızca `src/config/anamnez.config.ts` üzerinde çalışır. Diğer kurucu geri
kalan her yerde. Bu sınıra uyulduğu sürece çakışma pratikte çıkmaz. Kullanıcı bu sınırın
dışına çıkmak isterse önce karşı tarafın push etmiş olduğundan emin ol.
