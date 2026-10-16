import type { Metadata } from "next";
import { Cormorant_SC, Cormorant_Garamond, Poppins } from "next/font/google";
import "./globals.css";

// Font Cormorant SC
const cormorantSC = Cormorant_SC({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-cormorant-sc",
  display: "swap",
});

// Font Cormorant Garamond
const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant-garamond",
  display: "swap",
});

// Font Poppins
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "LOVECOO - Floral Design",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorantSC.variable} ${cormorantGaramond.variable} ${poppins.variable}`}
    >
      <body className="antialiased bg-[#f4f4f4] text-[#2a2a2a]">
        {children}
      </body>
    </html>
  );
}
