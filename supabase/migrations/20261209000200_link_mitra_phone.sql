-- Hubungkan akun auth.users (login OTP HP) dengan baris mitra yang sudah didaftarkan via /daftar
create or replace function public.normalize_id_phone(raw_phone text)
returns text
language sql
immutable
as $$
  select case
    when regexp_replace(coalesce(raw_phone, ''), '[^0-9]', '', 'g') like '0%' then
      '62' || substr(regexp_replace(raw_phone, '[^0-9]', '', 'g'), 2)
    else
      regexp_replace(coalesce(raw_phone, ''), '[^0-9]', '', 'g')
  end;
$$;

create or replace function public.link_mitra_on_login()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_phone text;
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

  select public.normalize_id_phone(phone) into v_phone
  from auth.users
  where id = v_uid;

  if v_phone is null or v_phone = '' then
    return null;
  end if;

  update public.mitra
  set user_id = v_uid
  where id = (
    select id
    from public.mitra
    where user_id is null
      and public.normalize_id_phone(hp) = v_phone
    order by dibuat_pada desc
    limit 1
  )
  returning id into v_mitra_id;

  return v_mitra_id;
end;
$$;

grant execute on function public.normalize_id_phone(text) to authenticated, service_role;
grant execute on function public.link_mitra_on_login() to authenticated, service_role;
