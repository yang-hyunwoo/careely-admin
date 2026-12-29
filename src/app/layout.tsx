import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Careely Admin",
  description: "Careely 관리자 웹",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
