// Server-only configuration shared by the chat and knowledge admin routes.
import {
  createPostgresIngestor,
  createPostgresPool,
  createPostgresRetriever,
} from "@arkaes/chatbot/server";

const databaseUrl = process.env.DATABASE_URL;
const openaiApiKey = process.env.OPENAI_API_KEY ?? "";
const pool = databaseUrl && openaiApiKey ? createPostgresPool(databaseUrl) : null;

export const ragConfigured = pool !== null;

export const getIngestor = () => pool ? createPostgresIngestor({ pool, openaiApiKey }) : null;

export const getRetriever = () => pool ? createPostgresRetriever({ pool, openaiApiKey }) : null;
