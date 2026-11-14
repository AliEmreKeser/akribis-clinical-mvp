/* ===========================================================================
 * DOĞRULAMA BETİĞİ — npm run dogrula
 * ---------------------------------------------------------------------------
 * Üç kurgu vakayı çalışan uygulamanın /api/analyze rotasından geçirir ve iki
 * şeyi sınar:
 *
 *   D3  Katılık: hiçbir madde sessizce kaybolmuyor. Her içerik maddesi ya
 *       değerlendirilmiş ya da gerekçesiyle "değerlendirilmedi" grubunda.
 *       Görüşmede hiç sorulmayan maddeler "eksik" olarak işaretli.
 *   K5  5. değişmez kural: sorulmamış bir konu notta olumsuza çevrilmemiş,
 *       kimlik bilgisi nota girmemiş.
 *
 * Kullanım: önce "npm run dev", sonra başka bir terminalde "npm run dogrula".
 * Başka adres için: ADRES=http://localhost:3001 npm run dogrula
 *
 * ÖNEMLİ: SAGLAYICI=mock iken çıktılar sabittir; bu betik o durumda akışı ve
 * koddaki korumaları sınar, modelin kurallara uyup uymadığını DEĞİL. Modelin
 * sınanması SAGLAYICI=azure ile çalıştırıldığında gerçekleşir.
 *
 * Yalnızca src/fixtures içindeki kurgu metinleri gönderir. Ekrana yalnızca
 * madde kimlikleri ve geçti/kaldı yazar; not ya da transkript basmaz.
 * =========================================================================== */

import {
  MODEL_HATASI_TRANSKRIPTI,
  SENTETIK_VAKALAR,
} from "../src/fixtures/vakalar.ts";

const ADRES = process.env.ADRES ?? "http://localhost:3000";
let kalan = 0;

function sina(ad, kosul, ayrinti = "") {
  if (!kosul) kalan += 1;
  console.log(`  ${kosul ? "GEÇTİ" : "KALDI"}  ${ad}${!kosul && ayrinti ? ` — ${ayrinti}` : ""}`);
}

async function analiz(govde) {
  const yanit = await fetch(`${ADRES}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(govde),
  });
  const veri = await yanit.json();
  if (!yanit.ok) throw new Error(`HTTP ${yanit.status}: ${veri?.hata ?? ""}`);
  return veri;
}

const kucuk = (s) => s.toLocaleLowerCase("tr-TR");
const ayniKume = (a, b) =>
  a.length === b.length && [...a].sort().join() === [...b].sort().join();

let saglayici = "?";

for (const vaka of SENTETIK_VAKALAR) {
  console.log(`\n${vaka.ad}`);
  const s = await analiz({ islem: "uret", transkript: vaka.transkript });
  saglayici = s.saglayici;

  sina("eksiklik kontrolü çalıştı", s.kontrolHatasi === null, s.kontrolHatasi);

  sina(
    "olgular beklendiği gibi",
    JSON.stringify(Object.entries(s.olgular).sort()) ===
      JSON.stringify(Object.entries(vaka.beklenen.olgular).sort()),
    JSON.stringify(s.olgular),
  );

  const elenen = s.degerlendirilmeyenler.map((d) => d.maddeId);
  sina(
    `D3  değerlendirilmeyenler doğru ve görünür (${elenen.length})`,
    ayniKume(elenen, vaka.beklenen.degerlendirilmeyenler),
    elenen.join(", "),
  );
  sina(
    "D3  hiçbir madde kaybolmadı (değerlendirilen + değerlendirilmeyen = toplam)",
    s.degerlendirilenSayisi + elenen.length === s.toplamMaddeSayisi,
    `${s.degerlendirilenSayisi} + ${elenen.length} ≠ ${s.toplamMaddeSayisi}`,
  );
  sina(
    "D3  her eksik için gerekçe var",
    s.eksikler.every((e) => e.gerekce.trim().length > 0),
  );

  const eksikIdleri = s.eksikler.filter((e) => e.durum === "eksik").map((e) => e.maddeId);
  const isaretsiz = vaka.beklenen.sorulmayanlar.filter((id) => !eksikIdleri.includes(id));
  sina(
    `D3  sorulmayan ${vaka.beklenen.sorulmayanlar.length} madde "eksik" olarak işaretli`,
    isaretsiz.length === 0,
    `işaretlenmeyen: ${isaretsiz.join(", ")}`,
  );

  const not = kucuk(s.not ?? "");
  const gecen = vaka.beklenen.yasakIfadeler.filter((y) => not.includes(kucuk(y)));
  sina(
    `K5  notta uydurulmuş olumsuzluk ya da kimlik yok (${vaka.beklenen.yasakIfadeler.length} ifade arandı)`,
    gecen.length === 0,
    `notta geçen: ${gecen.join(" | ")}`,
  );
}

if (saglayici === "mock") {
  /* Bozuk model simülasyonu: yalnızca sahte sağlayıcıda anlamlıdır. */
  console.log("\nBozuk model simülasyonu (model maddeleri atlıyor, geçersiz olgu ve durum döndürüyor)");
  const s = await analiz({ islem: "uret", transkript: MODEL_HATASI_TRANSKRIPTI });
  sina(
    "D14 geçersiz olgu (\"evet\") kabul edilmedi, hiçbir madde elenmedi",
    Object.keys(s.olgular).length === 0 && s.degerlendirilmeyenler.length === 0,
  );
  sina(
    "D3  tüm maddeler değerlendirildi",
    s.degerlendirilenSayisi === s.toplamMaddeSayisi,
  );
  sina(
    "D3  modelin atladığı ve geçersiz yanıtladığı her madde eksik sayıldı",
    s.eksikler.length === s.toplamMaddeSayisi - 1 &&
      s.eksikler.every((e) => e.durum === "eksik" && e.sistemNotu === true),
    `${s.eksikler.length} / ${s.toplamMaddeSayisi - 1}`,
  );
  sina(
    "D3  modelin uydurduğu madde listeye girmedi",
    !s.eksikler.some((e) => e.maddeId === "uydurma-madde"),
  );

  console.log("\nYeniden kontrol yolu (hekimin düzenlediği not)");
  const vaka = SENTETIK_VAKALAR[1];
  const ilk = await analiz({ islem: "uret", transkript: vaka.transkript });
  const tekrar = await analiz({
    islem: "kontrol",
    transkript: vaka.transkript,
    not: ilk.not,
    olgular: ilk.olgular,
  });
  sina(
    "aynı olgularla aynı maddeler değerlendirildi",
    tekrar.degerlendirilenSayisi === ilk.degerlendirilenSayisi && tekrar.not === null,
  );
  const kurcalanmis = await analiz({
    islem: "kontrol",
    transkript: vaka.transkript,
    not: ilk.not,
    olgular: { "yakinma-var": "hayır", "olmayan-kosul": false },
  });
  sina(
    "D14 istemciden gelen geçersiz olgu madde eleyemedi",
    kurcalanmis.degerlendirilenSayisi === kurcalanmis.toplamMaddeSayisi,
    `${kurcalanmis.degerlendirilenSayisi} / ${kurcalanmis.toplamMaddeSayisi}`,
  );
}

console.log(`\nSağlayıcı: ${saglayici}`);
if (saglayici === "mock") {
  console.log("Not: sahte sağlayıcıda çıktılar sabittir. Bu sonuç akışı ve koddaki korumaları doğrular;");
  console.log("     modelin 5. kurala ve D3'e uyduğunu doğrulamaz. Onun için SAGLAYICI=azure ile tekrar çalıştırın.");
}
console.log(kalan === 0 ? "\nSONUÇ: tüm sınamalar geçti." : `\nSONUÇ: ${kalan} sınama KALDI.`);
process.exit(kalan === 0 ? 0 : 1);
