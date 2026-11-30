-- =====================================================================
-- Aplikasi Keuangan Personal - Skema database (Supabase / PostgreSQL 15+)
-- Letakkan di: supabase/migrations/20261116000000_init.sql
-- Berisi: enum, tabel, indeks, trigger, RLS, view, dan fungsi RPC.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- 1. ENUM
-- ---------------------------------------------------------------------
create type public.account_type     as enum ('cash', 'ewallet', 'bank', 'other');
create type public.account_purpose  as enum ('general', 'emergency', 'savings', 'investment');
create type public.category_type    as enum ('income', 'expense');
create type public.transaction_type as enum ('income', 'expense', 'transfer');

-- ---------------------------------------------------------------------
-- 2. TABEL
-- ---------------------------------------------------------------------

-- 2.1 profiles: satu baris per pengguna (id = auth.users.id) + pengaturan target
create table public.profiles (
  id                        uuid primary key references auth.users (id) on delete cascade,
  full_name                 text,
  emergency_target_months   smallint not null default 6
                              check (emergency_target_months between 3 and 6),
  savings_target_multiplier smallint not null default 24
                              check (savings_target_multiplier > 0),
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);

-- 2.2 accounts: sumber dana (dompet, e-wallet, bank) yang bisa diedit
create table public.accounts (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  name            text not null check (char_length(name) between 1 and 60),
  type            public.account_type    not null default 'bank',
  purpose         public.account_purpose not null default 'general',
  opening_balance bigint  not null default 0 check (opening_balance >= 0),
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (user_id, name),
  unique (id, user_id)            -- target foreign key gabungan di transactions
);

-- 2.3 categories: kategori pengeluaran dan pemasukan
create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  type       public.category_type not null,
  name       text not null check (char_length(name) between 1 and 60),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, type, name),
  unique (id, user_id)
);

-- 2.4 transactions: pemasukan, pengeluaran, dan pindah dana dalam satu tabel
--   occurred_at = waktu transaksi (diisi pengguna, boleh diedit)
--   created_at  = waktu pencatatan (otomatis, tidak bisa diubah)
create table public.transactions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  type          public.transaction_type not null,
  amount        bigint not null check (amount > 0),      -- Rupiah utuh
  account_id    uuid not null,                           -- sumber dana (asal)
  to_account_id uuid,                                    -- tujuan, khusus transfer
  category_id   uuid,                                    -- null untuk transfer
  note          text check (note is null or char_length(note) <= 255),
  occurred_at   timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  -- foreign key gabungan: akun/kategori harus milik pengguna yang sama.
  -- Ditunda sampai akhir transaksi agar penghapusan pengguna (cascade) tidak
  -- terhalang urutan penghapusan tabel.
  foreign key (account_id,    user_id) references public.accounts   (id, user_id)
    on delete no action deferrable initially deferred,
  foreign key (to_account_id, user_id) references public.accounts   (id, user_id)
    on delete no action deferrable initially deferred,
  foreign key (category_id,   user_id) references public.categories (id, user_id)
    on delete no action deferrable initially deferred,

  constraint transactions_shape_chk check (
    (type = 'transfer'
       and to_account_id is not null
       and to_account_id <> account_id
       and category_id is null)
    or
    (type in ('income', 'expense')
       and to_account_id is null
       and category_id is not null)
  )
);

-- ---------------------------------------------------------------------
-- 3. INDEKS
-- ---------------------------------------------------------------------
create index transactions_user_occurred_idx
  on public.transactions (user_id, occurred_at desc);
create index transactions_user_type_occurred_idx
  on public.transactions (user_id, type, occurred_at desc);
create index transactions_account_idx
  on public.transactions (account_id);
create index transactions_to_account_idx
  on public.transactions (to_account_id) where to_account_id is not null;
create index transactions_category_idx
  on public.transactions (category_id) where category_id is not null;

-- ---------------------------------------------------------------------
-- 4. TRIGGER
-- ---------------------------------------------------------------------

-- 4.1 updated_at otomatis dan created_at tidak bisa diubah
create or replace function public.touch_row()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  new.created_at := old.created_at;
  return new;
end $$;

create trigger profiles_touch     before update on public.profiles     for each row execute function public.touch_row();
create trigger accounts_touch     before update on public.accounts     for each row execute function public.touch_row();
create trigger categories_touch   before update on public.categories   for each row execute function public.touch_row();
create trigger transactions_touch before update on public.transactions for each row execute function public.touch_row();

-- 4.2 jenis kategori harus sama dengan jenis transaksi
create or replace function public.check_transaction_category_type()
returns trigger language plpgsql as $$
declare
  v_cat_type public.category_type;
begin
  if new.category_id is not null then
    select type into v_cat_type from public.categories where id = new.category_id;
    if v_cat_type::text is distinct from new.type::text then
      raise exception 'Jenis kategori (%) tidak sesuai dengan jenis transaksi (%)',
        v_cat_type, new.type using errcode = '23514';
    end if;
  end if;
  return new;
end $$;

create trigger transactions_category_type_chk
  before insert or update of type, category_id on public.transactions
  for each row execute function public.check_transaction_category_type();

-- 4.3 pengguna baru: buat profil, kategori bawaan, dan sumber dana "Dompet"
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)));

  insert into public.categories (user_id, type, name, is_default)
  select new.id, c.type::public.category_type, c.name, true
  from (values
    ('expense', 'Kebutuhan Pribadi'),
    ('expense', 'Kesehatan'),
    ('expense', 'Makan'),
    ('expense', 'Minum'),
    ('expense', 'Transportasi'),
    ('expense', 'Tagihan dan Utilitas'),
    ('expense', 'Belanja'),
    ('expense', 'Hiburan'),
    ('expense', 'Pendidikan'),
    ('expense', 'Lainnya'),
    ('income',  'Gaji'),
    ('income',  'Penghasilan Tambahan'),
    ('income',  'Uang Bulanan'),
    ('income',  'Bonus'),
    ('income',  'Hadiah'),
    ('income',  'Lainnya')
  ) as c (type, name);

  insert into public.accounts (user_id, name, type)
  values (new.id, 'Dompet', 'cash');

  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.profiles     enable row level security;
alter table public.accounts     enable row level security;
alter table public.categories   enable row level security;
alter table public.transactions enable row level security;

-- profiles: baca dan ubah milik sendiri (dibuat oleh trigger, jadi tanpa policy insert)
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- accounts, categories, transactions: semua operasi hanya untuk baris milik sendiri
create policy accounts_own on public.accounts
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy categories_own on public.categories
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy transactions_own on public.transactions
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, update                 on public.profiles     to authenticated;
grant select, insert, update, delete on public.accounts     to authenticated;
grant select, insert, update, delete on public.categories   to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;

-- ---------------------------------------------------------------------
-- 6. VIEW (security_invoker: RLS pengguna tetap berlaku)
-- ---------------------------------------------------------------------

-- 6.1 saldo tiap sumber dana
--     saldo = saldo awal + pemasukan - pengeluaran - transfer keluar + transfer masuk
create or replace view public.v_account_balances
with (security_invoker = true) as
select
  a.id,
  a.user_id,
  a.name,
  a.type,
  a.purpose,
  a.opening_balance,
  a.is_active,
  (a.opening_balance + coalesce(m.delta, 0))::bigint as balance
from public.accounts a
left join lateral (
  select sum(case
           when t.type = 'income'   and t.account_id    = a.id then  t.amount
           when t.type = 'expense'  and t.account_id    = a.id then -t.amount
           when t.type = 'transfer' and t.account_id    = a.id then -t.amount
           when t.type = 'transfer' and t.to_account_id = a.id then  t.amount
           else 0
         end) as delta
  from public.transactions t
  where t.user_id = a.user_id
    and (t.account_id = a.id or t.to_account_id = a.id)
) m on true;

-- 6.2 daftar transaksi lengkap dengan nama akun dan kategori (untuk tabel dan ekspor)
create or replace view public.v_transactions
with (security_invoker = true) as
select
  t.id,
  t.user_id,
  t.type,
  t.amount,
  t.account_id,
  a.name  as account_name,
  t.to_account_id,
  ta.name as to_account_name,
  t.category_id,
  c.name  as category_name,
  t.note,
  t.occurred_at,
  t.created_at
from public.transactions t
join public.accounts a        on a.id  = t.account_id
left join public.accounts ta  on ta.id = t.to_account_id
left join public.categories c on c.id  = t.category_id;

grant select on public.v_account_balances to authenticated;
grant select on public.v_transactions     to authenticated;

-- ---------------------------------------------------------------------
-- 7. FUNGSI RPC (zona waktu bulan dan tanggal: Asia/Jakarta)
-- ---------------------------------------------------------------------

-- 7.1 angka untuk halaman Ringkasan
create or replace function public.fn_summary()
returns jsonb
language sql stable security invoker set search_path = public as $$
  with m as (
    select (date_trunc('month', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta') as start_ts
  )
  select jsonb_build_object(
    'total_balance',
      coalesce((select sum(balance) from v_account_balances), 0),
    'income_this_month',
      coalesce((select sum(t.amount) from transactions t, m
                where t.type = 'income' and t.occurred_at >= m.start_ts), 0),
    'expense_this_month',
      coalesce((select sum(t.amount) from transactions t, m
                where t.type = 'expense' and t.occurred_at >= m.start_ts), 0),
    'emergency_balance',
      coalesce((select sum(balance) from v_account_balances where purpose = 'emergency'), 0),
    'savings_balance',
      coalesce((select sum(balance) from v_account_balances where purpose = 'savings'), 0),
    'investment_balance',
      coalesce((select sum(balance) from v_account_balances where purpose = 'investment'), 0)
  );
$$;

-- 7.2 arus kas 12 bulan pada satu tahun (bulan kosong tetap muncul bernilai 0)
create or replace function public.fn_monthly_cashflow(p_year int)
returns table (month_start date, income bigint, expense bigint, net bigint)
language sql stable security invoker set search_path = public as $$
  select
    g.m::date as month_start,
    coalesce(sum(t.amount) filter (where t.type = 'income'),  0)::bigint as income,
    coalesce(sum(t.amount) filter (where t.type = 'expense'), 0)::bigint as expense,
    (coalesce(sum(t.amount) filter (where t.type = 'income'),  0)
   - coalesce(sum(t.amount) filter (where t.type = 'expense'), 0))::bigint as net
  from generate_series(make_date(p_year, 1, 1)::timestamp,
                       make_date(p_year, 12, 1)::timestamp,
                       interval '1 month') as g (m)
  left join transactions t
    on t.user_id = (select auth.uid())
   and t.type in ('income', 'expense')
   and (t.occurred_at at time zone 'Asia/Jakarta') >= g.m
   and (t.occurred_at at time zone 'Asia/Jakarta') <  g.m + interval '1 month'
  group by g.m
  order by g.m;
$$;

-- 7.3 distribusi pengeluaran per kategori pada rentang tanggal (inklusif)
create or replace function public.fn_expense_distribution(p_from date, p_to date)
returns table (category_id uuid, category_name text, total bigint, percentage numeric)
language sql stable security invoker set search_path = public as $$
  with s as (
    select c.id as category_id, c.name as category_name, sum(t.amount)::bigint as total
    from transactions t
    join categories c on c.id = t.category_id
    where t.user_id = (select auth.uid())
      and t.type = 'expense'
      and (t.occurred_at at time zone 'Asia/Jakarta')::date between p_from and p_to
    group by c.id, c.name
  )
  select s.category_id, s.category_name, s.total,
         round(s.total * 100.0 / sum(s.total) over (), 1) as percentage
  from s
  order by s.total desc;
$$;

-- 7.4 Financial Health Score
--   Tahap 1 dana darurat (50 poin)  : target = N x pemasukan bulanan (N = 3..6)
--   Tahap 2 tabungan     (30 poin)  : target = 24 x pemasukan bulanan, setelah tahap 1 terpenuhi
--   Tahap 3 investasi    (20 poin)  : terbuka bila tahap 1 terpenuhi dan saldo tabungan > 0
--   Pemasukan bulanan = rata-rata 3 bulan penuh terakhir; jika kosong, pemasukan bulan berjalan.
create or replace function public.fn_financial_health()
returns jsonb
language plpgsql stable security invoker set search_path = public as $$
declare
  v_uid           uuid      := (select auth.uid());
  v_cur           timestamp := date_trunc('month', now() at time zone 'Asia/Jakarta');
  v_months        smallint;
  v_mult          smallint;
  v_inc3          numeric;
  v_inc_cur       numeric;
  v_income        bigint;
  v_emerg         bigint;
  v_sav           bigint;
  v_inv           bigint;
  v_emerg_target  bigint;
  v_sav_target    bigint;
  v_emerg_ok      boolean;
  v_sav_ok        boolean;
  v_inv_unlocked  boolean;
  v_p1            numeric;
  v_p2            numeric;
  v_p3            numeric;
  v_score         int;
begin
  select emergency_target_months, savings_target_multiplier
    into v_months, v_mult
  from profiles where id = v_uid;

  v_months := coalesce(v_months, 6);
  v_mult   := coalesce(v_mult, 24);

  select
    coalesce(sum(amount) filter (
      where (occurred_at at time zone 'Asia/Jakarta') >= v_cur - interval '3 months'
        and (occurred_at at time zone 'Asia/Jakarta') <  v_cur), 0),
    coalesce(sum(amount) filter (
      where (occurred_at at time zone 'Asia/Jakarta') >= v_cur), 0)
    into v_inc3, v_inc_cur
  from transactions
  where user_id = v_uid and type = 'income';

  v_income := (case when v_inc3 > 0 then round(v_inc3 / 3) else v_inc_cur end)::bigint;

  select
    coalesce(sum(balance) filter (where purpose = 'emergency'),  0),
    coalesce(sum(balance) filter (where purpose = 'savings'),    0),
    coalesce(sum(balance) filter (where purpose = 'investment'), 0)
    into v_emerg, v_sav, v_inv
  from v_account_balances
  where user_id = v_uid;

  v_emerg_target := v_income * v_months;
  v_sav_target   := v_income * v_mult;
  v_emerg_ok     := v_emerg_target > 0 and v_emerg >= v_emerg_target;
  v_sav_ok       := v_emerg_ok and v_sav_target > 0 and v_sav >= v_sav_target;
  v_inv_unlocked := v_emerg_ok and v_sav > 0;

  v_p1 := case when v_emerg_target > 0
               then least(v_emerg::numeric / v_emerg_target, 1) * 50 else 0 end;
  v_p2 := case when v_emerg_ok and v_sav_target > 0
               then least(v_sav::numeric / v_sav_target, 1) * 30 else 0 end;
  v_p3 := case when v_inv_unlocked and v_inv > 0 then 20 else 0 end;

  v_score := round(v_p1 + v_p2 + v_p3)::int;

  return jsonb_build_object(
    'monthly_income', v_income,
    'score',          v_score,
    'level',          case when v_score >= 70 then 'Sehat'
                           when v_score >= 40 then 'Cukup Sehat'
                           else 'Perlu Perhatian' end,
    'emergency', jsonb_build_object(
      'balance',        v_emerg,
      'target',         v_emerg_target,
      'target_months',  v_months,
      'months_covered', case when v_income > 0 then round(v_emerg::numeric / v_income, 1) else 0 end,
      'fulfilled',      v_emerg_ok,
      'points',         round(v_p1)::int),
    'savings', jsonb_build_object(
      'balance',           v_sav,
      'target',            v_sav_target,
      'target_multiplier', v_mult,
      'unlocked',          v_emerg_ok,
      'fulfilled',         v_sav_ok,
      'points',            round(v_p2)::int),
    'investment', jsonb_build_object(
      'balance',  v_inv,
      'unlocked', v_inv_unlocked,
      'points',   round(v_p3)::int)
  );
end $$;

revoke execute on function public.fn_summary()                       from public, anon;
revoke execute on function public.fn_monthly_cashflow(int)           from public, anon;
revoke execute on function public.fn_expense_distribution(date, date) from public, anon;
revoke execute on function public.fn_financial_health()              from public, anon;

grant execute on function public.fn_summary()                       to authenticated;
grant execute on function public.fn_monthly_cashflow(int)           to authenticated;
grant execute on function public.fn_expense_distribution(date, date) to authenticated;
grant execute on function public.fn_financial_health()              to authenticated;
