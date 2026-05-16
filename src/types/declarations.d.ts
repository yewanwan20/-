declare module "sql.js" {
  interface QueryExecResult {
    columns: string[];
    values: unknown[][];
  }

  interface Database {
    run(sql: string, params?: unknown[]): void;
    exec(sql: string, params?: unknown[]): QueryExecResult[];
    prepare(sql: string): {
      bind(params?: unknown[]): boolean;
      step(): boolean;
      getAsObject(params?: Record<string, unknown>): Record<string, unknown>;
      get(params?: unknown[]): unknown[];
      free(): boolean;
      run(params?: unknown[]): void;
      reset(): void;
    };
    export(): Uint8Array;
    close(): void;
  }

  interface SqlJsStatic {
    Database: new (data?: ArrayLike<number> | Buffer | null) => Database;
  }

  export default function initSqlJs(
    config?: Record<string, unknown>
  ): Promise<SqlJsStatic>;
}

declare module "pdf-parse" {
  interface PdfOptions {
    cMapUrl?: string;
    cMapPacked?: boolean;
  }
  interface PdfData {
    text: string;
    numpages: number;
    info: Record<string, unknown>;
  }
  function pdfParse(
    dataBuffer: Buffer,
    options?: PdfOptions
  ): Promise<PdfData>;
  export default pdfParse;
}
