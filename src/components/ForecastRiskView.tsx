import { useMemo } from 'react';
import { CalendarClock, ShieldCheck, TrendingDown, TrendingUp } from 'lucide-react';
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
  ForecastMethod,
  ForecastPoint,
  ImputedObservation,
} from '../types/peat';
import { RISK_RULES_DOC, WATER_TABLE_THRESHOLD } from '../utils/peatMath';
import { RiskBadge } from './RiskBadge';

interface ForecastRiskViewProps {
  imputedRows: ImputedObservation[];
  summary: DatasetSummary;
  forecast: ForecastPoint[];
  slopePerDay: number;
  windowSize: number;
  onWindowSizeChange: (n: number) => void;
  forecastMethod: ForecastMethod;
  onForecastMethodChange: (m: ForecastMethod) => void;
}

export function ForecastRiskView({
  imputedRows,
  summary,
  forecast,
  slopePerDay,
  windowSize,
  onWindowSizeChange,
  forecastMethod,
  onForecastMethodChange,
}: ForecastRiskViewProps) {
  const chartData = useMemo(() => {
    const recent = imputedRows.slice(Math.max(0, imputedRows.length - 28));
    const observedPoints = recent.map((r) => ({
      day: r.day,
      observasi: r.wt,
      proyeksi: r.day === recent[recent.length - 1].day ? r.wt : null,
      proyeksiTitik: null as number | null,
    }));
    const forecastPoints = forecast.map((pt) => ({
      day: pt.day,
      observasi: null as number | null,
      proyeksi: pt.wt,
      proyeksiTitik: pt.wt,
    }));
    return [...observedPoints, ...forecastPoints];
  }, [imputedRows, forecast]);

  const trendText =
    slopePerDay < -0.001
      ? `Menurun (${(slopePerDay * 100).toFixed(2)} cm/hari — gambut makin mengering)`
      : slopePerDay > 0.001
        ? `Naik (+${(slopePerDay * 100).toFixed(2)} cm/hari — gambut membaik/membasah)`
        : 'Relatif mendatar/stabil';

  return (
    <div className="space-y-6">
      {/* W4: Proyeksi Sederhana h = 4 */}
      <section className="rounded-2xl border border-[#DFDDD2] bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-stone-100 pb-4 lg:flex-row lg:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
              Fitur Wajib W4 · Proyeksi Muka Air Tanah (h = 4 Langkah)
            </span>
            <h2 className="mt-1 text-xl font-extrabold text-stone-900">
              Perkiraan Muka Air Tanah 4 Hari ke Depan
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Memproyeksikan posisi muka air tanah setelah Hari {summary.latestDay.day} memakai metode deret waktu sederhana.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-[#FAF9F5] p-3 text-xs">
            <div>
              <label className="block font-bold text-stone-700">Metode Proyeksi</label>
              <select
                value={forecastMethod}
                onChange={(e) => onForecastMethodChange(e.target.value as ForecastMethod)}
                className="mt-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-800"
              >
                <option value="linear_regression">Regresi Linier ({windowSize} titik terakhir)</option>
                <option value="exponential_smoothing">Exponential Smoothing (α = 0,35)</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-stone-700">
                Jendela Data (N = {windowSize} hari)
              </label>
              <input
                type="range"
                min={7}
                max={30}
                value={windowSize}
                onChange={(e) => onWindowSizeChange(Number(e.target.value))}
                className="mt-2 w-36 accent-[#1B4332]"
              />
            </div>
          </div>
        </div>

        {/* Penjelasan Pilihan Metode */}
        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-sm text-stone-700 lg:col-span-5">
            <div className="flex items-center gap-2 font-bold text-[#1B4332]">
              {slopePerDay < 0 ? (
                <TrendingDown className="h-4 w-4 text-red-600" />
              ) : (
                <TrendingUp className="h-4 w-4 text-emerald-700" />
              )}
              <span>Mengapa Memilih Regresi Linier N Titik Terakhir?</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed">
              <strong>Regresi Linier dari {windowSize} hari terakhir</strong> dipilih sebagai metode utama karena muka air gambut berubah perlahan mengikuti musim kemarau atau hujan dalam jangka pendek. Metode ini langsung menangkap arah kemiringan tren (<em>slope</em>), mudah dijelaskan kepada kader masyarakat desa sebagai garis arah naik/turunnya air parit, dan jauh lebih ringan dibanding ARIMA/LSTM.
            </p>
            <div className="mt-3 rounded-lg bg-white/90 px-3 py-2 text-xs">
              <strong>Kecenderungan saat ini:</strong> {trendText}
            </div>
          </div>

          <div className="h-[260px] w-full lg:col-span-7">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5DC" />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: '#57534E' }}
                  label={{ value: 'Hari Pengamatan & Proyeksi', position: 'insideBottom', offset: -4, fontSize: 11 }}
                />
                <YAxis tick={{ fontSize: 11, fill: '#57534E' }} width={52} domain={['auto', 'auto']} />
                <Tooltip
                  formatter={(value: unknown, name: string) => {
                    const num = typeof value === 'number' ? value.toFixed(4) : '-';
                    if (name === 'observasi') return [`${num} m`, 'Data Terakhir'];
                    return [`${num} m`, 'Proyeksi WT'];
                  }}
                  labelFormatter={(day) => `Hari ke-${day}`}
                />
                <ReferenceLine
                  y={WATER_TABLE_THRESHOLD}
                  stroke="#DC2626"
                  strokeDasharray="6 4"
                  label={{
                    value: 'Ambang -0,4 m',
                    position: 'insideTopRight',
                    fill: '#DC2626',
                    fontSize: 11,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="observasi"
                  name="observasi"
                  stroke="#0F766E"
                  strokeWidth={2.25}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="proyeksi"
                  name="proyeksi"
                  stroke="#EA580C"
                  strokeWidth={2.25}
                  strokeDasharray="5 4"
                  dot={false}
                  isAnimationActive={false}
                />
                <Scatter
                  dataKey="proyeksiTitik"
                  name="proyeksiTitik"
                  fill="#EA580C"
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Kartu 4 Langkah Proyeksi */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {forecast.map((pt) => (
            <div
              key={pt.step}
              className="rounded-xl border border-stone-200 bg-[#FAF9F5] p-4"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-stone-600">
                  <CalendarClock className="h-3.5 w-3.5 text-[#2D6A4F]" />
                  {pt.label}
                </span>
                <RiskBadge level={pt.risk.level} size="sm" />
              </div>
              <div className="mt-2 text-xl font-extrabold text-stone-900">
                {pt.wt.toFixed(3)} m
              </div>
              <div className="mt-1 text-[11px] text-stone-500">
                Baseline SM 7h: {pt.smBaseline.toFixed(1)}% · Exp. Smooth: {pt.wtExpSmoothing.toFixed(3)} m
              </div>
              <p className="mt-2 text-xs leading-relaxed text-stone-700">
                {pt.risk.recommendation}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* W5: Klasifikasi Risiko & Aturan Transparan */}
      <section className="rounded-2xl border border-[#DFDDD2] bg-white p-5 shadow-xs sm:p-6">
        <div className="border-b border-stone-100 pb-4">
          <span className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
            Fitur Wajib W5 · Klasifikasi Risiko Kebakaran 4 Kelas
          </span>
          <h2 className="mt-1 flex items-center gap-2 text-xl font-extrabold text-stone-900">
            <ShieldCheck className="h-5 w-5 text-[#2D6A4F]" />
            <span>Aturan Penentuan Kelas Risiko & Tindakan Masyarakat</span>
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Aturan disusun secara transparan berbasis ambang regulasi muka air gambut kritis{' '}
            <strong>−0,40 m (PP No. 57 Tahun 2016)</strong>, dipadukan dengan Kelembapan Tanah (SM) dan Curah Hujan (Rf).
          </p>
        </div>

        {/* Ringkasan Distribusi Hari di Dataset */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {RISK_RULES_DOC.map((rule) => {
            const count = summary.riskCounts[rule.level];
            const pct = summary.totalDays > 0 ? (count / summary.totalDays) * 100 : 0;
            return (
              <div
                key={rule.level}
                className="rounded-xl border border-stone-200 bg-[#FAF9F5] p-3.5"
              >
                <div className="flex items-center justify-between">
                  <RiskBadge level={rule.level} size="sm" />
                  <span className="text-xs font-bold text-stone-500">{pct.toFixed(1)}%</span>
                </div>
                <div className="mt-2 text-2xl font-extrabold text-stone-900">
                  {count} <span className="text-xs font-medium text-stone-500">hari</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Tabel Aturan Transparan + Rekomendasi Tindakan */}
        <div className="mt-5 overflow-x-auto rounded-xl border border-stone-200">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#F6F5F0] text-stone-700">
              <tr>
                <th className="px-4 py-3 font-bold">Kelas Risiko</th>
                <th className="px-4 py-3 font-bold">Aturan Keputusan (Transparan)</th>
                <th className="px-4 py-3 font-bold">Arti Kondisi Lapangan</th>
                <th className="px-4 py-3 font-bold">Rekomendasi Tindakan Desa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {RISK_RULES_DOC.map((rule) => (
                <tr key={rule.level} className="bg-white align-top">
                  <td className="px-4 py-3">
                    <RiskBadge level={rule.level} size="md" />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-stone-800">{rule.condition}</td>
                  <td className="px-4 py-3 text-xs leading-relaxed text-stone-700">
                    {rule.meaning}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium leading-relaxed text-stone-900">
                    {rule.recommendation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
