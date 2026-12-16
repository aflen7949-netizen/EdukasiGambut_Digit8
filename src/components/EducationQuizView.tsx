import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  DatasetSummary,
  ForecastPoint,
  ImputationMethod,
  VariableEvaluation,
  VariableKey,
} from '../types/peat';
import { IMPUTATION_METHOD_NAMES, WATER_TABLE_THRESHOLD } from '../utils/peatMath';
import { buildEducationModules, generateDataDrivenQuiz } from '../utils/educationQuiz';
import { RiskBadge } from './RiskBadge';

interface EducationQuizViewProps {
  summary: DatasetSummary;
  evaluations: Record<VariableKey, VariableEvaluation>;
  forecast: ForecastPoint[];
  selectedMethod: ImputationMethod;
  onNavigate: (tab: 'edukasi' | 'data' | 'proyeksi' | 'metodologi') => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function EducationQuizView({
  summary,
  evaluations,
  forecast,
  selectedMethod,
  onNavigate,
}: EducationQuizViewProps) {
  const modules = useMemo(
    () => buildEducationModules(summary, evaluations, forecast),
    [summary, evaluations, forecast]
  );

  const questions = useMemo(
    () => generateDataDrivenQuiz(summary, evaluations, forecast),
    [summary, evaluations, forecast]
  );

  const [activeModuleId, setActiveModuleId] = useState<string>(modules[0].id);
  const [quizStarted, setQuizStarted] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizFinished, setQuizFinished] = useState(false);

  const activeModule = modules.find((m) => m.id === activeModuleId) ?? modules[0];
  const currentQ = questions[currentIdx];
  const selectedChoice = currentQ ? answers[currentQ.id] : undefined;
  const hasAnsweredCurrent = selectedChoice !== undefined;

  const totalCorrect = useMemo(() => {
    return questions.reduce((acc, q) => {
      return acc + (answers[q.id] === q.correctIndex ? 1 : 0);
    }, 0);
  }, [questions, answers]);

  const scorePercent = Math.round((totalCorrect / questions.length) * 100);
  const wtBest = evaluations.wt.metrics.find((m) => m.method === evaluations.wt.bestMethod)!;
  const lastForecast = forecast[forecast.length - 1];

  function handleSelectOption(optionIndex: number) {
    if (!currentQ || hasAnsweredCurrent) return;
    setAnswers((prev) => ({ ...prev, [currentQ.id]: optionIndex }));
  }

  function handleNextQuestion() {
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((idx) => idx + 1);
    } else {
      setQuizFinished(true);
    }
  }

  function handleRestartQuiz() {
    setAnswers({});
    setCurrentIdx(0);
    setQuizFinished(false);
    setQuizStarted(true);
  }

  return (
    <div className="space-y-8">
      {/* Hero Banner Penyuluhan */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1B4332] via-[#24553F] to-[#2D6A4F] p-6 text-white shadow-lg sm:p-8">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold tracking-wide text-emerald-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Konsep Digit 8 · Penyuluhan Masyarakat Desa Gambut</span>
            </div>
            <h2 className="text-2xl font-extrabold leading-tight sm:text-3xl">
              Belajar Membaca Kondisi Gambut Sabangau Tanpa Bingung Angka Mentah
            </h2>
            <p className="text-sm leading-relaxed text-emerald-50/90 sm:text-base">
              Semua materi dan soal kuis di halaman ini dihitung langsung dari{' '}
              <strong>{summary.totalDays} pengamatan harian</strong> lahan gambut Sabangau
              (dengan metode imputasi aktif:{' '}
              <span className="underline decoration-emerald-300/70">
                {IMPUTATION_METHOD_NAMES[selectedMethod]}
              </span>
              ). Cocok untuk sosialisasi warga dan kader Masyarakat Peduli Api (MPA).
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="#kuis-interaktif"
                onClick={(e) => {
                  e.preventDefault();
                  setQuizStarted(true);
                  document.getElementById('kuis-interaktif')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F4A261] px-4 py-2.5 text-sm font-bold text-[#1C2A21] shadow transition hover:bg-[#f6b179]"
              >
                <HelpCircle className="h-4 w-4" />
                <span>Mulai Kuis Siaga Gambut ({questions.length} Soal)</span>
              </a>
              <button
                type="button"
                onClick={() => onNavigate('data')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <span>Buka Grafik & Uji Imputasi</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Kartu Status Singkat untuk Warga */}
          <div className="rounded-2xl border border-white/15 bg-black/20 p-5 backdrop-blur lg:col-span-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                Kabar Data Sabangau Hari Ini
              </span>
              <RiskBadge level={summary.latestDay.risk.level} size="sm" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white/10 p-3">
                <div className="text-xs text-emerald-100/80">Hari Terakhir (H-{summary.latestDay.day})</div>
                <div className="mt-1 text-lg font-bold">
                  {summary.latestDay.wt.toFixed(2)} m
                </div>
                <div className="text-[11px] text-emerald-100/80">
                  Ambang aman: {WATER_TABLE_THRESHOLD.toFixed(1)} m
                </div>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <div className="text-xs text-emerald-100/80">Di Bawah Ambang</div>
                <div className="mt-1 text-lg font-bold">
                  {summary.belowThresholdDays}/{summary.totalDays} hari
                </div>
                <div className="text-[11px] text-emerald-100/80">
                  ({summary.belowThresholdPct.toFixed(0)}% periode)
                </div>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <div className="text-xs text-emerald-100/80">Penambal Terbaik (WT)</div>
                <div className="mt-1 text-sm font-bold leading-snug">
                  {IMPUTATION_METHOD_NAMES[wtBest.method]}
                </div>
                <div className="text-[11px] text-emerald-100/80">
                  RMSE: {wtBest.rmse.toFixed(4)} m
                </div>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <div className="text-xs text-emerald-100/80">Proyeksi 4 Hari (h+4)</div>
                <div className="mt-1 text-sm font-bold">
                  {lastForecast ? `${lastForecast.wt.toFixed(2)} m` : '-'}
                </div>
                <div className="text-[11px] text-emerald-100/80">
                  Status: {lastForecast?.risk.level ?? '-'}
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-400/15 p-3 text-xs text-amber-100">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>
                <strong>Pesan Aksi ({summary.latestDay.risk.level}):</strong>{' '}
                {summary.latestDay.risk.recommendation}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Bagian 1: Modul Materi Penyuluhan Interaktif */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h3 className="flex items-center gap-2 text-xl font-bold text-[#1B4332]">
              <BookOpen className="h-5 w-5 text-[#2D6A4F]" />
              <span>Materi Penyuluhan Berbasis Data Sabangau</span>
            </h3>
            <p className="text-sm text-stone-600">
              Pilih salah satu kartu di bawah untuk membaca penjelasan ramah warga beserta angka faktual dari dataset.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {modules.map((mod) => {
            const isActive = mod.id === activeModule.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setActiveModuleId(mod.id)}
                className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                  isActive
                    ? 'border-[#2D6A4F] bg-white shadow-md ring-2 ring-[#2D6A4F]/20'
                    : 'border-[#E2DFD5] bg-white/80 hover:border-[#2D6A4F]/50 hover:bg-white'
                }`}
              >
                <div>
                  <span className="inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#1B4332]">
                    {mod.tag}
                  </span>
                  <h4 className="mt-2 text-sm font-bold text-stone-900 group-hover:text-[#1B4332]">
                    {mod.title}
                  </h4>
                </div>
                <div className="mt-4 border-t border-stone-100 pt-2.5">
                  <div className="text-[11px] text-stone-500">{mod.keyStatLabel}</div>
                  <div className="text-xs font-bold text-[#1B4332]">{mod.keyStatValue}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Panel Detail Materi */}
        <div className="rounded-2xl border border-[#DFDDD2] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-stone-100 pb-4 sm:flex-row sm:items-center">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#2D6A4F]">
                {activeModule.tag}
              </span>
              <h4 className="mt-1 text-lg font-extrabold text-stone-900 sm:text-xl">
                {activeModule.title}
              </h4>
              <p className="mt-1 text-sm text-stone-600">{activeModule.subtitle}</p>
            </div>
            <div className="shrink-0 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5">
              <div className="text-[11px] font-medium text-emerald-800">
                {activeModule.keyStatLabel}
              </div>
              <div className="text-sm font-extrabold text-emerald-950">
                {activeModule.keyStatValue}
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-5 md:grid-cols-3">
            <div className="space-y-2.5 md:col-span-2">
              <h5 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Poin Penting untuk Warga
              </h5>
              <ul className="space-y-2">
                {activeModule.summaryPoints.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed text-stone-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2D6A4F]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-900">
                  <Lightbulb className="h-4 w-4 text-amber-600" />
                  <span>Pesan Praktis Desa</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-amber-950">
                  {activeModule.villageTakeaway}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(activeModule.targetTab)}
                className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1B4332] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#2D6A4F]"
              >
                <span>Lihat Bukti Datanya</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Bagian 2: Kuis Interaktif Berbasis Data */}
      <section
        id="kuis-interaktif"
        className="rounded-3xl border border-[#DFDDD2] bg-white p-5 shadow-sm sm:p-8"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-stone-100 pb-5 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
              <Award className="h-3.5 w-3.5" />
              <span>Kuis Interaktif Kader & Warga Gambut</span>
            </div>
            <h3 className="mt-2 text-xl font-extrabold text-stone-900 sm:text-2xl">
              Uji Pemahaman Data Sabangau & Pencegahan Kebakaran
            </h3>
            <p className="mt-1 text-sm text-stone-600">
              Setiap pertanyaan dan kunci jawaban disusun otomatis dari hasil perhitungan dataset yang sedang dimuat.
            </p>
          </div>
          {quizStarted && (
            <button
              type="button"
              onClick={handleRestartQuiz}
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 sm:self-center"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Ulangi Kuis</span>
            </button>
          )}
        </div>

        {!quizStarted ? (
          <div className="mt-6 flex flex-col items-center justify-between gap-6 rounded-2xl bg-[#F8F7F2] p-6 text-center sm:flex-row sm:text-left">
            <div className="space-y-2">
              <h4 className="text-lg font-bold text-stone-900">
                Siap Menguji Pengetahuan Anda? ({questions.length} Soal)
              </h4>
              <p className="max-w-xl text-sm text-stone-600">
                Cocok dikerjakan bersama saat penyuluhan kelompok tani atau pelatihan MPA. Setelah menjawab tiap soal, akan muncul penjelasan singkat berdasarkan grafik dan tabel data Sabangau.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setQuizStarted(true)}
              className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-[#1B4332] px-6 py-3.5 text-sm font-bold text-white shadow transition hover:bg-[#2D6A4F]"
            >
              <span>Mulai Kuis Sekarang</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : quizFinished ? (
          <div className="mt-6 space-y-6">
            <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-amber-50/50 p-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1B4332] text-white shadow">
                <Award className="h-7 w-7" />
              </div>
              <div className="mt-3 text-xs font-bold uppercase tracking-wider text-emerald-800">
                Hasil Evaluasi Penyuluhan
              </div>
              <h4 className="mt-1 text-3xl font-extrabold text-stone-900">
                {totalCorrect} / {questions.length} Benar ({scorePercent}%)
              </h4>
              <p className="mx-auto mt-2 max-w-lg text-sm text-stone-700">
                {scorePercent >= 80
                  ? 'Luar biasa! Anda berhak menyandang predikat Kader Siaga Gambut dan siap menjelaskan kondisi data Sabangau kepada warga.'
                  : scorePercent >= 50
                    ? 'Bagus! Pemahaman dasar sudah kuat. Coba tinjau kembali tab Data & Proyeksi agar makin mahir membaca angka gambut.'
                    : 'Tetap semangat! Silakan baca kembali 4 kartu materi di atas dan lihat grafik data sebelum mencoba ulang.'}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={handleRestartQuiz}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#2D6A4F]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Kerjakan Ulang</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('data')}
                  className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-50"
                >
                  <span>Periksa Grafik & Tabel</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <h5 className="text-sm font-bold text-stone-800">Ringkasan Jawaban Anda</h5>
              <div className="grid gap-3 md:grid-cols-2">
                {questions.map((q, idx) => {
                  const chosen = answers[q.id];
                  const isCorrect = chosen === q.correctIndex;
                  return (
                    <div
                      key={q.id}
                      className={`rounded-xl border p-4 text-sm ${
                        isCorrect
                          ? 'border-emerald-200 bg-emerald-50/50'
                          : 'border-red-200 bg-red-50/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-stone-500">
                          Soal {idx + 1} · {q.topic}
                        </span>
                        {isCorrect ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-red-600" />
                        )}
                      </div>
                      <p className="mt-1 font-semibold text-stone-900">{q.question}</p>
                      <p className="mt-2 text-xs text-stone-700">
                        <strong>Jawaban Benar:</strong> {q.options[q.correctIndex]}
                      </p>
                      <p className="mt-1 text-xs text-stone-600">{q.explanation}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-600">
                <span>
                  Pertanyaan {currentIdx + 1} dari {questions.length} ·{' '}
                  <span className="text-[#1B4332]">{currentQ.topic}</span>
                </span>
                <span>Skor sementara: {totalCorrect} benar</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-200">
                <div
                  className="h-full rounded-full bg-[#2D6A4F] transition-all duration-300"
                  style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Question Card */}
            <div className="rounded-2xl border border-stone-200 bg-[#FAF9F5] p-5 sm:p-6">
              <div className="mb-2 inline-block rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-600 shadow-xs">
                Sumber data: {currentQ.sourceHint}
              </div>
              <h4 className="text-base font-bold leading-snug text-stone-900 sm:text-lg">
                {currentQ.question}
              </h4>

              <div className="mt-4 grid gap-2.5">
                {currentQ.options.map((opt, idx) => {
                  const isChosen = selectedChoice === idx;
                  const isCorrect = idx === currentQ.correctIndex;

                  let btnStyle =
                    'border-stone-200 bg-white text-stone-800 hover:border-[#2D6A4F] hover:bg-emerald-50/40';
                  if (hasAnsweredCurrent) {
                    if (isCorrect) {
                      btnStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                    } else if (isChosen && !isCorrect) {
                      btnStyle = 'border-red-400 bg-red-50 text-red-900';
                    } else {
                      btnStyle = 'border-stone-200 bg-white/60 text-stone-400';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={hasAnsweredCurrent}
                      onClick={() => handleSelectOption(idx)}
                      className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm transition ${btnStyle}`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                          hasAnsweredCurrent && isCorrect
                            ? 'bg-emerald-600 text-white'
                            : hasAnsweredCurrent && isChosen && !isCorrect
                              ? 'bg-red-500 text-white'
                              : 'bg-stone-100 text-stone-700'
                        }`}
                      >
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="flex-1">{opt}</span>
                      {hasAnsweredCurrent && isCorrect && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                      )}
                      {hasAnsweredCurrent && isChosen && !isCorrect && (
                        <XCircle className="h-5 w-5 shrink-0 text-red-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              {hasAnsweredCurrent && (
                <div className="mt-5 flex flex-col justify-between gap-4 rounded-xl border border-emerald-200 bg-white p-4 sm:flex-row sm:items-center">
                  <div className="space-y-1 text-sm">
                    <div
                      className={`font-bold ${
                        selectedChoice === currentQ.correctIndex
                          ? 'text-emerald-800'
                          : 'text-red-700'
                      }`}
                    >
                      {selectedChoice === currentQ.correctIndex
                        ? 'Benar! Penjelasan dari data:'
                        : 'Kurang tepat. Mari cek datanya:'}
                    </div>
                    <p className="text-stone-700">{currentQ.explanation}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#2D6A4F]"
                  >
                    <span>
                      {currentIdx + 1 < questions.length ? 'Soal Berikutnya' : 'Lihat Skor Akhir'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
