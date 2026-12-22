CREATE OR REPLACE FUNCTION public.games_can_content(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT public.has_role(_user_id, 'super_admin') OR public.has_role(_user_id, 'vito_admin') OR EXISTS (
    SELECT 1 FROM public.game_admin_roles WHERE user_id = _user_id AND role = 'content_manager'
  );
$$;
CREATE OR REPLACE FUNCTION public.games_can_review(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.game_admin_roles WHERE user_id = _user_id AND role = 'clinical_reviewer');
$$;
CREATE OR REPLACE FUNCTION public.games_can_analyse(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT public.has_role(_user_id, 'super_admin') OR public.has_role(_user_id, 'vito_admin') OR EXISTS (
    SELECT 1 FROM public.game_admin_roles WHERE user_id = _user_id
  );
$$;
CREATE OR REPLACE FUNCTION public.games_can_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT public.games_can_analyse(_user_id);
$$;