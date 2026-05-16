"use client";

import { useState, useEffect, useCallback } from "react";
import { FileUpload } from "@/components/FileUpload";
import { DocumentList } from "@/components/DocumentList";
import { EmptyState } from "@/components/EmptyState";
import { Document } from "@/types";

export default function HomePage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDocuments = useCallback(async () => {
    try {
      const res = await fetch("/api/documents");
      const data = await res.json();
      setDocuments(data.documents || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleUploadComplete = () => {
    fetchDocuments();
  };

  const handleDelete = (id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-gray-200 bg-white">
        <h1 className="text-lg font-bold text-gray-900">文档库</h1>
        <p className="text-sm text-gray-500">上传和管理你的知识文档</p>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-6 py-6 space-y-6">
          <FileUpload onUploadComplete={handleUploadComplete} />

          {!loading && documents.length === 0 ? (
            <EmptyState type="documents" />
          ) : (
            <DocumentList
              documents={documents}
              loading={loading}
              onDelete={handleDelete}
            />
          )}
        </div>
      </div>
    </>
  );
}
