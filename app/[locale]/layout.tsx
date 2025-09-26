import type { Metadata } from "next";
import { Inter, Noto_Sans_Thai } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { notFound } from "next/navigation";
import { LocaleHtml } from "@/components/locale-html";
import { PortfolioProvider } from "@/components/portfolio/portfolio-provider";
import { UserProvider } from "@/components/auth/user-provider";
import { QueryProvider } from "@/components/providers/query-provider";

// Optimal fonts for English and Thai
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const notoSansThai = Noto_Sans_Thai({
  subsets: ["latin", "thai"],
  variable: "--font-noto-thai",
});

export const metadata: Metadata = {
  title: "Keptrade - Intelligent Trading Journal",
  description:
    "Turn your trading chaos into profit with intelligent analytics and data-driven insights",
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  // Ensure that the incoming `locale` is valid
  if (!["en", "th"].includes(locale)) {
    notFound();
  }

  // Providing all messages to the client side
  const messages = await getMessages({ locale });

  // Debug: Layout properly loading messages for locale

  return (
    <div className={`${inter.variable} ${notoSansThai.variable} ${
      locale === "th" ? "font-noto-thai" : "font-inter"
    } antialiased`}>
      <NextIntlClientProvider locale={locale} messages={messages}>
        <QueryProvider>
          <UserProvider>
            <PortfolioProvider>
              <LocaleHtml />
              {children}
            </PortfolioProvider>
          </UserProvider>
        </QueryProvider>
      </NextIntlClientProvider>
    </div>
  );
}
