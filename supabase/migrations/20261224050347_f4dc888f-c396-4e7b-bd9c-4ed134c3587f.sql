alter table public.consultation_requests add column if not exists whatsapp_updates_opt_in boolean not null default false;
alter table public.consultation_requests drop constraint if exists consultation_requests_whatsapp_updates_contact_check;
alter table public.consultation_requests add constraint consultation_requests_whatsapp_updates_contact_check check (not whatsapp_updates_opt_in or nullif(btrim(phone), '') is not null);
alter table public.messages add column if not exists consultation_request_id uuid references public.consultation_requests(id) on delete set null;
create unique index if not exists messages_one_consultation_card_idx on public.messages(consultation_request_id) where consultation_request_id is not null;
create or replace function public.validate_consultation_message_link() returns trigger language plpgsql security definer set search_path = public as $$ begin
if new.consultation_request_id is not null and not exists (select 1 from public.consultation_requests r join public.conversation_participants requester on requester.conversation_id = new.conversation_id and requester.user_id = r.requester_user_id join public.conversation_participants clinician on clinician.conversation_id = new.conversation_id and clinician.user_id = r.assigned_to where r.id = new.consultation_request_id and r.requester_user_id is not null and r.assigned_to = new.sender_id and public.is_vito_staff(new.sender_id)) then raise exception 'A consultation card can only be linked in the requester and assigned clinician conversation'; end if; return new; end; $$;
drop trigger if exists messages_validate_consultation_link on public.messages;
create trigger messages_validate_consultation_link before insert or update of consultation_request_id, conversation_id, sender_id on public.messages for each row execute function public.validate_consultation_message_link();
revoke all on function public.validate_consultation_message_link() from public, anon, authenticated;
create or replace function public.open_consultation_conversation(_id uuid) returns uuid language plpgsql security definer set search_path = public as $$ declare request_row public.consultation_requests; conversation_id uuid; begin
select * into request_row from public.consultation_requests where id = _id;
if request_row.id is null or request_row.requester_user_id is null or request_row.assigned_to is null then raise exception 'This consultation does not have a registered requester and assigned clinician yet'; end if;
if auth.uid() is null or auth.uid() not in (request_row.requester_user_id, request_row.assigned_to) then raise exception 'Only the requester or assigned clinician can open this consultation conversation'; end if;
if request_row.requester_user_id = request_row.assigned_to then raise exception 'A consultation conversation requires two different participants'; end if;
perform pg_advisory_xact_lock(hashtextextended(request_row.id::text, 0));
select m.conversation_id into conversation_id from public.messages m where m.consultation_request_id = request_row.id;
if conversation_id is not null then return conversation_id; end if;
conversation_id := public.ensure_workspace_conversation(request_row.assigned_to, request_row.requester_user_id);
insert into public.messages(conversation_id, sender_id, body, consultation_request_id) values(conversation_id,request_row.assigned_to,'This is the private Workspace conversation for your consultation. Reply here to discuss the request or confirmed plan.',request_row.id) on conflict (consultation_request_id) where consultation_request_id is not null do nothing;
return conversation_id; end; $$;
revoke all on function public.open_consultation_conversation(uuid) from public, anon;
grant execute on function public.open_consultation_conversation(uuid) to authenticated;