-- R-CAT-1: seed default categories in the database so sign-up cannot skip it if the app crashes.
-- SECURITY DEFINER because auth sign-up runs as supabase_auth_admin, which RLS would block from inserting.
CREATE FUNCTION public.seed_default_categories() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.categories (user_id, kind, name)
  SELECT NEW.id, c.kind, c.name
  FROM (VALUES
    ('expense', 'Makan'), ('expense', 'Transport'), ('expense', 'Belanja'), ('expense', 'Tagihan'),
    ('expense', 'Hiburan'), ('expense', 'Kesehatan'), ('expense', 'Lainnya'),
    ('income', 'Gaji'), ('income', 'Bonus'), ('income', 'Lainnya')
  ) AS c(kind, name);
  RETURN NEW;
END;
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.seed_default_categories() FROM PUBLIC;--> statement-breakpoint
CREATE TRIGGER seed_default_categories AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.seed_default_categories();
