# Shared database contract

Website admin tidak memiliki migration duplikat. Sumber schema resmi berada pada project customer di folder `supabase/migrations/`; semua migration di folder tersebut sudah diterapkan ke project Supabase bersama.

Kedua deployment wajib menunjuk ke Supabase project yang sama. Produk yang ditambah atau dinonaktifkan admin langsung memengaruhi katalog pelanggan. Checkout pelanggan membuat `orders`, `order_items`, `payments`, history, reservasi `digital_stock`, dan notifikasi admin dalam transaksi yang sama. Webhook yang sah mengubah pembayaran dan pesanan, membuat delivery, serta memperbarui stok secara idempotent.
