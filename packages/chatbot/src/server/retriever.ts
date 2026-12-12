import type { Pool } from "pg";
import {
  createEmbedder,
  DEFAULT_EMBEDDING_MODEL,
  type Embedder,
} from "./embeddings";
import type { RetrievedChunk } from "./retrieval";

export interface RetrieveOptions {
  /** How many chunks to fetch. Default 5. */
  matchCount?: number;
  /** Drop chunks below this cosine similarity. Default 0.3. */
  minSimilarity?: number;
  /** Restrict to rows whose metadata contains this object. */
  filter?: Record<string, unknown>;
}

export interface Retriever {
  retrieve(query: string, options?: RetrieveOptions): Promise<RetrievedChunk[]>;
}

export interface PostgresRetrieverOptions {
  pool: Pool;
  openaiApiKey: string;
  /** Reuse an embedder instead of constructing one from `openaiApiKey`. */
  embedder?: Embedder;
  embeddingModel?: string;
  matchCount?: number;
  minSimilarity?: number;
}

interface MatchRow {
  content: string;
  source: string | null;
  similarity: number;
  metadata: Record<string, unknown> | null;
}

/**
 * Embed the query with OpenAI and find nearest-neighbour chunks with pgvector.
 */
export const createPostgresRetriever = (
  options: PostgresRetrieverOptions,
): Retriever => {
  const defaultMatchCount = options.matchCount ?? 5;
  const defaultMinSimilarity = options.minSimilarity ?? 0.3;

  const embedder =
    options.embedder ??
    createEmbedder({
      apiKey: options.openaiApiKey,
      model: options.embeddingModel ?? DEFAULT_EMBEDDING_MODEL,
    });

  return {
    async retrieve(query, retrieveOptions = {}) {
      const trimmed = query.trim();
      if (!trimmed) return [];

      const matchCount = retrieveOptions.matchCount ?? defaultMatchCount;
      const minSimilarity =
        retrieveOptions.minSimilarity ?? defaultMinSimilarity;

      const embedding = await embedder.embed(trimmed);
      const { rows } = await options.pool.query<MatchRow>(
        `select content, source, metadata, 1 - (embedding <=> $1::vector) as similarity
         from public.documents
         where embedding is not null and metadata @> $2::jsonb
         order by embedding <=> $1::vector
         limit $3`,
        [JSON.stringify(embedding), JSON.stringify(retrieveOptions.filter ?? {}), matchCount],
      );

      return rows
        .filter((row) => row.similarity >= minSimilarity)
        .map((row) => ({
          content: row.content,
          source: row.source ?? undefined,
          similarity: row.similarity,
          metadata: row.metadata ?? undefined,
        }));
    },
  };
};
