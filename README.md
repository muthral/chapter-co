# Chapter & Co.

Website komunitas baca online: HTML/CSS/JS statis (GitHub Pages) + Supabase (database, login admin, fungsi server) + Brevo (email otomatis & newsletter). Semua gratis.

## Struktur
```
index.html  styles.css  script.js  config.js   ← website publik
admin.html                                     ← panel admin (/admin.html)
assets/cover-book.png                          ← gambar utama (hero)
assets/group-a.png, group-b.png, ...           ← cover buku (kamu upload sendiri)
supabase/schema.sql                            ← tabel + keamanan
supabase/functions/apply, subscribe            ← kode fungsi server
```

## Setup (sekali saja, ±20 menit)

### 1. Supabase
1. Daftar di supabase.com → **New project** (simpan database password).
2. **SQL Editor → New query** → tempel isi `supabase/schema.sql` → **Run**.
3. **Authentication → Providers → Email**: matikan **"Allow new users to sign up"** (supaya hanya kamu yang bisa jadi admin). Lalu **Authentication → Users → Add user → Create new user**: isi email & password admin, centang auto-confirm.
4. **Project Settings → API**: salin **Project URL** dan **anon public key** ke `config.js`.

### 2. Brevo (email)
1. Daftar di brevo.com (gratis: 300 email/hari).
2. **Senders, domains & dedicated IPs → Senders → Add a sender**: pakai email kamu, verifikasi lewat email konfirmasi. Ini jadi pengirim email "welcome" & newsletter.
3. **Contacts → Lists → Create a list** (mis. "Newsletter"). Catat **List ID** (angka).
4. **Profile (kanan atas) → SMTP & API → API keys → Generate a new API key**. Salin.

### 3. Pasang fungsi server
Di Supabase → **Edge Functions → Deploy a new function → Via Editor**:
- Nama `apply` → tempel `supabase/functions/apply/index.ts` → Deploy.
- Nama `subscribe` → tempel `supabase/functions/subscribe/index.ts` → Deploy.
- Untuk KEDUA fungsi: buka **Function settings** → matikan **Verify JWT** (kalau ada toggle-nya).

Lalu **Edge Functions → Secrets** tambahkan:
| Nama | Isi |
|---|---|
| `BREVO_API_KEY` | API key Brevo |
| `SENDER_EMAIL` | email pengirim yang sudah diverifikasi di Brevo |
| `BREVO_LIST_ID` | angka List ID newsletter |

(`SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` sudah otomatis tersedia.)

### 4. Upload ke GitHub
Upload semua isi folder ke repo → **Settings → Pages → Deploy from a branch → main / root**.
Admin ada di `https://username.github.io/nama-repo/admin.html`.

## Cara pakai
- **Cover buku**: upload `assets/group-a.png`, `group-b.png`, dst. (rasio 4:5 paling pas, mis. 800×1000). Kalau belum ada, otomatis muncul placeholder.
- **Admin → Circles**: tambah / edit / hapus grup. Ganti buku kapan saja (judul, penulis, cover, deskripsi) — anggota dan grup tetap sama. Link WhatsApp diisi di sini; link tidak pernah tampil di website publik, hanya dikirim lewat email.
- **Jumlah anggota**: *Automatic* = dihitung dari pendaftar; *Manual* = kamu isi sendiri (berguna kalau grup sudah punya anggota lama).
- **Pendaftaran**: orang isi nama, usia, email → kuota dicek → disimpan → email berisi link grup terkirim otomatis. Grup penuh = tombol nonaktif.
- **Admin → Applicants / Newsletter subscribers**: lihat data, filter per grup, **Export to Excel** (.xlsx).
- **Kirim newsletter**: Brevo → Campaigns → Create email campaign → pilih list. Pelanggan baru dari website masuk otomatis ke list itu.

## Catatan
- Kalau mengganti buku, pendaftar lama tetap tercatat dengan buku saat mereka mendaftar.
- Untuk mengosongkan grup (mulai periode baru) hapus pendaftarnya dari tab Applicants.
- Brevo free akan menambahkan footer "Brevo" di campaign newsletter; itu normal di paket gratis.
