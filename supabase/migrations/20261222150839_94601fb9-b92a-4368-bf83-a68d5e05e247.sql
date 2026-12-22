CREATE TABLE public.game_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  game_id uuid NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX game_sessions_user_idx ON public.game_sessions(user_id, started_at DESC);
CREATE INDEX game_sessions_game_idx ON public.game_sessions(game_id);
GRANT SELECT ON public.game_sessions TO authenticated;
GRANT ALL ON public.game_sessions TO service_role;
ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read only their own game sessions" ON public.game_sessions FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE TRIGGER touch_game_sessions BEFORE UPDATE ON public.game_sessions FOR EACH ROW EXECUTE FUNCTION public.games_touch_updated_at();