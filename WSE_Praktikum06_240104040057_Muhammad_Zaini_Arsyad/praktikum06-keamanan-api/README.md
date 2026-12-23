# Praktikum 06 · Keamanan Web Service

Muhammad Zaini Arsyad · 240104040057 · TI 24B  
Web Service Engineering · Muhayat, M.IT

Layanan katalog perpustakaan lokal berbasis Node.js 24, CommonJS, Express 5.3.0 dan swagger-ui-express 5.0.1. Server hanya mendengarkan di 127.0.0.1 port 3443. Gunakan untuk praktikum lokal.

## Menjalankan dari ZIP

Ekstrak ZIP di lokasi pendek seperti D:\wse. Setelah itu, buka PowerShell di folder `praktikum06-keamanan-api`. Pastikan Node.js 24.x, npm dan OpenSSL tersedia di PATH. Gunakan port 3443 yang kosong.

```powershell
node --version
npm.cmd --version
openssl version
npm.cmd ci --ignore-scripts --no-audit --no-fund
npm.cmd run setup
npm.cmd run docs
npm.cmd test
```

Setup membuat .env dengan tiga nilai acak berbeda, lalu membuat sertifikat localhost beserta private key untuk tujuh hari. Nilai lama dipertahankan. Jika sertifikat kedaluwarsa, pindahkan kedua berkas di certs ke lokasi privat di luar proyek, lalu ulangi setup. Jika terjadi kegagalan saat pembuatan sertifikat, periksa apakah ada berkas yang hanya terbentuk sebagian.

Alternatif manual jika belum menjalankan setup, salin .env.example menjadi .env lalu isi API_KEY, ADMIN_PASSWORD dan READER_PASSWORD dengan nilai acak unik minimal 12 karakter. Gunakan nilai heksadesimal yang baru. Kemudian jalankan perintah berikut dari PowerShell.

```powershell
New-Item -ItemType Directory -Force certs
openssl req -x509 -newkey rsa:2048 -sha256 -days 7 -nodes -keyout certs/localhost.key -out certs/localhost.crt -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
npm.cmd run docs
```

## Dua terminal

Terminal pertama menjalankan `npm.cmd start`. Biarkan aktif. Dari terminal kedua pada direktori proyek yang sama, gunakan perintah berikut.

```powershell
$env:NODE_EXTRA_CA_CERTS = (Resolve-Path .\certs\localhost.crt).Path
node scripts/health.cjs
npm.cmd run testapi
```

Untuk Command Prompt gunakan `set NODE_EXTRA_CA_CERTS=%CD%\certs\localhost.crt` sebelum menjalankan klien. Jika localhost mengarah ke IPv6 saja, cek resolusi localhost ke 127.0.0.1. Jangan menonaktifkan verifikasi TLS. Kepercayaan Node terpisah dari browser. Buka [Swagger](https://localhost:3443/docs/) setelah sertifikat dipercaya sesuai kebijakan lab. Spesifikasi tersedia pada [/openapi.json](https://localhost:3443/openapi.json). Jika browser belum mempercayai sertifikat, jalankan klien Node dengan pengaturan di atas.

## Menguji role

1. Pada Authorize, gunakan ClientApiKey dengan nilai API_KEY lokal. POST /auth/login memakai JSON dari samples/login-pembaca.json atau samples/login-admin.json. Ganti placeholder hanya dalam permintaan menggunakan nilai READER_PASSWORD atau ADMIN_PASSWORD dari .env. Username adalah pembaca atau admin.
2. Isikan nilai access_token ke BearerAuth tanpa mengetik ulang awalan Bearer. Jangan simpan token dalam berkas, riwayat perintah, atau screenshot. GET /api/buku dan GET /api/buku/{id} menerima kedua role. Gunakan q untuk mencari judul.
3. Reader mendapat 403 untuk POST, PUT dan DELETE. Admin dapat POST /api/buku memakai samples/buku-baru.json. Periksa Location dan gunakan ID aktual untuk PUT (judul dan tersedia wajib) lalu DELETE dan GET ulang. Coba samples/buku-salah.json untuk melihat penolakan tipe data.
4. POST /auth/logout mencabut sesi. Hapus otorisasi Swagger, tutup tab, lalu hentikan server dengan Ctrl+C. Token opaque berlaku 900 detik. Lima kegagalan login dari IP yang sama menyebabkan permintaan berikutnya ditolak selama jendela 60 detik.

## Reproduksi dan bukti

Hentikan server manual sebelum `npm.cmd test`. Penguji membuat dan menutup server sendiri. U01–U15 mengikuti bagian O modul. A01–A20 mencakup CRUD, input tambahan, restart, dan simulasi waktu lokal pada middleware. A20 tidak mengubah jam sistem. Gunakan `npm.cmd test -- --save` hanya bila ingin memperbarui evidence/hasil.json. Matriks dan PDF merekam sesi pengumpulan awal.

- [Matriks](docs/matriks.md), [refleksi](docs/refleksi.md), [respons Swagger](evidence/swagger.json), [screenshot](docs/screenshots/), [OpenAPI](docs/openapi.json)
- [Uji lengkap](evidence/terminal-uji.txt), [lingkungan dan klien](evidence/terminal.txt), [instalasi bersih](evidence/reproduksi.txt)
- app.cjs menyusun middleware dan rute. src/security.cjs menangani login, hashing, token dan role. src/books.cjs dan src/errors.cjs mengelola data serta validasi. server.cjs memuat sertifikat. scripts/generate-openapi.cjs membangun kontrak.

Data, pembatasan login dan sesi berada di memori. Belum ada otorisasi kepemilikan objek, audit formal, rotasi rahasia, penyimpanan permanen, pembatasan terdistribusi atau sertifikat publik. Jangan unggah .env, certs, token, kata sandi atau node_modules.

Acuan tugas adalah Modul Praktikum 06 WSE, khususnya bagian I–R dan T–V. Kode dasar, klien dan generator diadaptasi dari contoh modul. Tambahan mencakup penyiapan lokal, skema respons, validasi sebelum penambahan ID, serta pengujian otomatis.
