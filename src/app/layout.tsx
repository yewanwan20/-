import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI 知识管家",
  description: "基于 RAG 的个人 AI 知识库问答系统",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="h-full flex">
        <Navbar />
        <main className="flex-1 flex flex-col overflow-hidden bg-gray-50">
          {children}
        </main>
      </body>
    </html>
  );
}
