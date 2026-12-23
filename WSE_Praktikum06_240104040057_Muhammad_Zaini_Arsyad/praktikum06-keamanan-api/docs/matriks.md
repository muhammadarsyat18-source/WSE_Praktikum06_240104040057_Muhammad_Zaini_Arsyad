# Matriks pengujian

U = kasus modul, A = pemeriksaan tambahan. A20 menggunakan simulasi waktu pada middleware.

| ID | Skenario | Harapan | Aktual | Hasil | Analisis |
|---|---|---|---|---|---|
| U01 | GET tanpa token | 401 TOKEN_REQUIRED | 401 TOKEN_REQUIRED | PASS | Katalog memerlukan sesi. |
| U02 | API key keliru | 401 INVALID_API_KEY | 401 INVALID_API_KEY | PASS | Kunci aplikasi ditolak. |
| U03 | Kata sandi keliru | 401 INVALID_CREDENTIALS | 401 INVALID_CREDENTIALS | PASS | Login gagal tanpa membocorkan akun. |
| U04 | Batas login ke-6 | 429 TOO_MANY_ATTEMPTS | 429 TOO_MANY_ATTEMPTS | PASS | Lima respons 401 lalu satu 429 dalam 60 detik. |
| U05 | Reader POST | 403 FORBIDDEN | 403 FORBIDDEN | PASS | Role reader hanya boleh membaca. |
| U06 | tersedia berupa teks | 400 INVALID_BOOK | 400 INVALID_BOOK | PASS | Nilai wajib berupa boolean. |
| U07 | GET ID abc | 400 INVALID_ID | 400 INVALID_ID | PASS | ID harus bilangan bulat positif. |
| U08 | GET ID 999 | 404 BOOK_NOT_FOUND | 404 BOOK_NOT_FOUND | PASS | Format benar, buku tidak ada. |
| U09 | Token acak | 401 INVALID_TOKEN | 401 INVALID_TOKEN | PASS | Tidak ada sesi yang cocok. |
| U10 | Token setelah logout | 401 INVALID_TOKEN | 401 INVALID_TOKEN | PASS | Token lama tidak berlaku. |
| U11 | POST text/plain | 415 UNSUPPORTED_MEDIA_TYPE | 415 UNSUPPORTED_MEDIA_TYPE | PASS | Server meminta application/json. |
| U12 | Body melebihi 10 KB | 413 PAYLOAD_TOO_LARGE | 413 PAYLOAD_TOO_LARGE | PASS | Parser membatasi ukuran. |
| U13 | GET /health | 200 | 200 | PASS | TLS terverifikasi dan status ok. |
| U14 | GET /openapi.json | 200 | 200 | PASS | Dua skema akses tersedia. |
| U15 | GET /docs/ | 200 | 200 | PASS | HTML memuat Swagger UI. |
| A01 | Login pembaca | 200 | 200 | PASS | Role reader, umur 900 detik. |
| A02 | Reader membaca daftar | 200 | 200 | PASS | Dua buku awal tersedia. |
| A03 | Pencarian KOTLIN | 200 | 200 | PASS | Satu judul cocok tanpa membedakan kapital. |
| A04 | Reader PUT | 403 FORBIDDEN | 403 FORBIDDEN | PASS | Perubahan dibatasi untuk admin. |
| A05 | Reader DELETE | 403 FORBIDDEN | 403 FORBIDDEN | PASS | Penghapusan ditolak. |
| A06 | Detail setelah ditolak | 200 | 200 | PASS | Isi buku pertama tetap sama. |
| A07 | Login admin | 200 | 200 | PASS | Role admin, umur 900 detik. |
| A08 | Admin POST | 201 | 201 | PASS | Location sesuai ID hasil pembuatan. |
| A09 | Admin GET detail | 200 | 200 | PASS | ID hasil POST dapat dibaca. |
| A10 | Admin PUT | 200 | 200 | PASS | Judul dan status diganti. |
| A11 | Reader GET hasil PUT | 200 | 200 | PASS | Perubahan terbaca lintas sesi. |
| A12 | Admin DELETE | 204 | 204 | PASS | Berhasil tanpa body. |
| A13 | GET setelah DELETE | 404 BOOK_NOT_FOUND | 404 BOOK_NOT_FOUND | PASS | Buku telah dihapus. |
| A14 | Field id tambahan | 400 INVALID_BOOK | 400 INVALID_BOOK | PASS | Klien tidak boleh menetapkan ID. |
| A15 | JSON rusak | 400 INVALID_JSON | 400 INVALID_JSON | PASS | Parser menolak sintaks. |
| A16 | Query ganda | 400 INVALID_QUERY | 400 INVALID_QUERY | PASS | q harus satu teks. |
| A17 | Logout admin | 204 | 204 | PASS | Sesi dihapus tanpa body. |
| A18 | Sesi setelah restart | 401 INVALID_TOKEN | 401 INVALID_TOKEN | PASS | Map sesi kembali kosong. |
| A19 | Buku setelah restart | 404 BOOK_NOT_FOUND | 404 BOOK_NOT_FOUND | PASS | Daftar kembali ke dua buku awal. |
| A20 | TTL simulasi 900 detik | 401 INVALID_TOKEN | 401 INVALID_TOKEN | PASS | Aktif pada 899999 ms, ditolak pada 900000 ms. |
