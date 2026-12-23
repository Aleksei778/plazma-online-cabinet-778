import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Заявка № 853933 · Плазма Онлайн",
  description: "Кабинет покупателя — состав заявки, подбор товаров и учебный счёт.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ru"><body>{children}</body></html>;
}
