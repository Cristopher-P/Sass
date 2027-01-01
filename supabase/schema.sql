-- ============================================================================
-- KUALLI AUTOTRACK — SUPABASE PRODUCTION SCHEMA & MULTI-TENANT RLS (STRICT)
-- Pegar completo en Supabase -> SQL Editor -> New Query -> Run
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. TABLA PRIVADA DE CONFIGURACIÓN SUPER-ADMIN
-- Protegida con RLS sin políticas públicas (nadie puede leerla desde cliente).
-- Si configuras SUPABASE_SERVICE_ROLE_KEY en Netlify/Vercel no necesitas tocar nada aquí.
create table if not exists public.private_admin_config (
  id int primary key default 1 check (id = 1),
  admin_secret text not null default 'CAMBIAR_POR_TU_ADMIN_PASSWORD',
  updated_at timestamptz not null default now()
);

alter table public.private_admin_config enable row level security;

insert into public.private_admin_config (id, admin_secret)
values (1, 'CAMBIAR_POR_TU_ADMIN_PASSWORD')
on conflict (id) do nothing;

-- 2. TABLA WORKSHOPS (TALLERES — TENANTS AISLADOS)
create table if not exists public.workshops (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  phone text not null unique,
  pin_hash text not null,
  giro text not null default 'hojalateria' check (giro in ('hojalateria', 'detallado', 'mecanica')),
  status text not null default 'trial' check (status in ('trial', 'active', 'paused')),
  plan_type text default 'trial',
  trial_ends_at timestamptz not null default (now() + interval '7 days'),
  logo_url text,
  accent_color text not null default '#1D4ED8',
  address text,
  maps_url text,
  stages jsonb not null default '["Recibido e inspección", "Hojalatería / Reparación", "Pintura y detallado", "Listo para entrega"]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_workshops_phone on public.workshops (phone);
create index if not exists idx_workshops_slug on public.workshops (slug);

-- 3. SESIONES AISLADAS POR TALLER (AUTENTICACIÓN CON WHATSAPP + PIN)
create table if not exists public.workshop_sessions (
  token text primary key,
  workshop_id uuid not null references public.workshops(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '30 days'),
  created_at timestamptz not null default now()
);

create index if not exists idx_workshop_sessions_workshop_id on public.workshop_sessions (workshop_id);

alter table public.workshop_sessions enable row level security;

-- 4. TABLA VEHICLES (ÓRDENES / AUTOS POR TALLER)
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.workshops(id) on delete cascade,
  public_token text not null unique check (char_length(public_token) = 10),
  vehicle_name text not null,
  plate_or_folio text not null,
  client_name text not null,
  client_phone text not null,
  estimated_delivery text,
  current_stage int not null default 1 check (current_stage between 1 and 4),
  order_status text not null default 'in_shop' check (order_status in ('in_shop', 'ready', 'delivered')),
  total_amount numeric(12,2) not null default 0,
  deposit_amount numeric(12,2) not null default 0,
  show_balance boolean not null default true,
  is_demo boolean not null default false,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_vehicles_workshop_id on public.vehicles (workshop_id);
create unique index if not exists idx_vehicles_public_token on public.vehicles (public_token);
create index if not exists idx_vehicles_workshop_status on public.vehicles (workshop_id, order_status);

-- 5. TABLA VEHICLE_UPDATES (BITÁCORA CRONOLÓGICA Y FOTOS)
create table if not exists public.vehicle_updates (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.workshops(id) on delete cascade,
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  stage_index int not null check (stage_index between 1 and 4),
  stage_label text not null,
  photo_tag text not null default 'AVANCE' check (photo_tag in ('ANTES', 'AVANCE', 'LISTO')),
  note text not null default '',
  photos jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_vehicle_updates_workshop_id on public.vehicle_updates (workshop_id);
create index if not exists idx_vehicle_updates_vehicle_id on public.vehicle_updates (vehicle_id, created_at desc);

-- ============================================================================
-- FUNCIÓN HELPER RLS: RESUELVE EL WORKSHOP_ID DESDE EL HEADER x-workshop-token
-- Garantiza que ningún taller pueda leer ni modificar filas de otro taller.
-- ============================================================================
create or replace function public.current_workshop_id()
returns uuid
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
  v_token text;
  v_workshop_id uuid;
begin
  begin
    v_token := current_setting('request.headers', true)::json->>'x-workshop-token';
  exception when others then
    v_token := null;
  end;

  if v_token is null or v_token = '' then
    return null;
  end if;

  select ws.workshop_id
    into v_workshop_id
    from public.workshop_sessions ws
   where ws.token = v_token
     and ws.expires_at > now()
   limit 1;

  return v_workshop_id;
end;
$$;

-- ============================================================================
-- POLÍTICAS RLS ESTRICTAS (CERO CRUCE DE AUTOS ENTRE TALLERES)
-- ============================================================================
alter table public.workshops enable row level security;
alter table public.vehicles enable row level security;
alter table public.vehicle_updates enable row level security;

drop policy if exists "workshop_select_own" on public.workshops;
create policy "workshop_select_own"
  on public.workshops for select
  using (id = public.current_workshop_id());

drop policy if exists "workshop_update_own" on public.workshops;
create policy "workshop_update_own"
  on public.workshops for update
  using (id = public.current_workshop_id())
  with check (id = public.current_workshop_id());

drop policy if exists "vehicles_tenant_select" on public.vehicles;
create policy "vehicles_tenant_select"
  on public.vehicles for select
  using (workshop_id = public.current_workshop_id());

drop policy if exists "vehicles_tenant_insert" on public.vehicles;
create policy "vehicles_tenant_insert"
  on public.vehicles for insert
  with check (workshop_id = public.current_workshop_id());

drop policy if exists "vehicles_tenant_update" on public.vehicles;
create policy "vehicles_tenant_update"
  on public.vehicles for update
  using (workshop_id = public.current_workshop_id())
  with check (workshop_id = public.current_workshop_id());

drop policy if exists "vehicles_tenant_delete" on public.vehicles;
create policy "vehicles_tenant_delete"
  on public.vehicles for delete
  using (workshop_id = public.current_workshop_id());

drop policy if exists "updates_tenant_select" on public.vehicle_updates;
create policy "updates_tenant_select"
  on public.vehicle_updates for select
  using (workshop_id = public.current_workshop_id());

drop policy if exists "updates_tenant_insert" on public.vehicle_updates;
create policy "updates_tenant_insert"
  on public.vehicle_updates for insert
  with check (workshop_id = public.current_workshop_id());

drop policy if exists "updates_tenant_delete" on public.vehicle_updates;
create policy "updates_tenant_delete"
  on public.vehicle_updates for delete
  using (workshop_id = public.current_workshop_id());

-- ============================================================================
-- RPC 1: REGISTRO INSTANTÁNEO DE PRUEBA 7 DÍAS — ARRANQUE LIMPIO (0 AUTOS MOCK)
-- ============================================================================
drop function if exists public.register_workshop_trial(text, text, text, text, text, jsonb, text, text, text, text);

create or replace function public.register_workshop_trial(
  p_name text,
  p_phone text,
  p_pin text,
  p_giro text,
  p_slug text,
  p_stages jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_clean_phone text;
  v_workshop public.workshops;
  v_session_token text;
begin
  v_clean_phone := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  if char_length(v_clean_phone) <> 10 then
    raise exception 'El WhatsApp debe tener exactamente 10 dígitos.';
  end if;

  if char_length(trim(coalesce(p_pin, ''))) < 4 then
    raise exception 'El PIN o contraseña debe tener al menos 4 caracteres.';
  end if;

  if exists (select 1 from public.workshops where phone = v_clean_phone) then
    raise exception 'Ya existe un taller registrado con este número de WhatsApp. Inicia sesión en /login.';
  end if;

  insert into public.workshops (
    slug, name, phone, pin_hash, giro, status, plan_type, trial_ends_at, stages
  ) values (
    p_slug,
    trim(p_name),
    v_clean_phone,
    crypt(p_pin, gen_salt('bf')),
    case when p_giro in ('hojalateria', 'detallado', 'mecanica') then p_giro else 'hojalateria' end,
    'trial',
    'trial',
    now() + interval '7 days',
    p_stages
  )
  returning * into v_workshop;

  v_session_token := encode(gen_random_bytes(32), 'hex');
  insert into public.workshop_sessions (token, workshop_id)
  values (v_session_token, v_workshop.id);

  return jsonb_build_object(
    'session_token', v_session_token,
    'workshop', jsonb_build_object(
      'id', v_workshop.id,
      'slug', v_workshop.slug,
      'name', v_workshop.name,
      'phone', v_workshop.phone,
      'giro', v_workshop.giro,
      'status', v_workshop.status,
      'plan_type', v_workshop.plan_type,
      'trial_ends_at', v_workshop.trial_ends_at,
      'logo_url', v_workshop.logo_url,
      'accent_color', v_workshop.accent_color,
      'address', v_workshop.address,
      'maps_url', v_workshop.maps_url,
      'stages', v_workshop.stages,
      'created_at', v_workshop.created_at
    )
  );
end;
$$;

-- ============================================================================
-- RPC 2: LOGIN DEL TALLER CON WHATSAPP + PIN/CONTRASEÑA
-- ============================================================================
create or replace function public.login_workshop(
  p_phone text,
  p_pin text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_clean_phone text;
  v_workshop public.workshops;
  v_session_token text;
begin
  v_clean_phone := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');

  select *
    into v_workshop
    from public.workshops
   where phone = v_clean_phone
     and pin_hash = crypt(p_pin, pin_hash)
   limit 1;

  if v_workshop.id is null then
    raise exception 'WhatsApp o PIN incorrectos. Verifica tus datos.';
  end if;

  v_session_token := encode(gen_random_bytes(32), 'hex');
  insert into public.workshop_sessions (token, workshop_id)
  values (v_session_token, v_workshop.id);

  return jsonb_build_object(
    'session_token', v_session_token,
    'workshop', jsonb_build_object(
      'id', v_workshop.id,
      'slug', v_workshop.slug,
      'name', v_workshop.name,
      'phone', v_workshop.phone,
      'giro', v_workshop.giro,
      'status', v_workshop.status,
      'plan_type', v_workshop.plan_type,
      'trial_ends_at', v_workshop.trial_ends_at,
      'logo_url', v_workshop.logo_url,
      'accent_color', v_workshop.accent_color,
      'address', v_workshop.address,
      'maps_url', v_workshop.maps_url,
      'stages', v_workshop.stages,
      'created_at', v_workshop.created_at
    )
  );
end;
$$;

-- ============================================================================
-- RPC 3: VISTA PÚBLICA DEL CLIENTE FINAL (/auto/[public_token])
-- Solo devuelve 1 vehículo exacto por su token de 10 caracteres. Jamás lista autos.
-- ============================================================================
create or replace function public.get_public_vehicle_tracking(
  p_token text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
  v_vehicle public.vehicles;
  v_workshop public.workshops;
  v_updates jsonb;
begin
  if p_token is null or char_length(trim(p_token)) <> 10 then
    return null;
  end if;

  select *
    into v_vehicle
    from public.vehicles
   where public_token = lower(trim(p_token))
   limit 1;

  if v_vehicle.id is null then
    return null;
  end if;

  select *
    into v_workshop
    from public.workshops
   where id = v_vehicle.workshop_id
   limit 1;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', vu.id,
        'stage_index', vu.stage_index,
        'stage_label', vu.stage_label,
        'photo_tag', vu.photo_tag,
        'note', vu.note,
        'photos', vu.photos,
        'created_at', vu.created_at
      ) order by vu.created_at desc
    ),
    '[]'::jsonb
  )
    into v_updates
    from public.vehicle_updates vu
   where vu.vehicle_id = v_vehicle.id;

  return jsonb_build_object(
    'vehicle', jsonb_build_object(
      'id', v_vehicle.id,
      'public_token', v_vehicle.public_token,
      'vehicle_name', v_vehicle.vehicle_name,
      'plate_or_folio', v_vehicle.plate_or_folio,
      'client_name', v_vehicle.client_name,
      'estimated_delivery', v_vehicle.estimated_delivery,
      'current_stage', v_vehicle.current_stage,
      'order_status', v_vehicle.order_status,
      'show_balance', v_vehicle.show_balance,
      'total_amount', case when v_vehicle.show_balance then v_vehicle.total_amount else 0 end,
      'deposit_amount', case when v_vehicle.show_balance then v_vehicle.deposit_amount else 0 end,
      'delivered_at', v_vehicle.delivered_at,
      'created_at', v_vehicle.created_at,
      'updated_at', v_vehicle.updated_at
    ),
    'workshop', jsonb_build_object(
      'name', v_workshop.name,
      'phone', v_workshop.phone,
      'giro', v_workshop.giro,
      'logo_url', v_workshop.logo_url,
      'accent_color', v_workshop.accent_color,
      'address', v_workshop.address,
      'maps_url', v_workshop.maps_url,
      'stages', v_workshop.stages
    ),
    'updates', v_updates
  );
end;
$$;

-- ============================================================================
-- RPCs 4 & 5: SUPER-ADMIN KUALLI WEB (SIN PASSWORD POR DEFECTO)
-- Autoriza vía SUPABASE_SERVICE_ROLE_KEY en backend o vía private_admin_config personalizada
-- ============================================================================
create or replace function public.verify_superadmin_access(p_admin_secret text)
returns void
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
  v_expected text;
begin
  if auth.role() = 'service_role' then
    return;
  end if;

  select admin_secret into v_expected from public.private_admin_config where id = 1;

  if v_expected is null
     or trim(v_expected) = ''
     or v_expected = 'CAMBIAR_POR_TU_ADMIN_PASSWORD' then
    raise exception 'Configura SUPABASE_SERVICE_ROLE_KEY en tu servidor o actualiza private_admin_config en Supabase.';
  end if;

  if p_admin_secret is null or p_admin_secret <> v_expected then
    raise exception 'No autorizado.';
  end if;
end;
$$;

create or replace function public.admin_list_workshops(
  p_admin_secret text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
  v_result jsonb;
begin
  perform public.verify_superadmin_access(p_admin_secret);

  select coalesce(
    jsonb_agg(row_to_json(t) order by t.created_at desc),
    '[]'::jsonb
  )
  into v_result
  from (
    select
      w.id,
      w.slug,
      w.name,
      w.phone,
      w.giro,
      w.status,
      w.plan_type,
      w.trial_ends_at,
      w.created_at,
      (select count(*)::int from public.vehicles v where v.workshop_id = w.id) as vehicles_count,
      (
        select coalesce(sum(jsonb_array_length(vu.photos)), 0)::int
        from public.vehicle_updates vu
        where vu.workshop_id = w.id
      ) as photos_count
    from public.workshops w
  ) t;

  return v_result;
end;
$$;

create or replace function public.admin_manage_workshop(
  p_admin_secret text,
  p_workshop_id uuid,
  p_action text,
  p_value text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_updated public.workshops;
begin
  perform public.verify_superadmin_access(p_admin_secret);

  if p_action = 'activate_paid' then
    update public.workshops
       set status = 'active',
           plan_type = coalesce(p_value, 'mensual_790'),
           updated_at = now()
     where id = p_workshop_id
     returning * into v_updated;
  elsif p_action = 'extend_trial' then
    update public.workshops
       set status = case when status = 'paused' then 'trial' else status end,
           trial_ends_at = greatest(trial_ends_at, now()) + interval '7 days',
           updated_at = now()
     where id = p_workshop_id
     returning * into v_updated;
  elsif p_action = 'pause' then
    update public.workshops
       set status = 'paused',
           updated_at = now()
     where id = p_workshop_id
     returning * into v_updated;
  elsif p_action = 'reset_pin' then
    if char_length(coalesce(p_value, '')) < 4 then
      raise exception 'El nuevo PIN debe tener al menos 4 dígitos.';
    end if;
    update public.workshops
       set pin_hash = crypt(p_value, gen_salt('bf')),
           updated_at = now()
     where id = p_workshop_id
     returning * into v_updated;
  else
    raise exception 'Acción desconocida.';
  end if;

  return jsonb_build_object('ok', true, 'id', v_updated.id, 'status', v_updated.status);
end;
$$;

-- ============================================================================
-- STORAGE BUCKET PÚBLICO DE LECTURA "autos" Y POLÍTICAS DE SUBIDA AISLADAS
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'autos',
  'autos',
  true,
  1048576, -- Límite 1 MB en servidor (el cliente comprime a WebP < 150 KB)
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update
set public = true,
    file_size_limit = 1048576,
    allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];

drop policy if exists "autos_public_read" on storage.objects;
create policy "autos_public_read"
  on storage.objects for select
  using (bucket_id = 'autos');

drop policy if exists "autos_authenticated_workshop_upload" on storage.objects;
create policy "autos_authenticated_workshop_upload"
  on storage.objects for insert
  with check (
    bucket_id = 'autos'
    and public.current_workshop_id() is not null
    and (storage.foldername(name))[1] = public.current_workshop_id()::text
  );

drop policy if exists "autos_authenticated_workshop_delete" on storage.objects;
create policy "autos_authenticated_workshop_delete"
  on storage.objects for delete
  using (
    bucket_id = 'autos'
    and public.current_workshop_id() is not null
    and (storage.foldername(name))[1] = public.current_workshop_id()::text
  );
