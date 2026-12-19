ALTER TABLE public.community_profiles ADD COLUMN professional_category text;
ALTER TABLE public.community_profiles ADD CONSTRAINT community_profiles_professional_category_check CHECK (professional_category IS NULL OR professional_category IN ('Sports physician','Physiotherapist','Orthopaedic specialist','General medical practitioner','Sports healthcare professional'));

CREATE OR REPLACE FUNCTION public.capture_signup_professional_category()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE category text := nullif(btrim(new.raw_user_meta_data->>'professional_category'), '');
BEGIN
  IF new.raw_user_meta_data->>'requested_role' = 'clinical_professional' THEN
    IF category IS NOT NULL AND category NOT IN ('Sports physician','Physiotherapist','Orthopaedic specialist','General medical practitioner','Sports healthcare professional') THEN
      RAISE EXCEPTION 'Choose a valid professional category';
    END IF;
    INSERT INTO public.community_profiles (user_id, professional_category)
    VALUES (new.id, category)
    ON CONFLICT (user_id) DO UPDATE SET professional_category = excluded.professional_category, updated_at = now();
  END IF;
  RETURN new;
END $$;
REVOKE ALL ON FUNCTION public.capture_signup_professional_category() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER zz_capture_signup_professional_category AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.capture_signup_professional_category();

CREATE OR REPLACE FUNCTION public.guard_professional_category()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF new.professional_category IS NOT DISTINCT FROM old.professional_category THEN RETURN new; END IF;
  ELSIF new.professional_category IS NULL THEN RETURN new;
  END IF;
  IF auth.uid() IS NOT NULL THEN
    IF new.user_id <> auth.uid() OR NOT EXISTS (
      SELECT 1 FROM public.user_roles r WHERE r.user_id = auth.uid() AND r.role IN ('clinical_professional','clinical_supervisor')
    ) THEN RAISE EXCEPTION 'Only clinicians can change their own professional category'; END IF;
  END IF;
  RETURN new;
END $$;
REVOKE ALL ON FUNCTION public.guard_professional_category() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER guard_professional_category BEFORE INSERT OR UPDATE ON public.community_profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_professional_category();

CREATE OR REPLACE FUNCTION public.list_professionals(_q text DEFAULT '', _specialty text DEFAULT '', _district text DEFAULT '')
RETURNS TABLE(id uuid, full_name text, avatar_path text, headline text, district text, specialty text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL OR NOT (public.is_vito_staff(uid) OR EXISTS (SELECT 1 FROM public.school_users su WHERE su.user_id = uid AND su.status = 'active')) THEN RAISE EXCEPTION 'Not authorised'; END IF;
  RETURN QUERY
  SELECT p.id, p.full_name, p.avatar_path, cp.headline, coalesce(cp.district, cp.country) AS district, cp.professional_category AS specialty
  FROM public.profiles p LEFT JOIN public.community_profiles cp ON cp.user_id = p.id
  WHERE EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = p.id AND r.role IN ('clinical_professional','clinical_supervisor'))
    AND (coalesce(_q, '') = '' OR p.full_name ILIKE '%' || _q || '%' OR coalesce(cp.headline, '') ILIKE '%' || _q || '%' OR coalesce(cp.district, cp.country, '') ILIKE '%' || _q || '%')
    AND (coalesce(_specialty, '') = '' OR cp.professional_category = _specialty)
    AND (coalesce(_district, '') = '' OR coalesce(cp.district, cp.country, '') ILIKE '%' || _district || '%')
  ORDER BY p.full_name LIMIT 100;
END $$;
REVOKE ALL ON FUNCTION public.list_professionals(text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_professionals(text,text,text) TO authenticated, service_role;