import { Chunk } from "@/types";
import { Card, CardContent } from "./ui/card";
import { Badge } from "./ui/badge";

interface ChunkViewerProps {
  chunks: Chunk[];
}

export function ChunkViewer({ chunks }: ChunkViewerProps) {
  if (chunks.length === 0) {
    return (
      <div className="text-center py-12 text-sm text-gray-400">
        暂无文本片段
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {chunks.map((chunk) => (
        <Card key={chunk.id}>
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="info">片段 #{chunk.chunkIndex + 1}</Badge>
              <span className="text-xs text-gray-400">
                {chunk.charCount} 字符
              </span>
            </div>
            <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
              {chunk.content}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
