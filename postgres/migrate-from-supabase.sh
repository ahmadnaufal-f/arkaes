#!/usr/bin/env bash
set -euo pipefail

: "${SUPABASE_DATABASE_URL:?Set the source Supabase PostgreSQL URL}"
: "${DIRECT_URL:?Set the destination Prisma Postgres direct URL}"

schema_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
export PGCONNECT_TIMEOUT=${PGCONNECT_TIMEOUT:-10}

source_query() {
  psql -X --no-password --dbname "$SUPABASE_DATABASE_URL" \
    --set ON_ERROR_STOP=1 --tuples-only --no-align --command "$1"
}

chunk_counts=$(source_query "select count(*) || ' ' || count(embedding) from public.documents")
read -r chunks vectors <<< "$chunk_counts"
source_rows=0
tables=(--table=public.documents)
if [[ $(source_query "select to_regclass('public.document_sources') is not null") == t ]]; then
  tables+=(--table=public.document_sources)
  source_rows=$(source_query "select count(*) from public.document_sources")
fi

umask 077
dump=$(mktemp)
trap 'rm -f -- "$dump"' EXIT
pg_dump --no-password --dbname "$SUPABASE_DATABASE_URL" --data-only \
  --no-owner --no-privileges "${tables[@]}" --file "$dump"

psql -X --no-password --dbname "$DIRECT_URL" --single-transaction \
  --set ON_ERROR_STOP=1 --set "chunks=$chunks" --set "vectors=$vectors" \
  --set "source_rows=$source_rows" --file "$schema_dir/schema.sql" \
  --command 'lock table public.documents, public.document_sources in share row exclusive mode' \
  --file - --file "$dump" --file "$schema_dir/verify-import.sql" <<'SQL'
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.documents) OR EXISTS (SELECT 1 FROM public.document_sources) THEN
    RAISE EXCEPTION 'Destination must have empty Arkhe tables';
  END IF;
END;
$$;
SQL

printf 'Copied %s chunks (%s with embeddings) and %s editable originals.\n' \
  "$chunks" "$vectors" "$source_rows"
