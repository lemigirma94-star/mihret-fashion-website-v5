import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  openGraph: { title: "Mihret Fashion", images: ["/images/dresses/teal-tropical-2.jpg"], type: "website" },
  twitter: { card: "summary_large_image" },
  title: "Mihret Fashion — Premium Chiffon Dresses in Ethiopia",
  description:
    "Shop 20+ authentic Ethiopian chiffon kemis & netela dresses. Prices 4000-7000 ETB. Delivery across Ethiopia.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;0,800;0,900;1,500;1,600;1,700&family=Poppins:wght@300;400;500;600;700;800&family=Noto+Sans+Ethiopic:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#fff8f6] text-[#3d0a24] antialiased">
        {children}
      </body>
    </html>
  );
}
