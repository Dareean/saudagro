alter table public.mitra
  add column if not exists email text;

update public.mitra m
set email = lower(btrim(u.email))
from auth.users u
where coalesce(m.user_id, m.id) = u.id
  and m.email is null
  and nullif(btrim(u.email), '') is not null;

create unique index if not exists mitra_email_unique_idx
  on public.mitra (lower(btrim(email)))
  where email is not null;

create or replace function public.link_mitra_on_login()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_mitra_id uuid;
begin
  if v_uid is null then
    return null;
  end if;

  select id into v_mitra_id
  from public.mitra
  where user_id = v_uid or id = v_uid
  limit 1;

  if v_mitra_id is not null then
    return v_mitra_id;
  end if;

  select lower(btrim(email)) into v_email
  from auth.users
  where id = v_uid;

  if v_email is null or v_email = '' then
    return null;
  end if;

  update public.mitra
  set user_id = v_uid
  where id = (
    select id
    from public.mitra
    where user_id is null
      and email is not null
      and lower(btrim(email)) = v_email
    order by dibuat_pada desc
    limit 1
  )
  returning id into v_mitra_id;

  return v_mitra_id;
end;
$$;

drop function if exists public.normalize_id_phone(text);

revoke all on function public.link_mitra_on_login() from public, anon;
grant execute on function public.link_mitra_on_login() to authenticated, service_role;
