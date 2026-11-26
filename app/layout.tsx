import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Sora } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  weight: ["600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Boutique Byashara | Genuine Electronics in Rwanda",
    template: "%s | Boutique Byashara",
  },
  description:
    "Boutique Byashara — genuine smartphones, laptops, TVs, audio and accessories in Rwanda. Best prices, fast delivery, secure payment.",
  keywords: ["electronics", "Rwanda electronics", "accessories", "chargers", "speakers", "power banks"],
  authors: [{ name: "BOUTIQUE BYASHARA" }],
  creator: "BOUTIQUE BYASHARA",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://byashara.com"),
  openGraph: {
    type: "website",
    locale: "en_RW",
    siteName: "BOUTIQUE BYASHARA",
    title: "BOUTIQUE BYASHARA",
    description: "Genuine electronics at the best prices in Rwanda.",
  },
  twitter: {
    card: "summary_large_image",
    title: "BOUTIQUE BYASHARA",
    description: "Genuine electronics at the best prices in Rwanda.",
  },
  robots: { index: true, follow: true },
  icons: {
    icon: [
      { url: "/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/logo.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${jakarta.variable} ${sora.variable}`}>
      <body suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange={false}
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
