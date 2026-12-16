import { AlertTriangle, BookMarked, Cpu, Database, FileWarning } from 'lucide-react';

export function MethodologyView() {
  return (
    <div className="space-y-6">
      {/* Banner Disclaimer Resmi */}
      <section className="rounded-2xl border-2 border-red-300 bg-red-50 p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-red-700" />
          <div>
            <h2 className="text-base font-extrabold text-red-950 sm:text-lg">
              Pernyataan Penting: Bukan Alat Peringatan Dini Resmi
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-red-900">
              Aplikasi web <strong>Siaga Gambut Sabangau (Konsep Digit 8: Kuis & Edukasi Gambut)</strong>{' '}
              dikembangkan sebagai proyek akademik Sistem Informasi Kehutanan dan sarana penyuluhan masyarakat desa.
              Seluruh hasil analisis, proyeksi 4 hari ke depan, dan kelas risiko bersifat simulasi edukatif dari data
              historis dan <strong>BUKAN merupakan alat peringatan dini resmi pemerintah</strong>. Untuk keputusan
              darurat dan penanggulangan kebakaran lapangan, tetap rujuk informasi resmi dari{' '}
              <strong>BMKG, KLHK, Manggala Agni, dan BPBD setempat</strong>.
            </p>
          </div>
        </div>
      </section>

      {/* Isi Metodologi & Keterbatasan (> 150 kata) */}
      <section className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-[#DFDDD2] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-[#1B4332]">
            <Database className="h-5 w-5" />
            <h3 className="text-base font-extrabold">1. Sumber Data & Arsitektur Statis</h3>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-stone-700">
            Dataset utama yang dimuat adalah <strong>192 pengamatan harian</strong> ekosistem gambut tropis
            Sabangau, Kalimantan Tengah, yang mencakup empat parameter harian: Suhu Permukaan (<em>Temperature</em>, °C),
            Muka Air Tanah (<em>Water Table</em>, m), Kelembapan Tanah (<em>Soil Moisture</em>, %), dan Curah Hujan (
            <em>Rainfall</em>). Dataset ini memuat kekosongan data alami (hari ke-114 hingga 116 pada WT, SM, dan Rf,
            serta hari ke-145 pada Temp) akibat terputusnya pembacaan sensor lapangan.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-stone-700">
            Seluruh pemrosesan dilakukan sepenuhnya di peramban pengguna (<em>client-side</em> JavaScript/TypeScript)
            tanpa server backend, basis data eksternal, maupun sistem login.
          </p>
        </div>

        <div className="rounded-2xl border border-[#DFDDD2] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-[#1B4332]">
            <Cpu className="h-5 w-5" />
            <h3 className="text-base font-extrabold">2. Metode Imputasi, Uji Akurasi, & Proyeksi</h3>
          </div>
          <ul className="mt-2.5 list-disc space-y-2 pl-5 text-sm leading-relaxed text-stone-700">
            <li>
              <strong>Imputasi Data Hilang (W2):</strong> Mengimplementasikan tiga metode secara mandiri:
              (a) <em>Interpolasi Linier</em> antar titik tetangga terdekat; (b) <em>k-NN Temporal</em> (k = 3)
              berbasis bobot kebalikan jarak waktu; dan (c) <em>Rata-rata Bergerak</em> jendela lokal ±3 hari.
            </li>
            <li>
              <strong>Evaluasi Imputasi (W3):</strong> Sekitar 10% data yang diketahui disembunyikan secara acak
              menggunakan pembangkit acak deterministik, lalu dihitung galat <strong>RMSE</strong> dan{' '}
              <strong>MAPE</strong>. Khusus curah hujan yang banyak bernilai nol, MAPE dihitung pada titik berhujan (&gt; 0)
              agar tidak terjadi pembagian dengan nol.
            </li>
            <li>
              <strong>Proyeksi Sederhana h = 4 (W4):</strong> Menggunakan <strong>Regresi Linier dari N titik terakhir</strong>{' '}
              (default N = 14) untuk memproyeksikan arah perubahan muka air tanah empat hari ke depan beserta
              pembanding <em>Exponential Smoothing</em>.
            </li>
            <li>
              <strong>Klasifikasi Risiko (W5):</strong> Menggunakan aturan transparan empat tingkat (Rendah, Sedang,
              Tinggi, Ekstrem) dengan ambang regulasi muka air gambut kritis <strong>−0,40 m</strong> sesuai{' '}
              <strong>PP No. 57 Tahun 2016</strong> serta kondisi kelembapan tanah dan curah hujan.
            </li>
          </ul>
        </div>
      </section>

      <section className="rounded-2xl border border-[#DFDDD2] bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2 text-amber-800">
          <FileWarning className="h-5 w-5" />
          <h3 className="text-base font-extrabold">3. Asumsi dan Keterbatasan</h3>
        </div>
        <div className="mt-2.5 space-y-2 text-sm leading-relaxed text-stone-700">
          <p>
            Aplikasi ini menggunakan pendekatan statistik sederhana sesuai kebutuhan tugas pembelajaran dan
            penyuluhan masyarakat, sehingga memiliki beberapa keterbatasan penting:
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>Tidak mengimplementasikan model penuh peatfr:</strong> Peramalan tidak menggunakan model deret
              waktu kompleks seperti ARIMA Box-Cox, LSTM, atau GRU, dan tingkat kerentanan tidak menggunakan indeks
              PFVI terkalibrasi optimasi Nelder-Mead.
            </li>
            <li>
              <strong>Asumsi linier jangka pendek:</strong> Proyeksi regresi linier mengasumsikan tren kenaikan atau
              penurunan muka air dalam N hari terakhir berlanjut selama 4 hari berikutnya dan belum memperhitungkan
              prakiraan hujan ekstrem mendadak.
            </li>
            <li>
              <strong>Skala data historis:</strong> Nilai curah hujan di dalam dataset historis mempertahankan skala asli
              berkas CSV sumber (berkisar 0 hingga ~0,137), sehingga aturan klasifikasi terutama ditumpukan pada ambang
              muka air tanah (−0,40 m) dan kelembapan tanah (%).
            </li>
            <li>
              <strong>Cakupan spasial:</strong> Data mewakili titik pengamatan di Sabangau dan tidak otomatis mewakili
              kondisi hidrologis desa atau blok kanal lain tanpa kalibrasi sensor setempat.
            </li>
          </ul>
        </div>
      </section>

      <section className="rounded-2xl border border-[#DFDDD2] bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2 text-[#1B4332]">
          <BookMarked className="h-5 w-5" />
          <h3 className="text-base font-extrabold">4. Daftar Sumber Keilmuan, Modul, & Pustaka Kode</h3>
        </div>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-stone-700">
          <li>
            Mahdiyasa, A., et al. (2025). <em>Ecological Informatics</em>. DOI: 10.1016/j.ecoinf.2025.103532.
            (Rujukan utama kerangka keilmuan <code>peatfr</code> dan dataset Sabangau).
          </li>
          <li>
            Taufik, M., et al. (2022). <em>Agricultural and Forest Meteorology</em>. (Rujukan hidrologi gambut tropis).
          </li>
          <li>
            Repositori paket R <code>peatfr</code>: <code>github.com/mellygsln/peatfr</code> (alur imputasi, peramalan,
            dan konsep indeks kerentanan kebakaran gambut).
          </li>
          <li>
            Peraturan Pemerintah Republik Indonesia Nomor 57 Tahun 2016 tentang Perlindungan dan Pengelolaan Ekosistem
            Gambut (penetapan ambang batas kritis muka air tanah gambut −0,4 m).
          </li>
          <li>
            Syam’ani (2025). <em>Pemrosesan Citra Penginderaan Jauh Berbasis Python dan Google Earth Engine, Vol. 1:
            Fundamentals</em>. ULM Press (Bab II.E–F dan Bab III.D, III.H, III.J mengenai interpolasi deret waktu,
            kecenderungan linier, uji akurasi RMSE/MAPE, klasifikasi tingkat keparahan kebakaran, dan visualisasi data).
          </li>
          <li>
            Pustaka perangkat lunak sumber terbuka yang digunakan pada implementasi antarmuka (ditulis mandiri tanpa
            menyalin kode <code>peatfr-web</code>/<code>pfrsim</code>): React, TypeScript, Vite, Tailwind CSS, Recharts,
            dan Lucide React.
          </li>
        </ol>
      </section>
    </div>
  );
}
