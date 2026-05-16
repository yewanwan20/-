import { clsx } from "clsx";
import { Bot, User } from "lucide-react";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { SourceCitation } from "./SourceCitation";

interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
  sources?: {
    chunkId: string;
    documentName: string;
    content: string;
    similarity: number;
  }[];
  isLoading?: boolean;
}

export function ChatMessage({
  role,
  content,
  sources,
  isLoading,
}: ChatMessageProps) {
  const isUser = role === "user";

  return (
    <div
      className={clsx(
        "flex gap-3 px-4 py-3",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-0.5">
          <Bot size={16} className="text-blue-600" />
        </div>
      )}

      <div
        className={clsx(
          "max-w-[75%] rounded-2xl px-4 py-3",
          isUser
            ? "bg-blue-600 text-white rounded-br-md"
            : "bg-white border border-gray-200 rounded-bl-md shadow-sm"
        )}
      >
        {isUser ? (
          <p className="text-sm whitespace-pre-wrap">{content}</p>
        ) : (
          <>
            {content ? (
              <MarkdownRenderer
                content={content}
                className={isLoading ? "opacity-70" : ""}
              />
            ) : (
              <div className="flex items-center gap-1 text-gray-400 text-sm">
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0s]" />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0.15s]" />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0.3s]" />
              </div>
            )}
            {!isLoading && sources && sources.length > 0 && (
              <SourceCitation sources={sources} />
            )}
          </>
        )}
      </div>

      {isUser && (
        <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center shrink-0 mt-0.5">
          <User size={16} className="text-white" />
        </div>
      )}
    </div>
  );
}
