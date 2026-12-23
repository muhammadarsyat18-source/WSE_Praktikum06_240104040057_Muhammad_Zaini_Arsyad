# Refleksi Praktikum 06

## 1. Mengapa API key belum membedakan admin dan pembaca?

Kedua akun memakai kunci aplikasi yang sama. Server memeriksa username dan kata sandi untuk menentukan akun, lalu mengambil role dari konfigurasi. Pada U05, pembaca sudah login tetapi POST tetap mendapat 403. Admin dengan kunci aplikasi yang sama mendapat 201 pada A08.

## 2. Mengapa menyimpan hash token di Map?

Token mentah dapat dipakai langsung sebagai bukti sesi. Server mengirim nilai acak kepada klien dan menyimpan digest SHA-256 sebagai indeks. Saat permintaan masuk, server menghitung digest untuk mencari sesi. Salinan indeks itu sendiri tidak bisa dipakai sebagai token asli. Token tetap harus dijaga di sisi klien.

## 3. Mengapa kata sandi tidak dibandingkan langsung sebagai teks?

Menyimpan teks asli pada objek akun membuat kata sandi langsung terlihat bila objek itu terbaca. Saat mulai, server membuat salt acak per akun dan menghitung scrypt. Saat login, hasil perhitungan ulang dibandingkan dengan timingSafeEqual. Berkas .env dan lingkungan proses tetap memuat nilai sensitif.

## 4. Apa perbedaan 401 dan 403 pada hasil uji?

U01 menghasilkan 401 TOKEN_REQUIRED karena klien belum menunjukkan sesi. U10 menghasilkan 401 INVALID_TOKEN karena sesi telah dicabut. Pada U05, identitas pembaca sudah diketahui, tetapi izin menambah buku tidak ada. Server mengirim 403 FORBIDDEN. Login ulang dengan role yang sama tidak mengubah izin.

## 5. Apakah HTTPS memastikan JSON valid?

TLS melindungi data selama pengiriman. Parser tetap harus memeriksa sintaks dan ukuran, lalu aplikasi memeriksa isi. U06 mengirim teks “true” melalui HTTPS dan mendapat 400 INVALID_BOOK karena tersedia harus boolean. Pada A15, JSON rusak lebih dahulu ditolak parser dengan INVALID_JSON.

## 6. Kapan sertifikat lokal sesuai digunakan?

Di laboratorium, klien dapat memercayai sertifikat yang dibuat sendiri setelah sumber dan identitas host diperiksa. Pada sesi ini SAN mencakup localhost dan 127.0.0.1. Pengunjung layanan publik belum memiliki dasar kepercayaan tersebut. Layanan publik memerlukan sertifikat dengan rantai kepercayaan yang diakui klien dan prosedur pembaruan.

## 7. Apa dampak restart terhadap sesi dan katalog?

A18 mengirim ulang token yang sebelumnya sah dan menerima 401. Setelah login baru, A19 meminta buku yang sempat ditambahkan dan menerima 404. Isi daftar sama dengan dua buku awal. Map sesi dan array buku dibuat ulang setiap proses dimulai.

## 8. Bagaimana membatasi akses data pinjaman per mahasiswa?

Ambil identitas mahasiswa dari sesi terverifikasi. Untuk daftar dan detail, batasi kueri dengan ID pemilik. Sebelum perubahan atau penghapusan, periksa kembali pemilik dan hak petugas. Uji dengan dua akun berbeda agar ID pinjaman milik akun lain tidak membuka data. Skenario ini merupakan usulan pengembangan karena katalog belum menyimpan pinjaman.
