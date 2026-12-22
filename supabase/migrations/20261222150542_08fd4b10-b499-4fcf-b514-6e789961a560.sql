CREATE OR REPLACE FUNCTION public.games_admin_analytics()
RETURNS TABLE (published_games bigint, active_courses bigint, participants bigint, attempts bigint, average_score numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    (SELECT COUNT(*) FROM public.games WHERE status = 'published') AS published_games,
    (SELECT COUNT(*) FROM public.courses WHERE status = 'published') AS active_courses,
    (SELECT COUNT(DISTINCT user_id) FROM public.game_attempts) AS participants,
    (SELECT COUNT(*) FROM public.game_attempts) AS attempts,
    (SELECT ROUND(AVG(percentage), 1) FROM public.game_attempts) AS average_score;
$$;
REVOKE EXECUTE ON FUNCTION public.games_admin_analytics() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.games_admin_analytics() TO service_role;