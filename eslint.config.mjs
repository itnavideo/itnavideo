import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["remotion/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["next/*", "@/app/*", "@/components/*", "@/lib/aws/*", "@/lib/supabase/*", "@/lib/gcp-renderer/*", "@aws-sdk/*", "@supabase/*"],
              message: "Remotion render code must remain browser-safe and must not import Next.js, UI pickers, or server SDKs.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["services/native-renderer/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["remotion", "@remotion/*"],
              message: "services/native-renderer must remain 100% free of Remotion imports.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    ".tmp/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
