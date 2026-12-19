-- Default-deny Row Level Security for Supabase's Data API (anon/authenticated).
-- Prisma connects as postgres (table owner with BYPASSRLS), so app queries are unaffected.
-- New tables added in later migrations must also enable RLS explicitly.
DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
  END LOOP;
END
$$;
