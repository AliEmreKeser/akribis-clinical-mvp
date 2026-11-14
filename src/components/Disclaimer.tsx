/* Uyarı çerçevesi ilk adımdan itibaren duruyor: üretilen her çıktı taslaktır,
 * klinik sonuç değildir (değişmez kural 4). Bu metin ürünün hiçbir
 * sürümünden çıkarılmamalı. */
export default function Disclaimer() {
  return (
    <section className="border-l-[3px] border-amber-500 bg-amber-50 px-5 py-4">
      <h2 className="text-sm font-semibold text-amber-900">
        Bu araç tanı koymaz
      </h2>
      <p className="mt-1 max-w-3xl text-sm text-amber-900/90">
        Üretilen not bir <strong>taslaktır</strong> ve hekim tarafından okunup
        düzeltilmeden kullanılamaz. Eksiklik kontrolü yalnızca
        dokümantasyonun tamlığına bakar; klinik değerlendirme yapmaz, tanı
        veya tedavi önermez.
      </p>
    </section>
  );
}
