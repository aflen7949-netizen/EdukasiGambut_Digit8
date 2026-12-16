import {
  DatasetSummary,
  ForecastMethod,
  ForecastPoint,
  ImputationEvalMetric,
  ImputationMethod,
  ImputedObservation,
  RawObservation,
  RiskAssessment,
  RiskLevel,
  VariableEvaluation,
  VariableKey,
  VariableStats,
} from '../types/peat';

export const WATER_TABLE_THRESHOLD = -0.4; // PP No. 57 Tahun 2016 (-0.4 m)

export const VARIABLE_META: Record<
  VariableKey,
  { label: string; short: string; unit: string; color: string; description: string }
> = {
  wt: {
    label: 'Muka Air Tanah (WT)',
    short: 'Muka Air',
    unit: 'm',
    color: '#0F766E',
    description: 'Kedalaman air tanah gambut relatif terhadap permukaan (nilai negatif = di bawah permukaan).',
  },
  sm: {
    label: 'Kelembapan Tanah (SM)',
    short: 'Kelembapan',
    unit: '%',
    color: '#2563EB',
    description: 'Persentase kandungan air pada lapisan gambut permukaan.',
  },
  rf: {
    label: 'Curah Hujan (Rf)',
    short: 'Curah Hujan',
    unit: 'unit',
    color: '#0284C7',
    description: 'Intensitas hujan harian yang membasahi lahan gambut.',
  },
  temp: {
    label: 'Suhu Permukaan (Temp)',
    short: 'Suhu',
    unit: '°C',
    color: '#D97706',
    description: 'Suhu udara/permukaan harian di stasiun pemantauan Sabangau.',
  },
};

export const IMPUTATION_METHOD_NAMES: Record<ImputationMethod, string> = {
  linear: 'Interpolasi Linier',
  knn: 'k-NN Temporal (k = 3)',
  moving_average: 'Rata-rata Bergerak (jendela ±3)',
};

export const RISK_RULES_DOC: Array<{
  level: RiskLevel;
  condition: string;
  meaning: string;
  recommendation: string;
  badgeClass: string;
  accentColor: string;
}> = [
  {
    level: 'Rendah',
    condition: 'WT > -0,40 m (aman PP 57/2016) ATAU (-0,55 m < WT <= -0,40 m, SM >= 55%, dan Rf > 0)',
    meaning: 'Gambut masih basah atau berada di atas batas regulasi -0,40 m.',
    recommendation:
      'Jaga sekat kanal tetap tertutup agar air tertahan dan terus pantau papan ukur air mingguan.',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    accentColor: '#15803D',
  },
  {
    level: 'Sedang',
    condition: '-0,70 m < WT <= -0,40 m dengan Kelembapan Tanah (SM) >= 45% (dan tidak terbantu hujan tinggi)',
    meaning: 'Muka air turun melewati batas kritis -0,40 m, lapisan atas mulai mengering.',
    recommendation:
      'Larang pembukaan lahan dengan cara membakar dan periksa kebocoran sekat kanal di sekitar kebun.',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    accentColor: '#D97706',
  },
  {
    level: 'Tinggi',
    condition: '(-0,90 m < WT <= -0,70 m dan SM >= 25%) ATAU (WT <= -0,40 m dan 25% <= SM < 45%)',
    meaning: 'Gambut cukup kering dan mudah tersulut percikan api atau bara tersembunyi.',
    recommendation:
      'Aktifkan piket patroli harian Masyarakat Peduli Api (MPA), larang api terbuka total, dan siapkan selang/pompa.',
    badgeClass: 'bg-orange-100 text-orange-950 border-orange-300',
    accentColor: '#EA580C',
  },
  {
    level: 'Ekstrem',
    condition: 'WT <= -0,90 m ATAU (WT <= -0,40 m dan SM < 25%)',
    meaning: 'Kekeringan gambut parah; api bisa menjalar di bawah permukaan dan sangat sulit dipadamkan.',
    recommendation:
      'Tetapkan siaga darurat desa, lakukan pembasahan (rewetting) prioritas di zona rawan, dan lapor cepat ke BPBD/Manggala Agni.',
    badgeClass: 'bg-red-100 text-red-950 border-red-300',
    accentColor: '#DC2626',
  },
];

export function classifyRisk(wt: number, sm: number, rf: number): RiskAssessment {
  if (wt <= -0.9 || (wt <= WATER_TABLE_THRESHOLD && sm < 25)) {
    const rule = RISK_RULES_DOC[3];
    return {
      level: 'Ekstrem',
      score: 4,
      ruleMatched:
        wt <= -0.9
          ? `WT (${wt.toFixed(2)} m) <= -0,90 m`
          : `WT <= -0,40 m dan SM (${sm.toFixed(1)}%) < 25%`,
      summary: rule.meaning,
      recommendation: rule.recommendation,
    };
  }

  if (wt <= -0.7 || (wt <= WATER_TABLE_THRESHOLD && sm < 45)) {
    const rule = RISK_RULES_DOC[2];
    return {
      level: 'Tinggi',
      score: 3,
      ruleMatched:
        wt <= -0.7
          ? `WT (${wt.toFixed(2)} m) <= -0,70 m`
          : `WT <= -0,40 m dan SM (${sm.toFixed(1)}%) < 45%`,
      summary: rule.meaning,
      recommendation: rule.recommendation,
    };
  }

  if (wt <= WATER_TABLE_THRESHOLD) {
    if (wt > -0.55 && sm >= 55 && rf > 0) {
      const rule = RISK_RULES_DOC[0];
      return {
        level: 'Rendah',
        score: 1,
        ruleMatched: `WT (${wt.toFixed(2)} m) > -0,55 m, SM >= 55%, dan ada hujan`,
        summary: rule.meaning,
        recommendation: rule.recommendation,
      };
    }
    const rule = RISK_RULES_DOC[1];
    return {
      level: 'Sedang',
      score: 2,
      ruleMatched: `WT (${wt.toFixed(2)} m) <= -0,40 m dengan SM (${sm.toFixed(1)}%) >= 45%`,
      summary: rule.meaning,
      recommendation: rule.recommendation,
    };
  }

  const rule = RISK_RULES_DOC[0];
  return {
    level: 'Rendah',
    score: 1,
    ruleMatched: `WT (${wt.toFixed(2)} m) > -0,40 m (Memenuhi PP No. 57/2016)`,
    summary: rule.meaning,
    recommendation: rule.recommendation,
  };
}

export function imputeLinear(values: Array<number | null>): number[] {
  const n = values.length;
  const out = new Array<number>(n);
  const knownIndices: number[] = [];

  for (let i = 0; i < n; i++) {
    if (values[i] !== null) knownIndices.push(i);
  }
  if (knownIndices.length === 0) return new Array<number>(n).fill(0);

  for (let i = 0; i < n; i++) {
    const val = values[i];
    if (val !== null) {
      out[i] = val;
      continue;
    }

    let left = -1;
    let right = -1;
    for (let j = i - 1; j >= 0; j--) {
      if (values[j] !== null) {
        left = j;
        break;
      }
    }
    for (let j = i + 1; j < n; j++) {
      if (values[j] !== null) {
        right = j;
        break;
      }
    }

    if (left !== -1 && right !== -1) {
      const ratio = (i - left) / (right - left);
      out[i] = (values[left] as number) + ratio * ((values[right] as number) - (values[left] as number));
    } else if (left !== -1) {
      out[i] = values[left] as number;
    } else {
      out[i] = values[right] as number;
    }
  }

  return out;
}

export function imputeKNN(values: Array<number | null>, k = 3): number[] {
  const n = values.length;
  const known: Array<{ idx: number; val: number }> = [];
  for (let i = 0; i < n; i++) {
    if (values[i] !== null) known.push({ idx: i, val: values[i] as number });
  }
  if (known.length === 0) return new Array<number>(n).fill(0);

  return values.map((val, i) => {
    if (val !== null) return val;
    const neighbors = [...known]
      .sort((a, b) => Math.abs(a.idx - i) - Math.abs(b.idx - i))
      .slice(0, Math.min(k, known.length));

    let weightSum = 0;
    let valueSum = 0;
    for (const nb of neighbors) {
      const dist = Math.max(1, Math.abs(nb.idx - i));
      const w = 1 / dist;
      weightSum += w;
      valueSum += w * nb.val;
    }
    return valueSum / weightSum;
  });
}

export function imputeMovingAverage(values: Array<number | null>, radius = 3): number[] {
  const n = values.length;
  const knownIndices: number[] = [];
  for (let i = 0; i < n; i++) {
    if (values[i] !== null) knownIndices.push(i);
  }
  if (knownIndices.length === 0) return new Array<number>(n).fill(0);

  return values.map((val, i) => {
    if (val !== null) return val;
    let sum = 0;
    let count = 0;
    for (let j = Math.max(0, i - radius); j <= Math.min(n - 1, i + radius); j++) {
      if (values[j] !== null) {
        sum += values[j] as number;
        count++;
      }
    }
    if (count > 0) return sum / count;

    // Fallback to nearest known value if local window is completely empty
    let nearest = knownIndices[0];
    for (const idx of knownIndices) {
      if (Math.abs(idx - i) < Math.abs(nearest - i)) nearest = idx;
    }
    return values[nearest] as number;
  });
}

export function applyImputationMethod(
  values: Array<number | null>,
  method: ImputationMethod,
  nonNegative = false
): number[] {
  let result: number[];
  if (method === 'linear') result = imputeLinear(values);
  else if (method === 'knn') result = imputeKNN(values, 3);
  else result = imputeMovingAverage(values, 3);

  return nonNegative ? result.map((v) => Math.max(0, v)) : result;
}

export function applyImputationToDataset(
  rows: RawObservation[],
  method: ImputationMethod
): ImputedObservation[] {
  const wtArr = applyImputationMethod(rows.map((r) => r.wt), method, false);
  const smArr = applyImputationMethod(rows.map((r) => r.sm), method, true);
  const rfArr = applyImputationMethod(rows.map((r) => r.rf), method, true);
  const tempArr = applyImputationMethod(rows.map((r) => r.temp), method, false);

  return rows.map((row, idx) => {
    const wt = wtArr[idx];
    const sm = smArr[idx];
    const rf = rfArr[idx];
    const temp = tempArr[idx];
    return {
      day: row.day,
      label: row.label,
      wt,
      sm,
      rf,
      temp,
      missingFlags: {
        wt: row.wt === null,
        sm: row.sm === null,
        rf: row.rf === null,
        temp: row.temp === null,
      },
      risk: classifyRisk(wt, sm, rf),
    };
  });
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function evaluateImputationMethods(
  rows: RawObservation[],
  seed = 20261216
): Record<VariableKey, VariableEvaluation> {
  const variables: VariableKey[] = ['wt', 'sm', 'rf', 'temp'];
  const methods: ImputationMethod[] = ['linear', 'knn', 'moving_average'];
  const output = {} as Record<VariableKey, VariableEvaluation>;

  variables.forEach((variable, varOffset) => {
    const series = rows.map((r) => r[variable]);
    const knownIndices: number[] = [];
    series.forEach((v, idx) => {
      if (v !== null) knownIndices.push(idx);
    });

    const rng = mulberry32(seed + varOffset * 997);
    const shuffled = [...knownIndices];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const hideCount = Math.max(5, Math.round(knownIndices.length * 0.1));
    const hiddenIndices = shuffled.slice(0, hideCount);
    const maskedSeries = [...series];
    hiddenIndices.forEach((idx) => {
      maskedSeries[idx] = null;
    });

    const nonNegative = variable === 'sm' || variable === 'rf';
    const metrics: ImputationEvalMetric[] = methods.map((method) => {
      const imputed = applyImputationMethod(maskedSeries, method, nonNegative);
      let sqErrSum = 0;
      let pctErrSum = 0;
      let validMapeCount = 0;

      for (const idx of hiddenIndices) {
        const actual = series[idx] as number;
        const pred = imputed[idx];
        const err = actual - pred;
        sqErrSum += err * err;
        if (Math.abs(actual) > 1e-6) {
          pctErrSum += (Math.abs(err) / Math.abs(actual)) * 100;
          validMapeCount++;
        }
      }

      const rmse = Math.sqrt(sqErrSum / hiddenIndices.length);
      const mape = validMapeCount > 0 ? pctErrSum / validMapeCount : null;

      return {
        method,
        methodName: IMPUTATION_METHOD_NAMES[method],
        rmse,
        mape,
        validMapeCount,
        totalMasked: hiddenIndices.length,
      };
    });

    const best = [...metrics].sort((a, b) => a.rmse - b.rmse)[0];
    output[variable] = {
      variable,
      metrics,
      bestMethod: best.method,
    };
  });

  return output;
}

export function forecastWaterTable(
  imputed: ImputedObservation[],
  windowSize = 14,
  horizon = 4,
  primaryMethod: ForecastMethod = 'linear_regression'
): {
  points: ForecastPoint[];
  slopePerDay: number;
  intercept: number;
  windowUsed: number;
} {
  const n = imputed.length;
  const k = Math.max(4, Math.min(windowSize, n));
  const slice = imputed.slice(n - k);

  // Ordinary Least Squares on x = 0..k-1
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < k; i++) {
    sumX += i;
    sumY += slice[i].wt;
    sumXY += i * slice[i].wt;
    sumXX += i * i;
  }
  const denom = k * sumXX - sumX * sumX;
  const slope = denom !== 0 ? (k * sumXY - sumX * sumY) / denom : 0;
  const intercept = (sumY - slope * sumX) / k;

  // Simple Exponential Smoothing baseline (alpha = 0.35)
  const alpha = 0.35;
  let level = slice[0].wt;
  for (let i = 1; i < k; i++) {
    level = alpha * slice[i].wt + (1 - alpha) * level;
  }

  // Recent 7-day baseline for SM & Rf used to evaluate projected risk
  const recent7 = imputed.slice(Math.max(0, n - 7));
  const avgSm = recent7.reduce((acc, r) => acc + r.sm, 0) / recent7.length;
  const avgRf = recent7.reduce((acc, r) => acc + r.rf, 0) / recent7.length;

  const lastDay = imputed[n - 1]?.day ?? n;
  const points: ForecastPoint[] = [];

  for (let step = 1; step <= horizon; step++) {
    const wtLinear = intercept + slope * (k - 1 + step);
    const wtChosen = primaryMethod === 'linear_regression' ? wtLinear : level;
    const day = lastDay + step;
    points.push({
      step,
      day,
      label: `Hari ${day} (h+${step})`,
      wt: wtChosen,
      wtExpSmoothing: level,
      smBaseline: avgSm,
      rfBaseline: avgRf,
      risk: classifyRisk(wtChosen, avgSm, avgRf),
    });
  }

  return {
    points,
    slopePerDay: slope,
    intercept,
    windowUsed: k,
  };
}

export function summarizeDataset(
  raw: RawObservation[],
  imputed: ImputedObservation[]
): DatasetSummary {
  const vars: VariableKey[] = ['wt', 'sm', 'rf', 'temp'];
  const variableStats = {} as Record<VariableKey, VariableStats>;
  let totalMissingCells = 0;
  const daysMissingSet = new Set<number>();

  for (const v of vars) {
    const knownVals: number[] = [];
    const missingDays: number[] = [];
    raw.forEach((r) => {
      const val = r[v];
      if (val === null) {
        missingDays.push(r.day);
        daysMissingSet.add(r.day);
        totalMissingCells++;
      } else {
        knownVals.push(val);
      }
    });
    const sum = knownVals.reduce((a, b) => a + b, 0);
    variableStats[v] = {
      variable: v,
      knownCount: knownVals.length,
      missingCount: missingDays.length,
      missingDays,
      min: knownVals.length ? Math.min(...knownVals) : 0,
      max: knownVals.length ? Math.max(...knownVals) : 0,
      mean: knownVals.length ? sum / knownVals.length : 0,
    };
  }

  const riskCounts: Record<RiskLevel, number> = {
    Rendah: 0,
    Sedang: 0,
    Tinggi: 0,
    Ekstrem: 0,
  };

  let belowThresholdDays = 0;
  let worstWtDay = imputed[0];

  for (const row of imputed) {
    riskCounts[row.risk.level]++;
    if (row.wt <= WATER_TABLE_THRESHOLD) belowThresholdDays++;
    if (row.wt < worstWtDay.wt) worstWtDay = row;
  }

  return {
    totalDays: raw.length,
    totalMissingCells,
    daysWithAnyMissing: Array.from(daysMissingSet).sort((a, b) => a - b),
    belowThresholdDays,
    belowThresholdPct: imputed.length ? (belowThresholdDays / imputed.length) * 100 : 0,
    riskCounts,
    latestDay: imputed[imputed.length - 1],
    worstWtDay,
    variableStats,
  };
}
