import { SearchResult } from "@/types";

interface VectorRecord {
  chunkId: string;
  documentId: string;
  content: string;
  documentName: string;
  tf: Map<string, number>;
}

let records: VectorRecord[] = [];
let idfCache: Map<string, number> | null = null;
let allTokens: string[] = [];

function tokenize(text: string): string[] {
  // Simple Chinese+English tokenizer
  // Split on non-word characters, keep Chinese chars as individual tokens
  const tokens: string[] = [];
  const cleaned = text.toLowerCase().replace(/[^\w一-鿿]/g, " ");

  // Extract Chinese characters individually
  const chineseChars = cleaned.match(/[一-鿿]/g) || [];
  tokens.push(...chineseChars);

  // Extract alphanumeric words (bigrams for Chinese context)
  const words = cleaned.match(/[a-z0-9]+/g) || [];
  tokens.push(...words);

  // Also extract bigrams from the text for better matching
  const textChars = text.replace(/\s+/g, "");
  for (let i = 0; i < textChars.length - 1; i++) {
    const bigram = textChars.slice(i, i + 2);
    if (/[一-鿿]/.test(bigram[0]) && /[一-鿿]/.test(bigram[1])) {
      tokens.push(bigram);
    }
  }

  return tokens;
}

function computeTf(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>();
  for (const token of tokens) {
    tf.set(token, (tf.get(token) || 0) + 1);
  }
  // Normalize
  const total = tokens.length || 1;
  for (const [key, val] of tf) {
    tf.set(key, val / total);
  }
  return tf;
}

function buildIdf(): void {
  idfCache = new Map<string, number>();
  allTokens = [];
  const N = records.length;

  for (const record of records) {
    const seen = new Set<string>();
    for (const token of record.tf.keys()) {
      if (!seen.has(token)) {
        seen.add(token);
        idfCache.set(token, (idfCache.get(token) || 0) + 1);
      }
      allTokens.push(token);
    }
  }

  for (const [key, val] of idfCache) {
    idfCache.set(key, Math.log((N + 1) / (val + 1)) + 1);
  }
}

function computeTfidfVector(
  tf: Map<string, number>,
  idf: Map<string, number>,
  dimension: string[]
): number[] {
  return dimension.map((token) => (tf.get(token) || 0) * (idf.get(token) || 1));
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0,
    normA = 0,
    normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

// Build a stable vocabulary from all known tokens
function getVocabulary(): string[] {
  const vocabSet = new Set<string>();
  for (const record of records) {
    for (const token of record.tf.keys()) {
      vocabSet.add(token);
    }
  }
  return Array.from(vocabSet);
}

export function addVectors(
  items: {
    chunkId: string;
    documentId: string;
    content: string;
    documentName: string;
  }[]
): void {
  for (const item of items) {
    const tokens = tokenize(item.content);
    const tf = computeTf(tokens);
    records.push({
      chunkId: item.chunkId,
      documentId: item.documentId,
      content: item.content,
      documentName: item.documentName,
      tf,
    });
  }
  buildIdf();
}

export function search(
  query: string,
  topK: number = 5
): SearchResult[] {
  if (records.length === 0) return [];

  const queryTokens = tokenize(query);
  const queryTf = computeTf(queryTokens);
  const idf = idfCache || new Map();
  const vocab = getVocabulary();

  if (vocab.length === 0) return [];

  const queryVec = computeTfidfVector(queryTf, idf, vocab);

  const scored: SearchResult[] = records.map((record) => {
    const recordVec = computeTfidfVector(record.tf, idf, vocab);
    const similarity = cosineSimilarity(queryVec, recordVec);

    return {
      chunkId: record.chunkId,
      documentId: record.documentId,
      documentName: record.documentName,
      content: record.content,
      similarity,
    };
  });

  scored.sort((a, b) => b.similarity - a.similarity);
  return scored.slice(0, topK);
}

export function deleteByDocumentId(documentId: string): void {
  records = records.filter((r) => r.documentId !== documentId);
  buildIdf();
}

export function count(): number {
  return records.length;
}

export async function rebuildFromDb(
  chunks: {
    id: string;
    documentId: string;
    content: string;
    documentName: string;
  }[]
): Promise<void> {
  records = [];
  for (const chunk of chunks) {
    const tokens = tokenize(chunk.content);
    const tf = computeTf(tokens);
    records.push({
      chunkId: chunk.id,
      documentId: chunk.documentId,
      content: chunk.content,
      documentName: chunk.documentName,
      tf,
    });
  }
  buildIdf();
}
