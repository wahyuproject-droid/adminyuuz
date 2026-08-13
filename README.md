# YUUZMARKET Admin Website

Panel admin terpisah untuk YUUZMARKET berbasis Next.js App Router, TypeScript, Tailwind CSS, Supabase, Lucide Icons, Recharts, dan Zod. Panel ini memakai project Supabase dan schema yang sama dengan website pelanggan.

## Fitur

- Login admin terpisah, show/hide password, ingat saya, reset password, loading, dan rate limit
- Proteksi middleware, pemeriksaan role server, guard Route Handler, RLS, dan audit log
- Dashboard database-driven: penjualan, pesanan, pelanggan, produk, stok, pembayaran, grafik 7/30 hari dan tahunan
- Produk: tambah, edit, upload gambar, duplikasi, soft delete, kategori, harga, stok, dan pencarian
- Stok digital terenkripsi, upload massal, hash anti-duplikat, serta reservasi transaksi
- Pesanan: filter, detail, status, catatan, pembatalan, resend, riwayat, dan ekspor CSV
- Pelanggan: profil, transaksi, WhatsApp, blokir, buka blokir, dan catatan internal
- Pembayaran: ringkasan, grafik, riwayat, event webhook, dan proteksi status PAID
- Pengaturan toko, operasional, pembayaran, notifikasi, password, TOTP 2FA, sesi, dan riwayat keamanan
- Drawer sidebar responsif pada HP dan identitas visual konsisten

Project ini sudah diarahkan ke Supabase **YUUZMARKET** (`prksmegvtiajpdpfiryw`) melalui public URL dan publishable key di `.env.example`. Pada produksi, middleware dan server hanya menerima role `admin` atau `super_admin`; secret server tetap dipasang sebagai encrypted environment variable saat hosting.

## Menjalankan lokal

```bash
cp .env.example .env.local
npm install
npm run dev -- --port 3001
```

Buka `http://localhost:3001`.

## Database bersama

Migration utama sengaja hanya berada di project pelanggan:

`yuuzmarket-customer/supabase/migrations/20260813112707_initial_yuuzmarket.sql`

Migration utama dan migration optimasi sudah diterapkan pada project `prksmegvtiajpdpfiryw`. Public URL/key sudah terisi. Saat hosting, isi `SUPABASE_SERVICE_ROLE_KEY` dan `STOCK_ENCRYPTION_KEY` dengan nilai server yang sama seperti website pelanggan.

Role tersimpan di `admin_roles`, bukan user metadata. Middleware memeriksa session dan role, setiap halaman server memanggil `requireAdmin`, dan setiap operasi sensitif memanggil guard yang sama. Service role key hanya digunakan di Route Handler atau Server Action dan tidak memiliki prefix `NEXT_PUBLIC_`.

## Model akses

- `customer`: produk aktif, profil sendiri, keranjang sendiri, pesanan sendiri
- `admin`: produk, stok, pesanan, pelanggan, pembayaran, dan operasional toko
- `super_admin`: seluruh akses admin ditambah role admin, pengaturan keamanan, dan audit lengkap

Admin tidak dapat melihat password pelanggan. Status pembayaran `PAID` tidak disediakan sebagai edit biasa; status itu harus berasal dari webhook sah atau implementasi verifikasi manual yang menyimpan admin, waktu, bukti, alasan, dan log.

## Rate limiting

Login gagal dicatat sebagai hash email dan IP pada `admin_login_attempts`. Lima kegagalan dalam 15 menit menahan percobaan berikutnya. Token, password, email mentah, dan IP mentah tidak ditulis ke log.

Untuk trafik besar dan multi-region, tambahkan Vercel WAF rate limit atau penyimpanan rate limit terdistribusi sebagai lapisan tambahan. Batas database tetap menjadi pertahanan aplikasi.

## Pengujian

```bash
npm run lint
npm run type-check
npm test
npm run build
```

Test lokal memeriksa middleware role, rate limit, guard server, kontrak tabel bersama, RPC stok, dan RPC status pesanan. Test RLS dan transaksi database live berada di project customer `supabase/tests/`.

Alur manual yang disarankan:

1. Login admin dan pastikan akun customer ditolak.
2. Tambah produk, upload gambar, isi stok, edit, dan cari produk.
3. Buat pesanan dari website customer lalu pastikan muncul di admin.
4. Kirim webhook sandbox sah, periksa status PAID dan perubahan stok.
5. Proses pesanan, buka pembayaran, kelola pelanggan, simpan pengaturan, lalu logout.

## Deploy ke Vercel

Import folder ini sebagai project Vercel tersendiri. Root Directory harus menunjuk ke `yuuzmarket-admin`, build command `npm run build`, dan environment diisi dari `.env.example`. Set `NEXT_PUBLIC_CUSTOMER_SITE_URL` ke domain website pelanggan.

Secret key pembayaran tidak dibutuhkan browser admin dan tidak ditampilkan. `SUPABASE_SERVICE_ROLE_KEY` serta `STOCK_ENCRYPTION_KEY` harus disimpan sebagai encrypted environment variable server.

Tidak ada secret asli atau `node_modules` dalam distribusi ZIP.
