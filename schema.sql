-- Jalankan seluruh file ini di Supabase → SQL Editor → New query → Run

create table if not exists groups (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,               -- A, B, C, D ...
  book_title text not null,
  book_author text,
  category text,
  description text,
  schedule text,                           -- contoh: "4 weeks · Starts 12 Jan"
  cover_url text,                          -- kosong = pakai assets/group-a.png dst.
  capacity int not null default 12,
  count_mode text not null default 'auto' check (count_mode in ('auto','manual')),
  manual_count int not null default 0,
  join_link text,                          -- link grup WhatsApp (dikirim lewat email)
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists applications (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  name text not null,
  age int,
  email text not null,
  book_title text,                         -- buku saat orang itu mendaftar
  created_at timestamptz not null default now(),
  unique (group_id, email)
);

create table if not exists subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  created_at timestamptz not null default now()
);

alter table groups enable row level security;
alter table applications enable row level security;
alter table subscribers enable row level security;

-- Hanya admin (user yang login) yang boleh akses tabel langsung.
create policy "admin all groups" on groups for all to authenticated using (true) with check (true);
create policy "admin all applications" on applications for all to authenticated using (true) with check (true);
create policy "admin all subscribers" on subscribers for all to authenticated using (true) with check (true);

-- Tampilan publik: TANPA join_link & data pendaftar.
create or replace view groups_public as
select g.id, g.code, g.book_title, g.book_author, g.category, g.description, g.schedule,
       g.cover_url, g.capacity,
       case when g.count_mode = 'manual' then g.manual_count
            else (select count(*) from applications a where a.group_id = g.id)::int end as members
from groups g
where g.is_active
order by g.code;

grant select on groups_public to anon, authenticated;

-- Contoh data awal (boleh dihapus/diedit dari halaman admin)
insert into groups (code, book_title, book_author, category, description, schedule, capacity, join_link) values
('A','Sapiens','Yuval Noah Harari','Non-fiction','What makes us human? Follow the big questions across the story of our species.','4 weeks · Starts 12 Jan',12,'https://chat.whatsapp.com/GANTI-LINK-A'),
('B','The Midnight Library','Matt Haig','Fiction','A story about choices, possibility, and the lives we imagine for ourselves.','5 weeks · Starts 19 Jan',12,'https://chat.whatsapp.com/GANTI-LINK-B'),
('C','Atomic Habits','James Clear','Personal growth','Explore the small systems that quietly shape our everyday lives.','4 weeks · Starts 26 Jan',12,'https://chat.whatsapp.com/GANTI-LINK-C'),
('D','Ways of Seeing','John Berger','Art & ideas','A short, sharp book about how we look at images, and what looking says about us.','3 weeks · Starts 2 Feb',12,'https://chat.whatsapp.com/GANTI-LINK-D')
on conflict (code) do nothing;
