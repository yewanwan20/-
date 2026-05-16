"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, Link, X, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { clsx } from "clsx";

interface FileUploadProps {
  onUploadComplete: () => void;
}

export function FileUpload({ onUploadComplete }: FileUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [urlLoading, setUrlLoading] = useState(false);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;

      setUploading(true);
      setError(null);
      setSuccess(null);

      for (const file of acceptedFiles) {
        try {
          const formData = new FormData();
          formData.append("file", file);

          const res = await fetch("/api/documents", {
            method: "POST",
            body: formData,
          });

          const data = await res.json();

          if (res.ok && data.status === "ready") {
            setSuccess(`"${file.name}" 上传成功 (${data.chunkCount} 个片段)`);
          } else if (res.ok && data.status === "error") {
            setError(`"${file.name}" 处理失败: ${data.errorMessage}`);
          } else {
            setError(data.error || "上传失败");
          }
        } catch {
          setError(`"${file.name}" 上传失败: 网络错误`);
        }
      }

      setUploading(false);
      onUploadComplete();
    },
    [onUploadComplete]
  );

  const handleUrlSubmit = async () => {
    const url = urlInput.trim();
    if (!url) return;

    try {
      new URL(url);
    } catch {
      setError("请输入有效的 URL 地址");
      return;
    }

    setUrlLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      const data = await res.json();

      if (res.ok && data.status === "ready") {
        setSuccess(`链接内容已抓取: "${data.originalName}" (${data.chunkCount} 个片段)`);
        setUrlInput("");
        onUploadComplete();
      } else {
        setError(data.error || "抓取失败");
      }
    } catch {
      setError("链接抓取失败: 网络错误");
    } finally {
      setUrlLoading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "text/plain": [".txt"],
      "text/markdown": [".md"],
      "text/x-markdown": [".md"],
    },
    maxSize: 50 * 1024 * 1024,
    disabled: uploading,
  });

  return (
    <div className="space-y-3">
      {/* File upload zone */}
      <div
        {...getRootProps()}
        className={clsx(
          "relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all",
          isDragActive
            ? "border-blue-400 bg-blue-50"
            : "border-gray-300 hover:border-gray-400 bg-gray-50/50",
          uploading && "opacity-50 cursor-not-allowed"
        )}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-2">
          <div
            className={clsx(
              "w-12 h-12 rounded-full flex items-center justify-center",
              isDragActive ? "bg-blue-100" : "bg-gray-100"
            )}
          >
            {uploading ? (
              <Loader2 size={22} className="animate-spin text-blue-500" />
            ) : (
              <Upload
                size={22}
                className={isDragActive ? "text-blue-600" : "text-gray-500"}
              />
            )}
          </div>
          <div>
            <p className="text-sm font-medium text-gray-700">
              {isDragActive
                ? "松开以上传文件"
                : uploading
                ? "正在处理..."
                : "拖拽文件到此处，或点击上传"}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              PDF、Markdown、TXT，单文件不超过 50MB
            </p>
          </div>
        </div>
      </div>

      {/* URL input */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Link
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleUrlSubmit()}
            placeholder="或粘贴网页链接，抓取内容到知识库..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder:text-gray-400"
            disabled={urlLoading || uploading}
          />
        </div>
        <button
          onClick={handleUrlSubmit}
          disabled={!urlInput.trim() || urlLoading}
          className={clsx(
            "px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer",
            urlInput.trim() && !urlLoading
              ? "bg-blue-600 text-white hover:bg-blue-700"
              : "bg-gray-100 text-gray-400 cursor-not-allowed"
          )}
        >
          {urlLoading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            "抓取"
          )}
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 text-red-700 text-sm">
          <AlertCircle size={16} />
          {error}
          <button
            onClick={() => setError(null)}
            className="ml-auto text-red-400 hover:text-red-600 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm">
          <CheckCircle2 size={16} />
          {success}
          <button
            onClick={() => setSuccess(null)}
            className="ml-auto text-emerald-400 hover:text-emerald-600 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
