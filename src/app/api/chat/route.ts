import { NextResponse } from "next/server";
import { ragQuery } from "@/lib/rag";
import { count, rebuildFromDb } from "@/lib/vectorstore";
import { getDb, saveDb } from "@/lib/db";

async function ensureVectorStoreLoaded(): Promise<number> {
  const n = count();
  if (n > 0) return n;

  const db = await getDb();
  const rows = db.exec(
    `SELECT c.id, c.document_id, c.content, d.original_name
     FROM chunks c
     JOIN documents d ON c.document_id = d.id
     WHERE d.status = 'ready'
     ORDER BY c.chunk_index`
  );

  if (!rows.length || !rows[0].values.length) return 0;

  const chunks = rows[0].values.map((row: unknown[]) => ({
    id: row[0] as string,
    documentId: row[1] as string,
    content: row[2] as string,
    documentName: row[3] as string,
  }));

  await rebuildFromDb(chunks);
  return count();
}

export async function POST(req: Request) {
  try {
    const { question } = await req.json();

    if (!question || question.trim().length === 0) {
      return NextResponse.json({ error: "请输入问题" }, { status: 400 });
    }

    if (question.length > 2000) {
      return NextResponse.json({ error: "问题不能超过2000个字符" }, { status: 400 });
    }

    const vectorCount = await ensureVectorStoreLoaded();
    if (vectorCount === 0) {
      return NextResponse.json(
        { error: "知识库中没有文档，请先上传文档" },
        { status: 400 }
      );
    }

    const { response, sources } = await ragQuery(question.trim());

    // Build a TransformStream to append source data after the SSE stream
    const reader = response.body!.getReader();
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const sourcePayload = JSON.stringify(
      sources.map((s) => ({
        chunkId: s.chunkId,
        documentName: s.documentName,
        similarity: Math.round(s.similarity * 100) / 100,
      }))
    );

    const stream = new ReadableStream({
      async start(controller) {
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            controller.enqueue(value);
          }
          // Append sources as final SSE event
          controller.enqueue(
            encoder.encode(`data: [SOURCES]${sourcePayload}\n\n`)
          );
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        } catch (e) {
          controller.error(e);
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("POST /api/chat error:", error);
    return NextResponse.json(
      { error: "AI 回答生成失败，请稍后重试" },
      { status: 500 }
    );
  }
}

// Save completed messages to DB
export async function PUT(req: Request) {
  try {
    const { sessionId, messages } = await req.json();
    if (!sessionId || !messages?.length) {
      return NextResponse.json({ error: "Invalid" }, { status: 400 });
    }

    const db = await getDb();

    db.run("DELETE FROM chat_messages WHERE session_id = ?", [sessionId]);

    for (const msg of messages) {
      db.run(
        `INSERT INTO chat_messages (id, session_id, role, content, sources)
         VALUES (?, ?, ?, ?, ?)`,
        [
          msg.id,
          sessionId,
          msg.role,
          msg.content,
          msg.sources ? JSON.stringify(msg.sources) : null,
        ]
      );
    }

    // Auto-title from first user message
    const firstUserMsg = messages.find(
      (m: { role: string; content: string }) => m.role === "user"
    );
    if (firstUserMsg) {
      const title =
        firstUserMsg.content.slice(0, 30) +
        (firstUserMsg.content.length > 30 ? "..." : "");
      db.run(
        "UPDATE chat_sessions SET title = ?, updated_at = datetime('now') WHERE id = ?",
        [title, sessionId]
      );
    }

    saveDb();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PUT /api/chat error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
