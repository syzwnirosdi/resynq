BEGIN;
INSERT INTO public.book_catalog
(title, author, language_code, publication_year, publisher, page_count,
 isbn, source_name, source_url, verified, verified_at)
SELECT 'Arkitek Jalanan', 'Teme Abdullah', 'ms', 2017, 'Iman Publication', NULL,
       '9789832423430', 'Iman Publication (publisher catalogue)',
       'https://www.imanshoppe.com/products/arkitek-jalanan-teme-abdullah', TRUE, NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM public.book_catalog WHERE isbn = '9789832423430'
    AND LOWER(title) = LOWER('Arkitek Jalanan')
);
INSERT INTO public.book_catalog
(title, author, language_code, publication_year, publisher, page_count,
 isbn, source_name, source_url, verified, verified_at)
SELECT 'Suri Hati Mr. Pilot', 'Dila Dyna', 'ms', 2016, 'Penerbitan Kaki Novel', NULL,
       '9789670874258', 'Google Books bibliographic record',
       'https://books.google.com/books/about/Suri_hati_Mr_Pilot.html?id=IEvXjwEACAAJ', TRUE, NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM public.book_catalog WHERE isbn = '9789670874258'
    AND LOWER(title) = LOWER('Suri Hati Mr. Pilot')
);
COMMIT;
