import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SwiftCash – Fast Crypto OTC Exchange",
  description: "Nigeria's most transparent crypto OTC exchange. Buy & sell BTC, ETH, USDT at the best rates with instant payouts.",
  keywords: "crypto, OTC, bitcoin, ethereum, USDT, Nigeria, Ghana, exchange",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
