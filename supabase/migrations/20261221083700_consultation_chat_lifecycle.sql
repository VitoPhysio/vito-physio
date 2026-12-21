-- Keep consultations as the source of truth while linking a structured, live card
-- into the private Workspace conversation between the requester and assignee.
alter table public.messages
  add column if not exists consultation_request_id uuid references public.consultation_requests(id) on delete set null;

create unique index if not exists messages_one_consultation_card_idx
  on public.messages(consultation_request_id)
  where consultation_request_id is not null;


create or replace function public.validate_consultation_message_link()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.consultation_request_id is not null and not exists (
    select 1
    from public.consultation_requests r
    join public.conversation_participants requester
      on requester.conversation_id = new.conversation_id
     and requester.user_id = r.requester_user_id
    join public.conversation_participants clinician
      on clinician.conversation_id = new.conversation_id
     and clinician.user_id = r.assigned_to
    where r.id = new.consultation_request_id
      and r.requester_user_id is not null
      and r.assigned_to = new.sender_id
      and public.is_vito_staff(new.sender_id)
  ) then
    raise exception 'A consultation card can only be linked in the requester and assigned clinician conversation';
  end if;
  return new;
end;
$$;

drop trigger if exists messages_validate_consultation_link on public.messages;
create trigger messages_validate_consultation_link
  before insert or update of consultation_request_id, conversation_id, sender_id on public.messages
  for each row execute function public.validate_consultation_message_link();
revoke all on function public.validate_consultation_message_link() from public, anon, authenticated;

create or replace function public.open_consultation_conversation(_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  request_row public.consultation_requests;
  conversation_id uuid;
begin
  select * into request_row from public.consultation_requests where id = _id;
  if request_row.id is null or request_row.requester_user_id is null or request_row.assigned_to is null then
    raise exception 'This consultation does not have a registered requester and assigned clinician yet';
  end if;
  if auth.uid() is null or auth.uid() not in (request_row.requester_user_id, request_row.assigned_to) then
    raise exception 'Only the requester or assigned clinician can open this consultation conversation';
  end if;
  if request_row.requester_user_id = request_row.assigned_to then
    raise exception 'A consultation conversation requires two different participants';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(request_row.id::text, 0));
  select m.conversation_id into conversation_id
    from public.messages m
   where m.consultation_request_id = request_row.id;
  if conversation_id is not null then
    return conversation_id;
  end if;

  conversation_id := public.ensure_workspace_conversation(request_row.assigned_to, request_row.requester_user_id);
  insert into public.messages(conversation_id, sender_id, body, consultation_request_id)
  values (
    conversation_id,
    request_row.assigned_to,
    'This is the private Workspace conversation for your consultation. Reply here to discuss the request or confirmed plan.',
    request_row.id
  )
  on conflict (consultation_request_id) where consultation_request_id is not null do nothing;
  return conversation_id;
end;
$$;
revoke all on function public.open_consultation_conversation(uuid) from public, anon;
grant execute on function public.open_consultation_conversation(uuid) to authenticated;

create or replace function public.claim_consultation_request(_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  claimed_count integer;
  request_row public.consultation_requests;
  conversation_id uuid;
begin
  if not public.is_vito_staff(auth.uid()) then
    raise exception 'Only VITO staff can claim consultation requests';
  end if;

  update public.consultation_requests
     set assigned_to = auth.uid(), claimed_at = coalesce(claimed_at, now()), status = 'in_progress'
   where id = _id and status = 'new' and assigned_to is null;
  get diagnostics claimed_count = row_count;

  if claimed_count > 0 then
    select * into request_row from public.consultation_requests where id = _id;
    if request_row.requester_user_id is not null and request_row.requester_user_id <> auth.uid() then
      conversation_id := public.open_consultation_conversation(_id);
    end if;
    return true;
  end if;

  return exists (
    select 1 from public.consultation_requests
     where id = _id and assigned_to = auth.uid() and status in ('in_progress', 'confirmed')
  );
end;
$$;

create or replace function public.notify_consultation_requester()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  clinician_name text;
  event_key text;
begin
  if new.requester_user_id is null then return new; end if;

  select coalesce(full_name, 'A VITO clinician') into clinician_name
    from public.profiles where id = new.assigned_to;
  clinician_name := coalesce(clinician_name, 'A VITO clinician');

  if new.status is distinct from old.status then
    if new.status in ('in_progress', 'confirmed', 'completed', 'closed') then
      perform public.create_notification(
        new.requester_user_id,
        'appointments',
        case new.status
          when 'in_progress' then 'A clinician is handling your consultation'
          when 'confirmed' then 'Consultation confirmed'
          when 'completed' then 'Consultation completed'
          else 'Consultation request closed'
        end,
        case new.status
          when 'in_progress' then clinician_name || ' has taken responsibility for your consultation. Reply in your Workspace conversation if you have any questions.'
          when 'confirmed' then clinician_name || ' confirmed your meeting. Open your consultation to see the time and joining details.'
          when 'completed' then 'Your consultation with ' || clinician_name || ' was marked successful.'
          else 'Your consultation request was closed by ' || clinician_name || '.'
        end,
        'consultation_status_' || new.status,
        new.id,
        new.assigned_to,
        '/dashboard?section=requests&consultation=' || new.id::text
      );
    end if;
  elsif new.status = 'confirmed' and (
    new.accepted_mode is distinct from old.accepted_mode
    or new.scheduled_at is distinct from old.scheduled_at
    or new.meeting_details is distinct from old.meeting_details
  ) then
    event_key := 'consultation_meeting_update_' || floor(extract(epoch from clock_timestamp()) * 1000000)::bigint::text;
    perform public.create_notification(
      new.requester_user_id,
      'appointments',
      'Your consultation details were updated',
      clinician_name || ' updated the confirmed meeting plan. Check the new time and details in your consultation card.',
      event_key,
      new.id,
      new.assigned_to,
      '/dashboard?section=requests&consultation=' || new.id::text
    );
  end if;
  return new;
end;
$$;

create or replace function public.notify_staff_of_consultation_claim()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  clinician_name text;
begin
  if new.assigned_to is not distinct from old.assigned_to or new.assigned_to is null then
    return new;
  end if;
  select coalesce(full_name, 'A VITO clinician') into clinician_name
    from public.profiles where id = new.assigned_to;
  clinician_name := coalesce(clinician_name, 'A VITO clinician');

  perform public.create_notification(
    staff.user_id,
    'appointments',
    'Consultation claimed',
    clinician_name || ' is now handling ' || new.contact_name || '''s consultation. Open the request to view its status and assignee.',
    'consultation_claim',
    new.id,
    new.assigned_to,
    '/dashboard?section=consultations&request=' || new.id::text
  )
  from public.user_roles staff
  where staff.role in ('super_admin', 'vito_admin', 'clinical_professional', 'clinical_supervisor')
    and staff.user_id <> new.assigned_to;
  return new;
end;
$$;

drop trigger if exists consultation_requester_status_notification on public.consultation_requests;
create trigger consultation_requester_status_notification
  after update on public.consultation_requests
  for each row execute function public.notify_consultation_requester();

drop trigger if exists consultation_staff_claim_notification on public.consultation_requests;
create trigger consultation_staff_claim_notification
  after update of assigned_to on public.consultation_requests
  for each row execute function public.notify_staff_of_consultation_claim();

revoke all on function public.notify_consultation_requester() from public, anon, authenticated;
revoke all on function public.notify_staff_of_consultation_claim() from public, anon, authenticated;
revoke all on function public.claim_consultation_request(uuid) from public, anon;
grant execute on function public.claim_consultation_request(uuid) to authenticated;


do $$
begin
  alter publication supabase_realtime add table public.consultation_requests;
exception when duplicate_object then null;
end $$;
