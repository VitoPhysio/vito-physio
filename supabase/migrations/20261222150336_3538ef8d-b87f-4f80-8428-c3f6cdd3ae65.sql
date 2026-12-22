CREATE OR REPLACE FUNCTION public.games_leaderboard(_limit integer DEFAULT 10)
RETURNS TABLE (user_id uuid, total_xp bigint, display_alias text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT a.user_id, SUM(a.xp_earned)::bigint AS total_xp,
    'VITO Player ' || RIGHT(COALESCE(p.account_code, REPLACE(a.user_id::text, '-', '')), 4) AS display_alias
  FROM public.game_attempts a
  LEFT JOIN public.profiles p ON p.id = a.user_id
  GROUP BY a.user_id, p.account_code
  HAVING SUM(a.xp_earned) > 0
  ORDER BY total_xp DESC, display_alias ASC
  LIMIT LEAST(GREATEST(COALESCE(_limit, 10), 1), 50);
$$;
REVOKE EXECUTE ON FUNCTION public.games_leaderboard(integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.games_leaderboard(integer) TO service_role;