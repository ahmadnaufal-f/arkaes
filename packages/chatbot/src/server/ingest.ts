import type { Pool, PoolClient } from "pg";
import { chunkText, type ChunkOptions } from "./chunk";
import {
  createEmbedder,
  DEFAULT_EMBEDDING_MODEL,
  type Embedder,
} from "./embeddings";

export interface IngestDocument {
  content: string;
  /** Stable identifier for the document, e.g. "project:treely-app". */
  source?: string;
  metadata?: Record<string, unknown>;
}

export interface IngestResult {
  documents: number;
  chunks: number;
}

export interface SourceCount {
  source: string | null;
  chunks: number;
  /** True when the exact pre-chunk text is stored and can be loaded to edit. */
  editable: boolean;
}

/** The exact pre-chunk text stored for a source, for editing / re-ingest. */
export interface RawDocument {
  content: string;
  metadata: Record<string, unknown>;
}

export interface PostgresIngestorOptions {
  pool: Pool;
  openaiApiKey: string;
  embedder?: Embedder;
  embeddingModel?: string;
  chunk?: ChunkOptions;
  /** Embeddings and inserts are batched at this size. Default 96. */
  batchSize?: number;
}

export interface Ingestor {
  /** Chunk, embed and insert documents. Existing rows can be replaced atomically. */
  ingest(
    documents: IngestDocument[],
    options?: { replace?: "all" | "sources" },
  ): Promise<IngestResult>;
  clearAll(): Promise<number>;
  clearSource(source: string): Promise<number>;
  listSources(): Promise<SourceCount[]>;
  getSource(source: string): Promise<RawDocument | null>;
}

interface PendingChunk {
  content: string;
  source: string | null;
  metadata: Record<string, unknown>;
  chunk_index: number;
}

const clearDocuments = async (
  client: PoolClient,
  sources?: string[],
): Promise<number> => {
  const where = sources ? " where source = any($1::text[])" : "";
  const params = sources ? [sources] : [];
  const { rowCount } = await client.query(`delete from public.documents${where}`, params);
  await client.query(`delete from public.document_sources${where}`, params);
  return rowCount ?? 0;
};

/** Create an ingestor that stores embedded chunks and their editable originals. */
export const createPostgresIngestor = (options: PostgresIngestorOptions): Ingestor => {
  const { pool, batchSize = 96 } = options;
  if (!Number.isInteger(batchSize) || batchSize < 1) {
    throw new Error("batchSize must be a positive integer");
  }
  const embedder = options.embedder ?? createEmbedder({
    apiKey: options.openaiApiKey,
    model: options.embeddingModel ?? DEFAULT_EMBEDDING_MODEL,
  });

  const write = async <T>(operation: (client: PoolClient) => Promise<T>): Promise<T> => {
    const client = await pool.connect();
    let discard = false;
    try {
      await client.query("begin");
      // Serialize knowledge edits while allowing chatbot reads during each edit.
      await client.query("lock table public.documents in share row exclusive mode");
      const result = await operation(client);
      await client.query("commit");
      return result;
    } catch (error) {
      try {
        await client.query("rollback");
      } catch {
        discard = true;
      }
      throw error;
    } finally {
      client.release(discard);
    }
  };

  return {
    async ingest(documents, { replace } = {}) {
      const pending: PendingChunk[] = [];
      const originals = new Map<string, { source: string } & RawDocument>();
      for (const document of documents) {
        const chunks = chunkText(document.content, options.chunk);
        const source = document.source ?? null;
        const metadata = document.metadata ?? {};
        chunks.forEach((content, chunkIndex) => {
          pending.push({ content, source, metadata, chunk_index: chunkIndex });
        });
        if (source && chunks.length) {
          originals.set(source, { source, content: document.content, metadata });
        }
      }

      // Embed before opening a transaction so failures leave existing knowledge intact.
      const batches: string[] = [];
      for (let i = 0; i < pending.length; i += batchSize) {
        const batch = pending.slice(i, i + batchSize);
        const embeddings = await embedder.embedBatch(batch.map((row) => row.content));
        if (embeddings.length !== batch.length) {
          throw new Error("Embedding count did not match the input batch");
        }
        batches.push(JSON.stringify(batch.map((row, index) => ({
          ...row,
          embedding: JSON.stringify(embeddings[index]),
        }))));
      }

      if (batches.length || replace === "all") {
        await write(async (client) => {
          if (replace === "all") await clearDocuments(client);
          if (replace === "sources" && originals.size) {
            await clearDocuments(client, [...originals.keys()]);
          }

          for (const batch of batches) {
            await client.query(
              `insert into public.documents (content, source, metadata, chunk_index, embedding)
               select content, source, metadata, chunk_index, embedding::vector
               from jsonb_to_recordset($1::jsonb) as
                 chunk(content text, source text, metadata jsonb, chunk_index integer, embedding text)`,
              [batch],
            );
          }
          if (originals.size) {
            await client.query(
              `insert into public.document_sources (source, content, metadata)
               select source, content, metadata
               from jsonb_to_recordset($1::jsonb) as original(source text, content text, metadata jsonb)
               on conflict (source) do update
               set content = excluded.content, metadata = excluded.metadata, updated_at = now()`,
              [JSON.stringify([...originals.values()])],
            );
          }
        });
      }
      return { documents: documents.length, chunks: pending.length };
    },

    clearAll: () => write((client) => clearDocuments(client)),
    clearSource: (source) => write((client) => clearDocuments(client, [source])),

    async listSources() {
      const { rows } = await pool.query<SourceCount>(
        `select chunks.source, count(*)::integer as chunks,
                originals.source is not null as editable
         from public.documents as chunks
         left join public.document_sources as originals using (source)
         group by chunks.source, originals.source`,
      );
      return rows.sort((a, b) => (a.source ?? "").localeCompare(b.source ?? ""));
    },

    async getSource(source) {
      const { rows } = await pool.query<{ content: string; metadata: unknown }>(
        "select content, metadata from public.document_sources where source = $1",
        [source],
      );
      const row = rows[0];
      if (!row) return null;
      return {
        content: row.content,
        metadata: row.metadata && typeof row.metadata === "object"
          ? row.metadata as Record<string, unknown>
          : {},
      };
    },
  };
};
