export type FileType = "pdf" | "txt" | "md" | "url";
export type DocStatus = "processing" | "ready" | "error";

export interface Document {
  id: string;
  filename: string;
  originalName: string;
  fileType: FileType;
  fileSize: number;
  status: DocStatus;
  errorMessage?: string;
  chunkCount: number;
  charCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Chunk {
  id: string;
  documentId: string;
  chunkIndex: number;
  content: string;
  charCount: number;
}

export interface SearchResult {
  chunkId: string;
  documentId: string;
  documentName: string;
  content: string;
  similarity: number;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  sources?: SearchResult[];
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
}
