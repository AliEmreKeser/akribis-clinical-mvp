import Recorder from "@/components/Recorder";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-16">
      <header className="flex flex-col gap-2">
        <p className="text-xs font-medium uppercase tracking-widest text-slate-500">
          v0 — Adım 3 / 8
        </p>
        <h1 className="text-3xl font-semibold text-slate-900">
          Anamnez Taslağı
        </h1>
        <p className="text-slate-600">
          Muayene kaydından yapılandırılmış anamnez taslağı üretir ve eksik
          kalan başlıkları işaretler.
        </p>
      </header>

      {/* Uyarı çerçevesi ilk adımdan itibaren duruyor: üretilen her çıktı
          taslaktır, klinik sonuç değildir. Bu metin ürünün hiçbir
          sürümünden çıkarılmamalı. */}
      <section className="border-l-[3px] border-amber-500 bg-amber-50 px-5 py-4">
        <h2 className="text-sm font-semibold text-amber-900">
          Bu araç tanı koymaz
        </h2>
        <p className="mt-1 text-sm text-amber-900/90">
          Üretilen not bir <strong>taslaktır</strong> ve hekim tarafından
          okunup düzeltilmeden kullanılamaz. Eksiklik kontrolü yalnızca
          dokümantasyonun tamlığına bakar; klinik değerlendirme yapmaz, tanı
          veya tedavi önermez.
        </p>
      </section>

      <Recorder />

      <section className="border border-slate-200 bg-white px-5 py-4">
        <h2 className="text-sm font-semibold text-slate-900">Sıradaki adım</h2>
        <p className="mt-1 text-sm text-slate-600">
          Kayıt henüz hiçbir yere gönderilmiyor. Adım 4'te ses transkripsiyon
          için backend'e yüklenecek.
        </p>
      </section>
    </main>
  );
}
