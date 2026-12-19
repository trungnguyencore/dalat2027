-- Chạy một lần trong Supabase: SQL Editor > New query > dán > Run
-- Lưu ý: đổi giá trị 'dalat2027' trong hàm has_valid_group_code() khớp với biến môi trường GROUP_PASSCODE trên Vercel.
create table if not exists public.kv (
  id text primary key,            -- ví dụ: votes:chis, plan:d1, exp:e123, cfg:start, cfg:stay
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.kv enable row level security;

create or replace function public.has_valid_group_code()
returns boolean
language sql
stable
as $$
  select lower(trim(coalesce(
    (nullif(current_setting('request.headers', true), '')::json ->> 'x-group-code'),
    ''
  ))) = 'dalat2027';
$$;

drop policy if exists "kv read"   on public.kv;
drop policy if exists "kv insert" on public.kv;
drop policy if exists "kv update" on public.kv;
drop policy if exists "kv delete" on public.kv;

-- SELECT giữ mở để Supabase Realtime (postgres_changes) hoạt động ổn định vì WebSocket không gửi custom HTTP header.
-- SUPABASE_URL và SUPABASE_ANON_KEY được trả về sau khi vượt qua /api/auth.
create policy "kv read"   on public.kv for select using (true);
create policy "kv insert" on public.kv for insert with check (public.has_valid_group_code());
create policy "kv update" on public.kv for update using (public.has_valid_group_code()) with check (public.has_valid_group_code());
create policy "kv delete" on public.kv for delete using (public.has_valid_group_code());

-- Bật realtime để mọi người thấy thay đổi ngay
do $$
begin
  alter publication supabase_realtime add table public.kv;
exception when duplicate_object then
  null;
end $$;
