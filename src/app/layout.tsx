import type { Metadata } from "next";
import "./globals.css";
import { Inter, Roboto_Mono, Sora } from "next/font/google";
import { cn } from "@/lib/utils";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { JsonLd } from "@/components/json-ld";
import { PublicChrome } from "@/components/public-chrome";
import { SiteFooter } from "@/components/site-footer";
import {
    buildOrganizationJsonLd,
    buildWebsiteJsonLd,
    getRootMetadata,
} from "@/lib/seo";
import { TooltipProvider } from "@/components/ui/tooltip";

export const metadata: Metadata = getRootMetadata();

const inter = Inter({
    subsets: ["latin"],
    display: "swap",
    variable: "--font-inter",
});

const sora = Sora({
    subsets: ["latin"],
    display: "swap",
    variable: "--font-sora",
});

const robotoMono = Roboto_Mono({
    subsets: ["latin"],
    display: "swap",
    variable: "--font-roboto-mono",
});

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html
            lang="en"
            className={cn(
                "h-full",
                "antialiased",
                inter.variable,
                sora.variable,
                robotoMono.variable,
            )}
        >
            <head>
                <link
                    rel="preconnect"
                    href="https://res.cloudinary.com"
                    crossOrigin="anonymous"
                />
                <link rel="dns-prefetch" href="https://res.cloudinary.com" />
            </head>
            <body className="min-h-full flex flex-col" suppressHydrationWarning>
                <JsonLd data={buildWebsiteJsonLd()} />
                <JsonLd data={buildOrganizationJsonLd()} />
                {process.env.VERCEL === "1" && <>
                    <Analytics />
                    <SpeedInsights />
                </>}
                <TooltipProvider>
                    <PublicChrome footer={<SiteFooter />}>{children}</PublicChrome>
                </TooltipProvider>
            </body>
        </html>
    );
}
