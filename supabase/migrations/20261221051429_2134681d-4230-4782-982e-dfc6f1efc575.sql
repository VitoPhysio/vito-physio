CREATE OR REPLACE FUNCTION public.can_view_photo(_name text, _created timestamptz)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT auth.uid() IS NOT NULL AND (
    _created > now() - interval '10 minutes'
    OR public.is_vito_staff(auth.uid())
    OR EXISTS (SELECT 1 FROM public.profiles WHERE avatar_path = _name)
    OR EXISTS (SELECT 1 FROM public.schools WHERE logo_path = _name)
    OR EXISTS (SELECT 1 FROM public.social_posts WHERE media_path = _name)
    OR EXISTS (SELECT 1 FROM public.notifications WHERE user_id = auth.uid() AND actor_avatar_path = _name)
    OR EXISTS (
      SELECT 1 FROM public.community_profiles cp
      WHERE (cp.cover_path = _name OR _name = ANY (cp.gallery_paths))
        AND (cp.discoverable OR public.can_view_member(auth.uid(), cp.user_id))
    )
    OR EXISTS (
      SELECT 1 FROM public.athletes a
      WHERE a.photo_path = _name AND public.can_view_athlete(auth.uid(), a.id)
    )
  )
$$;

REVOKE ALL ON FUNCTION public.can_view_photo(text, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_photo(text, timestamptz) TO authenticated, service_role;

DROP POLICY IF EXISTS "Signed-in users can view avatars" ON storage.objects;
CREATE POLICY "Signed-in users can view permitted photos"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'avatars' AND public.can_view_photo(name, created_at));