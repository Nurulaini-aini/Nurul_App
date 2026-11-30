# PRD & Rancangan Database – Aplikasi Keuangan Personal

Nov 16, 2026 · @NURUL AINI

## 1. Ringkasan produk

Aplikasi web untuk mencatat pemasukan dan pengeluaran pribadi dalam Rupiah, dengan ringkasan saldo, grafik arus kas, dan skor kesehatan keuangan yang menilai dana darurat, tabungan, lalu investasi secara berurutan.

**Tujuan**

- Mencatat satu transaksi dalam kurang dari 30 detik: tanggal, jam, sumber dana, kategori, dan catatan.
- Menunjukkan pengeluaran terbesar (pie chart) dan arus kas tiap bulan selama satu tahun (bar chart).
- Memberi arah yang jelas: dana darurat dulu, lalu tabungan, baru investasi.

**Pengguna:** individu dengan akun sendiri. Data tiap pengguna terisolasi lewat Row Level Security (RLS) Supabase.

**Dalam lingkup (MVP):** login dan registrasi, pencatatan pengeluaran dan pemasukan, kelola sumber dana dan kategori, pindah dana antar sumber, ringkasan, analisis dan grafik, filter, ekspor CSV/PDF, seed data demo.

**Di luar lingkup:** anggaran per kategori, transaksi berulang otomatis, multi-mata uang, impor mutasi bank, aplikasi mobile native, akun bersama keluarga.

### Keputusan dan asumsi

Beberapa hal di permintaan perlu ditafsirkan. Ini yang saya pakai; semuanya mudah diubah.

| Hal | Keputusan | Catatan |
| --- | --- | --- |
| Basis dana darurat | 3–6 × pemasukan bulanan, sesuai permintaan Anda. Default target 6×, bisa diubah 3–6× di pengaturan. | Praktik umum memakai pengeluaran bulanan; opsi basis ini masuk roadmap. |
| Pemasukan bulanan | Rata-rata 3 bulan penuh terakhir. Jika belum ada datanya, pakai bulan berjalan. | Meredam bulan dengan bonus atau pemasukan kosong. |
| Saldo dana darurat, tabungan, investasi | Jumlah saldo sumber dana yang diberi tujuan (purpose) tersebut. Uang dipindah lewat fitur Pindah Dana. | Menambah fitur transfer antar sumber, yang tidak Anda sebut tetapi dibutuhkan. |
| Format uang | `Rp.9.000.000`, bilangan bulat tanpa desimal, disimpan sebagai bigint. | Titik pemisah ribuan otomatis saat mengetik. |
| Format tanggal | `dd-MM-yyyy HH:mm` zona WIB (Asia/Jakarta). | Anda menulis "dd-mm-yyy"; saya anggap dd-MM-yyyy. |
| Waktu pencatatan | Dua kolom: `occurred_at` (waktu transaksi, bisa diedit) dan `created_at` (waktu pencatatan, otomatis). | Memenuhi syarat menyimpan datetime pencatatan. |
| Investasi | Terbuka bila dana darurat terpenuhi dan saldo tabungan lebih dari 0. | Sesuai urutan yang Anda minta. |
| "10 transaksi" di ringkasan | Dua daftar: 10 pengeluaran terakhir dan 10 pemasukan terakhir. | Bisa diganti satu daftar gabungan. |

## 2. Tech stack dan arsitektur

Next.js (App Router) menangani tampilan dan Server Actions; Supabase menyediakan Auth, Postgres, dan RLS. Perhitungan berat (saldo, skor, agregat grafik) dijalankan di database lewat view dan fungsi SQL, bukan di browser.

| Lapisan | Pilihan | Fungsi |
| --- | --- | --- |
| Framework | Next.js 15 (App Router, TypeScript) | Routing, Server Components, Server Actions |
| UI | Tailwind CSS + shadcn/ui | Form, tabel, dialog, sidebar |
| Form dan validasi | React Hook Form + Zod | Validasi nominal, tanggal, kategori |
| Auth | Supabase Auth (email + password) + `@supabase/ssr` | Login, sesi lewat cookie, proteksi route di middleware |
| Database | Supabase Postgres | Tabel, view, fungsi RPC, RLS |
| Grafik | Recharts | Bar chart arus kas, pie chart distribusi |
| Tanggal | date-fns + date-fns-tz | Format `dd-MM-yyyy HH:mm`, zona WIB |
| Ekspor | jsPDF + jspdf-autotable; CSV dibuat manual (dengan BOM UTF-8) | Unduh laporan |
| Deploy | Vercel + project Supabase | Hosting |

**Alur data:** browser → Server Component / Server Action → Supabase client (membawa sesi pengguna) → Postgres. RLS memastikan setiap query hanya melihat baris milik `auth.uid()`; kunci `service_role` tidak pernah dipakai di aplikasi.

## 3. Kebutuhan fungsional: login dan transaksi

### 3.1 Autentikasi

1. Halaman `/login` (email + password) adalah pintu masuk; semua halaman lain mengalihkan ke sini bila belum login.
2. Halaman `/register` membuat akun; trigger database otomatis membuat profil, kategori bawaan, dan satu sumber dana "Dompet".
3. Tombol Keluar mengakhiri sesi. Pesan galat login ditampilkan dalam bahasa Indonesia.
4. Sesi disimpan lewat cookie oleh `@supabase/ssr`; middleware menyegarkan token di setiap request.

### 3.2 Menu Transaksi → Pengeluaran

| Field | Tipe | Wajib | Aturan |
| --- | --- | --- | --- |
| Nominal | Rupiah (bigint) | Ya | Lebih dari 0; titik pemisah ribuan otomatis, mis. `Rp.9.000.000` |
| Sumber dana | Pilihan dari tabel sumber dana | Ya | Dompet, e-wallet, atau bank milik pengguna; bisa diubah saat edit |
| Tanggal dan jam | Date-time picker | Ya | Format `dd-MM-yyyy HH:mm`, default saat ini (WIB) |
| Kategori | Pilihan | Ya | Kebutuhan Pribadi, Kesehatan, Makan, Minum, Transportasi, dan lainnya (bisa ditambah) |
| Catatan | Teks | Tidak | Maksimal 255 karakter |

Daftar pengeluaran menampilkan tanggal, kategori, sumber dana, catatan, dan nominal, dengan aksi edit dan hapus (konfirmasi sebelum hapus). Waktu pencatatan (`created_at`) tersimpan otomatis dan tidak bisa diedit.

### 3.3 Menu Transaksi → Pemasukan

Sama dengan pengeluaran, kecuali kategori dan arah saldo (menambah saldo sumber dana).

| Field | Tipe | Wajib | Aturan |
| --- | --- | --- | --- |
| Nominal | Rupiah | Ya | Lebih dari 0, format `Rp.` dengan titik |
| Masuk ke | Sumber dana | Ya | Dompet, e-wallet, atau bank |
| Tanggal dan jam | Date-time picker | Ya | `dd-MM-yyyy HH:mm` |
| Kategori | Pilihan | Ya | Gaji, Penghasilan Tambahan, Uang Bulanan, dan lainnya |
| Catatan | Teks | Tidak | Maksimal 255 karakter |

### 3.4 Sumber dana (bisa diedit)

- Tipe: Dompet (cash), E-wallet, Bank, Lainnya.
- Atribut: nama, tipe, saldo awal, **tujuan** (umum, dana darurat, tabungan, investasi), aktif/nonaktif.
- Saldo = saldo awal + pemasukan − pengeluaran ± pindah dana, dihitung oleh view `v_account_balances`.
- Sumber dana yang sudah punya transaksi tidak dihapus, hanya dinonaktifkan.

### 3.5 Pindah dana

Memindahkan uang antar sumber dana (mis. dari bank ke rekening dana darurat). Tidak dihitung sebagai pemasukan atau pengeluaran, sehingga grafik arus kas tetap bersih.

### 3.6 Kategori

| Jenis | Kategori bawaan |
| --- | --- |
| Pengeluaran | Kebutuhan Pribadi, Kesehatan, Makan, Minum, Transportasi, Tagihan dan Utilitas, Belanja, Hiburan, Pendidikan, Lainnya |
| Pemasukan | Gaji, Penghasilan Tambahan, Uang Bulanan, Bonus, Hadiah, Lainnya |

Pengguna dapat menambah, mengganti nama, dan menghapus kategori (kategori yang masih dipakai transaksi tidak bisa dihapus).

## 4. Menu Ringkasan

Halaman `/ringkasan` adalah halaman utama setelah login: enam kartu angka di atas, dua daftar transaksi di bawah.

| Widget | Isi | Sumber data |
| --- | --- | --- |
| Total saldo | Jumlah saldo semua sumber dana (termasuk yang nonaktif) | `fn_summary()` → `total_balance` |
| Pemasukan bulan ini | Total pemasukan sejak tanggal 1 bulan berjalan (WIB) | `fn_summary()` → `income_this_month` |
| Pengeluaran bulan ini | Total pengeluaran bulan berjalan | `fn_summary()` → `expense_this_month` |
| Dana darurat | Saldo sumber dana bertujuan "dana darurat", plus progres terhadap target | `fn_summary()` → `emergency_balance` |
| Dana tabungan | Saldo sumber dana bertujuan "tabungan", plus progres terhadap target | `fn_summary()` → `savings_balance` |
| 10 pengeluaran terakhir | Tanggal, kategori, sumber, nominal | `transactions` (type = expense), urut `occurred_at` turun |
| 10 pemasukan terakhir | Tanggal, kategori, sumber, nominal | `transactions` (type = income), urut `occurred_at` turun |

Semua nominal memakai format `Rp.9.000.000`. Tombol "Tambah pengeluaran" dan "Tambah pemasukan" tersedia di halaman ini sebagai pintasan.

## 5. Analisis dan grafik

Halaman `/analisis` berisi skor kesehatan keuangan di atas, lalu dua grafik. Semua angka dihitung di database lewat fungsi `fn_financial_health()`, `fn_monthly_cashflow()`, dan `fn_expense_distribution()`.

### 5.1 Financial Health Score

Skor 0–100 dari tiga tahap berurutan. Tahap berikutnya baru dihitung setelah tahap sebelumnya terpenuhi.

| Tahap | Target | Terbuka bila | Poin maksimal |
| --- | --- | --- | --- |
| 1. Dana darurat | N × pemasukan bulanan (N = 3–6, default 6) | Selalu | 50 |
| 2. Tabungan | 24 × pemasukan bulanan | Dana darurat ≥ target | 30 |
| 3. Investasi | Saldo investasi lebih dari 0 | Dana darurat terpenuhi dan saldo tabungan lebih dari 0 | 20 |

**Rumus**

- Pemasukan bulanan = rata-rata pemasukan 3 bulan penuh terakhir (jika kosong, pemasukan bulan berjalan).
- Poin tahap 1 = min(saldo dana darurat / target, 1) × 50.
- Poin tahap 2 = min(saldo tabungan / target tabungan, 1) × 30, hanya jika tahap 1 terpenuhi.
- Poin tahap 3 = 20 jika tahap 3 terbuka dan saldo investasi lebih dari 0.

**Tingkat:** 0–39 Perlu perhatian, 40–69 Cukup sehat, 70–100 Sehat.

Tiap tahap ditampilkan sebagai kartu dengan progress bar, saldo saat ini, target dalam Rupiah, jumlah bulan pemasukan yang sudah tercakup (mis. "4,2× dari 6×"), dan satu kalimat saran. Tahap yang masih terkunci ditampilkan abu-abu dengan syarat pembukanya. Bobot poin 50/30/20 adalah asumsi saya dan disimpan sebagai konstanta di fungsi SQL.

### 5.2 Bar chart arus kas satu tahun

- Sumbu X: Januari sampai Desember tahun terpilih (pemilih tahun, default tahun berjalan).
- Dua batang per bulan: pemasukan dan pengeluaran. Bulan tanpa transaksi tetap tampil dengan nilai 0.
- Tooltip menampilkan nominal `Rp.` dan selisih bersih bulan itu.
- Pindah dana tidak masuk grafik ini.

### 5.3 Pie chart distribusi pengeluaran

- Irisan per kategori pengeluaran, urut dari terbesar, dengan persentase dan nominal.
- Periode default bulan ini; bisa diganti ke bulan lain, tahun, atau rentang tanggal.
- Di bawah grafik muncul kalimat "Pengeluaran terbesar: *kategori* (xx%)" agar jawabannya langsung terbaca.

Kalimat Anda tentang menu tambahan di bagian analisis terpotong ("ada juga menu…"). Beri tahu saya menu apa yang dimaksud dan akan saya tambahkan.

## 6. Filter dan ekspor

Filter tersedia di halaman Pengeluaran, Pemasukan, dan Analisis; ekspor mengikuti filter yang sedang aktif.

| Filter | Perilaku |
| --- | --- |
| Tanggal | Rentang dari–sampai (`dd-MM-yyyy`), plus pintasan: hari ini, 7 hari, bulan ini, bulan lalu, tahun ini |
| Kategori | Pilih satu atau beberapa kategori |
| Sumber dana | Pilih satu atau beberapa sumber dana |

Filter disimpan di query string URL (mis. `?from=2026-11-01&to=2026-11-30&cat=...`) sehingga bisa di-bookmark dan tetap ada saat halaman dimuat ulang.

**Ekspor**

- **CSV:** kolom Tanggal, Jam, Jenis, Kategori, Sumber Dana, Catatan, Nominal, Waktu Dicatat. Nominal ditulis angka murni agar bisa dihitung di Excel; encoding UTF-8 dengan BOM.
- **PDF:** judul laporan, periode dan filter yang dipakai, tabel transaksi, serta total pemasukan, total pengeluaran, dan selisih. Nominal berformat `Rp.9.000.000`.
- Ekspor dibuat dari data yang sudah difilter di server (batas 5.000 baris per ekspor di MVP).

## 7. Aturan format Rupiah dan tanggal

Satu helper dipakai di seluruh aplikasi (tabel, kartu, grafik, CSV, PDF) supaya format tidak berbeda antar halaman.

| Data | Tampilan | Penyimpanan |
| --- | --- | --- |
| Uang | `Rp.9.000.000` (titik tiap tiga digit, tanpa desimal) | `bigint` Rupiah utuh |
| Input uang | Titik muncul otomatis saat mengetik | Dikirim sebagai angka tanpa titik |
| Tanggal | `dd-MM-yyyy` | `timestamptz` (UTC) |
| Tanggal dan jam | `dd-MM-yyyy HH:mm` (WIB) | `occurred_at` dan `created_at` |

```ts
// lib/format.ts
export const formatRupiah = (n: number) =>
  `${n < 0 ? '-' : ''}Rp.${Math.abs(n).toLocaleString('id-ID')}`;

export const parseRupiah = (s: string) => Number(s.replace(/\D/g, '') || 0);

import { formatInTimeZone } from 'date-fns-tz';
export const formatDateTime = (d: string | Date) =>
  formatInTimeZone(d, 'Asia/Jakarta', 'dd-MM-yyyy HH:mm');
```

Dua waktu disimpan untuk setiap transaksi: `occurred_at` adalah kapan uang bergerak (diisi pengguna, boleh mencatat belakangan), `created_at` adalah kapan sistem mencatatnya (otomatis, tidak bisa diubah).

## 8. Rancangan database

Empat tabel, dua view, dan empat fungsi RPC di Supabase Postgres. Skema lengkap ada di file `schema.sql` (letakkan di `supabase/migrations/`) dan sudah diuji di PostgreSQL 16: constraint, trigger, RLS, dan cascade berjalan sesuai rancangan.

**Relasi:** `auth.users` 1—1 `profiles`; `profiles` 1—N `accounts`, `categories`, `transactions`; `accounts` 1—N `transactions` (sebagai asal, dan sebagai tujuan untuk transfer); `categories` 1—N `transactions`.

### 8.1 Tabel

**profiles** – satu baris per pengguna, berisi pengaturan target.

| Kolom | Tipe | Aturan |
| --- | --- | --- |
| `id` | uuid, PK | FK ke `auth.users.id`, hapus bersama pengguna |
| `full_name` | text |  |
| `emergency_target_months` | smallint | Default 6, wajib 3–6 |
| `savings_target_multiplier` | smallint | Default 24, lebih dari 0 |
| `created_at`, `updated_at` | timestamptz | Otomatis |

**accounts** – sumber dana.

| Kolom | Tipe | Aturan |
| --- | --- | --- |
| `id` | uuid, PK |  |
| `user_id` | uuid | FK `profiles.id` |
| `name` | text | 1–60 karakter, unik per pengguna |
| `type` | enum `account_type` | `cash`, `ewallet`, `bank`, `other` |
| `purpose` | enum `account_purpose` | `general`, `emergency`, `savings`, `investment` |
| `opening_balance` | bigint | Tidak negatif, default 0 |
| `is_active` | boolean | Default true; sumber dana bertransaksi dinonaktifkan, bukan dihapus |

**categories** – kategori per pengguna.

| Kolom | Tipe | Aturan |
| --- | --- | --- |
| `id` | uuid, PK |  |
| `user_id` | uuid | FK `profiles.id` |
| `type` | enum `category_type` | `income` atau `expense` |
| `name` | text | Unik per pengguna dan jenis |
| `is_default` | boolean | Kategori bawaan dari trigger |

**transactions** – pemasukan, pengeluaran, dan pindah dana dalam satu tabel.

| Kolom | Tipe | Aturan |
| --- | --- | --- |
| `id` | uuid, PK |  |
| `user_id` | uuid | FK `profiles.id` |
| `type` | enum `transaction_type` | `income`, `expense`, `transfer` |
| `amount` | bigint | Lebih dari 0, Rupiah utuh |
| `account_id` | uuid | Sumber dana asal (wajib) |
| `to_account_id` | uuid | Tujuan, hanya untuk transfer |
| `category_id` | uuid | Wajib untuk income/expense, kosong untuk transfer |
| `note` | text | Maksimal 255 karakter |
| `occurred_at` | timestamptz | Waktu transaksi, default sekarang, boleh diedit |
| `created_at` | timestamptz | Waktu pencatatan, otomatis, tidak bisa diubah |
| `updated_at` | timestamptz | Otomatis saat diedit |

### 8.2 Pengaman data di level database

- **Foreign key gabungan** `(account_id, user_id)`, `(to_account_id, user_id)`, dan `(category_id, user_id)` memastikan akun dan kategori selalu milik pengguna yang sama dengan transaksinya.
- **Check `transactions_shape_chk`:** transfer wajib punya tujuan berbeda dari asal dan tanpa kategori; income/expense wajib punya kategori dan tanpa tujuan.
- **Trigger** menolak kategori yang jenisnya tidak sama dengan jenis transaksi, mengisi `updated_at`, dan mengunci `created_at`.
- **Akun atau kategori yang sudah dipakai transaksi tidak bisa dihapus** (galat FK, ditangkap aplikasi menjadi pesan ramah).
- **Trigger `handle_new_user`** membuat profil, 16 kategori bawaan, dan sumber dana "Dompet" saat pengguna mendaftar.

### 8.3 Row Level Security

RLS aktif di keempat tabel. Policy untuk peran `authenticated` hanya mengizinkan baris dengan `user_id = auth.uid()` (di `profiles`: `id = auth.uid()`). View memakai `security_invoker`, dan fungsi RPC berjalan sebagai pemanggil, sehingga RLS tetap berlaku. Diuji: pengguna lain melihat 0 transaksi dan saldo 0.

### 8.4 Indeks

| Indeks | Kolom | Dipakai untuk |
| --- | --- | --- |
| `transactions_user_occurred_idx` | `(user_id, occurred_at desc)` | Daftar terbaru, filter tanggal |
| `transactions_user_type_occurred_idx` | `(user_id, type, occurred_at desc)` | 10 pengeluaran/pemasukan terakhir, grafik |
| `transactions_account_idx` | `(account_id)` | Saldo dan filter sumber dana |
| `transactions_to_account_idx` | `(to_account_id)` | Saldo tujuan transfer |
| `transactions_category_idx` | `(category_id)` | Filter kategori, pie chart |

### 8.5 View dan fungsi RPC

| Nama | Jenis | Hasil |
| --- | --- | --- |
| `v_account_balances` | view | Saldo tiap sumber dana: saldo awal + pemasukan − pengeluaran ± transfer |
| `v_transactions` | view | Transaksi dengan nama akun, akun tujuan, dan kategori (untuk tabel dan ekspor) |
| `fn_summary()` | RPC | Total saldo, pemasukan dan pengeluaran bulan ini, saldo dana darurat, tabungan, investasi |
| `fn_monthly_cashflow(year)` | RPC | 12 baris: bulan, pemasukan, pengeluaran, selisih (bulan kosong bernilai 0) |
| `fn_expense_distribution(from, to)` | RPC | Total dan persentase pengeluaran per kategori pada rentang tanggal |
| `fn_financial_health()` | RPC | Skor, tingkat, dan detail tiga tahap dalam JSON |

Batas bulan dan tanggal dihitung di zona Asia/Jakarta, sehingga transaksi pukul 00:30 WIB tanggal 1 masuk ke bulan yang benar.

## 9. Struktur aplikasi dan seed data

### 9.1 Halaman

| Route | Halaman | Akses |
| --- | --- | --- |
| `/login`, `/register` | Masuk dan daftar | Publik |
| `/` | Dialihkan ke `/ringkasan` | Login |
| `/ringkasan` | Kartu saldo, dana darurat, tabungan, 10 transaksi terakhir | Login |
| `/transaksi/pengeluaran` | Daftar, filter, tambah, edit, hapus, ekspor | Login |
| `/transaksi/pemasukan` | Daftar, filter, tambah, edit, hapus, ekspor | Login |
| `/transaksi/pindah-dana` | Pindah dana antar sumber | Login |
| `/analisis` | Skor kesehatan, bar chart, pie chart | Login |
| `/pengaturan/sumber-dana` | Kelola dompet, e-wallet, bank, dan tujuannya | Login |
| `/pengaturan/kategori` | Kelola kategori | Login |
| `/pengaturan/target` | Target bulan dana darurat (3–6) dan pengali tabungan | Login |

### 9.2 Struktur folder

```text
src/
  app/
    (auth)/login/page.tsx
    (auth)/register/page.tsx
    (app)/layout.tsx                 # sidebar + cek sesi
    (app)/ringkasan/page.tsx
    (app)/transaksi/pengeluaran/page.tsx
    (app)/transaksi/pemasukan/page.tsx
    (app)/transaksi/pindah-dana/page.tsx
    (app)/analisis/page.tsx
    (app)/pengaturan/sumber-dana/page.tsx
    (app)/pengaturan/kategori/page.tsx
    (app)/pengaturan/target/page.tsx
    actions/                         # Server Actions: auth, transactions, accounts, categories, export
  components/                        # ui/ (shadcn), forms/, charts/
  lib/
    supabase/{client,server,middleware}.ts
    format.ts                        # formatRupiah, parseRupiah, formatDateTime
    schemas.ts                       # skema Zod
  middleware.ts                      # refresh sesi + redirect ke /login
supabase/
  migrations/20261116000000_init.sql # isi dari schema.sql
  seed.sql
```

### 9.3 Seed data

File `seed.sql` membuat akun demo, 7 sumber dana, dan transaksi 12 bulan terakhir relatif terhadap hari ini (transaksi di masa depan dibuang). Seed aman dijalankan ulang.

| Item | Isi |
| --- | --- |
| Akun login | `demo@keuangan.test` / `Demo12345!` |
| Sumber dana | Dompet, GoPay, DANA, BCA, Bank Jago - Dana Darurat, Bank Jago - Tabungan, Reksa Dana (Bibit) |
| Pemasukan | Gaji Rp.8.000.000 (tanggal 25), uang bulanan Rp.1.000.000 (tanggal 1), freelance Rp.1.500.000 tiap 3 bulan |
| Pengeluaran | Makan, minum, transportasi harian; listrik, internet, kebutuhan pribadi, hiburan bulanan; kesehatan tiap 2 bulan |
| Pindah dana | Tarik tunai, top up e-wallet, setoran bulanan ke dana darurat, tabungan, dan reksa dana |

Hasil uji pada 16 November 2026 (angka bergeser mengikuti tanggal): sekitar 1.035 transaksi, total saldo Rp.102.687.000, dana darurat Rp.47.000.000 (4,9× dari target 6× sebesar Rp.57.000.000), skor 41 "Cukup Sehat", tahap tabungan masih terkunci. Data ini sengaja dibuat belum memenuhi target agar semua tahap skor terlihat.

### 9.4 Menjalankan proyek

1. `npx create-next-app@latest keuangan --typescript --tailwind --app`
2. Pasang dependensi: `@supabase/supabase-js @supabase/ssr zod react-hook-form @hookform/resolvers recharts date-fns date-fns-tz jspdf jspdf-autotable`, lalu `npx shadcn@latest init`.
3. `supabase init`, salin `schema.sql` ke `supabase/migrations/20261116000000_init.sql` dan `seed.sql` ke `supabase/seed.sql`.
4. `supabase start`, lalu `supabase db reset` (menjalankan migrasi dan seed).
5. Isi `.env.local`: `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` dari output `supabase start`.
6. `npm run dev`, login dengan akun demo. Untuk project Supabase cloud, jalankan `supabase db push`; seed demo jangan dipakai di produksi.

## 10. Non-fungsional, kriteria penerimaan, dan roadmap

### 10.1 Kebutuhan non-fungsional

- **Keamanan:** RLS di semua tabel; kunci `service_role` tidak pernah di kode klien; sesi lewat cookie httpOnly; validasi Zod di server untuk setiap Server Action; password minimal 8 karakter.
- **Performa:** Ringkasan dan Analisis terbuka di bawah 1,5 detik pada 10.000 transaksi (agregasi di database, bukan di browser); daftar transaksi berpaginasi 20 baris per halaman.
- **Tampilan:** antarmuka bahasa Indonesia, mobile-first, responsif sampai layar 360 px, kontras warna memenuhi WCAG AA.
- **Zona waktu:** semua tampilan WIB (Asia/Jakarta), penyimpanan UTC.
- **Operasional:** aktifkan backup di project Supabase; ganti akun demo dan nonaktifkan seed di produksi.

### 10.2 Kriteria penerimaan

- [ ] Membuka halaman apa pun tanpa login mengalihkan ke `/login`.
- [ ] Mengetik `9000000` di kolom nominal tampil `9.000.000`, tersimpan sebagai 9000000, dan tampil di daftar sebagai `Rp.9.000.000`.
- [ ] Setiap transaksi menyimpan `occurred_at` dan `created_at`; keduanya tampil `dd-MM-yyyy HH:mm` WIB.
- [ ] Mengganti sumber dana pada transaksi yang diedit memindahkan efeknya ke saldo yang benar.
- [ ] Dengan seed demo, halaman Analisis menampilkan skor 41, dana darurat 4,9× dari 6×, tahap tabungan terkunci.
- [ ] Bar chart menampilkan 12 bulan; bulan tanpa transaksi bernilai 0.
- [ ] Pie chart berjumlah 100% dan menyebut kategori pengeluaran terbesar.
- [ ] Filter tanggal, kategori, dan sumber dana menghasilkan daftar dan ekspor yang sama.
- [ ] File CSV terbuka benar di Excel; PDF memuat total pemasukan, pengeluaran, dan selisih.
- [ ] Pengguna B tidak dapat membaca atau mengubah data pengguna A.

### 10.3 Roadmap

1. **Fondasi:** proyek Next.js, Supabase lokal, migrasi, seed, login, registrasi, middleware.
2. **Transaksi:** pengeluaran, pemasukan, sumber dana, kategori, pindah dana, format Rupiah dan tanggal.
3. **Ringkasan:** enam kartu angka dan dua daftar 10 transaksi terakhir.
4. **Analisis:** skor kesehatan keuangan, bar chart tahunan, pie chart distribusi.
5. **Filter dan ekspor:** filter di URL, CSV, PDF, uji penerimaan, deploy ke Vercel.
6. **Setelah MVP:** anggaran per kategori, transaksi berulang, opsi basis dana darurat berdasarkan pengeluaran, impor CSV mutasi bank, lampiran foto struk.
