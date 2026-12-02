import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Ajaia Docs — A little space for big ideas", template: "%s · Ajaia Docs" },
  description: "A calm, collaborative space to write, organize, and share your documents.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<Toaster richColors position="bottom-right" /></body></html>;
}
