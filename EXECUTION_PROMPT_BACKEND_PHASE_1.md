# EXECUTION PROMPT — BACKEND PHASE 1
## Project Foundation, Config, & MySQL Pool (`POS Warung Klontong Haji Lubis`)

Gunakan prompt ini untuk mengeksekusi **Phase 1** pembangunan backend API di folder `backend/`.

---

```markdown
Kerjakan **Phase 1 — Project Foundation, Config, & Database Pool** untuk backend REST API POS Web Warung Klontong Haji Lubis di dalam folder `backend/`.

### 1. Wajib Baca Source of Truth Terlebih Dahulu
Sebelum menulis satu baris kode pun, baca dan patuhi dokumen berikut:
1. `sot_backend/agent.md` (Kontrak wajib & larangan keras: TANPA ORM, wajib parameterized query `?`, wajib layer terpisah, wajib berhenti di akhir Phase 1).
2. `sot_backend/docs/implementation_plan.md` (Struktur folder modular `backend/src/` dan scope Phase 1).
3. `sot_backend/docs/API_SPECH.md` (Format envelope `{ success, message, data, meta }` dan spesifikasi `GET /api/v1/health`).
4. `sot_backend/docs/prd.md` (Persyaratan non-fungsional).
5. `sot_backend/database/demoData.sql` (Skema tabel `store_settings` dan database `pos_warung_haji_lubis`).

### 2. Ruang Lingkup Tugas Phase 1 (HANYA Phase 1)
Buat struktur proyek di dalam folder `backend/` (jangan menimpa `package.json` frontend di root):

1. **Inisialisasi Proyek & Konfigurasi:**
   - `backend/package.json` (gunakan `"type": "module"` atau CommonJS secara konsisten; dependencies: `express`, `mysql2`, `cors`, `helmet`, `dotenv`, `jsonwebtoken`, `bcryptjs`; scripts: `start`, `dev`).
   - `backend/.env.example` (`PORT=5000`, `NODE_ENV=development`, `DB_HOST=localhost`, `DB_PORT=3306`, `DB_USER=root`, `DB_PASSWORD=`, `DB_NAME=pos_warung_haji_lubis`, `JWT_SECRET=ganti_dengan_secret_lokal`, `JWT_EXPIRES_IN=8h`, `CORS_ORIGIN=http://localhost:5173`).
   - `backend/.gitignore` (`node_modules/`, `.env`, `*.log`).
   - `backend/src/config/env.js` (memuat `dotenv` dan mengekspor config tervalidasi).
   - `backend/src/config/db.js` (membuat `mysql2/promise` connection pool dengan `waitForConnections: true`, `connectionLimit: 10`, serta helper `withTransaction(callback)` yang menangani `beginTransaction`, `commit`, `rollback`, dan `release()` di `finally`).

2. **Utilities & Middleware Dasar:**
   - `backend/src/utils/AppError.js` (custom error class dengan `statusCode`, `errorCode`, `details`).
   - `backend/src/utils/response.js` (helper `sendSuccess(res, statusCode, message, data, meta)` & `sendError(...)` sesuai envelope `API_SPECH.md`).
   - `backend/src/middleware/requestLogger.js` (log ringkas method, URL, status, dan waktu eksekusi ms).
   - `backend/src/middleware/notFoundHandler.js` (mengembalikan HTTP `404` dengan envelope JSON standar).
   - `backend/src/middleware/errorHandler.js` (menangani `AppError`, error koneksi MySQL, dan error tak terduga tanpa membocorkan stack trace di production).

3. **Modul Health Check (`GET /api/v1/health`):**
   - `backend/src/repositories/healthRepository.js`: menjalankan `SELECT 1 AS ok` dan membaca baris `store_settings` (`id = 1`) menggunakan parameterized query.
   - `backend/src/services/healthService.js`: merangkai status kesehatan server & info toko.
   - `backend/src/controllers/healthController.js`: memanggil `healthService` dan mengirim `sendSuccess`.
   - `backend/src/routes/healthRoutes.js` & `backend/src/routes/index.js`.
   - `backend/src/app.js` & `backend/src/server.js` (mount `/api/v1`, pasang `helmet`, `cors`, `express.json()`, `requestLogger`, `notFoundHandler`, `errorHandler`).

### 3. Batasan Ketat Phase 1
- **JANGAN** membuat endpoint auth, produk, transaksi, stok, laporan, WA, atau user di Phase 1 (itu milik Phase 2–5).
- **JANGAN** menginstal ORM apa pun (Sequelize/Prisma/TypeORM/Knex).

### 4. Checklist Verifikasi Wajib
Setelah selesai mengimplementasikan file Phase 1:
1. Jalankan `npm install` di folder `backend/`.
2. Periksa sintaks / jalankan server untuk memastikan tidak ada error impor/runtime.
3. Uji `GET /api/v1/health` dan satu route tidak dikenal (mis. `GET /api/v1/tidak-ada` -> `404` envelope standar).
4. Jika MySQL lokal aktif dan `sot_backend/database/demoData.sql` sudah di-import, verifikasi respons `database: "connected"` dan `store.store_name`. Jika MySQL lokal belum menyala atau belum di-import, laporkan secara jujur status sebenarnya.

### 5. Stop Condition
Setelah verifikasi Phase 1 selesai, **BERHENTI**. Berikan ringkasan:
- Daftar file yang dibuat di `backend/`
- Cara import `demoData.sql` & menjalankan server
- Hasil uji nyata yang diamati
- Minta persetujuan eksplisit pengguna sebelum melanjutkan ke **Phase 2 (Auth, RBAC, & Dashboard)**.
```

