"use client";

import { Document } from "@/types";
import { Card, CardContent } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { formatBytes, formatDate } from "@/lib/utils";
import { FileText, Eye, Trash2, Loader2, AlertCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Dialog } from "./ui/dialog";

interface DocumentCardProps {
  document: Document;
  onDelete: (id: string) => void;
}

const typeLabels: Record<string, string> = {
  pdf: "PDF",
  txt: "TXT",
  md: "Markdown",
};

const statusConfig: Record<
  string,
  { label: string; variant: "success" | "warning" | "error" | "info" }
> = {
  ready: { label: "就绪", variant: "success" },
  processing: { label: "处理中", variant: "warning" },
  error: { label: "失败", variant: "error" },
};

export function DocumentCard({ document: doc, onDelete }: DocumentCardProps) {
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const status =
    statusConfig[doc.status] || { label: doc.status, variant: "info" as const };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await fetch(`/api/documents/${doc.id}`, { method: "DELETE" });
      onDelete(doc.id);
      setShowDelete(false);
    } catch {
      // ignore
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center shrink-0 mt-0.5">
              <FileText size={18} className="text-blue-600" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h4 className="text-sm font-semibold text-gray-900 truncate">
                  {doc.originalName}
                </h4>
                <Badge
                  variant={
                    typeLabels[doc.fileType] ? "default" : "default"
                  }
                >
                  {typeLabels[doc.fileType] || doc.fileType}
                </Badge>
                <Badge variant={status.variant}>{status.label}</Badge>
              </div>
              <div className="flex items-center gap-4 text-xs text-gray-400 mt-2">
                <span>{formatBytes(doc.fileSize)}</span>
                {doc.status === "ready" && (
                  <>
                    <span>{doc.chunkCount} 个片段</span>
                    <span>{doc.charCount.toLocaleString()} 字符</span>
                  </>
                )}
                {doc.status === "error" && doc.errorMessage && (
                  <span className="text-red-500 flex items-center gap-1">
                    <AlertCircle size={12} />
                    {doc.errorMessage}
                  </span>
                )}
                <span className="ml-auto">{formatDate(doc.createdAt)}</span>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {doc.status === "ready" && (
                <Link href={`/documents/${doc.id}`}>
                  <Button variant="ghost" size="sm" title="查看详情">
                    <Eye size={16} />
                  </Button>
                </Link>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDelete(true)}
                title="删除"
              >
                <Trash2 size={16} className="text-gray-400 hover:text-red-500" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={showDelete}
        onClose={() => setShowDelete(false)}
        title="删除文档"
        onConfirm={handleDelete}
        confirmLabel="删除"
        confirmVariant="danger"
        loading={deleting}
      >
        <p className="text-sm text-gray-600">
          确定要删除 <span className="font-semibold">{doc.originalName}</span> 吗？
          该文档的所有文本片段和向量数据都将被永久删除。
        </p>
      </Dialog>
    </>
  );
}
