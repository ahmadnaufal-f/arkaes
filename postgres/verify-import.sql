select (select count(*) = :chunks and count(embedding) = :vectors from public.documents)
   and (select count(*) = :source_rows from public.document_sources) as counts_match
\gset
\if :counts_match
\else
  do $$ begin raise exception 'Imported row counts differ from the source'; end $$;
\endif
