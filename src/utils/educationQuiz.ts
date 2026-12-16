import {
  DatasetSummary,
  ForecastPoint,
  ImputationMethod,
  RiskLevel,
  VariableEvaluation,
  VariableKey,
} from '../types/peat';
import { IMPUTATION_METHOD_NAMES, RISK_RULES_DOC, WATER_TABLE_THRESHOLD } from './peatMath';

export interface EducationModule {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  keyStatLabel: string;
  keyStatValue: string;
  summaryPoints: string[];
  villageTakeaway: string;
  targetTab: 'edukasi' | 'data' | 'proyeksi' | 'metodologi';
}

export interface QuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceHint: string;
}

export function buildEducationModules(
  summary: DatasetSummary,
  evaluations: Record<VariableKey, VariableEvaluation>,
  forecast: ForecastPoint[]
): EducationModule[] {
  const wtBest = evaluations.wt.metrics.find((m) => m.method === evaluations.wt.bestMethod)!;
  const lastForecast = forecast[forecast.length - 1];
  const dominantRisk = (Object.entries(summary.riskCounts) as Array<[RiskLevel, number]>).sort(
    (a, b) => b[1] - a[1]
  )[0];

  return [
    {
      id: 'mod-threshold',
      tag: 'Materi 1 · Mengenal Spons Gambut',
      title: 'Mengapa Batas -0,4 Meter Sangat Penting?',
      subtitle:
        'Aturan PP No. 57 Tahun 2016 menetapkan air gambut tidak boleh turun lebih dalam dari -0,40 m di bawah permukaan.',
      keyStatLabel: 'Hari di Bawah Batas Aman (-0,40 m)',
      keyStatValue: `${summary.belowThresholdDays} dari ${summary.totalDays} hari (${summary.belowThresholdPct.toFixed(0)}%)`,
      summaryPoints: [
        'Lahan gambut sehat bekerja seperti spons basah yang menyimpan air dan meredam api.',
        `Pada data pengamatan Sabangau (${summary.totalDays} hari), muka air rata-rata berada di ${summary.variableStats.wt.mean.toFixed(2)} m dan paling kering mencapai ${summary.worstWtDay.wt.toFixed(2)} m pada Hari ${summary.worstWtDay.day}.`,
        'Saat muka air turun jauh di bawah -0,40 m, gambut bagian atas mengering dan api bisa menjalar di bawah tanah.',
      ],
      villageTakeaway:
        'Pertahankan air di dalam parit/kanal dengan sekat kanal agar gambut di kebun warga tetap lembap.',
      targetTab: 'proyeksi',
    },
    {
      id: 'mod-imputation',
      tag: 'Materi 2 · Sensor Putus & Penambalan Data',
      title: 'Apa yang Dilakukan Saat Sensor Lapangan Mati?',
      subtitle:
        'Sensor lapangan sering terputus akibat cuaca atau daya baterai habis, sehingga muncul lubang data.',
      keyStatLabel: 'Metode Penambalan Muka Air Terbaik',
      keyStatValue: `${IMPUTATION_METHOD_NAMES[wtBest.method]} (RMSE ${wtBest.rmse.toFixed(4)} m)`,
      summaryPoints: [
        `Di dataset ini terdapat ${summary.totalMissingCells} sel kosong pada hari: ${summary.daysWithAnyMissing.length > 0 ? summary.daysWithAnyMissing.map((d) => `Hari ${d}`).join(', ') : 'tidak ada'}.`,
        'Metode Interpolasi Linier menarik garis lurus dari hari sebelum dan sesudah sensor mati, sedangkan k-NN dan Rata-rata Bergerak menimbang tetangga hari terdekat.',
        `Melalui uji sembunyi acak ~10% data, ${IMPUTATION_METHOD_NAMES[wtBest.method]} tercatat paling akurat untuk Muka Air Tanah.`,
      ],
      villageTakeaway:
        'Data berlubang bukan alasan berhenti memantau — penambalan statistik membantu petugas membaca tren dengan jujur.',
      targetTab: 'data',
    },
    {
      id: 'mod-forecast',
      tag: 'Materi 3 · Membaca 4 Hari ke Depan',
      title: 'Cara Membaca Perkiraan Tren Muka Air (h = 4)',
      subtitle:
        'Melihat arah turun atau naiknya air beberapa hari ke depan memberi waktu warga bersiap sebelum api muncul.',
      keyStatLabel: 'Proyeksi Hari ke-4 (h+4)',
      keyStatValue: lastForecast
        ? `${lastForecast.wt.toFixed(2)} m · Risiko ${lastForecast.risk.level}`
        : '-',
      summaryPoints: [
        `Pada pengamatan terakhir (Hari ${summary.latestDay.day}), muka air tercatat ${summary.latestDay.wt.toFixed(2)} m dengan kelembapan tanah ${summary.latestDay.sm.toFixed(1)}%.`,
        'Aplikasi menarik garis kecenderungan linier dari hari-hari terakhir untuk memproyeksikan posisi air 4 hari ke depan.',
        lastForecast
          ? `Jika pola ini berlanjut, pada ${lastForecast.label} status risiko diproyeksikan berada pada kelas ${lastForecast.risk.level}.`
          : 'Data belum cukup untuk proyeksi.',
      ],
      villageTakeaway:
        'Gunakan proyeksi 4 hari untuk menjadwalkan patroli warga (MPA) dan mengecek pompa sebelum kekeringan memuncak.',
      targetTab: 'proyeksi',
    },
    {
      id: 'mod-action',
      tag: 'Materi 4 · Aksi Warga Tiap Level Siaga',
      title: 'Tindakan Tepat di Setiap Kelas Risiko',
      subtitle:
        'Angka sensor diterjemahkan menjadi empat warna siaga agar mudah dipahami seluruh warga desa.',
      keyStatLabel: 'Kelas Risiko Terbanyak di Dataset',
      keyStatValue: `${dominantRisk[0]} (${dominantRisk[1]} hari)`,
      summaryPoints: [
        `Rendah (${summary.riskCounts.Rendah} hari) & Sedang (${summary.riskCounts.Sedang} hari): jaga sekat kanal dan hentikan pembukaan lahan dengan api.`,
        `Tinggi (${summary.riskCounts.Tinggi} hari): aktifkan piket patroli harian Masyarakat Peduli Api (MPA) dan larang api terbuka.`,
        `Ekstrem (${summary.riskCounts.Ekstrem} hari): siaga darurat desa, lakukan pembasahan prioritas, dan koordinasi cepat ke BPBD/Manggala Agni.`,
      ],
      villageTakeaway:
        'Satu puntung rokok atau pembakaran semak di level Tinggi/Ekstrem bisa memicu kebakaran gambut berhari-hari.',
      targetTab: 'proyeksi',
    },
  ];
}

function buildUniqueOptions(correct: string, candidates: string[]): { options: string[]; correctIndex: number } {
  const unique = [correct];
  for (const c of candidates) {
    if (c !== correct && !unique.includes(c)) {
      unique.push(c);
    }
    if (unique.length === 4) break;
  }
  // deterministic rotation based on text length so correct answer isn't always option A
  const shift = correct.length % unique.length;
  const rotated = unique.map((_, idx) => unique[(idx + shift) % unique.length]);
  return {
    options: rotated,
    correctIndex: rotated.indexOf(correct),
  };
}

export function generateDataDrivenQuiz(
  summary: DatasetSummary,
  evaluations: Record<VariableKey, VariableEvaluation>,
  forecast: ForecastPoint[]
): QuizQuestion[] {
  const wtBest = evaluations.wt.metrics.find((m) => m.method === evaluations.wt.bestMethod)!;
  const tempBest = evaluations.temp.metrics.find((m) => m.method === evaluations.temp.bestMethod)!;
  const wtMissingText =
    summary.variableStats.wt.missingDays.length > 0
      ? `Hari ${summary.variableStats.wt.missingDays.join(', ')}`
      : 'Tidak ada hari yang hilang';
  const lastForecast = forecast[forecast.length - 1];

  const q1 = buildUniqueOptions(
    `${summary.belowThresholdDays} hari (${summary.belowThresholdPct.toFixed(0)}%)`,
    [
      `${Math.max(0, Math.round(summary.totalDays * 0.5))} hari (50%)`,
      `${Math.max(0, Math.round(summary.totalDays * 0.25))} hari (25%)`,
      `0 hari (semua di atas -0,40 m)`,
    ]
  );

  const q2 = buildUniqueOptions(
    `Hari ${summary.worstWtDay.day} (${summary.worstWtDay.wt.toFixed(2)} m)`,
    [
      `Hari 1 (${summary.latestDay.day === 1 ? '-0,20 m' : `${(summary.worstWtDay.wt + 0.35).toFixed(2)} m`})`,
      `Hari ${Math.max(1, Math.round(summary.totalDays / 2))} (-0,35 m)`,
      `Hari ${summary.latestDay.day} (-0,15 m)`,
    ]
  );

  const q3 = buildUniqueOptions(wtMissingText, [
    'Hari 1, 2, 3',
    'Hari 50, 51, 52',
    'Hari 180, 181',
  ]);

  const allMethodNames: ImputationMethod[] = ['linear', 'knn', 'moving_average'];
  const wtBestText = `${IMPUTATION_METHOD_NAMES[wtBest.method]} (RMSE ${wtBest.rmse.toFixed(4)} m)`;
  const q4 = buildUniqueOptions(
    wtBestText,
    [
      ...allMethodNames
        .filter((m) => m !== wtBest.method)
        .map((m) => {
          const metric = evaluations.wt.metrics.find((x) => x.method === m)!;
          return `${IMPUTATION_METHOD_NAMES[m]} (RMSE ${metric.rmse.toFixed(4)} m)`;
        }),
      'Menghapus seluruh baris yang kosong',
    ]
  );

  const tempBestText = IMPUTATION_METHOD_NAMES[tempBest.method];
  const q5 = buildUniqueOptions(tempBestText, [
    ...allMethodNames.filter((m) => m !== tempBest.method).map((m) => IMPUTATION_METHOD_NAMES[m]),
    'Mengisi dengan angka 0 °C',
  ]);

  const q6 = buildUniqueOptions(summary.latestDay.risk.level, [
    'Rendah',
    'Sedang',
    'Tinggi',
    'Ekstrem',
  ]);

  const forecastLevel = lastForecast ? lastForecast.risk.level : 'Rendah';
  const q7 = buildUniqueOptions(
    `${forecastLevel} (proyeksi WT ${lastForecast ? lastForecast.wt.toFixed(2) : '-'} m)`,
    (['Rendah', 'Sedang', 'Tinggi', 'Ekstrem'] as RiskLevel[])
      .filter((lvl) => lvl !== forecastLevel)
      .map((lvl) => `${lvl} (proyeksi WT -0,25 m)`)
  );

  const q8 = buildUniqueOptions(
    summary.latestDay.risk.recommendation,
    RISK_RULES_DOC.filter((r) => r.level !== summary.latestDay.risk.level).map((r) => r.recommendation)
  );

  const q9 = buildUniqueOptions(
    'Gambut kering menjadi bahan bakar dan api dapat menjalar di bawah permukaan tanah sehingga sulit dipadamkan',
    [
      'Air gambut yang surut membuat nyamuk berkurang sehingga lahan langsung subur untuk dibakar',
      'Suhu tanah selalu turun di bawah 0 °C saat muka air di bawah -0,40 m',
      'Kelembapan rendah tidak berpengaruh selama tidak ada angin kencang',
    ]
  );

  const q10 = buildUniqueOptions(
    'Tidak — aplikasi ini adalah media edukasi dan simulasi analisis data, bukan alat peringatan dini resmi',
    [
      'Ya — aplikasi ini terhubung langsung ke satelit BPBD dan BMKG secara otomatis',
      'Ya — selama perangkat memiliki sinyal internet, statusnya menggantikan maklumat resmi pemerintah',
      'Tidak — karena aplikasi ini hanya untuk menghitung luas kebun sawit',
    ]
  );

  return [
    {
      id: 'q-threshold',
      topic: 'Regulasi & Ambang -0,4 m',
      question: `Menurut PP No. 57 Tahun 2016, muka air gambut kritis adalah ${WATER_TABLE_THRESHOLD.toFixed(1).replace('.', ',')} m. Dari ${summary.totalDays} hari data Sabangau, berapa hari yang muka air tanahnya turun melewati ambang kritis tersebut?`,
      options: q1.options,
      correctIndex: q1.correctIndex,
      explanation: `Hasil analisis menunjukkan ${summary.belowThresholdDays} dari ${summary.totalDays} hari (${summary.belowThresholdPct.toFixed(1)}%) berada pada atau di bawah -0,40 m. Artinya, hampir seluruh periode pengamatan memerlukan kewaspadaan pembasahan gambut.`,
      sourceHint: 'Ringkasan Dataset Sabangau (W5)',
    },
    {
      id: 'q-worst-wt',
      topic: 'Pembacaan Grafik Data',
      question: 'Pada hari pengamatan ke berapa muka air tanah gambut Sabangau tercatat paling dalam (paling kering)?',
      options: q2.options,
      correctIndex: q2.correctIndex,
      explanation: `Titik terdalam terjadi pada Hari ${summary.worstWtDay.day} dengan muka air ${summary.worstWtDay.wt.toFixed(2)} m di bawah permukaan. Makin negatif angkanya, makin dalam air surut dari permukaan gambut.`,
      sourceHint: 'Grafik & Tabel Deret Waktu (W1)',
    },
    {
      id: 'q-missing',
      topic: 'Sensor Terputus (Data Hilang)',
      question: 'Kapan sensor Muka Air Tanah (WT) mengalami kekosongan data alami di dataset Sabangau?',
      options: q3.options,
      correctIndex: q3.correctIndex,
      explanation: `Pada kolom Muka Air Tanah, terdapat ${summary.variableStats.wt.missingCount} titik hilang yang tercatat pada ${wtMissingText}. Penandaan titik hilang membantu petugas tidak salah mengira angka 0.`,
      sourceHint: 'Penandaan Data Hilang (W1)',
    },
    {
      id: 'q-best-wt',
      topic: 'Evaluasi Imputasi (W3)',
      question: 'Dari uji sembunyi acak ~10% data Muka Air Tanah yang diketahui, metode penambalan mana yang memiliki nilai error (RMSE) terkecil?',
      options: q4.options,
      correctIndex: q4.correctIndex,
      explanation: `Berdasarkan perbandingan RMSE pada ~10% titik uji acak, ${IMPUTATION_METHOD_NAMES[wtBest.method]} meraih skor terendah (${wtBest.rmse.toFixed(4)} m), sehingga paling tepat merekonstruksi lubang data WT.`,
      sourceHint: 'Tabel Evaluasi RMSE & MAPE (W3)',
    },
    {
      id: 'q-best-temp',
      topic: 'Evaluasi Imputasi Suhu',
      question: `Untuk menambal data Suhu Permukaan (seperti yang hilang pada ${summary.variableStats.temp.missingDays.length > 0 ? `Hari ${summary.variableStats.temp.missingDays.join(', ')}` : 'titik uji'}), metode mana yang mencatat RMSE paling rendah?`,
      options: q5.options,
      correctIndex: q5.correctIndex,
      explanation: `Pada uji validasi suhu permukaan, ${tempBestText} memberikan RMSE ${tempBest.rmse.toFixed(4)} °C. Mengisi dengan 0 °C tentu salah karena suhu rata-rata gambut berkisar ${summary.variableStats.temp.mean.toFixed(1)} °C.`,
      sourceHint: 'Evaluasi Imputasi Suhu (W3)',
    },
    {
      id: 'q-latest-risk',
      topic: 'Klasifikasi Risiko',
      question: `Pada hari pengamatan terakhir (Hari ${summary.latestDay.day}, WT = ${summary.latestDay.wt.toFixed(2)} m, SM = ${summary.latestDay.sm.toFixed(1)}%), lahan gambut masuk ke kelas risiko mana?`,
      options: q6.options,
      correctIndex: q6.correctIndex,
      explanation: `Hari ${summary.latestDay.day} diklasifikasikan sebagai ${summary.latestDay.risk.level} karena aturan: ${summary.latestDay.risk.ruleMatched}.`,
      sourceHint: 'Aturan Klasifikasi Risiko (W5)',
    },
    {
      id: 'q-forecast',
      topic: 'Proyeksi 4 Langkah (h = 4)',
      question: `Dengan proyeksi regresi linier 4 hari ke depan, bagaimana status risiko yang diperkirakan pada hari ke-4 (${lastForecast?.label ?? 'h+4'})?`,
      options: q7.options,
      correctIndex: q7.correctIndex,
      explanation: lastForecast
        ? `Proyeksi linier menghasilkan muka air sekitar ${lastForecast.wt.toFixed(2)} m pada ${lastForecast.label}, yang masuk ke kategori risiko ${lastForecast.risk.level}.`
        : 'Proyeksi dihitung dari kecenderungan garis lurus N hari terakhir.',
      sourceHint: 'Proyeksi Muka Air h = 4 (W4)',
    },
    {
      id: 'q-action',
      topic: 'Aksi Siaga Masyarakat Desa',
      question: `Jika papan informasi desa menunjukkan status gambut "${summary.latestDay.risk.level}", langkah apa yang paling tepat dilakukan warga?`,
      options: q8.options,
      correctIndex: q8.correctIndex,
      explanation: `Pada kelas ${summary.latestDay.risk.level}, tindakan prioritasnya adalah: ${summary.latestDay.risk.recommendation}`,
      sourceHint: 'Panduan Tindakan Tiap Kelas (W5)',
    },
    {
      id: 'q-science',
      topic: 'Pengetahuan Gambut',
      question: `Mengapa kondisi gambut saat WT mencapai ${summary.worstWtDay.wt.toFixed(2)} m dan kelembapan turun hingga ${summary.variableStats.sm.min.toFixed(1)}% sangat berisiko?`,
      options: q9.options,
      correctIndex: q9.correctIndex,
      explanation: 'Gambut tersusun dari bahan organik. Bila kering di bawah -0,40 m, api tidak hanya membakar rumput di atas, tetapi merambat pelan di bawah tanah dan menghasilkan asap pekat.',
      sourceHint: 'Materi Edukasi 1 & 4',
    },
    {
      id: 'q-disclaimer',
      topic: 'Batasan Sistem',
      question: 'Apakah aplikasi web edukasi ini dapat menggantikan sistem peringatan dini resmi dari BMKG atau BPBD?',
      options: q10.options,
      correctIndex: q10.correctIndex,
      explanation: 'Aplikasi ini dijalankan secara statis di browser menggunakan dataset historis untuk penyuluhan dan pembelajaran, sehingga bukan alat peringatan dini resmi pemerintah.',
      sourceHint: 'Metodologi & Keterbatasan (W6)',
    },
  ];
}
