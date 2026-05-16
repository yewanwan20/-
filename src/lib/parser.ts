import fs from "fs";

export async function parseDocument(
  filePath: string,
  fileType: "pdf" | "txt" | "md"
): Promise<string> {
  switch (fileType) {
    case "pdf":
      return parsePdf(filePath);
    case "txt":
    case "md":
      return parseText(filePath);
  }
}

async function parsePdf(filePath: string): Promise<string> {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");

  const buffer = fs.readFileSync(filePath);
  const data = new Uint8Array(buffer);

  const doc = await getDocument({ data, useWorkerFetch: false }).promise;

  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ("str" in item ? (item as { str: string }).str : ""))
      .join(" ");
    pages.push(pageText);
  }

  return pages.join("\n\n");
}

function parseText(filePath: string): string {
  return fs.readFileSync(filePath, "utf-8");
}
