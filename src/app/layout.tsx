import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ops Queue | QuickOps",
  description:
    "Coordinator queue for triaging incoming ops requests and assigning them to available agents.",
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
