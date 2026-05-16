"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import { Files, MessageSquare, BookOpen } from "lucide-react";

const navItems = [
  { href: "/", label: "文档库", icon: Files },
  { href: "/chat", label: "AI 问答", icon: MessageSquare },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <aside className="w-60 bg-gray-900 text-gray-300 flex flex-col h-full shrink-0">
      <div className="px-5 py-5 border-b border-gray-800">
        <Link href="/" className="flex items-center gap-2.5">
          <BookOpen size={24} className="text-blue-400" />
          <span className="text-lg font-bold text-white tracking-tight">
            AI 知识管家
          </span>
        </Link>
        <p className="text-xs text-gray-500 mt-1">基于 RAG 的智能知识库</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                active
                  ? "bg-blue-600/20 text-blue-400"
                  : "text-gray-400 hover:text-gray-200 hover:bg-gray-800"
              )}
            >
              <Icon size={18} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-gray-800 text-xs text-gray-500">
        Powered by DeepSeek & RAG
      </div>
    </aside>
  );
}
