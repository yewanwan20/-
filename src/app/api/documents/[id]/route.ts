import { NextResponse } from "next/server";
import { getDb, saveDb } from "@/lib/db";
import { getFilePath, deleteFile } from "@/lib/file-store";
import { deleteByDocumentId } from "@/lib/vectorstore";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const db = await getDb();

    const docRows = db.exec(
      `SELECT id, filename, original_name, file_type, file_size,
              status, error_message, chunk_count, char_count,
              created_at, updated_at
       FROM documents WHERE id = ?`,
      [id]
    );

    if (!docRows.length || !docRows[0].values.length) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    const row = docRows[0].values[0];
    const document = {
      id: row[0],
      filename: row[1],
      originalName: row[2],
      fileType: row[3],
      fileSize: row[4],
      status: row[5],
      errorMessage: row[6] || undefined,
      chunkCount: row[7],
      charCount: row[8],
      createdAt: row[9],
      updatedAt: row[10],
    };

    const chunkRows = db.exec(
      `SELECT id, document_id, chunk_index, content, char_count
       FROM chunks WHERE document_id = ? ORDER BY chunk_index`,
      [id]
    );

    const chunks = chunkRows.length
      ? chunkRows[0].values.map((r: unknown[]) => ({
          id: r[0] as string,
          documentId: r[1] as string,
          chunkIndex: r[2] as number,
          content: r[3] as string,
          charCount: r[4] as number,
        }))
      : [];

    return NextResponse.json({ document, chunks });
  } catch (error) {
    console.error("GET /api/documents/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch document" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const db = await getDb();

    // Get document info
    const rows = db.exec(
      `SELECT filename FROM documents WHERE id = ?`,
      [id]
    );

    if (!rows.length || !rows[0].values.length) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    const filename = rows[0].values[0][0] as string;

    // Delete from vector store
    deleteByDocumentId(id);

    // Delete from database (chunks cascade)
    db.run("DELETE FROM documents WHERE id = ?", [id]);
    saveDb();

    // Delete file
    deleteFile(filename);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/documents/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete document" },
      { status: 500 }
    );
  }
}
