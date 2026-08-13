import type { Metadata } from "next";
import "@/app/globals.css";
import { ru } from "@/locales/ru";

export const metadata: Metadata = {
  title: {
    default: ru.brand.product,
    template: `%s · ${ru.brand.product}`,
  },
  description: ru.brand.metaDescription,
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>): React.ReactElement {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
