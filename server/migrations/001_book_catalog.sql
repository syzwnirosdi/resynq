
BEGIN;
CREATE TABLE IF NOT EXISTS public.book_catalog (
  book_id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  language_code VARCHAR(2) NOT NULL CHECK (language_code IN ('ms', 'en')),
  publication_year INTEGER CHECK (publication_year BETWEEN 1500 AND 2200),
  publisher TEXT,
  page_count INTEGER CHECK (page_count > 0),
  isbn VARCHAR(20),
  source_name TEXT NOT NULL,
  source_url TEXT,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  verified_by BIGINT, 
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS book_catalog_title_lower_idx ON public.book_catalog (LOWER(title));
CREATE INDEX IF NOT EXISTS book_catalog_verified_idx ON public.book_catalog (verified, language_code);
COMMIT;
