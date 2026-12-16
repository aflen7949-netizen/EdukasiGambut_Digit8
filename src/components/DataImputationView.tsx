import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  RefreshCw,
  Search,
  Shuffle,
  Table as TableIcon,
  Upload,
} from 'lucide-react';
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  DatasetSummary,
  ImputationMethod,
  ImputedObservation,
  RawObservation,
  VariableEvaluation,
  VariableKey,
} from '../types/peat';
import {
  IMPUTATION_METHOD_NAMES,
  VARIABLE_META,
  WATER_TABLE_THRESHOLD,
  applyImputationToDataset,
} from '../utils/peatMath';
import { RiskBadge } from './RiskBadge';

interface DataImputationViewProps {
  rawRows: RawObservation[];
  imputedRows: ImputedObservation[];
  summary: DatasetSummary;
  evaluations: Record<VariableKey, VariableEvaluation>;
  selectedMethod: ImputationMethod;
  onSelectMethod: (method: ImputationMethod) => void;
  evalSeed: number;
  onReshuffleEval: () => void;
  isCustomCsv: boolean;
  customFileName: string | null;
  onUploadCsv: (csvText: string, fileName: string) => void;
  onResetCsv: () => void;
  onExportCsv: () => void;
  uploadError: string | null;
}

const VARIABLES: VariableKey[] = ['wt', 'sm', 'rf', 'temp'];
const METHODS: ImputationMethod[] = ['linear', 'knn', 'moving_average'];

export function DataImputationView({
  rawRows,
  imputedRows,
  summary,
  evaluations,
  selectedMethod,
  onSelectMethod,
  evalSeed,
  onReshuffleEval,
  isCustomCsv,
  customFileName,
  onUploadCsv,
  onResetCsv,
  onExportCsv,
  uploadError,
}: DataImputationViewProps) {
  const [selectedVar, setSelectedVar] = useState<VariableKey>('wt');
  const [tableFilter, setTableFilter] = useState<'all' | 'missing'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const meta = VARIABLE_META[selectedVar];
  const varStats = summary.variableStats[selectedVar];
  const varEval = evaluations[selectedVar];

  // Prepare chart series with separate observed vs imputed markers (W1 + W2)
  const chartData = useMemo(() => {
    return rawRows.map((raw, idx) => {
      const imp = imputedRows[idx];
      const rawVal = raw[selectedVar];
      const impVal = imp[selectedVar];
      const isMissing = rawVal === null;
      return {
        day: raw.day,
        label: raw.label,
        asli: rawVal,
        hasilImputasi: impVal,
        titikTambalan: isMissing ? impVal : null,
        isMissing,
      };
    });
  }, [rawRows, imputedRows, selectedVar]);

  // Comparison of all 3 methods specifically on missing days for the selected variable
  const missingComparison = useMemo(() => {
    const linearRows = applyImputationToDataset(rawRows, 'linear');
    const knnRows = applyImputationToDataset(rawRows, 'knn');
    const maRows = applyImputationToDataset(rawRows, 'moving_average');

    return rawRows
      .map((raw, idx) => ({ raw, idx }))
      .filter(({ raw }) => raw[selectedVar] === null)
      .map(({ raw, idx }) => ({
        day: raw.day,
        label: raw.label,
        linear: linearRows[idx][selectedVar],
        knn: knnRows[idx][selectedVar],
        moving_average: maRows[idx][selectedVar],
      }));
  }, [rawRows, selectedVar]);

  const filteredTableRows = useMemo(() => {
    return imputedRows.filter((row) => {
      const hasAnyMissing =
        row.missingFlags.wt ||
        row.missingFlags.sm ||
        row.missingFlags.rf ||
        row.missingFlags.temp;
      if (tableFilter === 'missing' && !hasAnyMissing) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        return (
          String(row.day).includes(q) ||
          row.label.toLowerCase().includes(q) ||
          row.risk.level.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [imputedRows, tableFilter, searchQuery]);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadCsv(reader.result, file.name);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  return (
    <div className="space-y-6">
      {/* Header + Bonus CSV Upload/Export Controls */}
      <section className="rounded-2xl border border-[#DFDDD2] bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
              Fitur Wajib W1 · W2 · W3 + Bonus Ekspor/Unggah CSV
            </span>
            <h2 className="mt-1 text-xl font-extrabold text-stone-900">
              Eksplorasi Data Sensor, Penambalan (Imputasi), & Uji Akurasi
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Dataset aktif:{' '}
              <strong className="text-stone-900">
                {isCustomCsv && customFileName
                  ? customFileName
                  : `Sabangau, Kalimantan Tengah (${summary.totalDays} hari)`}
              </strong>{' '}
              · Total sel hilang: <strong>{summary.totalMissingCells}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 transition hover:bg-stone-50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Unggah CSV Sendiri</span>
            </button>
            {isCustomCsv && (
              <button
                type="button"
                onClick={onResetCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Pakai Data Sabangau</span>
              </button>
            )}
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#2D6A4F]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Ekspor Hasil CSV</span>
            </button>
          </div>
        </div>

        {uploadError && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}
      </section>

      {/* Kontrol Variabel (W1) dan Metode Imputasi (W2) */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#DFDDD2] bg-white p-4 lg:col-span-6">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-500">
            1. Pilih Variabel Sensor (W1)
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {VARIABLES.map((v) => {
              const active = v === selectedVar;
              const stats = summary.variableStats[v];
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => setSelectedVar(v)}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    active
                      ? 'border-[#1B4332] bg-emerald-50/70 ring-1 ring-[#1B4332]'
                      : 'border-stone-200 bg-stone-50/60 hover:bg-stone-100'
                  }`}
                >
                  <div className="text-xs font-bold text-stone-900">
                    {VARIABLE_META[v].short}
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-600">
                    Hilang: <strong>{stats.missingCount}</strong>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-[#DFDDD2] bg-white p-4 lg:col-span-6">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-500">
            2. Pilih Metode Imputasi Aktif (W2)
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {METHODS.map((m) => {
              const active = m === selectedMethod;
              const isBest = m === varEval.bestMethod;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => onSelectMethod(m)}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    active
                      ? 'border-[#1B4332] bg-[#1B4332] text-white'
                      : 'border-stone-200 bg-stone-50/60 text-stone-800 hover:bg-stone-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold">{IMPUTATION_METHOD_NAMES[m]}</span>
                  </div>
                  {isBest && (
                    <span
                      className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? 'bg-emerald-300/20 text-emerald-100'
                          : 'bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      Terbaik utk {meta.short}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Grafik Data Asli vs Hasil Imputasi + Penandaan Titik Hilang (W1 & W2) */}
      <section className="rounded-2xl border border-[#DFDDD2] bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-3 border-b border-stone-100 pb-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-extrabold text-stone-900 sm:text-lg">
              Grafik Deret Waktu: {meta.label}
            </h3>
            <p className="text-xs text-stone-600">{meta.description}</p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: meta.color }} />
              <span>Data Asli ({varStats.knownCount} hari)</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-red-700">
              <span className="h-3 w-3 rounded-full border-2 border-white bg-red-600 ring-1 ring-red-600" />
              <span>Titik Hilang & Hasil Imputasi ({varStats.missingCount} hari)</span>
            </span>
          </div>
        </div>

        {/* Ringkasan Angka Variabel */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-[#FAF9F5] p-3">
            <div className="text-[11px] text-stone-500">Minimum</div>
            <div className="text-sm font-bold text-stone-900">
              {varStats.min.toFixed(3)} {meta.unit}
            </div>
          </div>
          <div className="rounded-xl bg-[#FAF9F5] p-3">
            <div className="text-[11px] text-stone-500">Maksimum</div>
            <div className="text-sm font-bold text-stone-900">
              {varStats.max.toFixed(3)} {meta.unit}
            </div>
          </div>
          <div className="rounded-xl bg-[#FAF9F5] p-3">
            <div className="text-[11px] text-stone-500">Rata-rata</div>
            <div className="text-sm font-bold text-stone-900">
              {varStats.mean.toFixed(3)} {meta.unit}
            </div>
          </div>
          <div className="rounded-xl bg-red-50/70 p-3">
            <div className="text-[11px] text-red-700">Hari Data Hilang</div>
            <div className="text-sm font-bold text-red-900">
              {varStats.missingDays.length > 0
                ? varStats.missingDays.map((d) => `H-${d}`).join(', ')
                : 'Tidak ada'}
            </div>
          </div>
        </div>

        <div className="mt-5 h-[320px] w-full sm:h-[360px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E7E5DC" />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 11, fill: '#57534E' }}
                label={{ value: 'Hari Pengamatan', position: 'insideBottom', offset: -4, fontSize: 11 }}
              />
              <YAxis tick={{ fontSize: 11, fill: '#57534E' }} width={54} />
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #E5E2D9',
                  fontSize: '12px',
                }}
                formatter={(value: unknown, name: string) => {
                  const num = typeof value === 'number' ? value.toFixed(4) : String(value ?? '-');
                  if (name === 'hasilImputasi') return [`${num} ${meta.unit}`, 'Seri Terimputasi'];
                  if (name === 'asli') return [`${num} ${meta.unit}`, 'Data Asli Sensor'];
                  if (name === 'titikTambalan') return [`${num} ${meta.unit}`, 'Hasil Tambalan (Data Hilang)'];
                  return [num, name];
                }}
                labelFormatter={(day) => `Hari Pengamatan ke-${day}`}
              />
              {selectedVar === 'wt' && (
                <ReferenceLine
                  y={WATER_TABLE_THRESHOLD}
                  stroke="#DC2626"
                  strokeDasharray="6 4"
                  label={{
                    value: 'Ambang Kritis -0,4 m (PP 57/2016)',
                    position: 'insideTopRight',
                    fill: '#DC2626',
                    fontSize: 11,
                  }}
                />
              )}
              {varStats.missingDays.map((mDay) => (
                <ReferenceLine
                  key={mDay}
                  x={mDay}
                  stroke="#FCA5A5"
                  strokeDasharray="3 3"
                />
              ))}
              <Line
                type="monotone"
                dataKey="hasilImputasi"
                name="hasilImputasi"
                stroke="#9CA3AF"
                strokeWidth={1.75}
                strokeDasharray="4 4"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="asli"
                name="asli"
                stroke={meta.color}
                strokeWidth={2.25}
                connectNulls={false}
                dot={false}
                isAnimationActive={false}
              />
              <Scatter
                dataKey="titikTambalan"
                name="titikTambalan"
                fill="#DC2626"
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Perbandingan Angka pada Titik yang Hilang */}
        {missingComparison.length > 0 && (
          <div className="mt-5 overflow-x-auto rounded-xl border border-stone-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F5F0] text-stone-700">
                <tr>
                  <th className="px-3.5 py-2.5 font-bold">Hari Hilang ({meta.short})</th>
                  <th className="px-3.5 py-2.5 font-bold">Interpolasi Linier</th>
                  <th className="px-3.5 py-2.5 font-bold">k-NN Temporal (k=3)</th>
                  <th className="px-3.5 py-2.5 font-bold">Rata-rata Bergerak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {missingComparison.map((row) => (
                  <tr key={row.day} className="bg-white">
                    <td className="px-3.5 py-2 font-bold text-red-700">
                      {row.label} (Data Asli Kosong)
                    </td>
                    <td className="px-3.5 py-2 font-mono">
                      {row.linear.toFixed(4)} {meta.unit}
                    </td>
                    <td className="px-3.5 py-2 font-mono">
                      {row.knn.toFixed(4)} {meta.unit}
                    </td>
                    <td className="px-3.5 py-2 font-mono">
                      {row.moving_average.toFixed(4)} {meta.unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Evaluasi Imputasi RMSE & MAPE ~10% (W3) */}
      <section className="rounded-2xl border border-[#DFDDD2] bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-3 border-b border-stone-100 pb-4 sm:flex-row sm:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
              W3 · Uji Akurasi Imputasi (~10% Data Disembunyikan Acak)
            </span>
            <h3 className="mt-1 text-base font-extrabold text-stone-900 sm:text-lg">
              Perbandingan Error RMSE & MAPE Semua Metode
            </h3>
            <p className="text-xs text-stone-600">
              Sekitar 10% nilai diketahui disembunyikan secara acak (seed: {evalSeed}), ditambal kembali, lalu dihitung galatnya terhadap nilai asli.
            </p>
          </div>
          <button
            type="button"
            onClick={onReshuffleEval}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 transition hover:bg-stone-50 sm:self-center"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>Acak Ulang Sampel 10%</span>
          </button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {VARIABLES.map((vKey) => {
            const ev = evaluations[vKey];
            const vMeta = VARIABLE_META[vKey];
            return (
              <div
                key={vKey}
                className={`rounded-xl border p-4 ${
                  vKey === selectedVar
                    ? 'border-[#2D6A4F] bg-emerald-50/30'
                    : 'border-stone-200 bg-[#FAF9F5]'
                }`}
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="font-bold text-stone-900">{vMeta.label}</div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                    <CheckCircle2 className="h-3 w-3" />
                    Terbaik: {IMPUTATION_METHOD_NAMES[ev.bestMethod]}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-stone-200 text-stone-500">
                        <th className="py-1.5 pr-2 font-semibold">Metode</th>
                        <th className="py-1.5 pr-2 font-semibold">RMSE ({vMeta.unit})</th>
                        <th className="py-1.5 font-semibold">MAPE (%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {ev.metrics.map((m) => {
                        const isWinner = m.method === ev.bestMethod;
                        return (
                          <tr key={m.method} className={isWinner ? 'font-bold text-[#1B4332]' : 'text-stone-700'}>
                            <td className="py-1.5 pr-2">{m.methodName}</td>
                            <td className="py-1.5 pr-2 font-mono">{m.rmse.toFixed(4)}</td>
                            <td className="py-1.5 font-mono">
                              {m.mape !== null ? `${m.mape.toFixed(2)}%` : 'N/A (nilai 0)'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="mt-2 text-[11px] text-stone-500">
                  Titik diuji: {ev.metrics[0]?.totalMasked} data
                  {vKey === 'rf'
                    ? ` · MAPE dihitung hanya pada ${ev.metrics[0]?.validMapeCount} titik berhujan (> 0) agar tidak terbagi nol.`
                    : '.'}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tabel Dataset Lengkap (W1) */}
      <section className="rounded-2xl border border-[#DFDDD2] bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-3 border-b border-stone-100 pb-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <TableIcon className="h-5 w-5 text-[#2D6A4F]" />
            <div>
              <h3 className="text-base font-extrabold text-stone-900">
                Tabel Pengamatan Harian & Status Risiko ({filteredTableRows.length} baris)
              </h3>
              <p className="text-xs text-stone-600">
                Sel berlabel merah menunjukkan data asli sensor yang kosong dan sudah ditambal dengan{' '}
                <strong>{IMPUTATION_METHOD_NAMES[selectedMethod]}</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari hari / risiko..."
                className="rounded-xl border border-stone-300 bg-white py-1.5 pr-3 pl-8 text-xs focus:border-[#2D6A4F] focus:outline-none"
              />
            </div>
            <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setTableFilter('all')}
                className={`rounded-lg px-2.5 py-1 font-semibold ${
                  tableFilter === 'all' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
                }`}
              >
                Semua ({imputedRows.length})
              </button>
              <button
                type="button"
                onClick={() => setTableFilter('missing')}
                className={`rounded-lg px-2.5 py-1 font-semibold ${
                  tableFilter === 'missing' ? 'bg-white text-red-700 shadow-xs' : 'text-stone-600'
                }`}
              >
                Ada Data Hilang ({summary.daysWithAnyMissing.length})
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 max-h-[400px] overflow-auto rounded-xl border border-stone-200">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 z-10 bg-[#F6F5F0] text-stone-700">
              <tr>
                <th className="px-3 py-2.5 font-bold">Hari</th>
                <th className="px-3 py-2.5 font-bold">Muka Air (m)</th>
                <th className="px-3 py-2.5 font-bold">Kelembapan (%)</th>
                <th className="px-3 py-2.5 font-bold">Curah Hujan</th>
                <th className="px-3 py-2.5 font-bold">Suhu (°C)</th>
                <th className="px-3 py-2.5 font-bold">Kelas Risiko</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredTableRows.map((row) => (
                <tr key={row.day} className="hover:bg-stone-50/70">
                  <td className="px-3 py-2 font-semibold text-stone-900">{row.label}</td>
                  <td
                    className={`px-3 py-2 font-mono ${
                      row.missingFlags.wt ? 'bg-red-50 font-bold text-red-700' : ''
                    }`}
                  >
                    {row.wt.toFixed(4)}
                    {row.missingFlags.wt && ' *'}
                  </td>
                  <td
                    className={`px-3 py-2 font-mono ${
                      row.missingFlags.sm ? 'bg-red-50 font-bold text-red-700' : ''
                    }`}
                  >
                    {row.sm.toFixed(2)}
                    {row.missingFlags.sm && ' *'}
                  </td>
                  <td
                    className={`px-3 py-2 font-mono ${
                      row.missingFlags.rf ? 'bg-red-50 font-bold text-red-700' : ''
                    }`}
                  >
                    {row.rf.toFixed(4)}
                    {row.missingFlags.rf && ' *'}
                  </td>
                  <td
                    className={`px-3 py-2 font-mono ${
                      row.missingFlags.temp ? 'bg-red-50 font-bold text-red-700' : ''
                    }`}
                  >
                    {row.temp.toFixed(1)}
                    {row.missingFlags.temp && ' *'}
                  </td>
                  <td className="px-3 py-2">
                    <RiskBadge level={row.risk.level} size="sm" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-2 text-[11px] text-stone-500">
          * Tanda bintang dan sorotan merah menandakan sel yang kosong pada dataset asli lalu diisi menggunakan metode {IMPUTATION_METHOD_NAMES[selectedMethod]}.
        </div>
      </section>
    </div>
  );
}
