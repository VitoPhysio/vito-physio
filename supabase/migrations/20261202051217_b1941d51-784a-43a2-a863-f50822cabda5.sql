CREATE OR REPLACE FUNCTION public.capture_signup_professional_category()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE category text := nullif(btrim(new.raw_user_meta_data->>'professional_category'), '');
BEGIN
  IF new.raw_user_meta_data->>'requested_role' = 'clinical_professional' THEN
    IF category IS NULL OR category NOT IN ('Sports physician','Physiotherapist','Orthopaedic specialist','General medical practitioner','Sports healthcare professional') THEN
      RAISE EXCEPTION 'Choose a valid professional category';
    END IF;
    INSERT INTO public.community_profiles (user_id, professional_category)
    VALUES (new.id, category)
    ON CONFLICT (user_id) DO UPDATE SET professional_category = excluded.professional_category, updated_at = now();
  END IF;
  RETURN new;
END $$;
REVOKE ALL ON FUNCTION public.capture_signup_professional_category() FROM PUBLIC, anon, authenticated;