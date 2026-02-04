import type { Metadata } from "next";
import { Inter, Noto_Sans_Thai } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { notFound } from "next/navigation";
import { LocaleHtml } from "@/components/locale-html";
import { PortfolioProvider } from "@/components/portfolio/portfolio-provider";
import { UserProvider } from "@/components/auth/user-provider";
import { QueryProvider } from "@/components/providers/query-provider";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.keptrade.com';

// Optimal fonts for English and Thai
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const notoSansThai = Noto_Sans_Thai({
  subsets: ["latin", "thai"],
  variable: "--font-noto-thai",
});

const localeMetadata: Record<string, { title: string; description: string; keywords: string[]; ogLocale: string }> = {
  en: {
    title: 'Keptrade – Trading Journal & Analytics for Ambitious Traders',
    description: 'Log every trade, analyse performance, and discover actionable insights to improve your edge with Keptrade.',
    keywords: ['Keptrade', 'trading journal', 'trading analytics', 'portfolio insights', 'trade performance'],
    ogLocale: 'en_US'
  },
  th: {
    title: 'Keptrade – บันทึกการเทรดและวิเคราะห์ผลงานแบบมืออาชีพ',
    description: 'จัดระเบียบการเทรด วิเคราะห์ผลลัพธ์ และยกระดับกลยุทธ์ของคุณด้วยเครื่องมือวิเคราะห์ข้อมูลจาก Keptrade.',
    keywords: ['Keptrade', 'บันทึกการเทรด', 'วิเคราะห์การเทรด', 'วิเคราะห์ผลงาน', 'จัดการพอร์ต'],
    ogLocale: 'th_TH'
  }
};

type SupportedLocale = keyof typeof localeMetadata;

/**
 * Generate page metadata localized for the requested locale.
 *
 * @param params - A promise resolving to an object with a `locale` string; the locale selects per-locale metadata (unknown locales default to `en`).
 * @returns A Metadata object configured for the selected locale, including a title (with template), description, keywords, alternates (canonical and per-language URLs), Open Graph data (type, siteName, title, description, url, locale, images), and Twitter card fields.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const normalizedLocale = (locale in localeMetadata ? locale : 'en') as SupportedLocale;
  const meta = localeMetadata[normalizedLocale];
  const localeUrl = `${siteUrl}/${normalizedLocale}`;

  return {
    title: {
      default: meta.title,
      template: `%s | Keptrade`
    },
    description: meta.description,
    keywords: meta.keywords,
    alternates: {
      canonical: localeUrl,
      languages: {
        en: `${siteUrl}/en`,
        th: `${siteUrl}/th`
      }
    },
    openGraph: {
      type: 'website',
      siteName: 'Keptrade',
      title: meta.title,
      description: meta.description,
      url: localeUrl,
      locale: meta.ogLocale,
      images: [
        {
          url: `${siteUrl}/window.svg`,
          width: 1200,
          height: 630,
          alt: 'Keptrade trading analytics overview'
        }
      ]
    },
    twitter: {
      card: 'summary_large_image',
      title: meta.title,
      description: meta.description,
      images: [`${siteUrl}/window.svg`]
    }
  };
}

/**
 * Layout component that wraps page content with locale-aware providers and applies locale-specific fonts.
 *
 * Loads translation messages for the resolved locale and renders the provided `children` inside
 * NextIntlClientProvider, QueryProvider, UserProvider, and PortfolioProvider. If the resolved
 * locale is not supported, this component triggers a 404 via `notFound()`.
 *
 * @param children - The page content to render inside the layout providers.
 * @param params - A promise resolving to an object with a `locale` string used to select messages and fonts.
 * @returns A React element that wraps `children` with localization and application providers and applies the appropriate font for the resolved locale.
 */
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