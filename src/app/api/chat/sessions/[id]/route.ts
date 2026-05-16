import { NextResponse } from "next/server";
import { getDb, saveDb } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const db = await getDb();

    const sessRows = db.exec(
      "SELECT id, title, created_at, updated_at FROM chat_sessions WHERE id = ?",
      [id]
    );
    if (!sessRows.length || !sessRows[0].values.length) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const session = {
      id: sessRows[0].values[0][0],
      title: sessRows[0].values[0][1],
      createdAt: sessRows[0].values[0][2],
      updatedAt: sessRows[0].values[0][3],
    };

    const msgRows = db.exec(
      `SELECT id, role, content, sources, created_at
       FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC`,
      [id]
    );

    const messages = msgRows.length
      ? msgRows[0].values.map((row: unknown[]) => ({
          id: row[0],
          role: row[1],
          content: row[2],
          sources: row[3] ? JSON.parse(row[3] as string) : undefined,
          createdAt: row[4],
        }))
      : [];

    return NextResponse.json({ session, messages });
  } catch (error) {
    console.error("GET /api/chat/sessions/[id] error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const db = await getDb();
    db.run("DELETE FROM chat_sessions WHERE id = ?", [id]);
    saveDb();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/chat/sessions/[id] error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { title } = await req.json();
    const db = await getDb();
    db.run(
      "UPDATE chat_sessions SET title = ?, updated_at = datetime('now') WHERE id = ?",
      [title, id]
    );
    saveDb();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PATCH /api/chat/sessions/[id] error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
