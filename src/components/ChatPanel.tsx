"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { ChatMessage } from "./ChatMessage";
import { ChatInput } from "./ChatInput";
import { EmptyState } from "./EmptyState";
import { generateId } from "@/lib/utils";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: {
    chunkId: string;
    documentName: string;
    content: string;
    similarity: number;
  }[];
}

interface ChatPanelProps {
  sessionId: string;
  hasDocuments: boolean;
  onMessagesUpdated: () => void;
}

export function ChatPanel({
  sessionId,
  hasDocuments,
  onMessagesUpdated,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load messages from DB
  useEffect(() => {
    setInitialLoading(true);
    fetch(`/api/chat/sessions/${sessionId}`)
      .then((res) => res.json())
      .then((data) => {
        setMessages(data.messages || []);
      })
      .catch(() => {})
      .finally(() => setInitialLoading(false));
  }, [sessionId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const saveMessages = async (msgs: Message[]) => {
    try {
      await fetch("/api/chat", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          messages: msgs.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            sources: m.sources || null,
          })),
        }),
      });
    } catch { /* ignore */ }
  };

  const handleSend = async (question: string) => {
    const userMsg: Message = { id: generateId(), role: "user", content: question };
    const assistantMsg: Message = { id: generateId(), role: "assistant", content: "" };
    const newMessages = [...messages, userMsg, assistantMsg];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });

      if (!res.ok) {
        const err = await res.json();
        const updated = newMessages.map((m) =>
          m.id === assistantMsg.id
            ? { ...m, content: err.error || "请求失败" }
            : m
        );
        setMessages(updated);
        saveMessages(updated);
        onMessagesUpdated();
        setIsLoading(false);
        return;
      }

      // Stream SSE and parse content + sources from stream
      const reader = res.body?.getReader();
      if (!reader) {
        setIsLoading(false);
        return;
      }

      const decoder = new TextDecoder();
      let fullContent = "";
      let buffer = "";
      let streamSources:
        | { chunkId: string; documentName: string; similarity: number }[]
        | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6);

          // Check for sources marker
          if (data.startsWith("[SOURCES]")) {
            try {
              streamSources = JSON.parse(data.slice(9));
            } catch { /* skip */ }
            continue;
          }

          if (data === "[DONE]") continue;

          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              fullContent += delta;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsg.id ? { ...m, content: fullContent } : m
                )
              );
            }
          } catch { /* skip */ }
        }
      }

      // Final update with sources
      const finalMessages = newMessages.map((m) =>
        m.id === assistantMsg.id
          ? {
              ...m,
              content: fullContent,
              sources: streamSources?.map((s) => ({
                ...s,
                content: "",
              })),
            }
          : m
      );
      setMessages(finalMessages);
      saveMessages(finalMessages);
      onMessagesUpdated();
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsg.id
            ? { ...m, content: "网络请求失败，请稍后重试" }
            : m
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!hasDocuments && messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col min-h-0">
        <EmptyState type="chat" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto min-h-0 py-4 space-y-1 bg-gray-50"
      >
        {messages.map((msg) => (
          <ChatMessage
            key={msg.id}
            role={msg.role}
            content={msg.content}
            sources={msg.sources}
            isLoading={
              isLoading &&
              msg.role === "assistant" &&
              msg.id === messages[messages.length - 1]?.id &&
              !msg.content
            }
          />
        ))}
      </div>
      <ChatInput
        onSend={handleSend}
        isLoading={isLoading}
        disabled={!hasDocuments}
      />
    </div>
  );
}
