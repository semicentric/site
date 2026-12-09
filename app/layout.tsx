import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import localFont from "next/font/local";
import SiteHeader from "../components/SiteHeader";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});



const instrumentSans = localFont({
  variable: "--font-instrument-sans",
  src: [
    { path: "./fonts/instrument-sans-semibold.woff2", weight: "600", style: "normal" },
    { path: "./fonts/instrument-sans-bold.woff2", weight: "700", style: "normal" },
  ],
});





export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://semicentric.co"),
  title: "semicentric",
  description:
    "semicentric is a security company. the machine in front of you should answer to you.",
  openGraph: {
    type: "website",
    url: "https://semicentric.co",
    siteName: "semicentric",
    images: [{
      url: "/og-image.png",
      width: 1200,
      height: 630,
      alt: "semicentric — The machine should answer to you. An ASCII rendering of the semicentric emblem.",
    }],
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const Agentation =
    process.env.NODE_ENV === "development"
      ? (await import("agentation")).Agentation
      : null;

  return (
    <html
      lang="en"
      className={`${inter.variable} ${instrumentSans.variable} h-full antialiased`}
    >
      <body className="min-h-dvh">
        <SiteHeader />
        {children}
        {Agentation && <Agentation />}
      </body>
    </html>
  );
}
