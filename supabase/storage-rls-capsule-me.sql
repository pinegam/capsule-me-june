-- Supabase Dashboard > SQL Editor 에서 실행
-- 사진 404 (Bucket not found) 해결: capsule-me 버킷 생성 + 공개 읽기/업로드 정책

insert into storage.buckets (id, name, public, file_size_limit)
values ('capsule-me', 'capsule-me', true, 52428800)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit;

drop policy if exists "Allow anon upload capsule-me" on storage.objects;
drop policy if exists "Allow anon read capsule-me" on storage.objects;

create policy "Allow anon upload capsule-me"
on storage.objects
for insert
to anon, authenticated
with check (bucket_id = 'capsule-me');

create policy "Allow anon read capsule-me"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'capsule-me');
