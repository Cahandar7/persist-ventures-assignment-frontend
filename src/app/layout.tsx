import type { Metadata } from "next";
import { ToastProvider } from "@/components/toast";
import { PreferencesProvider } from "@/components/preferences";
import "./globals.css";

export const metadata: Metadata = { title: "LumaVault", description: "Fast, private cloud storage for every file" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-theme="dark" suppressHydrationWarning><body><PreferencesProvider><ToastProvider>{children}</ToastProvider></PreferencesProvider></body></html>;
}
