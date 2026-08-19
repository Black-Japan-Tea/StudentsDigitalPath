import type { Metadata } from "next";
import "@/app/globals.css";
import { ru } from "@/locales/ru";
import { UiProvider } from "@/components/ui/ui-provider";

export const metadata: Metadata = {
  title: {
    default: ru.brand.product,
    template: `%s · ${ru.brand.product}`,
  },
  description: ru.brand.metaDescription,
  icons: {
    icon: [{ url: "/vavt-crest.svg", type: "image/svg+xml" }],
  },
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>): React.ReactElement {
  return (
    <html data-scroll-behavior="smooth" lang="ru">
      <body>
        <UiProvider>{children}</UiProvider>
      </body>
    </html>
  );
}
