# CLAUDE.md — Anamnez Taslağı (clinical-mvp)

Bu dosya projenin tek hafızasıdır: mimari, dosya haritası ve alınan her karar
burada tutulur. Her adımda güncellenir.

**Durum: Adım 5 tamamlandı.** Kayıt transkripte, transkript düzenlenebilir not
taslağına dönüşüyor. Varsayılan sağlayıcı sahte (`SAGLAYICI=mock`); Azure yolu
yazılı ama gerçek Azure'a karşı çalıştırılmadı. Eksiklik kontrolü henüz yok.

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
      globals.css         # Tailwind + tema                         [VAR]
      page.tsx            # tek sayfa                               [VAR - yer tutucu]
      api/
        transcribe/route.ts   # ses -> transkript                   [VAR]
        analyze/route.ts      # transkript -> not (+ eksikler: adım 6) [VAR]
    components/
      Recorder.tsx        # kayıt/durdur, süre, geri dinleme        [VAR]
      Calisma.tsx         # akışı yürüten istemci bileşeni          [VAR]
      SahteSerit.tsx      # sahte sağlayıcı uyarı şeridi + vaka seçici [VAR]
      NoteEditor.tsx      # sol panel, düzenlenebilir               [VAR]
      GapPanel.tsx        # sağ panel, işaretlenen maddeler         [Adım 6]
      Disclaimer.tsx      # "taslak, hekim onayı gerekir"           [Adım 7]
    lib/
      stt.ts              # transcribe(audio) — değiştirme noktası  [VAR]
      saglayici.ts        # SAGLAYICI seçici + Azure ayarları       [VAR]
      sahte.ts            # sahte sağlayıcı                         [VAR]
      hata.ts             # güvenli hata sınıfları (D20)            [VAR]
      yanit.ts            # no-store başlıklı API yanıtları         [VAR]
      sabitler.ts         # sunucu ve tarayıcının ortak sabitleri   [VAR]
      llm.ts              # generateNote() (+ checkCompleteness: adım 6) [VAR]
      prompts.ts          # aktif şablondan prompt üretir           [VAR]
      degerlendirme.ts    # saf kod kurallar: not birleştirme, koşullar [VAR]
      types.ts                                                      [VAR]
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
| 6 | Eksiklik kontrolü + sağ panel | Gerekçeli eksikler listesi; ayrıca 5. kuralın elle kontrolü (sorulmayan başlık olumsuza dönüşmüyor) | |
| 7 | Düzenle / kopyala / indir / tekrar kontrol / uyarı metinleri | Uçtan uca tam döngü | |
| 8 | Gizlilik sıkılaştırma ve denetim | Kontrol listesi: geçici dosya yok, log yok, anahtar paketle gitmiyor | |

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
