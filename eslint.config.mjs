import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Arayüz metinleri Türkçe ve Türkçe kesme işareti çok sık kullanıyor
      // ("Adım 4'te", "API'ye", "Azure'da"). Bu kural her birini &apos; ile
      // yazmayı istiyor; o da kaynağı okunmaz hale getiriyor. Kuralın
      // güvenlikle ilgisi yok, React metni zaten kendisi kaçışlıyor.
      "react/no-unescaped-entities": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
