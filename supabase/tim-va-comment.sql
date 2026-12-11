-- Tim và comment cho Candimate. Dán toàn bộ vào Supabase → SQL Editor → Run (chạy một lần).
-- photo_id = mã ảnh Cloudinary ở cuối link, ví dụ 'efco0wyvs93ztspjbgex'.

-- Ai được dùng. Hiện: mọi tài khoản đã đăng nhập.
-- Muốn chỉ cho tài khoản trường, thay dòng select bằng:
--   select auth.uid() is not null and (auth.jwt() ->> 'email') like '%@ten-mien-truong';
create function public.duoc_phep() returns boolean
language sql stable set search_path = '' as $$
  select auth.uid() is not null;
$$;

-- Quản trị viên (xoá được mọi comment). Thêm trong Table Editor bằng user id của bạn.
create table public.admins (
  user_id uuid primary key references auth.users on delete cascade
);
alter table public.admins enable row level security;
create policy "xem chinh minh" on public.admins for select to authenticated
  using (user_id = auth.uid());

create table public.likes (
  photo_id   text not null check (char_length(photo_id) between 1 and 100),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (photo_id, user_id)
);
alter table public.likes enable row level security;
create policy "xem tim cua minh" on public.likes for select to authenticated
  using (user_id = auth.uid());
create policy "tha tim" on public.likes for insert to authenticated
  with check (user_id = auth.uid() and public.duoc_phep());
create policy "bo tim" on public.likes for delete to authenticated
  using (user_id = auth.uid());

create table public.comments (
  id         bigint generated always as identity primary key,
  photo_id   text not null check (char_length(photo_id) between 1 and 100),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  user_name  text not null default '',
  body       text not null check (char_length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index comments_photo on public.comments (photo_id, created_at);
create index comments_user on public.comments (user_id, created_at);
alter table public.comments enable row level security;
create policy "doc comment" on public.comments for select to authenticated
  using (public.duoc_phep());
create policy "viet comment" on public.comments for insert to authenticated
  with check (user_id = auth.uid() and public.duoc_phep());
create policy "xoa comment" on public.comments for delete to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.admins a where a.user_id = auth.uid()));

-- Tên lấy từ tài khoản Google (không tin tên do trình duyệt gửi), và chặn gửi quá 5 comment/phút.
create function public.chuan_bi_comment() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.user_id := auth.uid();
  new.created_at := now();
  new.user_name := coalesce(
    (select i.identity_data ->> 'full_name' from auth.identities i
      where i.user_id = auth.uid() and i.provider = 'google' limit 1),
    'Ẩn danh');
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  if (select count(*) from public.comments c
       where c.user_id = auth.uid() and c.created_at > now() - interval '1 minute') >= 5 then
    raise exception 'Bạn gửi comment quá nhanh, thử lại sau một phút';
  end if;
  return new;
end $$;
create trigger chuan_bi_comment before insert on public.comments
  for each row execute function public.chuan_bi_comment();

-- Số tim, số comment và "mình đã tim chưa" cho một đợt ảnh (không lộ ai đã tim).
create function public.thong_ke_anh(ids text[])
returns table (photo_id text, so_tim bigint, so_comment bigint, da_tim boolean)
language sql stable security definer set search_path = '' as $$
  select p.id,
         (select count(*) from public.likes l where l.photo_id = p.id),
         (select count(*) from public.comments c where c.photo_id = p.id),
         exists (select 1 from public.likes l where l.photo_id = p.id and l.user_id = auth.uid())
  from unnest(ids[1:100]) as p(id)
  where public.duoc_phep();
$$;
revoke execute on function public.thong_ke_anh(text[]) from public, anon;
grant execute on function public.thong_ke_anh(text[]) to authenticated;
