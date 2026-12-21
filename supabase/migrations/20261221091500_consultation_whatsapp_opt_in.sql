alter table public.consultation_requests
  add column if not exists whatsapp_updates_opt_in boolean not null default false;

alter table public.consultation_requests
  drop constraint if exists consultation_requests_whatsapp_updates_contact_check;
alter table public.consultation_requests
  add constraint consultation_requests_whatsapp_updates_contact_check
  check (not whatsapp_updates_opt_in or nullif(btrim(phone), '') is not null);
