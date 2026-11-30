import type { Metadata } from "next";
import "./globals.css";
import "./appearance.css";

export const metadata: Metadata = {
  title: "KoVault Financial | Know your money",
  description: "Your financial life in one place. Private KoVault V2 beta.",
  robots: { index: false, follow: false },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
