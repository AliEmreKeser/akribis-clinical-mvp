import { Suspense } from "react";
import { connection } from "next/server";

import Calisma from "@/components/Calisma";
import { SENTETIK_VAKALAR } from "@/fixtures/vakalar";
import { YapilandirmaHatasi } from "@/lib/hata";
import { aktifSaglayici } from "@/lib/saglayici";
import type { Saglayici } from "@/lib/types";

/**
 * Sağlayıcı ayarını HER İSTEKTE okur. Derleme anındaki değer sayfaya
 * gömülseydi, mock ile derlenip azure ile (ya da tersi) çalıştırılan bir
 * kurulumda uyarı şeridi yanlış görünürdü.
 */
async function Uygulama() {
  await connection();

  let saglayici: Saglayici;
  try {
    saglayici = aktifSaglayici();
  } catch (hata) {
    return (
      <p
        role="alert"
        className="border-l-[3px] border-red-700 bg-red-50 px-4 py-3 text-sm text-red-900"
      >
        {hata instanceof YapilandirmaHatasi
          ? hata.message
          : "Yapılandırma okunamadı."}
      </p>
    );
  }

  // Tarayıcıya yalnızca vaka adları gider; transkriptler sunucuda kalır.
  const sahteVakalar =
    saglayici === "mock"
      ? SENTETIK_VAKALAR.map(({ id, ad, aciklama }) => ({ id, ad, aciklama }))
      : [];

  return <Calisma saglayici={saglayici} sahteVakalar={sahteVakalar} />;
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-12">
      <header className="flex flex-col gap-2">
        <p className="text-xs font-medium uppercase tracking-widest text-slate-500">
          v0 — Adım 6 / 8
        </p>
        <h1 className="text-3xl font-semibold text-slate-900">
          Anamnez Taslağı
        </h1>
        <p className="max-w-3xl text-slate-600">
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
        <p className="mt-1 max-w-3xl text-sm text-amber-900/90">
          Üretilen not bir <strong>taslaktır</strong> ve hekim tarafından
          okunup düzeltilmeden kullanılamaz. Eksiklik kontrolü yalnızca
          dokümantasyonun tamlığına bakar; klinik değerlendirme yapmaz, tanı
          veya tedavi önermez.
        </p>
      </section>

      <Suspense
        fallback={<p className="text-sm text-slate-500">Yükleniyor…</p>}
      >
        <Uygulama />
      </Suspense>
    </main>
  );
}
