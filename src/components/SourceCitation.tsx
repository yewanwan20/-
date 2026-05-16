import { useState } from "react";
import { ChevronDown, ChevronRight, FileText } from "lucide-react";

interface SourceCitationProps {
  sources: {
    chunkId: string;
    documentName: string;
    content: string;
    similarity: number;
  }[];
}

export function SourceCitation({ sources }: SourceCitationProps) {
  const [expanded, setExpanded] = useState(false);

  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-gray-100">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
      >
        {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        参考了 {sources.length} 个来源
      </button>

      {expanded && (
        <div className="mt-2 space-y-2">
          {sources.map((source, i) => (
            <div
              key={source.chunkId}
              className="bg-gray-50 rounded-lg p-3 border border-gray-100"
            >
              <div className="flex items-center gap-2 mb-1">
                <FileText size={12} className="text-gray-400" />
                <span className="text-xs font-medium text-gray-600">
                  {source.documentName}
                </span>
                <span className="text-xs text-gray-400">
                  来源 {i + 1} · 相关度 {(source.similarity * 100).toFixed(0)}%
                </span>
              </div>
              <p className="text-xs text-gray-500 line-clamp-3">
                {source.content}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
