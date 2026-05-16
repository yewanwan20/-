import fs from "fs";
import path from "path";
import { generateId } from "./utils";

const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");

export async function saveFile(file: File): Promise<{
  id: string;
  filename: string;
  originalName: string;
  filePath: string;
  fileSize: number;
}> {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }

  const id = generateId();
  const ext = file.name.split(".").pop() || "txt";
  const filename = `${id}.${ext}`;
  const filePath = path.join(UPLOAD_DIR, filename);
  const buffer = Buffer.from(await file.arrayBuffer());

  fs.writeFileSync(filePath, buffer);

  return {
    id,
    filename,
    originalName: file.name,
    filePath,
    fileSize: buffer.length,
  };
}

export function getFilePath(filename: string): string {
  return path.join(UPLOAD_DIR, filename);
}

export function deleteFile(filename: string): void {
  const filePath = path.join(UPLOAD_DIR, filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}
