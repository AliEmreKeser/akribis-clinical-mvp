# Başla buradan

**Akribis — Anamnez Taslağı (clinical-mvp)**
Devir paketi · 1 Aralık 2026 · son commit `3f592c8`

Bu dosya iki okuyucu için yazıldı: projeye yeni katılan bir insan ve onun Claude Code
oturumu. İkisi de buradan başlayıp gerisini `CLAUDE.md`'den okuyabilir.

---

## 1. Bu nedir

Hekim muayeneyi kaydeder. Sistem konuşmayı Türkçe yazıya döker, sabit bir şablona göre
yapılandırılmış bir anamnez notu üretir ve ayrı bir kontrol çalıştırarak sorulması
gereken ama sorulmamış başlıkları listeler. Hekim notu düzenler, tekrar kontrol
ettirir, kopyalar ya da `.txt` olarak indirir.

İlk dikey İSG periyodik muayenesi. Ürün genel bir medical scribe olarak konumlanıyor;
hastane ve muayenehane şablonları config'te boş iskelet olarak duruyor.

**Durum:** 8 adımın 8'i yazıldı. Uygulama uçtan uca çalışıyor, ama **sahte bir sağlayıcıyla**.
Gerçek bir yapay zeka modeline hiç bağlanmadı. Azure yolu yazılı ve yerel bir taklit
sunucuya karşı sınandı, Azure'un kendisine karşı değil.

---

## 2. Hemen çalıştır

Node.js 20.9 veya üzeri gerekiyor (`node -v` ile bakın). Terminalde, bu klasörün içinde:

```bash
npm install
cp .env.example .env.local
npm run dev
```

Tarayıcıda `http://127.0.0.1:3000`.

Varsayılan `SAGLAYICI=mock`, yani hiçbir anahtar gerekmiyor ve hiçbir yere istek
gitmiyor. Sayfanın üstünde turuncu bir "SAHTE SAĞLAYICI" şeridi görürsünüz; o şeritteki
seçiciden üç kurgu vakadan birini seçip Kaydet ve Durdur'a basın, akışın tamamı işler.

Otomatik sınamalar:

```bash
npm run dogrula
```

27 sınama koşar ve iki şeyi kontrol eder: her kontrol listesi maddesinin bir karara
bağlandığı (D3) ve hastanın söylemediği bir bilginin nota olumsuz olarak yazılmadığı
(5. kural).

---

## 3. Claude Code'a ilk ne demeli

Bu klasörü açıp Claude Code'u başlattıktan sonra, ilk mesaj olarak şunu yapıştırın:

> Bu projeye yeni katılıyorum. Önce `BASLA-BURADAN.md` ve `CLAUDE.md` dosyalarını
> tamamen oku, sonra bana üç şey söyle: projenin şu anki durumu, D1'den D38'e kadar
> kararların kısa özeti, ve şu an açık olan konular. Hiçbir şey yazma, sadece oku ve
> anlat.
>
> Çalışma kurallarımız şunlar ve bunlara uyacaksın:
> 1. Bir adıma kod yazmadan önce 3 ila 5 cümleyle ne yapacağını ve neden yapacağını
>    anlat, sonra "başla" dememi bekle.
> 2. Tek seferde tek adım. Her adım sonunda tam olarak neyi çalıştıracağımı ve ne
>    görmem gerektiğini söyle.
> 3. `CLAUDE.md`'yi güncel tut: mimari, dosya haritası ve her karar numaralı olarak
>    orada durur.
> 4. Bir hata bildirdiğimde, düzeltmeden önce sebebini sade bir dille anlat.
> 5. Güvenlik, gizlilik veya tıbbi mevzuat riski gördüğünde kendiliğinden söyle.
>    Sessizce etrafından dolaşma.
> 6. İstediğim şey kötü bir fikirse söyle ve nedenini açıkla.
>
> Ayrıca: Next.js 16 kullanıyoruz ve bu senin eğitim verinden farklı. Route handler
> veya benzeri bir şey yazmadan önce `AGENTS.md`'nin dediği gibi
> `node_modules/next/dist/docs/` içindeki ilgili rehberi oku, ezberden yazma.

---

## 4. Projenin hafızası

`CLAUDE.md` tek kaynaktır. 418 satır, Türkçe, ve içinde şunlar var:

| Bölüm | Ne anlatıyor |
|---|---|
| §1–2 | Ürün ve v0 kapsamı; neyin bilerek dışarıda bırakıldığı |
| §3 | **5 değişmez kural.** En önemli bölüm burası |
| §4 | Teknoloji ve sürümler |
| §5 | **D1–D38: alınan her karar, gerekçesiyle** |
| §6 | Dosya haritası |
| §7 | KVKK, tıbbi cihaz sınırı, güvenlik notları |
| §8 | 8 adımlık plan ve her adımın durumu |
| §9 | Açık konular |
| §10 | Adım 6 doğrulaması: neyin doğrulandığı, neyin doğrulanmadığı |
| §11 | Gizlilik denetimi ve Azure'a geçiş talimatı |

Yeni bir karar alındığında sıradaki numarayla §5'e eklenir. Karar silinmez, gerekirse
üstü çizilir ve yenisi yazılır.

---

## 5. Beş değişmez kural

Bunlar tartışmaya açık değil. Tamamı `CLAUDE.md` §3'te.

1. Bu kod tabanında asla gerçek hasta verisi bulunmaz. Test, kurucuların canlandırdığı
   kurgu muayenelerle yapılır.
2. Tüm anahtarlar `.env.local` içinde. Kaynak koda yazılmaz, tarayıcı paketine girmez,
   hiçbir değişken `NEXT_PUBLIC_` öneki almaz.
3. Ses ve transkript bellekte kalır. Diske yazılmaz, loglanmaz. **Hata yolları dahil:**
   sağlayıcı hata gövdesi hiç okunmaz, çünkü gönderilen içeriği geri taşıyabilir.
4. Her çıktı arayüzde hekimin doğrulayacağı bir taslaktır, klinik sonuç değildir.
5. **"Bilinmiyor" ile "yok" ayrıdır.** Hastanın söylemediği bir bilgi nota olumsuz
   olarak yazılamaz. Sorulmamış başlık boş bırakılır ve `eksik` işaretlenir.
   Uydurulmuş bir olumsuzluk, eksik bilgiden tehlikelidir: eksik bilgi görünür,
   uydurulmuş olumsuzluk hekimi yanıltır.

---

## 6. Hangi dosya ne işe yarar

```
src/config/anamnez.config.ts   ★ klinik içeriğin tamamı. 3 şablon, 32 kontrol maddesi,
                                 3 koşul. Hekimin düzenlediği tek dosya.
src/lib/
  saglayici.ts                 SAGLAYICI=mock | azure seçici, Azure ayarları
  sahte.ts                     sahte sağlayıcı (kurgu çıktılar)
  stt.ts                       transcribe(audio) — sağlayıcı değiştirme noktası
  llm.ts                       generateNote(), checkCompleteness() + biçim denetimi
  prompts.ts                   aktif şablondan prompt üretir; başlık gömülü değil
  degerlendirme.ts             D3 ve D14'ü kodda zorlar. Prompt bir rica, kod garanti
  zamanAsimi.ts                aşama başına süre sınırı ve iptal
  hata.ts                      güvenli hata sınıfları (içerik sızdırmaz)
  disaAktarim.ts               panoya kopyala, .txt indir (tamamen tarayıcıda)
src/app/api/
  transcribe/route.ts          ses -> transkript
  analyze/route.ts             transkript -> not + eksikler; yeniden kontrol
src/components/
  Calisma.tsx                  akışı yürüten ana bileşen
  Recorder.tsx                 kayıt/durdur, süre, geri dinleme
  NoteEditor.tsx               sol panel, düzenlenebilir not
  GapPanel.tsx                 sağ panel: kritik / diğer / değerlendirilmedi
  SahteSerit.tsx               sahte sağlayıcı uyarı şeridi ve vaka seçici
src/proxy.ts                   istek başına nonce'lu içerik güvenlik politikası
src/fixtures/vakalar.ts        3 KURGU transkript ve beklenen sonuçlar. Gerçek veri değil
scripts/dogrula.mjs            npm run dogrula
```

---

## 7. Anlaşılması en zor iki fikir

Yeni gelen biri genellikle bu ikisine takılıyor, o yüzden burada özetliyorum.

**Katılık (D3).** Kontrol listesindeki kapsanmayan her madde her zaman işaretlenir.
Model "bu madde bu vakayla ilgisiz" diye eleme yapmaz. Bunun bedeli, büro çalışanında
bile KKD maddesinin eksik görünmesidir. Bedeli bilerek kabul ettik: hekim araca güven
kalibre ederken öngörülebilirlik, akıllılıktan değerlidir.

**Koşullu maddeler (D14).** Yakınması olmayan bir çalışanda hikâyenin dokuz alt
maddesini sormak anlamsız. Bunu çözmek için model yalnızca **olgu bildirir**
(`{"yakinma-var": false}`), hangi maddenin değerlendirileceğine **kod** karar verir.
Böylece katılık korunur: model sessizce madde eleyemez. Elenen maddeler de gizlenmez,
sağ panelde "Bu muayenede değerlendirilmedi" grubunda gerekçesiyle görünür (D28).

---

## 8. Hekim ortağın asıl işi

Kod tarafı seni beklemiyor. Asıl darboğaz klinik içerik.

`src/config/anamnez.config.ts` dosyasını aç. Kod okuman gerekmiyor: bakacağın şey
tırnak içindeki Türkçe metinler. Daha önce gönderilen inceleme PDF'indeki yedi karar
hâlâ açık. İlk turda yalnızca **13 kritik maddeye** bak ve şu üç soruya cevap ver:

1. Rutin bir periyodik muayenede her zaman sorduğun halde listede olmayan bir başlık
   var mı?
2. Listede olup da rutin muayenede sormadığın bir başlık var mı? Varsa kritikten
   düşmeli.
3. Her maddenin `kapsama` metnindeki çıta doğru yerde mi? Yani "yeterince kapsanmış"
   tanımı gereğinden sıkı mı, gevşek mi?

Üçüncü soru en önemlisi, çünkü o metinler adım 6'da aynen prompt'a giriyor.

Bu turda **bakmaman** gereken iki şey: öncelik ağırlıkları (şu an yalnızca sıralama
için kullanılıyor, hiçbir puan hesaplanmıyor) ve iletişim maddeleri (config'te
duruyorlar ama kapalılar, D6).

Dosyayı doğrudan düzenlemek yerine düzeltmelerini ayrı bir metin belgesine yazman daha
güvenli. Tek bir eksik virgül uygulamayı çalışmaz hale getirir. Format şu kadar basit
olabilir:

```
Madde: Sigara
Sorun: Kapsama çok gevşek, bırakmış olanları kaçırıyor
Önerilen metin: İçip içmediği. İçiyorsa miktar ve süre. Bırakmışsa ne zaman bıraktığı.
```

---

## 8b. İki kişi aynı kod üzerinde

Bu zip bir **anlık görüntü**. İki kişi iki ayrı makinede, iki ayrı Claude Code oturumuyla
aynı kodu değiştirmeye başlarsa iki gün içinde birbirinden kopmuş iki sürüm olur ve
birleştirmek kodu yazmaktan uzun sürer.

Bir şey yazmadan önce ortak bir git deposu açın. Özel bir GitHub deposu yeterli ve
ücretsiz. Depoda `.env.local` zaten `.gitignore` tarafından dışlanıyor, yani anahtarlar
hiçbir zaman gitmiyor.

Bu zip tam git geçmişini (`.git`, 16 commit) taşıyor, yani şu komutlarla doğrudan
yüklenebilir:

```bash
git remote add origin <depo-adresi>
git push -u origin main
```

Depo kurulana kadar aynı dosyada aynı anda çalışmayın. En temiz iş bölümü şu: hekim
`src/config/anamnez.config.ts` üzerinde, diğeri geri kalan her yerde.

---

## 9. Günlük git düzeni

Depo: `https://github.com/AliEmreKeser/akribis-clinical-mvp` (özel). Dal: `main`.

Git kendiliğinden senkronize olmaz. Üç komut işin tamamı:

```bash
git pull --rebase    # işe başlarken: karşı tarafın değişikliklerini al
git add -A && git commit -m "ne yaptın"
git push             # işi bitirince: kendi değişikliklerini gönder
```

**Bunları kendin yazmana gerek yok.** `CLAUDE.md` §12 Claude Code'a bu akışı zaten
anlatıyor: oturum başında kendiliğinden `pull`, adım bitince `commit` ve `push` yapar.
Yine de emin olmak istersen başlarken "önce pull yap" ve bitirirken "commit at ve push et"
demen yeterli.

Push edilmemiş bir commit karşı taraf için yok hükmündedir. Günün sonunda push edilmiş
olsun.

### İş bölümü

Hekim kurucu yalnızca `src/config/anamnez.config.ts` üzerinde çalışır, diğer kurucu geri
kalan her yerde. Bu sınıra uyulduğu sürece çakışma pratikte çıkmaz. Aynı dosyayı aynı
anda ikiniz değiştirirseniz git çakışma çıkarır; o zaman Claude Code'a sorun, kendi
başınıza dosya silerek çözmeye çalışmayın.

### Hiçbir zaman

- `.env.local` dosyasını commit etmeyin. `.gitignore` onu zaten dışlıyor; `git status`
  çıktısında görünürse durun ve söyleyin.
- Bir şey bozulduğunda dosya silmeyin. Push edilmiş her commit geri alınabilir.
- Zip ile dosya alışverişi yapmayın. Depo kurulduktan sonra zip yalnızca ayrışma üretir.

---

## 10. Pakette ne yok

- `node_modules` ve `.next`: `npm install` ile yeniden oluşur.
- `.env.local`: hiçbir zaman var olmadı, Azure bilgisi henüz gelmedi. Anahtar yok.
- `ISG_AI_Anamnez_Urun_Stratejisi_ve_Yol_Haritasi.pdf`: **bilerek dışarıda.** Ağustos
  2026 tarihli strateji belgesi muayene öncesi QR formu ve yazılı girdi tarif ediyor.
  Canlı ses kaydına geçiş bilinçli bir karardı ve belge o karardan önce yazıldı.
  Geçerli olan v0 spesifikasyonudur, belge referans alınmaz.

---

## 11. Şu an açık olan her şey

| Konu | Kimde | Not |
|---|---|---|
| Azure bölge ve iki deployment adı | Defne | Her şeyin önünü açan tek şey. Geldiğinde kod değişmez, `.env.local` doldurulur |
| Config'in hekim incelemesi | Hekim ortak | §8. Bu olmadan gerçek modelle test etsek de neyi doğruladığımızdan emin olamayız |
| Gerçek modelle 5. kural ve D3 doğrulaması | Azure'u bekliyor | `CLAUDE.md` §10'daki tabloya eklenecek |
| Ses testi (1 metre, gerçek kurulum) | Defne | Boğuk gelirse `SES_BIT_HIZI` tek sayıyla yükselir |
| Prompt metinlerinin elle okunması | İkisi birlikte | Tıbbi cihaz sınırı burada yaşıyor |
| Tekrarlanamayan takılma | Açık | Bir `/api/analyze` isteği bir kez 8,5 dakika sürdü. Sebep bulunamadı; D37 ile zaman aşımı konuldu, davranış sınırlandı |

Azure bağlanınca kod değişikliği gerektirebilecek üç varsayım `CLAUDE.md` §11'de
listeli: `temperature: 0`, `response_format: json_object` ve adres biçimi.

---

## 12. Mevzuat, kısa hali

**KVKK.** AB bölgesi seçmek sorunu çözmüyor. KVKK md. 9 açısından AB de yurt dışıdır ve
Kurul hiçbir ülke için yeterlilik kararı yayımlamadı. Gerçek hasta verisi işlenmeden
önce Microsoft ile standart sözleşme imzalanıp 5 iş günü içinde Kurul'a bildirilmeli.
Kurgu veriyle test ederken gerekmiyor.

**Tıbbi cihaz sınırı.** "Şunu sormalıydınız" diyen bir araç klinik karar desteğine
yaklaşır. Çerçeve hem prompt'larda hem arayüz metinlerinde doküman kalitesinde
tutuluyor: "bu başlık notta eksik", asla "hasta X açısından değerlendirilmeli".
Satıştan önce hukuk görüşü alınacak.

**İnternete açmayın.** Kimlik doğrulaması olmayan `/api/transcribe`, Azure anahtarı
üzerinde açık bir faturadır. Uygulama şu an yalnızca `127.0.0.1` dinliyor. Uzaktan demo
gerekirse tek paylaşılan parola eklenir.
