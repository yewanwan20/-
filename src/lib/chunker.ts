interface ChunkOptions {
  chunkSize: number;
  chunkOverlap: number;
}

const DEFAULT_OPTIONS: ChunkOptions = {
  chunkSize: 600,
  chunkOverlap: 120,
};

const SEPARATORS = ["\n\n", "\n", "。", "！", "？", "；", "，", "    ", ""];

export function chunkText(
  text: string,
  options: Partial<ChunkOptions> = {}
): string[] {
  const { chunkSize, chunkOverlap } = { ...DEFAULT_OPTIONS, ...options };

  const splits = recursiveSplit(text, SEPARATORS, chunkSize);
  const chunks = mergeAndApplyOverlap(splits, chunkSize, chunkOverlap);

  return chunks.filter((c) => c.trim().length > 0);
}

function recursiveSplit(
  text: string,
  separators: string[],
  chunkSize: number
): string[] {
  if (text.length <= chunkSize) return [text];

  const [sep, ...rest] = separators;

  if (!sep) {
    // Last resort: split by chunkSize
    const chunks: string[] = [];
    for (let i = 0; i < text.length; i += chunkSize) {
      chunks.push(text.slice(i, i + chunkSize));
    }
    return chunks;
  }

  const segments = text.split(sep);
  const result: string[] = [];

  for (const segment of segments) {
    if (segment.length <= chunkSize) {
      if (segment.trim().length > 0) {
        result.push(segment);
      }
    } else {
      result.push(...recursiveSplit(segment, rest, chunkSize));
    }
  }

  return result;
}

function mergeAndApplyOverlap(
  splits: string[],
  chunkSize: number,
  overlap: number
): string[] {
  if (splits.length === 0) return [];

  const chunks: string[] = [];
  let currentChunk = splits[0];

  for (let i = 1; i < splits.length; i++) {
    const segment = splits[i];

    if (currentChunk.length + segment.length <= chunkSize) {
      currentChunk += segment;
    } else if (currentChunk.length + segment.length <= chunkSize * 1.5) {
      // Slightly exceed chunkSize is acceptable
      currentChunk += segment;
      chunks.push(currentChunk.trim());
      currentChunk = "";
    } else {
      if (currentChunk.trim().length > 0) {
        chunks.push(currentChunk.trim());
      }

      // Apply overlap: start new chunk with overlap from previous chunk
      if (currentChunk.length > overlap) {
        currentChunk = currentChunk.slice(-overlap) + segment;
      } else {
        currentChunk = segment;
      }
    }
  }

  if (currentChunk.trim().length > 0) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}
