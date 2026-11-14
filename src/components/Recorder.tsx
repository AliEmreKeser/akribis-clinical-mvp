"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* ---------------------------------------------------------------------------
 * KAYIT ARAYÜZÜ — adım 3
 *
 * Yalnızca tarayıcıda çalışır. Bu bileşen sesi hiçbir yere göndermez, diske
 * yazmaz, konsola hiçbir şey basmaz. Kayıt yalnızca bu sekmenin belleğinde
 * durur ve sayfa kapanınca kaybolur.
 *
 * Bitmiş kaydı onKayitDegisti ile üst bileşene bildirir; yüklemeyi o yapar.
 * ------------------------------------------------------------------------- */

export interface BitmisKayit {
  blob: Blob;
  /** Tarayıcının seçtiği biçim, ör. "audio/webm;codecs=opus". */
  bicim: string;
}

interface RecorderProps {
  /** Kayıt bittiğinde kayıtla, silindiğinde ya da yenisi başladığında null ile çağrılır. */
  onKayitDegisti?: (kayit: BitmisKayit | null) => void;
  /** true iken düğmeler kapalıdır (kayıt işlenirken). */
  kilitli?: boolean;
}

type Durum = "hazir" | "izin" | "kayitta" | "tamam" | "hata";

/** Tarayıcıya göre ilk desteklenen biçim. Safari webm yerine mp4 veriyor. */
const BICIM_ADAYLARI = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
];

/**
 * Ses bit hızı. Tarayıcı varsayılanı (~128 kbit/s) konuşma için fazlasıyla
 * yüksek: 10 dakikalık muayene 15 MB'a yaklaşıyor ve transkripsiyon API'sinin
 * 25 MB dosya sınırına gereksiz yere yanaşıyor. Opus konuşmada bu hızda
 * zaten tasarruflu; 48 kbit/s mono net konuşma verir ve 10 dakikayı ~3,5 MB'a
 * indirir. Kaliteden şüphelenirseniz burayı yükseltin, tek sayı.
 */
const SES_BIT_HIZI = 48_000;

function desteklenenBicim(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return BICIM_ADAYLARI.find((b) => MediaRecorder.isTypeSupported(b));
}

function sureyiYaz(saniye: number): string {
  const dk = Math.floor(saniye / 60);
  const sn = saniye % 60;
  return `${String(dk).padStart(2, "0")}:${String(sn).padStart(2, "0")}`;
}

function boyutuYaz(bayt: number): string {
  // Kısa kayıtlarda "0,0 MB" anlamsız görünüyor; 1 MB altında KB yazılır.
  // Ondalık ayracı Türkçe biçimde (virgül).
  const mb = bayt / 1024 / 1024;
  if (mb < 1) return `${Math.round(bayt / 1024).toLocaleString("tr-TR")} KB`;
  return `${mb.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} MB`;
}

export default function Recorder({ onKayitDegisti, kilitli = false }: RecorderProps) {
  const [durum, setDurum] = useState<Durum>("hazir");
  const [hata, setHata] = useState<string | null>(null);
  const [saniye, setSaniye] = useState(0);
  const [kayit, setKayit] = useState<{ url: string; boyut: number } | null>(
    null,
  );

  const recorderRef = useRef<MediaRecorder | null>(null);
  const parcalarRef = useRef<Blob[]>([]);
  const akisRef = useRef<MediaStream | null>(null);
  const sayacRef = useRef<ReturnType<typeof setInterval> | null>(null);

  /** Mikrofonu serbest bırakır. Tarayıcıdaki kayıt göstergesi böylece söner. */
  const mikrofonuKapat = useCallback(() => {
    akisRef.current?.getTracks().forEach((t) => t.stop());
    akisRef.current = null;
  }, []);

  const sayaciDurdur = useCallback(() => {
    if (sayacRef.current !== null) {
      clearInterval(sayacRef.current);
      sayacRef.current = null;
    }
  }, []);

  // Sayfadan ayrılırken her şeyi topla: mikrofon açık kalmasın, bellekteki
  // ses için verilen adres serbest bırakılsın.
  useEffect(() => {
    return () => {
      sayaciDurdur();
      mikrofonuKapat();
      setKayit((k) => {
        if (k) URL.revokeObjectURL(k.url);
        return null;
      });
    };
  }, [mikrofonuKapat, sayaciDurdur]);

  const kaydiSil = useCallback(() => {
    setKayit((k) => {
      if (k) URL.revokeObjectURL(k.url);
      return null;
    });
    setSaniye(0);
    setDurum("hazir");
    onKayitDegisti?.(null);
  }, [onKayitDegisti]);

  const baslat = useCallback(async () => {
    setHata(null);

    const bicim = desteklenenBicim();
    if (!bicim) {
      setDurum("hata");
      setHata(
        "Bu tarayıcı ses kaydını desteklemiyor. Chrome, Edge veya Firefox'un " +
          "güncel bir sürümünü deneyin.",
      );
      return;
    }

    // Önceki kayıt varsa önce temizlenir; aynı anda iki kayıt tutulmaz.
    if (kayit) URL.revokeObjectURL(kayit.url);
    setKayit(null);
    onKayitDegisti?.(null);
    setSaniye(0);
    setDurum("izin");

    try {
      const akis = await navigator.mediaDevices.getUserMedia({
        // Tek kanal yeterli: transkripsiyon stereo kullanmıyor, iki kanal
        // veriyi gereksiz yere iki katına çıkarır.
        audio: { channelCount: 1 },
      });
      akisRef.current = akis;

      const recorder = new MediaRecorder(akis, {
        mimeType: bicim,
        audioBitsPerSecond: SES_BIT_HIZI,
      });
      recorderRef.current = recorder;
      parcalarRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) parcalarRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(parcalarRef.current, { type: bicim });
        parcalarRef.current = [];
        mikrofonuKapat();
        setKayit({ url: URL.createObjectURL(blob), boyut: blob.size });
        setDurum("tamam");
        onKayitDegisti?.({ blob, bicim });
      };

      recorder.start();
      setDurum("kayitta");

      sayacRef.current = setInterval(() => setSaniye((s) => s + 1), 1000);
    } catch {
      // Hata nesnesi bilerek kullanılmıyor: içeriği loglanmaz, ekrana
      // basılmaz. Kullanıcıya yalnızca ne yapacağını söyleyen metin gider.
      mikrofonuKapat();
      setDurum("hata");
      setHata(
        "Mikrofona erişilemedi. Tarayıcı adres çubuğundaki mikrofon iznini " +
          "kontrol edin ve başka bir uygulamanın mikrofonu kullanmadığından " +
          "emin olun.",
      );
    }
  }, [kayit, mikrofonuKapat, onKayitDegisti]);

  const durdur = useCallback(() => {
    sayaciDurdur();
    recorderRef.current?.stop();
    recorderRef.current = null;
  }, [sayaciDurdur]);

  const kayitta = durum === "kayitta";

  return (
    <section className="flex flex-col gap-5 border border-slate-200 bg-white px-6 py-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-semibold text-slate-900">Muayene Kaydı</h2>
        <p className="text-sm text-slate-600">
          Kaydı başlatın, muayeneyi yapın, bitince durdurun. Ses yalnızca bu
          sekmenin belleğinde tutulur; sayfayı kapattığınızda kaybolur.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {!kayitta ? (
          <button
            type="button"
            onClick={baslat}
            disabled={durum === "izin" || kilitli}
            className="bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:bg-slate-400"
          >
            {durum === "izin" ? "Mikrofon izni bekleniyor…" : "Kaydı başlat"}
          </button>
        ) : (
          <button
            type="button"
            onClick={durdur}
            className="bg-red-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-800"
          >
            Durdur
          </button>
        )}

        {kayitta && (
          <span className="flex items-center gap-2 text-sm text-slate-700">
            <span
              aria-hidden
              className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-red-600"
            />
            Kayıtta — {sureyiYaz(saniye)}
          </span>
        )}

        {durum === "tamam" && kayit && (
          <span className="text-sm text-slate-700">
            Kayıt tamam — {sureyiYaz(saniye)} · {boyutuYaz(kayit.boyut)}
          </span>
        )}
      </div>

      {hata && (
        <p className="border-l-[3px] border-red-700 bg-red-50 px-4 py-3 text-sm text-red-900">
          {hata}
        </p>
      )}

      {kayit && (
        <div className="flex flex-col gap-3 border-t border-slate-200 pt-4">
          <p className="text-sm font-medium text-slate-900">
            Kaydı dinleyin
          </p>
          <audio src={kayit.url} controls className="w-full" />
          <div>
            <button
              type="button"
              onClick={kaydiSil}
              disabled={kilitli}
              className="border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:text-slate-400"
            >
              Kaydı sil
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
