import { NextRequest, NextResponse } from "next/server";
import { getDb, saveDb } from "@/lib/db";
import { saveFile, getFilePath } from "@/lib/file-store";
import { parseDocument } from "@/lib/parser";
import { chunkText } from "@/lib/chunker";
import { addVectors } from "@/lib/vectorstore";
import { generateId, getFileType } from "@/lib/utils";
import { FileType } from "@/types";

interface SqlDatabase {
  run(sql: string, params?: unknown[]): void;
  exec(sql: string, params?: unknown[]): { columns: string[]; values: unknown[][] }[];
  prepare(sql: string): {
    bind(params?: unknown[]): boolean;
    step(): boolean;
    get(params?: unknown[]): unknown[];
    free(): boolean;
    run(params?: unknown[]): void;
    reset(): void;
  };
}

async function processText(
  db: SqlDatabase,
  doc: { id: string; originalName: string; fileType: FileType; sourceUrl?: string },
  text: string
) {
  const chunks = chunkText(text);

  const chunkRecords = chunks.map((content, index) => ({
    id: generateId(),
    documentId: doc.id,
    chunkIndex: index,
    content,
    charCount: content.length,
  }));

  const insertStmt = db.prepare(
    `INSERT INTO chunks (id, document_id, chunk_index, content, char_count)
     VALUES (?, ?, ?, ?, ?)`
  );
  for (const chunk of chunkRecords) {
    insertStmt.run([
      chunk.id,
      chunk.documentId,
      chunk.chunkIndex,
      chunk.content,
      chunk.charCount,
    ]);
  }
  insertStmt.free();

  addVectors(
    chunkRecords.map((c) => ({
      chunkId: c.id,
      documentId: c.documentId,
      content: c.content,
      documentName: doc.originalName,
    }))
  );

  db.run(
    `UPDATE documents
     SET status = 'ready', chunk_count = ?, char_count = ?,
         updated_at = datetime('now')
     WHERE id = ?`,
    [chunks.length, text.length, doc.id]
  );
  saveDb();

  return {
    id: doc.id,
    originalName: doc.originalName,
    fileType: doc.fileType,
    status: "ready" as const,
    chunkCount: chunks.length,
    charCount: text.length,
  };
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&ldquo;/g, "“")
    .replace(/&rdquo;/g, "”")
    .replace(/\s+/g, " ")
    .trim();
}

// Separate GET to avoid route conflict
export async function GET() {
  try {
    const db = await getDb();
    const rows = db.exec(
      `SELECT id, filename, original_name, file_type, file_size,
              status, error_message, chunk_count, char_count,
              source_url, created_at, updated_at
       FROM documents ORDER BY created_at DESC`
    );

    if (!rows.length) {
      return NextResponse.json({ documents: [] });
    }

    const documents = rows[0].values.map((row: unknown[]) => ({
      id: row[0] as string,
      filename: row[1] as string,
      originalName: row[2] as string,
      fileType: row[3] as FileType,
      fileSize: row[4] as number,
      status: row[5] as string,
      errorMessage: (row[6] as string) || undefined,
      chunkCount: row[7] as number,
      charCount: row[8] as number,
      sourceUrl: (row[9] as string) || undefined,
      createdAt: row[10] as string,
      updatedAt: row[11] as string,
    }));

    return NextResponse.json({ documents });
  } catch (error) {
    console.error("GET /api/documents error:", error);
    return NextResponse.json(
      { error: "Failed to fetch documents" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const contentType = req.headers.get("content-type") || "";

  // URL submission
  if (contentType.includes("application/json")) {
    try {
      const { url } = await req.json();
      if (!url) {
        return NextResponse.json({ error: "URL is required" }, { status: 400 });
      }

      let parsedUrl: URL;
      try {
        parsedUrl = new URL(url);
      } catch {
        return NextResponse.json({ error: "无效的 URL" }, { status: 400 });
      }

      // Fetch URL content
      const fetchRes = await fetch(parsedUrl.toString(), {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; KnowledgeButler/1.0)" },
        signal: AbortSignal.timeout(15000),
      });

      if (!fetchRes.ok) {
        return NextResponse.json(
          { error: `抓取失败: HTTP ${fetchRes.status}` },
          { status: 400 }
        );
      }

      const html = await fetchRes.text();
      const text = stripHtml(html).slice(0, 50000);
      const title = parsedUrl.hostname + parsedUrl.pathname.slice(0, 40);
      const name = text.slice(0, 80).replace(/\s+/g, " ").trim() + "...";

      const db = await getDb();
      const id = generateId();

      db.run(
        `INSERT INTO documents (id, filename, original_name, file_type, file_size, source_url, status)
         VALUES (?, ?, ?, 'url', ?, ?, 'processing')`,
        [id, id, name, text.length, parsedUrl.toString()]
      );
      saveDb();

      const result = await processText(db, { id, originalName: name, fileType: "url", sourceUrl: url }, text);
      return NextResponse.json(
        { ...result, filename: id },
        { status: 201 }
      );
    } catch (error) {
      console.error("URL upload error:", error);
      return NextResponse.json(
        { error: "链接抓取失败" },
        { status: 500 }
      );
    }
  }

  // File upload
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    const fileType = getFileType(file.name);
    if (!fileType) {
      return NextResponse.json(
        { error: "只支持 PDF、Markdown (md) 和 TXT 文件" },
        { status: 400 }
      );
    }

    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: "文件大小不能超过 50MB" },
        { status: 413 }
      );
    }

    const saved = await saveFile(file);

    const db = await getDb();
    db.run(
      `INSERT INTO documents (id, filename, original_name, file_type, file_size, status)
       VALUES (?, ?, ?, ?, ?, 'processing')`,
      [saved.id, saved.filename, saved.originalName, fileType, saved.fileSize]
    );
    saveDb();

    try {
      const text = await parseDocument(getFilePath(saved.filename), fileType);
      const result = await processText(db, { id: saved.id, originalName: saved.originalName, fileType }, text);
      return NextResponse.json(
        { ...result, filename: saved.filename, fileSize: saved.fileSize },
        { status: 201 }
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Unknown error";
      db.run(
        `UPDATE documents SET status = 'error', error_message = ?,
         updated_at = datetime('now') WHERE id = ?`,
        [msg, saved.id]
      );
      saveDb();

      return NextResponse.json(
        {
          id: saved.id,
          filename: saved.filename,
          originalName: saved.originalName,
          fileType,
          fileSize: saved.fileSize,
          status: "error",
          errorMessage: msg,
        },
        { status: 201 }
      );
    }
  } catch (error) {
    console.error("POST /api/documents error:", error);
    return NextResponse.json(
      { error: "Upload failed" },
      { status: 500 }
    );
  }
}
