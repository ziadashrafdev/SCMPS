import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({subsets:['latin'],variable:'--font-sans'});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const removeBrowserExtensionAttributes = `
  (() => {
    const isExtensionAttribute = (name) =>
      name === "bis_skin_checked" ||
      name === "bis_register" ||
      name.startsWith("__processed_");

    const removeAttributes = (node) => {
      if (!(node instanceof Element)) return;

      for (const attribute of Array.from(node.attributes)) {
        if (isExtensionAttribute(attribute.name)) {
          node.removeAttribute(attribute.name);
        }
      }

      for (const element of node.querySelectorAll("*")) {
        for (const attribute of Array.from(element.attributes)) {
          if (isExtensionAttribute(attribute.name)) {
            element.removeAttribute(attribute.name);
          }
        }
      }
    };

    removeAttributes(document.documentElement);

    new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "attributes") {
          if (
            record.attributeName &&
            isExtensionAttribute(record.attributeName)
          ) {
            record.target.removeAttribute(record.attributeName);
          }
        } else {
          for (const node of record.addedNodes) {
            removeAttributes(node);
          }
        }
      }
    }).observe(document.documentElement, {
      attributes: true,
      childList: true,
      subtree: true,
    });
  })();
`;

export const metadata: Metadata = {
  title: "SCMPS | Smart Campus Parking",
  description:
    "A smarter way to connect campus parking, permits, and access — all in one place.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("h-full", "antialiased", geistSans.variable, geistMono.variable, "font-sans", inter.variable)}
    >
      <head>
        <Script
          id="remove-browser-extension-attributes"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: removeBrowserExtensionAttributes,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
