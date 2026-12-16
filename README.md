# Siaga Gambut Sabangau — Kuis dan Edukasi Gambut (Konsep Digit 8)

Aplikasi web statis untuk **Sistem Informasi Peringatan Dini Kebakaran Lahan Gambut** berbasis **Konsep Tampilan Digit 8: Kuis dan Edukasi Gambut** (UAS Sistem Informasi Kehutanan, Program Studi Teknologi Rekayasa Perangkat Lunak, Politeknik Pertanian Negeri Samarinda).

- **Konsep yang dipilih:** Digit 8 — *Kuis dan Edukasi Gambut*
- **Pengguna sasaran:** Masyarakat desa, kelompok tani, dan kader Masyarakat Peduli Api (MPA)
- **Dataset:** 192 pengamatan harian lahan gambut Sabangau, Kalimantan Tengah (`public/data/sabangau.csv`)
- **Arsitektur:** Aplikasi web statis 100% *client-side* (React + TypeScript + Vite + Tailwind CSS + Recharts), tanpa backend, tanpa basis data, dan tanpa login.

---

## Ringkasan Satu Halaman (Sesuai Ketentuan Bagian G.3)

### 1. Metode Imputasi Terbaik (Evaluasi ~10% Data Disembunyikan Acak, Seed `20261216`)

Pengujian dilakukan dengan menyembunyikan secara acak ~10% titik yang diketahui pada masing-masing variabel, lalu mengimputasi kembali memakai **Interpolasi Linier**, **k-NN Temporal (k = 3)**, dan **Rata-rata Bergerak (jendela ±3)**:

| Variabel | Metode Terbaik (RMSE Terendah) | Nilai RMSE Terbaik | Nilai MAPE Terbaik | Perbandingan Metode Lain (RMSE) |
| :--- | :--- | :---: | :---: | :--- |
| **Muka Air Tanah (WT)** | **Interpolasi Linier** | **0,0062 m** | **0,57%** | k-NN: 0,0106 m · Rata-rata Bergerak: 0,0123 m |
| **Kelembapan Tanah (SM)** | **k-NN Temporal (k = 3)** | **2,3873 %** | **3,74%** | Rata-rata Bergerak: 3,2557 % · Linier: 3,3119 % |
| **Curah Hujan (Rf)** | **Rata-rata Bergerak (±3)** | **0,0110** | **271,38%**\* | k-NN: 0,0148 · Linier: 0,0168 |
| **Suhu Permukaan (Temp)** | **Rata-rata Bergerak (±3)** | **0,8420 °C** | **1,88%** | k-NN: 0,9210 °C · Linier: 1,0195 °C |

*\*Catatan: Pada Curah Hujan (Rf), banyak observasi bernilai `0` sehingga MAPE dihitung hanya pada titik uji yang memiliki nilai `> 0` agar tidak terjadi pembagian dengan nol; pemilihan metode terbaik di aplikasi menggunakan RMSE.*

### 2. Aturan Klasifikasi Risiko Kebakaran (4 Kelas)

Aturan dibuat transparan berbasis ambang regulasi **Muka Air Tanah kritis −0,40 m (PP No. 57 Tahun 2016)**, Kelembapan Tanah (`SM`), dan Curah Hujan (`Rf`). Pada dataset Sabangau (imputasi linier), distribusinya adalah **Rendah: 9 hari**, **Sedang: 57 hari**, **Tinggi: 54 hari**, dan **Ekstrem: 72 hari**:

1. **Rendah:** `WT > -0,40 m` (memenuhi ambang aman PP 57/2016) **ATAU** `(-0,55 m < WT <= -0,40 m dan SM >= 55% dan Rf > 0)` → *Rekomendasi: Jaga sekat kanal tetap tertutup agar air tertahan dan pantau papan ukur air mingguan.*
2. **Sedang:** `-0,70 m < WT <= -0,40 m` dengan `SM >= 45%` (dan tidak terbantu hujan tinggi) → *Rekomendasi: Larang pembukaan lahan dengan cara membakar dan periksa kebocoran sekat kanal.*
3. **Tinggi:** `(-0,90 m < WT <= -0,70 m dan SM >= 25%)` **ATAU** `(WT <= -0,40 m dan 25% <= SM < 45%)` → *Rekomendasi: Aktifkan piket patroli harian MPA, larang api terbuka total, dan siapkan selang/pompa.*
4. **Ekstrem:** `WT <= -0,90 m` **ATAU** `(WT <= -0,40 m dan SM < 25%)` → *Rekomendasi: Tetapkan siaga darurat desa, lakukan pembasahan prioritas, dan lapor cepat ke BPBD/Manggala Agni.*

### 3. Keterbatasan Aplikasi

- Tidak menjalankan model peramalan kompleks (`ARIMA`, `LSTM`, `GRU`) maupun indeks `PFVI` penuh beroptimasi Nelder-Mead dari paket R `peatfr`; proyeksi `h = 4` menggunakan **Regresi Linier N titik terakhir** (default `N = 14` hari) yang mengasumsikan tren linier jangka pendek berlanjut.
- Data bersumber dari seri historis statis Sabangau (192 hari), bukan sensor telemetri *real-time*.
- **Pernyataan resmi:** Aplikasi ini adalah sarana edukasi dan simulasi, **bukan alat peringatan dini resmi** pengganti informasi BMKG, KLHK, atau BPBD.

---

## Fitur Utama

- **Halaman Edukasi & Kuis Gambut (Digit 8):** 4 modul penyuluhan ramah masyarakat desa dan 10 soal kuis interaktif yang seluruh angka serta pembahasannya dihitung langsung dari data Sabangau aktif.
- **W1 — Data & Grafik Deret Waktu:** Menampilkan tabel 192 baris dengan penandaan sel hilang serta grafik interaktif untuk WT, SM, Rf, dan Temp.
- **W2 — Imputasi Mandiri:** Perbandingan Interpolasi Linier (wajib), k-NN Temporal (k = 3), dan Rata-rata Bergerak (±3) dengan penandaan titik asli vs hasil imputasi.
- **W3 — Evaluasi Imputasi:** Uji acak ~10% nilai diketahui dengan metrik RMSE dan MAPE beserta tombol acak ulang sampel.
- **W4 — Proyeksi Sederhana `h = 4`:** Regresi linier dari `N` titik terakhir (slider 7–30 hari) dan pembanding *Exponential Smoothing*.
- **W5 — Klasifikasi Risiko Transparan:** Aturan 4 kelas berbasis ambang `−0,40 m` beserta rekomendasi tindakan desa.
- **W6 — Metodologi & Keterbatasan:** Penjelasan sumber data, metode, asumsi, sitasi lengkap, dan disclaimer resmi.
- **Fitur Bonus:** Unggah file CSV sendiri dan ekspor hasil analisis lengkap (data terimputasi + kelas risiko + proyeksi `h = 4`) ke CSV.

---

## Cara Menjalankan Secara Lokal

Prasyarat: **Node.js 18+** dan **npm**.

```bash
npm install
npm run dev
```

Buka URL lokal yang ditampilkan Vite (umumnya `http://localhost:5173`).

Untuk membangun berkas produksi statis:

```bash
npm run build
```

---

## Panduan Deploy ke Vercel (Paket Hobby)

1. Unggah folder proyek ini ke repositori **GitHub publik** (tanpa menyertakan kunci API/data pribadi).
2. Buka [vercel.com](https://vercel.com) → **Add New Project** → pilih repositori GitHub Anda.
3. Framework Preset akan terdeteksi otomatis sebagai **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. Klik **Deploy**. Setelah selesai, URL publik Vercel dapat dibuka tanpa login.

---

## Tangkapan Layar

![Edukasi dan Kuis](screenshots/edukasi-kuis.png)
![Grafik Imputasi](screenshots/imputasi.png)
![Proyeksi dan Risiko](screenshots/proyeksi-risiko.png)

---

## Daftar Sumber & Pustaka

1. Mahdiyasa, A., et al. (2025). *Ecological Informatics*. DOI: `10.1016/j.ecoinf.2025.103532`.
2. Taufik, M., et al. (2022). *Agricultural and Forest Meteorology*.
3. Paket R `peatfr`: [`github.com/mellygsln/peatfr`](https://github.com/mellygsln/peatfr).
4. Dataset sampel 192 pengamatan harian lahan gambut Sabangau (`sabangau_sample.csv`).
5. Peraturan Pemerintah Republik Indonesia No. 57 Tahun 2016 tentang Perlindungan dan Pengelolaan Ekosistem Gambut (ambang muka air tanah kritis −0,4 m).
6. Syam’ani (2025). *Pemrosesan Citra Penginderaan Jauh Berbasis Python dan Google Earth Engine, Vol. 1: Fundamentals*. ULM Press (Bab II.E–F, Bab III.D, III.H, III.J).
7. Pustaka kode sumber terbuka: React, TypeScript, Vite, Tailwind CSS, Recharts, dan Lucide React. Seluruh algoritma imputasi, evaluasi, proyeksi, klasifikasi, dan antarmuka ditulis mandiri tanpa menyalin kode `peatfr-web` maupun `pfrsim`.
