-- 1. Duplicate institutions
DELETE FROM public.schools s
WHERE s.id = 'a80dae8e-9f35-4263-a7bf-27cb797f49ff'
  AND NOT EXISTS (SELECT 1 FROM public.athletes a WHERE a.school_id = s.id)
  AND NOT EXISTS (SELECT 1 FROM public.school_users x WHERE x.school_id = s.id)
  AND NOT EXISTS (SELECT 1 FROM public.institution_teams t WHERE t.school_id = s.id);

CREATE UNIQUE INDEX IF NOT EXISTS schools_unique_identity
  ON public.schools (lower(btrim(name)), school_type, lower(coalesce(btrim(district), '')));

-- 2. Signup: join an existing institution instead of creating a copy
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb); req text; r public.app_role; av text; full_name text; first_name text; surname text; v_athlete_id uuid; org_id uuid; org_type text; dob date;
BEGIN
  req := m->>'requested_role';
  av := m->>'avatar_path';
  IF av IS NOT NULL AND av !~ '^uploads/[0-9a-f-]{36}\.(png|jpg|webp)$' THEN av := NULL; END IF;
  INSERT INTO public.profiles (id, full_name, email, requested_role, avatar_path)
  VALUES (new.id, nullif(btrim(m->>'full_name'), ''), new.email, left(req, 40), av)
  ON CONFLICT (id) DO UPDATE SET full_name = excluded.full_name, email = excluded.email, requested_role = excluded.requested_role, avatar_path = coalesce(excluded.avatar_path, public.profiles.avatar_path), updated_at = now();
  IF lower(new.email) = 'vitophysio256@gmail.com' THEN r := 'super_admin';
  ELSIF req IN ('school_admin', 'coach', 'athlete', 'parent') THEN r := req::public.app_role;
  ELSE r := 'athlete'; END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (new.id, r) ON CONFLICT (user_id, role) DO NOTHING;
  IF r = 'athlete' THEN
    full_name := btrim(coalesce(m->>'full_name', 'Athlete'));
    first_name := coalesce(nullif(btrim(m->>'first_name'), ''), split_part(full_name, ' ', 1));
    surname := coalesce(nullif(btrim(m->>'surname'), ''), btrim(substr(full_name, length(split_part(full_name, ' ', 1)) + 1)));
    IF first_name = '' THEN first_name := 'Athlete'; END IF;
    IF surname = '' THEN surname := first_name; END IF;
    BEGIN dob := nullif(m->>'date_of_birth', '')::date; EXCEPTION WHEN others THEN dob := NULL; END;
    SELECT ag.athlete_id INTO v_athlete_id FROM public.athlete_guardians AS ag WHERE ag.user_id = new.id AND ag.relationship = 'self' ORDER BY ag.created_at LIMIT 1;
    IF v_athlete_id IS NULL THEN
      INSERT INTO public.athletes (first_name, surname, sport, phone, date_of_birth, photo_path, created_by, self_registered)
      VALUES (left(first_name, 120), left(surname, 120), left(nullif(m->>'sport', ''), 120), left(nullif(m->>'phone', ''), 40), dob, av, new.id, true)
      RETURNING id INTO v_athlete_id;
    END IF;
    INSERT INTO public.athlete_guardians (user_id, athlete_id, relationship) VALUES (new.id, v_athlete_id, 'self') ON CONFLICT (user_id, athlete_id) DO NOTHING;
    INSERT INTO public.community_profiles (user_id) VALUES (new.id) ON CONFLICT (user_id) DO NOTHING;
  ELSIF r = 'school_admin' AND nullif(btrim(m->>'org_name'), '') IS NOT NULL THEN
    org_type := CASE WHEN m->>'org_type' IN ('school', 'academy', 'club') THEN m->>'org_type' ELSE 'school' END;
    SELECT s.id INTO org_id FROM public.schools s
    WHERE lower(btrim(s.name)) = lower(btrim(m->>'org_name')) AND s.school_type = org_type
    ORDER BY s.created_at LIMIT 1;
    IF org_id IS NOT NULL THEN
      -- Already registered: ask to join it; access still needs approval.
      INSERT INTO public.org_join_requests (user_id, school_id, role) VALUES (new.id, org_id, 'school_admin')
      ON CONFLICT (user_id, school_id) DO NOTHING;
    ELSE
      INSERT INTO public.schools (name, school_type, location, contact_phone, intake_notes, logo_path, created_by, self_registered)
      VALUES (left(btrim(m->>'org_name'), 160), org_type, left(nullif(m->>'org_location', ''), 160), left(nullif(m->>'phone', ''), 40), left(nullif(m->>'org_notes', ''), 1000), av, new.id, true)
      RETURNING id INTO org_id;
      INSERT INTO public.school_users (user_id, school_id) VALUES (new.id, org_id) ON CONFLICT (user_id, school_id) DO NOTHING;
    END IF;
  END IF;
  RETURN new;
END; $function$;

-- 3. Join requests: administrators see athlete requests too
CREATE OR REPLACE FUNCTION public.institution_join_requests(_school uuid)
 RETURNS TABLE(id uuid, user_id uuid, full_name text, email text, role text, status text, created_at timestamp with time zone)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT (public.is_institution_admin(auth.uid(), _school) OR public.is_vito_staff(auth.uid())) THEN
    RAISE EXCEPTION 'Not authorised';
  END IF;
  RETURN QUERY SELECT r.id, r.user_id, p.full_name, p.email, r.role, r.status, r.created_at
  FROM public.org_join_requests r LEFT JOIN public.profiles p ON p.id = r.user_id
  WHERE r.school_id = _school AND r.status = 'pending'
  ORDER BY r.created_at;
END; $function$;

CREATE OR REPLACE FUNCTION public.org_join_approved()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF new.status = 'approved' AND old.status <> 'approved' THEN
    IF new.role = 'athlete' THEN
      UPDATE public.athletes a SET school_id = new.school_id, updated_at = now()
      FROM public.athlete_guardians g
      WHERE g.user_id = new.user_id AND g.athlete_id = a.id AND g.relationship = 'self';
    ELSE
      INSERT INTO public.school_users (user_id, school_id, role)
      VALUES (new.user_id, new.school_id, CASE WHEN new.role = 'coach' THEN 'coach' ELSE 'school_admin' END)
      ON CONFLICT (user_id, school_id) DO UPDATE SET role = excluded.role, status = 'active';
    END IF;
  ELSIF new.status = 'rejected' AND old.status <> 'rejected' AND new.role = 'athlete' THEN
    DELETE FROM public.institution_team_athletes ta
    USING public.institution_teams t, public.athlete_guardians g, public.athletes a
    WHERE t.id = ta.team_id AND t.school_id = new.school_id AND a.id = ta.athlete_id AND a.self_registered
      AND g.athlete_id = ta.athlete_id AND g.user_id = new.user_id AND g.relationship = 'self';
    UPDATE public.athletes a SET school_id = NULL, updated_at = now()
    FROM public.athlete_guardians g
    WHERE g.user_id = new.user_id AND g.athlete_id = a.id AND g.relationship = 'self'
      AND a.self_registered AND a.school_id = new.school_id;
  END IF;
  RETURN new;
END; $function$;

-- 4. Coaches and administrators
CREATE OR REPLACE FUNCTION public.institution_save_team(_school uuid, _team uuid, _name text, _kind text, _sport text, _coach uuid)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid(); nm text := left(btrim(coalesce(_name, '')), 80); tid uuid;
BEGIN
  IF NOT (public.is_institution_admin(uid, _school) OR public.is_vito_staff(uid)) THEN RAISE EXCEPTION 'Only institution administrators can manage teams'; END IF;
  IF nm = '' THEN RAISE EXCEPTION 'Team name is required'; END IF;
  IF _kind NOT IN ('team','class') THEN RAISE EXCEPTION 'Choose team or class'; END IF;
  IF _coach IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.school_users WHERE user_id = _coach AND school_id = _school AND status = 'active' AND role = 'coach')
     AND NOT EXISTS (SELECT 1 FROM public.institution_teams WHERE id = _team AND school_id = _school AND coach_id = _coach) THEN
    RAISE EXCEPTION 'Choose an active coach of this institution. Approve their request or set their role to Coach first.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.institution_teams WHERE school_id = _school AND lower(btrim(name)) = lower(nm) AND id IS DISTINCT FROM _team) THEN
    RAISE EXCEPTION 'A team with this name already exists'; END IF;
  IF _team IS NULL THEN
    INSERT INTO public.institution_teams(school_id, name, kind, sport, coach_id, created_by)
    VALUES (_school, nm, _kind, nullif(left(btrim(coalesce(_sport, '')), 60), ''), _coach, uid) RETURNING id INTO tid;
  ELSE
    UPDATE public.institution_teams SET name = nm, kind = _kind, sport = nullif(left(btrim(coalesce(_sport, '')), 60), ''), coach_id = _coach
    WHERE id = _team AND school_id = _school RETURNING id INTO tid;
    IF tid IS NULL THEN RAISE EXCEPTION 'Team not found'; END IF;
  END IF;
  RETURN tid;
END $function$;

CREATE OR REPLACE FUNCTION public.set_institution_member_role(_school uuid, _user uuid, _role text, _status text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE old_role text; old_status text;
BEGIN
  IF NOT (public.is_institution_admin(auth.uid(), _school) OR public.is_vito_staff(auth.uid())) THEN
    RAISE EXCEPTION 'Not authorised';
  END IF;
  IF _role NOT IN ('school_admin','coach') OR _status NOT IN ('active','suspended') THEN RAISE EXCEPTION 'Invalid role or status'; END IF;
  SELECT role, status INTO old_role, old_status FROM public.school_users WHERE school_id = _school AND user_id = _user;
  IF old_role IS NULL THEN RAISE EXCEPTION 'Member not found'; END IF;
  IF old_role = 'school_admin' AND old_status = 'active' AND (_role <> 'school_admin' OR _status <> 'active')
     AND NOT EXISTS (SELECT 1 FROM public.school_users WHERE school_id = _school AND user_id <> _user AND role = 'school_admin' AND status = 'active') THEN
    RAISE EXCEPTION 'An institution needs at least one active administrator';
  END IF;
  UPDATE public.school_users SET role = _role, status = _status WHERE school_id = _school AND user_id = _user;
  IF _status = 'suspended' OR (old_role = 'coach' AND _role <> 'coach') THEN
    UPDATE public.institution_teams SET coach_id = NULL WHERE school_id = _school AND coach_id = _user;
  END IF;
END; $function$;

-- 5. Profiles follow the institution
CREATE OR REPLACE FUNCTION public.sync_member_school_profile()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE u uuid; sid uuid; pid uuid; pname text;
BEGIN
  IF TG_OP = 'DELETE' THEN u := old.user_id; sid := old.school_id; ELSE u := new.user_id; sid := new.school_id; END IF;
  SELECT sc.id, sc.name INTO pid, pname FROM public.school_users su JOIN public.schools sc ON sc.id = su.school_id
  WHERE su.user_id = u AND su.status = 'active'
  ORDER BY (su.role = 'school_admin') DESC, su.created_at, su.id LIMIT 1;
  IF pid IS NULL THEN
    UPDATE public.community_profiles SET school_id = NULL, school_name = NULL, updated_at = now() WHERE user_id = u AND school_id = sid;
  ELSE
    INSERT INTO public.community_profiles AS cp (user_id, school_id, school_name) VALUES (u, pid, pname)
    ON CONFLICT (user_id) DO UPDATE SET school_id = excluded.school_id, school_name = excluded.school_name, updated_at = now()
    WHERE cp.school_id IS NULL
       OR (cp.school_id = sid AND NOT EXISTS (SELECT 1 FROM public.school_users x WHERE x.user_id = u AND x.school_id = sid AND x.status = 'active'));
  END IF;
  RETURN NULL;
END $function$;
DROP TRIGGER IF EXISTS institution_member_school_profile ON public.school_users;
CREATE TRIGGER institution_member_school_profile AFTER INSERT OR UPDATE OR DELETE ON public.school_users
  FOR EACH ROW EXECUTE FUNCTION public.sync_member_school_profile();

CREATE OR REPLACE FUNCTION public.sync_athlete_school_profile()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.community_profiles cp
  SET school_id = new.school_id, school_name = (SELECT s.name FROM public.schools s WHERE s.id = new.school_id), updated_at = now()
  FROM public.athlete_guardians g
  WHERE g.athlete_id = new.id AND g.relationship = 'self' AND cp.user_id = g.user_id AND cp.school_id IS DISTINCT FROM new.school_id;
  RETURN NULL;
END $function$;
DROP TRIGGER IF EXISTS athletes_school_profile ON public.athletes;
CREATE TRIGGER athletes_school_profile AFTER UPDATE OF school_id ON public.athletes
  FOR EACH ROW WHEN (old.school_id IS DISTINCT FROM new.school_id) EXECUTE FUNCTION public.sync_athlete_school_profile();

CREATE OR REPLACE FUNCTION public.sync_school_name_profiles()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.community_profiles SET school_name = new.name, updated_at = now()
  WHERE school_id = new.id AND school_name IS DISTINCT FROM new.name;
  RETURN NULL;
END $function$;
DROP TRIGGER IF EXISTS schools_name_profiles ON public.schools;
CREATE TRIGGER schools_name_profiles AFTER UPDATE OF name ON public.schools
  FOR EACH ROW WHEN (old.name IS DISTINCT FROM new.name) EXECUTE FUNCTION public.sync_school_name_profiles();

UPDATE public.community_profiles cp SET school_id = a.school_id, school_name = s.name, updated_at = now()
FROM public.athlete_guardians g JOIN public.athletes a ON a.id = g.athlete_id JOIN public.schools s ON s.id = a.school_id
WHERE g.user_id = cp.user_id AND g.relationship = 'self' AND cp.school_id IS NULL;

-- 6. Athletes read their own institution's name and logo
CREATE OR REPLACE FUNCTION public.my_athlete_schools()
 RETURNS TABLE(athlete_id uuid, school_id uuid, name text, school_type text, logo_path text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT a.id, s.id, s.name, s.school_type, s.logo_path
  FROM public.athlete_guardians g JOIN public.athletes a ON a.id = g.athlete_id JOIN public.schools s ON s.id = a.school_id
  WHERE g.user_id = auth.uid()
$function$;
REVOKE ALL ON FUNCTION public.my_athlete_schools() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_athlete_schools() TO authenticated;

-- 7. Security
DROP POLICY IF EXISTS "linked read schools" ON public.schools;
CREATE POLICY "linked read schools" ON public.schools FOR SELECT TO authenticated
  USING (public.is_institution_member(auth.uid(), id));

CREATE OR REPLACE FUNCTION public.list_public_organisations()
 RETURNS TABLE(id uuid, name text, school_type text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT s.id, s.name, s.school_type FROM public.schools AS s
  WHERE s.verification_status <> 'rejected'
  ORDER BY s.name LIMIT 500;
$function$;

CREATE OR REPLACE FUNCTION public.discover_schools(_q text DEFAULT NULL::text)
 RETURNS TABLE(id uuid, name text, school_type text, location text, logo_path text, member_count bigint, sports text[])
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select s.id, s.name, s.school_type, s.location, s.logo_path,
    (select count(*) from public.community_profiles cp where cp.school_id = s.id and cp.discoverable),
    coalesce((select array_agg(distinct cp.sport) from public.community_profiles cp where cp.school_id = s.id and cp.discoverable and cp.sport is not null), '{}')
  from public.schools s
  where s.verification_status <> 'rejected'
    and (_q is null or concat_ws(' ', s.name, s.location, s.school_type) ilike '%' || _q || '%')
  order by s.name
  limit 100 $function$;

DO $$ DECLARE f record; BEGIN
  FOR f IN SELECT p.oid::regprocedure AS sig FROM pg_proc p
           WHERE p.pronamespace = 'public'::regnamespace AND p.prorettype = 'trigger'::regtype LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.sig);
  END LOOP;
END $$;