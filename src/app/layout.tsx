import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AiChatbot from "@/components/AiChatbot";
import RoutePrefetcher from "@/components/RoutePrefetcher";
import { ToastProvider } from "@/context/ToastContext";
import { ThemeProvider } from "@/context/ThemeContext";
import "./global.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CampusHub × CMRIT | Official College Event Management Portal",
    template: "%s | CampusHub CMRIT",
  },
  description:
    "Official college event portal for CMR Institute of Technology, Bengaluru (NAAC A++). Discover CoE calendar events, register with USN, pay in INR, and get QR entry passes.",
  keywords: [
    "CMRIT",
    "CMR Institute of Technology",
    "CampusHub",
    "college events",
    "calendar of events",
    "hackathon",
    "AURA 26",
    "SPARDHA 26",
  ],
  authors: [{ name: "CampusHub × CMRIT" }],
  openGraph: {
    type: "website",
    siteName: "CampusHub × CMRIT",
    title: "CampusHub × CMRIT | Official College Event Portal",
    description: "Discover CMRIT CoE events, register online, and download verified QR entry passes.",
    images: [{ url: "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "CampusHub × CMRIT | Official College Event Portal",
    description: "Discover CMRIT CoE events, register online, and download verified QR entry passes.",
  },
  icons: {
    icon: "/favicon.svg",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <div className="site-backdrop" aria-hidden="true" />
        <ThemeProvider>
          <ToastProvider>
            <RoutePrefetcher />
            <Navbar />
            <main style={{ position: "relative", zIndex: 1 }}>{children}</main>
            <Footer />
            <AiChatbot />
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
