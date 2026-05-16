"use client";

import { useState, useEffect, useCallback } from "react";
import { ChatPanel } from "@/components/ChatPanel";
import { Plus, MessageSquare, Trash2, Loader2 } from "lucide-react";
import { clsx } from "clsx";

interface SessionInfo {
  id: string;
  title: string;
  updatedAt: string;
  messageCount: number;
}

export default function ChatPage() {
  const [hasDocuments, setHasDocuments] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const loadSessions = useCallback(async () => {
    try {
      const res = await fetch("/api/chat/sessions");
      const data = await res.json();
      setSessions(data.sessions || []);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    Promise.all([
      fetch("/api/documents")
        .then((res) => res.json())
        .then((data) => {
          setHasDocuments(
            data.documents?.some((d: { status: string }) => d.status === "ready")
          );
        }),
      loadSessions(),
    ]).finally(() => setLoading(false));
  }, [loadSessions]);

  // Auto-create session if none exist
  useEffect(() => {
    if (!loading && sessions.length === 0) {
      fetch("/api/chat/sessions", { method: "POST" })
        .then((res) => res.json())
        .then((s) => {
          setActiveSessionId(s.id);
          loadSessions();
        });
    } else if (!loading && sessions.length > 0 && !activeSessionId) {
      setActiveSessionId(sessions[0].id);
    }
  }, [loading, sessions, activeSessionId]);

  const createSession = async () => {
    const res = await fetch("/api/chat/sessions", { method: "POST" });
    const s = await res.json();
    setActiveSessionId(s.id);
    loadSessions();
  };

  const deleteSession = async (id: string) => {
    await fetch(`/api/chat/sessions/${id}`, { method: "DELETE" });
    if (activeSessionId === id) {
      setActiveSessionId(null);
    }
    loadSessions();
  };

  const handleMessagesUpdated = useCallback(() => {
    loadSessions();
  }, [loadSessions]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Session sidebar */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="lg:hidden fixed top-3 left-3 z-30 p-2 bg-white rounded-lg shadow border cursor-pointer"
      >
        <MessageSquare size={18} />
      </button>

      <div
        className={clsx(
          "w-56 bg-white border-r border-gray-200 flex flex-col shrink-0 transition-all",
          !sidebarOpen && "hidden lg:flex"
        )}
      >
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
          <span className="text-sm font-semibold text-gray-700">对话历史</span>
          <button
            onClick={createSession}
            className="p-1.5 rounded-md hover:bg-gray-100 text-gray-500 hover:text-gray-700 cursor-pointer"
            title="新建对话"
          >
            <Plus size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {sessions.map((s) => (
            <div
              key={s.id}
              onClick={() => setActiveSessionId(s.id)}
              className={clsx(
                "group flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer text-sm transition-colors",
                activeSessionId === s.id
                  ? "bg-blue-50 text-blue-700"
                  : "text-gray-600 hover:bg-gray-50"
              )}
            >
              <MessageSquare size={14} className="shrink-0" />
              <span className="flex-1 truncate">{s.title}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteSession(s.id);
                }}
                className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-100 text-gray-400 hover:text-red-500 cursor-pointer"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}

          {sessions.length === 0 && (
            <p className="text-xs text-gray-400 text-center py-8">
              还没有对话记录
            </p>
          )}
        </div>
      </div>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 bg-white flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1 rounded hover:bg-gray-100 cursor-pointer hidden lg:block"
          >
            <MessageSquare size={18} className="text-gray-500" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-gray-900">AI 问答</h1>
            <p className="text-sm text-gray-500">基于知识库的智能问答 · 来源引用</p>
          </div>
        </div>

        {activeSessionId ? (
          <ChatPanel
            key={activeSessionId}
            sessionId={activeSessionId}
            hasDocuments={hasDocuments}
            onMessagesUpdated={handleMessagesUpdated}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
            选择一个对话或创建新对话
          </div>
        )}
      </div>
    </div>
  );
}
