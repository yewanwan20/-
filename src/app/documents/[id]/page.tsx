"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { Document, Chunk } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChunkViewer } from "@/components/ChunkViewer";
import { formatBytes, formatDate } from "@/lib/utils";
import { ArrowLeft, FileText } from "lucide-react";

export default function DocumentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [document, setDocument] = useState<Document | null>(null);
  const [chunks, setChunks] = useState<Chunk[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/documents/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
        } else {
          setDocument(data.document);
          setChunks(data.chunks || []);
        }
      })
      .catch(() => setError("加载失败"))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex-1 overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200 bg-white">
          <Skeleton className="h-6 w-48 mb-1" />
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="max-w-3xl mx-auto px-6 py-6 space-y-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      </div>
    );
  }

  if (error || !document) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">
            {error || "文档未找到"}
          </p>
          <Button onClick={() => router.push("/")}>
            <ArrowLeft size={16} className="mr-1" />
            返回文档库
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-6 py-4 border-b border-gray-200 bg-white">
        <button
          onClick={() => router.push("/")}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-2 cursor-pointer"
        >
          <ArrowLeft size={14} />
          返回文档库
        </button>
        <h1 className="text-lg font-bold text-gray-900">
          {document.originalName}
        </h1>
        <p className="text-sm text-gray-500">
          {document.chunkCount} 个片段 · {document.charCount.toLocaleString()}{" "}
          字符 · {formatBytes(document.fileSize)} ·{" "}
          {formatDate(document.createdAt)}
        </p>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-6">
        <ChunkViewer chunks={chunks} />
      </div>
    </div>
  );
}
