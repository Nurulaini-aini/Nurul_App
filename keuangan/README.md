# Aplikasi Keuangan Personal (Next.js + Supabase)

Aplikasi web untuk mencatat pemasukan dan pengeluaran pribadi dalam Rupiah, dengan ringkasan
saldo, grafik arus kas, dan skor kesehatan keuangan (dana darurat → tabungan → investasi).

Sesuai PRD: Next.js 15 (App Router, TypeScript) · Tailwind CSS · React Hook Form + Zod ·
Supabase Auth/Postgres dengan RLS · Recharts · date-fns-tz (WIB) · jsPDF & CSV (BOM UTF-8).

## Fitur

| Menu | Isi |
| --- | --- |
| `/login`, `/register` | Autentikasi email + password (sesi lewat cookie, proteksi middleware) |
| `/ringkasan` | 6 kartu angka + 10 pengeluaran & 10 pemasukan terakhir + pintasan tambah |
| `/transaksi/pengeluaran` | Daftar, filter, tambah, edit, hapus, ekspor CSV/PDF, paginasi 20 baris |
| `/transaksi/pemasukan` | Sama seperti pengeluaran (arah saldo menambah) |
| `/transaksi/pindah-dana` | Transfer antar sumber dana (bukan pemasukan/pengeluaran) |
| `/analisis` | Skor kesehatan keuangan, bar chart arus kas 12 bulan, pie chart distribusi |
| `/pengaturan/sumber-dana` | Kelola dompet/e-wallet/bank + tujuan (darurat, tabungan, investasi) |
| `/pengaturan/kategori` | Kelola kategori pengeluaran & pemasukan |
| `/pengaturan/target` | Target dana darurat 3–6× dan pengali tabungan |

Format uang `Rp.9.000.000` (bigint), tanggal `dd-MM-yyyy HH:mm` zona WIB, dua waktu per
transaksi: `occurred_at` (bisa diedit) dan `created_at` (otomatis, terkunci).

## Menjalankan

### 1. Siapkan Supabase (sesuai PRD §9.4)

**Opsi A — Supabase Cloud (disarankan):**

1. Buat project baru di [supabase.com](https://supabase.com).
2. Buka **SQL Editor**, jalankan seluruh isi `supabase/migrations/20261116000000_init.sql`.
3. (Opsional, data demo) Jalankan `supabase/seed.sql` — membuat akun
   `demo@keuangan.test` / `Demo12345!` dengan 7 sumber dana dan ±1.035 transaksi 12 bulan.
4. Di **Project Settings → API**, salin *Project URL* dan *anon public key*.

**Opsi B — Supabase lokal (butuh Docker):**

```bash
supabase init            # folder supabase/ sudah berisi migrasi & seed
supabase start
supabase db reset        # menjalankan migrasi + seed
```

### 2. Konfigurasi environment

```bash
cp .env.local.example .env.local
```

Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` dari langkah sebelumnya.

### 3. Jalankan aplikasi

```bash
npm install
npm run dev
```

Buka <http://localhost:3000>, masuk dengan akun demo atau daftar akun baru.

> **Catatan produksi:** jangan jalankan `seed.sql`, ganti akun demo, dan aktifkan backup di
> project Supabase. Kunci `service_role` tidak pernah dipakai di kode aplikasi — seluruh
> akses data dijaga RLS (`user_id = auth.uid()`).

## Struktur

```text
src/
  app/
    (auth)/login, register      # halaman publik
    (app)/                      # terproteksi: ringkasan, transaksi, analisis, pengaturan
    actions/                    # Server Actions (auth, transaksi, akun, kategori, target)
    api/export/{csv,pdf}/route  # ekspor di server mengikuti filter aktif
  components/                   # ui/ (gaya shadcn), forms/, charts/, transactions/, settings/
  lib/
    supabase/{client,server,middleware}.ts
    format.ts                   # formatRupiah, parseRupiah, formatDateTime (WIB)
    schemas.ts                  # skema validasi Zod
    queries.ts                  # akses data: view, RPC fn_summary, fn_financial_health, dll.
    filters.ts                  # filter URL: tanggal, kategori, sumber dana, pintasan
  middleware.ts                 # segarkan sesi + alihkan ke /login
supabase/
  migrations/20261116000000_init.sql   # isi schema.sql (enum, tabel, RLS, view, RPC)
  seed.sql                              # data demo (aman dijalankan ulang)
```

## Perhitungan penting

- **Skor kesehatan (0–100):** tahap 1 dana darurat 50 poin → tahap 2 tabungan 30 poin
  (terbuka bila dana darurat ≥ target) → tahap 3 investasi 20 poin (terbuka bila tabungan > 0).
  Pemasukan bulanan = rata-rata 3 bulan penuh terakhir. Semua dihitung di fungsi SQL
  `fn_financial_health()`.
- **Saldo sumber dana:** `v_account_balances` = saldo awal + pemasukan − pengeluaran ± pindah dana.
- **Filter tersimpan di query string** (`?from=&to=&cat=&acct=&page=`) sehingga bisa di-bookmark;
  ekspor CSV/PDF memakai filter yang sama (batas 5.000 baris per ekspor).
- **Zona waktu:** tampilan WIB (Asia/Jakarta), penyimpanan UTC.

## Uji penerimaan singkat

1. Buka halaman apa pun tanpa login → dialihkan ke `/login`.
2. Ketik `9000000` di kolom nominal → tampil `9.000.000`, tersimpan 9000000, ditampilkan `Rp.9.000.000`.
3. Dengan seed demo: Analisis menampilkan skor ±41 "Cukup Sehat", tahap tabungan terkunci.
4. Bar chart menampilkan 12 bulan (0 untuk bulan kosong); pie chart 100% + kategori terbesar.
5. Ekspor CSV terbuka benar di Excel; PDF memuat total pemasukan, pengeluaran, dan selisih.
