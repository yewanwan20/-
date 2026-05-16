import { NextResponse } from "next/server";
import { getDb, saveDb } from "@/lib/db";
import { generateId } from "@/lib/utils";

export async function GET() {
  try {
    const db = await getDb();
    const rows = db.exec(
      `SELECT id, title, created_at, updated_at,
        (SELECT COUNT(*) FROM chat_messages WHERE session_id = cs.id) as msg_count
       FROM chat_sessions cs
       ORDER BY updated_at DESC
       LIMIT 20`
    );

    if (!rows.length || !rows[0].values.length) {
      return NextResponse.json({ sessions: [] });
    }

    const sessions = rows[0].values.map((row: unknown[]) => ({
      id: row[0],
      title: row[1],
      createdAt: row[2],
      updatedAt: row[3],
      messageCount: row[4],
    }));

    return NextResponse.json({ sessions });
  } catch (error) {
    console.error("GET /api/chat/sessions error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function POST() {
  try {
    const db = await getDb();
    const id = generateId();
    db.run(
      "INSERT INTO chat_sessions (id, title) VALUES (?, '新对话')",
      [id]
    );
    saveDb();
    return NextResponse.json({ id, title: "新对话" }, { status: 201 });
  } catch (error) {
    console.error("POST /api/chat/sessions error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
