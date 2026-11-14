import "server-only";

import { YapilandirmaHatasi } from "@/lib/hata";
import type { Saglayici } from "@/lib/types";

/* ---------------------------------------------------------------------------
 * SAĞLAYICI SEÇİCİ
 *
 * .env.local içindeki tek satır belirler:
 *     SAGLAYICI=mock     sahte sağlayıcı (varsayılan; Azure'a hiç gidilmez)
 *     SAGLAYICI=azure    gerçek Azure OpenAI
 *
 * Değişken hiç yazılmamışsa mock kullanılır. Yanlış yazılmışsa sessizce
 * bir tarafa düşülmez, hata verilir: "azur" yazıp sahte veriyle demo
 * yapmak ya da tam tersi, ikisi de istenmeyen sürpriz olur.
 * ------------------------------------------------------------------------- */

export function aktifSaglayici(): Saglayici {
  const deger = (process.env.SAGLAYICI ?? "").trim().toLowerCase();
  if (deger === "" || deger === "mock") return "mock";
  if (deger === "azure") return "azure";
  throw new YapilandirmaHatasi(
    'SAGLAYICI değişkeni tanınmıyor. Geçerli değerler: "mock" ya da "azure".',
  );
}

export interface AzureAyarlari {
  endpoint: string;
  apiKey: string;
  apiVersion: string;
  transcribeDeployment: string;
  chatDeployment: string;
}

function zorunlu(ad: string): string {
  const deger = process.env[ad]?.trim();
  if (!deger) {
    throw new YapilandirmaHatasi(
      `${ad} tanımlı değil. .env.local dosyasına ekleyin ve sunucuyu yeniden başlatın.`,
    );
  }
  return deger;
}

/** Azure ayarlarını okur. Eksik değişken varsa ADINI söyleyerek durur. */
export function azureAyarlari(): AzureAyarlari {
  return {
    endpoint: zorunlu("AZURE_OPENAI_ENDPOINT").replace(/\/+$/, ""),
    apiKey: zorunlu("AZURE_OPENAI_API_KEY"),
    apiVersion: zorunlu("AZURE_OPENAI_API_VERSION"),
    transcribeDeployment: zorunlu("AZURE_OPENAI_TRANSCRIBE_DEPLOYMENT"),
    chatDeployment: zorunlu("AZURE_OPENAI_CHAT_DEPLOYMENT"),
  };
}
