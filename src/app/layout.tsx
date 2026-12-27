import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClassRescue — Timetable Disruption Coordinator",
  description:
    "AI-assisted parsing with deterministic conflict-free timetable recovery and instant WhatsApp student notices.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
