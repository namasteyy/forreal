import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/frontend/components/providers/theme-provider";

export const metadata: Metadata = {
  title: "forreal",
  description: "forreal — messaging with real-time AI communication coaching",
};

export const viewport: Viewport = {
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={true}
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
