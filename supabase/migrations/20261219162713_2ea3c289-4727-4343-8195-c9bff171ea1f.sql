CREATE OR REPLACE FUNCTION public.confirm_consultation_meeting(_id uuid, _accepted_mode text, _scheduled_at timestamp with time zone, _meeting_details text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  clean_details text := nullif(btrim(_meeting_details), '');
  meet_code text;
begin
  if not public.is_vito_staff(auth.uid()) then
    raise exception 'Only VITO staff can confirm consultation meetings';
  end if;
  if _accepted_mode is null or _accepted_mode not in ('physical', 'phone', 'google_meet', 'whatsapp_call') then
    raise exception 'Choose a valid meeting mode';
  end if;
  if _scheduled_at is null then raise exception 'Choose a date and time'; end if;
  if clean_details is null or length(clean_details) > 500 then
    raise exception 'Add the location, phone number, or meeting link';
  end if;
  if _accepted_mode = 'google_meet' then
    meet_code := (regexp_match(clean_details, 'meet\.google\.com/([a-z0-9][a-z0-9_/-]*)', 'i'))[1];
    if meet_code is null then
      raise exception 'Paste the Google Meet link, for example https://meet.google.com/abc-defg-hij';
    end if;
    clean_details := 'https://meet.google.com/' || meet_code;
  end if;
  update public.consultation_requests
     set accepted_mode = _accepted_mode,
         scheduled_at = _scheduled_at,
         meeting_details = clean_details,
         status = 'confirmed'
   where id = _id and assigned_to = auth.uid() and status in ('in_progress', 'confirmed');
  if not found then raise exception 'This request is not assigned to you or is no longer active'; end if;
  return true;
end;
$function$;