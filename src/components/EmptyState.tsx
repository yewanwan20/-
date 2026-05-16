import { FileQuestion, Upload } from "lucide-react";
import { Button } from "./ui/button";
import Link from "next/link";

interface EmptyStateProps {
  type: "documents" | "chat";
}

export function EmptyState({ type }: EmptyStateProps) {
  if (type === "documents") {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mb-4">
          <Upload size={28} className="text-blue-500" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-1">
          还没有上传文档
        </h3>
        <p className="text-sm text-gray-500 max-w-sm mb-6">
          上传 PDF、Markdown 或 TXT 文件，构建你的个人知识库，然后向 AI 提问
        </p>
        <p className="text-xs text-gray-400">
          支持拖拽上传，单个文件不超过 50MB
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mb-4">
        <FileQuestion size={28} className="text-blue-500" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-1">
        知识库还是空的
      </h3>
      <p className="text-sm text-gray-500 max-w-sm mb-6">
        请先上传一些文档到知识库，然后就可以开始提问了
      </p>
      <Link href="/">
        <Button>去上传文档</Button>
      </Link>
    </div>
  );
}
