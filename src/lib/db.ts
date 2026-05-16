import initSqlJs from "sql.js";
import { SCHEMA } from "./schema";
import path from "path";
import fs from "fs";

function getWasmBinary(): Buffer {
  // Try multiple possible locations for the WASM file
  const candidates = [
    path.join(process.cwd(), "node_modules", "sql.js", "dist", "sql-wasm.wasm"),
    path.resolve("node_modules/sql.js/dist/sql-wasm.wasm"),
  ];

  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return fs.readFileSync(p);
    }
  }
  throw new Error(
    "Cannot find sql-wasm.wasm. Checked: " + candidates.join(", ")
  );
}

interface SqlDatabase {
  run(sql: string, params?: unknown[]): void;
  exec(
    sql: string,
    params?: unknown[]
  ): { columns: string[]; values: unknown[][] }[];
  prepare(sql: string): {
    bind(params?: unknown[]): boolean;
    step(): boolean;
    get(params?: unknown[]): unknown[];
    free(): boolean;
    run(params?: unknown[]): void;
    reset(): void;
  };
  export(): Uint8Array;
  close(): void;
}

let db: SqlDatabase | null = null;

const DB_PATH = path.join(process.cwd(), "data", "knowledge.db");

export async function getDb(): Promise<SqlDatabase> {
  if (db) return db;

  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  let wasmBinary: Buffer;
  try {
    wasmBinary = getWasmBinary();
  } catch (e) {
    // Try next.config approach - some versions copy to .next/server
    throw new Error(
      `SQL.js WASM initialization failed: ${e instanceof Error ? e.message : "unknown"}`
    );
  }

  const SQL = await initSqlJs({ wasmBinary });

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer) as unknown as SqlDatabase;
  } else {
    db = new SQL.Database() as unknown as SqlDatabase;
  }

  db.run("PRAGMA foreign_keys = ON");
  db.run(SCHEMA);
  return db;
}

export function saveDb(): void {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

export function closeDb(): void {
  if (db) {
    db.close();
    db = null;
  }
}
