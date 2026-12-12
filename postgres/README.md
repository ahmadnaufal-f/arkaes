# Arkhe knowledge database

Arkhe runs on Prisma Postgres with the `vector` extension. The server uses
parameterized SQL through `pg` for its 1,536-dimensional embeddings, cosine
search, and JSON metadata filters.

## Copy an existing Supabase database

1. Create a dedicated Prisma Postgres database for `arkaes-portfolio`. Use its
   direct `postgresql://` connection string as `DIRECT_URL`. Resume Supabase if
   it is paused. Use its direct PostgreSQL URL, or its **session** pooler URL on
   IPv4-only clients, as `SUPABASE_DATABASE_URL`. Set both as secrets in the
   shell environment. Use `pg_dump` at least as recent as the source server and
   `psql` at least as recent as `pg_dump`.
2. Pause changes through the knowledge admin and ingest CLI until cutover so
   the source stays stable. Reads can continue. Run from the repository root.

   ```sh
   bash postgres/migrate-from-supabase.sh
   ```

   The script copies chunk IDs, embeddings, metadata, timestamps, and editable
   originals into empty target tables. Older chunks remain usable even if they
   have no original. The import verifies chunk, embedding, and original counts
   before committing. The Supabase tables are only read.
3. Set the Prisma Postgres **pooled** `postgresql://` connection string as
   `DATABASE_URL` on the Vercel `arkaes-portfolio` project. Use the pooled string
   in `apps/portfolio/.env` for local development as well. Keep `OPENAI_API_KEY`
   configured. Use a separate Prisma Postgres database for previews that will
   exercise writes.
4. Deploy a preview. Ask Arkhe a question that should return a cited project
   or case study. In `/admin/knowledge`, check that migrated editable sources
   load, then verify ingest, edit, and delete with a disposable preview source.
   Once verified, deploy to production with the migrated database and check
   retrieval and source counts again. The old Supabase deployment and its env
   vars provide a rollback target while the source remains available. If you
   roll back after new production edits, reconcile those changes before
   reopening knowledge writes on Supabase.

## Start with an empty database

```sh
psql --dbname "$DIRECT_URL" --set ON_ERROR_STOP=1 --single-transaction --file postgres/schema.sql
```

After setting `DATABASE_URL` and `OPENAI_API_KEY`, load the checked-in portfolio
content with `pnpm --filter @arkaes/portfolio ingest`. Use `--dry-run` to list
files or `--clear` to atomically replace the knowledge store with that content.
For an existing database, migrate the data first to preserve manually added
knowledge and avoid re-embedding.
