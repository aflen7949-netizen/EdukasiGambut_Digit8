import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Compass,
  GraduationCap,
  Trees,
} from 'lucide-react';
import { DataImputationView } from './components/DataImputationView';
import { EducationQuizView } from './components/EducationQuizView';
import { ForecastRiskView } from './components/ForecastRiskView';
import { MethodologyView } from './components/MethodologyView';
import {
  ForecastMethod,
  ImputationMethod,
  RawObservation,
} from './types/peat';
import { exportAnalyzedCsv, parsePeatCsv } from './utils/csvParser';
import {
  applyImputationToDataset,
  evaluateImputationMethods,
  forecastWaterTable,
  summarizeDataset,
} from './utils/peatMath';

type TabKey = 'edukasi' | 'data' | 'proyeksi' | 'metodologi';

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('edukasi');
  const [rawRows, setRawRows] = useState<RawObservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isCustomCsv, setIsCustomCsv] = useState(false);
  const [customFileName, setCustomFileName] = useState<string | null>(null);

  const [selectedMethod, setSelectedMethod] = useState<ImputationMethod>('linear');
  const [evalSeed, setEvalSeed] = useState<number>(20261216);
  const [forecastWindow, setForecastWindow] = useState<number>(14);
  const [forecastMethod, setForecastMethod] = useState<ForecastMethod>('linear_regression');

  async function loadDefaultSabangau() {
    try {
      setLoading(true);
      setLoadError(null);
      setUploadError(null);
      const res = await fetch('/data/sabangau.csv');
      if (!res.ok) throw new Error(`Gagal memuat dataset (${res.status})`);
      const text = await res.text();
      const parsed = parsePeatCsv(text);
      setRawRows(parsed);
      setIsCustomCsv(false);
      setCustomFileName(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat dataset Sabangau.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDefaultSabangau();
  }, []);

  const imputedRows = useMemo(
    () => (rawRows.length > 0 ? applyImputationToDataset(rawRows, selectedMethod) : []),
    [rawRows, selectedMethod]
  );

  const evaluations = useMemo(
    () => (rawRows.length > 0 ? evaluateImputationMethods(rawRows, evalSeed) : null),
    [rawRows, evalSeed]
  );

  const summary = useMemo(
    () => (rawRows.length > 0 && imputedRows.length > 0 ? summarizeDataset(rawRows, imputedRows) : null),
    [rawRows, imputedRows]
  );

  const forecastResult = useMemo(
    () =>
      imputedRows.length > 0
        ? forecastWaterTable(imputedRows, forecastWindow, 4, forecastMethod)
        : null,
    [imputedRows, forecastWindow, forecastMethod]
  );

  function handleUploadCsv(csvText: string, fileName: string) {
    try {
      setUploadError(null);
      const parsed = parsePeatCsv(csvText);
      setRawRows(parsed);
      setIsCustomCsv(true);
      setCustomFileName(fileName);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Format CSV tidak valid.'
      );
    }
  }

  function handleExportCsv() {
    if (!imputedRows.length || !forecastResult) return;
    const csvContent = exportAnalyzedCsv(imputedRows, forecastResult.points);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hasil-analisis-gambut-${selectedMethod}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const navItems: Array<{ key: TabKey; label: string; shortLabel: string; icon: typeof GraduationCap }> = [
    { key: 'edukasi', label: 'Edukasi & Kuis', shortLabel: 'Kuis', icon: GraduationCap },
    { key: 'data', label: 'Data & Imputasi (W1–W3)', shortLabel: 'Data', icon: BarChart3 },
    { key: 'proyeksi', label: 'Proyeksi & Risiko (W4–W5)', shortLabel: 'Risiko', icon: Compass },
    { key: 'metodologi', label: 'Metodologi (W6)', shortLabel: 'Info', icon: BookOpen },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F0]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#E2DFD5] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B4332] text-white shadow-xs">
              <Trees className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-extrabold tracking-tight text-stone-900 sm:text-base">
                  Siaga Gambut Sabangau
                </h1>
                <span className="hidden rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900 sm:inline-block">
                  Digit 8 · Kuis & Edukasi
                </span>
              </div>
              <p className="text-[11px] text-stone-500">
                Penyuluhan Risiko Kebakaran Lahan Gambut Berbasis Data
              </p>
            </div>
          </div>

          <nav className="hidden items-center gap-1.5 md:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? 'bg-[#1B4332] text-white shadow-xs'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Mobile Tab Bar */}
        <div className="grid grid-cols-4 border-t border-stone-100 bg-white md:hidden">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-bold ${
                  active ? 'border-b-2 border-[#1B4332] text-[#1B4332]' : 'text-stone-500'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {loading ? (
          <div className="rounded-2xl border border-[#DFDDD2] bg-white p-10 text-center text-sm text-stone-600">
            Memuat 192 pengamatan harian Sabangau...
          </div>
        ) : loadError || !summary || !evaluations || !forecastResult ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-900">
            {loadError ?? 'Terjadi kesalahan saat memproses data.'}
          </div>
        ) : (
          <>
            {activeTab === 'edukasi' && (
              <EducationQuizView
                summary={summary}
                evaluations={evaluations}
                forecast={forecastResult.points}
                selectedMethod={selectedMethod}
                onNavigate={(tab) => {
                  setActiveTab(tab);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activeTab === 'data' && (
              <DataImputationView
                rawRows={rawRows}
                imputedRows={imputedRows}
                summary={summary}
                evaluations={evaluations}
                selectedMethod={selectedMethod}
                onSelectMethod={setSelectedMethod}
                evalSeed={evalSeed}
                onReshuffleEval={() => setEvalSeed((s) => s + 137)}
                isCustomCsv={isCustomCsv}
                customFileName={customFileName}
                onUploadCsv={handleUploadCsv}
                onResetCsv={() => {
                  void loadDefaultSabangau();
                }}
                onExportCsv={handleExportCsv}
                uploadError={uploadError}
              />
            )}

            {activeTab === 'proyeksi' && (
              <ForecastRiskView
                imputedRows={imputedRows}
                summary={summary}
                forecast={forecastResult.points}
                slopePerDay={forecastResult.slopePerDay}
                windowSize={forecastWindow}
                onWindowSizeChange={setForecastWindow}
                forecastMethod={forecastMethod}
                onForecastMethodChange={setForecastMethod}
              />
            )}

            {activeTab === 'metodologi' && <MethodologyView />}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E2DFD5] bg-white py-5">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 px-4 text-xs text-stone-500 sm:flex-row sm:items-center sm:px-6">
          <div>
            <strong>Siaga Gambut Sabangau</strong> · Konsep Digit 8 (Kuis & Edukasi Gambut) · UAS Sistem Informasi Kehutanan
          </div>
          <div>
            Simulasi edukatif berbasis dataset Sabangau (192 hari) · <strong>Bukan alat peringatan dini resmi</strong>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
