import { FlatCompat } from "@eslint/eslintrc";
import path from "node:path";
import { fileURLToPath } from "node:url";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);
const compat = new FlatCompat({ baseDirectory: dirname });

const config = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      ".cache/**",
      "coverage/**",
      "playwright-report/**",
      "next-env.d.ts",
    ],
  },
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/explicit-module-boundary-types": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-restricted-types": [
        "error",
        {
          types: {
            Function: {
              message: "Задайте конкретную сигнатуру функции.",
            },
            Object: {
              message: "Задайте конкретную структуру объекта.",
            },
            "{}": {
              message: "Задайте конкретный тип вместо пустого объекта.",
            },
          },
        },
      ],
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    ignores: [
      "lib/repositories/**",
      "lib/prisma.ts",
      "prisma/**",
      "scripts/**",
      "tests/**",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/lib/prisma",
              message: "Доступ к БД разрешён только через /lib/repositories.",
            },
          ],
        },
      ],
    },
  },
];

export default config;
