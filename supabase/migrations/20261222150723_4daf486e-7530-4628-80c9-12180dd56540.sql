CREATE OR REPLACE FUNCTION public.games_my_progress()
RETURNS TABLE (total_xp bigint, completed_games bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT COALESCE(SUM(xp_earned), 0)::bigint, COUNT(DISTINCT game_id)::bigint
  FROM public.game_attempts WHERE user_id = (select auth.uid());
$$;
REVOKE EXECUTE ON FUNCTION public.games_my_progress() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.games_my_progress() TO authenticated, service_role;