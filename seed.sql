-- =====================================================================
-- Seed data demo - Aplikasi Keuangan Personal
-- Letakkan di: supabase/seed.sql  (dijalankan oleh `supabase db reset`)
--
-- Akun demo : demo@keuangan.test
-- Password  : Demo12345!
--
-- Isi: 1 pengguna, 7 sumber dana, transaksi 12 bulan terakhir relatif
-- terhadap tanggal hari ini (transaksi di masa depan otomatis dibuang).
-- Aman dijalankan ulang: transaksi demo dihapus lalu dibuat lagi.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Pengguna demo (trigger handle_new_user membuat profil, kategori
--    bawaan, dan sumber dana "Dompet" secara otomatis)
-- ---------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  '11111111-1111-1111-1111-111111111111',
  'authenticated', 'authenticated',
  'demo@keuangan.test',
  crypt('Demo12345!', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Demo Pengguna"}',
  now(), now(),
  '', '', '', ''
)
on conflict (id) do nothing;

insert into auth.identities (
  id, user_id, provider_id, provider, identity_data,
  last_sign_in_at, created_at, updated_at
) values (
  gen_random_uuid(),
  '11111111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  'email',
  jsonb_build_object(
    'sub',   '11111111-1111-1111-1111-111111111111',
    'email', 'demo@keuangan.test',
    'email_verified', true
  ),
  now(), now(), now()
)
on conflict do nothing;

-- ---------------------------------------------------------------------
-- 2. Sumber dana
-- ---------------------------------------------------------------------
update public.accounts
   set opening_balance = 500000
 where user_id = '11111111-1111-1111-1111-111111111111' and name = 'Dompet';

insert into public.accounts (user_id, name, type, purpose, opening_balance) values
  ('11111111-1111-1111-1111-111111111111', 'GoPay',                    'ewallet', 'general',      200000),
  ('11111111-1111-1111-1111-111111111111', 'DANA',                     'ewallet', 'general',      100000),
  ('11111111-1111-1111-1111-111111111111', 'BCA',                      'bank',    'general',     5000000),
  ('11111111-1111-1111-1111-111111111111', 'Bank Jago - Dana Darurat', 'bank',    'emergency',  25000000),
  ('11111111-1111-1111-1111-111111111111', 'Bank Jago - Tabungan',     'bank',    'savings',    10000000),
  ('11111111-1111-1111-1111-111111111111', 'Reksa Dana (Bibit)',       'other',   'investment',  3000000)
on conflict (user_id, name) do nothing;

-- ---------------------------------------------------------------------
-- 3. Fungsi bantu sementara (hanya hidup selama sesi seed)
-- ---------------------------------------------------------------------
create function pg_temp.aid(p_user uuid, p_name text) returns uuid
language sql as $$
  select id from public.accounts where user_id = p_user and name = p_name
$$;

create function pg_temp.cid(p_user uuid, p_type text, p_name text) returns uuid
language sql as $$
  select id from public.categories
  where user_id = p_user and type::text = p_type and name = p_name
$$;

-- angka pseudo-acak yang deterministik: 0 .. p_mod-1
create function pg_temp.h(p_seed text, p_mod int) returns int
language sql as $$
  select (abs(hashtext(p_seed)::bigint) % p_mod)::int
$$;

-- ---------------------------------------------------------------------
-- 4. Transaksi 12 bulan terakhir
-- ---------------------------------------------------------------------
do $$
declare
  v_user   constant uuid := '11111111-1111-1111-1111-111111111111';
  v_tz     constant text := 'Asia/Jakarta';

  v_dompet   uuid := pg_temp.aid(v_user, 'Dompet');
  v_gopay    uuid := pg_temp.aid(v_user, 'GoPay');
  v_dana     uuid := pg_temp.aid(v_user, 'DANA');
  v_bca      uuid := pg_temp.aid(v_user, 'BCA');
  v_darurat  uuid := pg_temp.aid(v_user, 'Bank Jago - Dana Darurat');
  v_tabungan uuid := pg_temp.aid(v_user, 'Bank Jago - Tabungan');
  v_invest   uuid := pg_temp.aid(v_user, 'Reksa Dana (Bibit)');

  v_first date := (date_trunc('month', now() at time zone 'Asia/Jakarta') - interval '11 months')::date;
  v_m     date;
  v_days  int;
  v_d     int;
  v_day   date;
begin
  delete from public.transactions where user_id = v_user;

  for v_m in
    select g::date
    from generate_series(v_first::timestamp, (v_first + interval '11 months')::timestamp, interval '1 month') g
  loop
    v_days := extract(day from (v_m + interval '1 month' - interval '1 day'))::int;

    -- Pemasukan tetap
    insert into public.transactions (user_id, type, amount, account_id, category_id, note, occurred_at) values
      (v_user, 'income', 8000000, v_bca, pg_temp.cid(v_user, 'income', 'Gaji'),
        'Gaji bulanan', (v_m + 24 + time '09:15') at time zone v_tz),
      (v_user, 'income', 1000000, v_bca, pg_temp.cid(v_user, 'income', 'Uang Bulanan'),
        'Uang bulanan dari orang tua', (v_m + 0 + time '08:00') at time zone v_tz);

    -- Pemasukan tambahan setiap 3 bulan
    if extract(month from v_m)::int % 3 = 0 then
      insert into public.transactions (user_id, type, amount, account_id, category_id, note, occurred_at)
      values (v_user, 'income', 1500000, v_bca, pg_temp.cid(v_user, 'income', 'Penghasilan Tambahan'),
        'Proyek freelance', (v_m + 11 + time '14:00') at time zone v_tz);
    end if;

    -- Pindah dana: tarik tunai, top up e-wallet, dan menabung
    insert into public.transactions (user_id, type, amount, account_id, to_account_id, note, occurred_at) values
      (v_user, 'transfer', 1500000, v_bca, v_dompet,    'Tarik tunai ATM',        (v_m + 0  + time '07:00') at time zone v_tz),
      (v_user, 'transfer', 1500000, v_bca, v_gopay,     'Top up GoPay',           (v_m + 1  + time '08:30') at time zone v_tz),
      (v_user, 'transfer',  500000, v_bca, v_dana,      'Top up DANA',            (v_m + 1  + time '08:35') at time zone v_tz),
      (v_user, 'transfer', 2000000, v_bca, v_darurat,   'Setor dana darurat',     (v_m + 25 + time '10:00') at time zone v_tz),
      (v_user, 'transfer', 1500000, v_bca, v_tabungan,  'Setor tabungan',         (v_m + 25 + time '10:05') at time zone v_tz),
      (v_user, 'transfer',  500000, v_bca, v_invest,    'Beli reksa dana',        (v_m + 26 + time '10:00') at time zone v_tz);

    -- Pengeluaran bulanan tetap
    insert into public.transactions (user_id, type, amount, account_id, category_id, note, occurred_at) values
      (v_user, 'expense', 450000, v_bca, pg_temp.cid(v_user, 'expense', 'Tagihan dan Utilitas'),
        'Listrik', (v_m + 2 + time '19:00') at time zone v_tz),
      (v_user, 'expense', 350000, v_bca, pg_temp.cid(v_user, 'expense', 'Tagihan dan Utilitas'),
        'Internet rumah', (v_m + 6 + time '19:10') at time zone v_tz),
      (v_user, 'expense', 250000 + pg_temp.h(v_m::text || 'kp', 8) * 50000, v_bca,
        pg_temp.cid(v_user, 'expense', 'Kebutuhan Pribadi'),
        'Perlengkapan mandi dan kebutuhan pribadi', (v_m + 4 + time '16:00') at time zone v_tz),
      (v_user, 'expense', 100000 + pg_temp.h(v_m::text || 'hb', 5) * 50000, v_dana,
        pg_temp.cid(v_user, 'expense', 'Hiburan'),
        'Nonton dan jalan-jalan', (v_m + 19 + time '18:30') at time zone v_tz);

    -- Kesehatan: dua bulan sekali
    if extract(month from v_m)::int % 2 = 0 then
      insert into public.transactions (user_id, type, amount, account_id, category_id, note, occurred_at)
      values (v_user, 'expense', 150000 + pg_temp.h(v_m::text || 'ks', 6) * 50000, v_dompet,
        pg_temp.cid(v_user, 'expense', 'Kesehatan'),
        'Periksa dokter dan obat', (v_m + 11 + time '10:30') at time zone v_tz);
    end if;

    -- Pengeluaran harian
    for v_d in 1 .. v_days loop
      v_day := v_m + (v_d - 1);

      -- makan siang (tunai)
      insert into public.transactions (user_id, type, amount, account_id, category_id, note, occurred_at)
      values (v_user, 'expense', 20000 + pg_temp.h(v_day::text || 'l', 6) * 5000, v_dompet,
        pg_temp.cid(v_user, 'expense', 'Makan'),
        (array['Makan siang warteg', 'Makan siang nasi padang', 'Makan siang ayam geprek', 'Makan siang soto'])
          [1 + pg_temp.h(v_day::text || 'ln', 4)],
        (v_day + time '12:30') at time zone v_tz);

      -- makan malam (GoPay), hari genap
      if v_d % 2 = 0 then
        insert into public.transactions (user_id, type, amount, account_id, category_id, note, occurred_at)
        values (v_user, 'expense', 25000 + pg_temp.h(v_day::text || 'd', 8) * 5000, v_gopay,
          pg_temp.cid(v_user, 'expense', 'Makan'),
          'Makan malam pesan antar', (v_day + time '19:30') at time zone v_tz);
      end if;

      -- kopi (DANA), setiap 3 hari
      if v_d % 3 = 0 then
        insert into public.transactions (user_id, type, amount, account_id, category_id, note, occurred_at)
        values (v_user, 'expense', 18000 + pg_temp.h(v_day::text || 'k', 5) * 3000, v_dana,
          pg_temp.cid(v_user, 'expense', 'Minum'),
          'Kopi', (v_day + time '15:30') at time zone v_tz);
      end if;

      -- transportasi (GoPay), hari kerja
      if extract(isodow from v_day) < 6 then
        insert into public.transactions (user_id, type, amount, account_id, category_id, note, occurred_at)
        values (v_user, 'expense', 15000 + pg_temp.h(v_day::text || 't', 5) * 5000, v_gopay,
          pg_temp.cid(v_user, 'expense', 'Transportasi'),
          (array['Ojek online', 'Commuter line', 'Transportasi pulang kerja'])
            [1 + pg_temp.h(v_day::text || 'tn', 3)],
          (v_day + time '07:45') at time zone v_tz);
      end if;
    end loop;
  end loop;

  -- buang transaksi yang waktunya belum terjadi
  delete from public.transactions where user_id = v_user and occurred_at > now();
end $$;
