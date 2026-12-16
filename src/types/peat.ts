export type VariableKey = 'wt' | 'sm' | 'rf' | 'temp';

export type ImputationMethod = 'linear' | 'knn' | 'moving_average';

export type ForecastMethod = 'linear_regression' | 'exponential_smoothing';

export type RiskLevel = 'Rendah' | 'Sedang' | 'Tinggi' | 'Ekstrem';

export interface RawObservation {
  day: number;
  label: string;
  wt: number | null;
  sm: number | null;
  rf: number | null;
  temp: number | null;
}

export interface RiskAssessment {
  level: RiskLevel;
  score: number;
  ruleMatched: string;
  summary: string;
  recommendation: string;
}

export interface ImputedObservation {
  day: number;
  label: string;
  wt: number;
  sm: number;
  rf: number;
  temp: number;
  missingFlags: Record<VariableKey, boolean>;
  risk: RiskAssessment;
}

export interface ImputationEvalMetric {
  method: ImputationMethod;
  methodName: string;
  rmse: number;
  mape: number | null;
  validMapeCount: number;
  totalMasked: number;
}

export interface VariableEvaluation {
  variable: VariableKey;
  metrics: ImputationEvalMetric[];
  bestMethod: ImputationMethod;
}

export interface ForecastPoint {
  step: number;
  day: number;
  label: string;
  wt: number;
  wtExpSmoothing: number;
  smBaseline: number;
  rfBaseline: number;
  risk: RiskAssessment;
}

export interface VariableStats {
  variable: VariableKey;
  knownCount: number;
  missingCount: number;
  missingDays: number[];
  min: number;
  max: number;
  mean: number;
}

export interface DatasetSummary {
  totalDays: number;
  totalMissingCells: number;
  daysWithAnyMissing: number[];
  belowThresholdDays: number;
  belowThresholdPct: number;
  riskCounts: Record<RiskLevel, number>;
  latestDay: ImputedObservation;
  worstWtDay: ImputedObservation;
  variableStats: Record<VariableKey, VariableStats>;
}
