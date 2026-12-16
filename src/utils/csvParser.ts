import { RawObservation } from '../types/peat';

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseLocaleNumber(raw: string | undefined): number | null {
  if (raw === undefined) return null;
  const cleaned = raw.trim().replace(/^"|"$/g, '');
  if (
    cleaned === '' ||
    cleaned.toUpperCase() === 'NA' ||
    cleaned.toUpperCase() === 'NAN' ||
    cleaned.toUpperCase() === 'NULL' ||
    cleaned === '-'
  ) {
    return null;
  }
  const normalized = cleaned.includes(',') && !cleaned.includes('.')
    ? cleaned.replace(',', '.')
    : cleaned;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  const normalizedHeaders = headers.map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]/g, '')
  );
  for (const candidate of candidates) {
    const idx = normalizedHeaders.findIndex((h) => h.includes(candidate));
    if (idx !== -1) return idx;
  }
  return -1;
}

export function parsePeatCsv(csvText: string): RawObservation[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    throw new Error('File CSV harus memiliki baris header dan minimal 1 baris data.');
  }

  const headers = splitCsvLine(lines[0]);
  const dayIdx = findColumnIndex(headers, ['day', 'hari', 'tanggal', 'date', 'no']);
  const tempIdx = findColumnIndex(headers, ['temperature', 'temp', 'suhu']);
  const wtIdx = findColumnIndex(headers, ['watertable', 'wt', 'mukaair', 'tma']);
  const smIdx = findColumnIndex(headers, ['soilmoisture', 'sm', 'kelembapan', 'kelengasan']);
  const rfIdx = findColumnIndex(headers, ['rainfall', 'rf', 'rain', 'curahhujan', 'hujan']);

  if (wtIdx === -1 || smIdx === -1 || rfIdx === -1 || tempIdx === -1) {
    throw new Error(
      'Kolom wajib tidak ditemukan. Pastikan CSV memiliki kolom Water Table (WT), Soil Moisture (SM), Rainfall (Rf), dan Temperature (Temp).'
    );
  }

  const rows: RawObservation[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const rawDay = dayIdx !== -1 ? cols[dayIdx] : String(i);
    const parsedDayNum = parseLocaleNumber(rawDay);
    const day = parsedDayNum !== null ? Math.round(parsedDayNum) : i;
    const label =
      dayIdx !== -1 && parsedDayNum === null && rawDay
        ? rawDay
        : `Hari ${day}`;

    rows.push({
      day,
      label,
      wt: parseLocaleNumber(cols[wtIdx]),
      sm: parseLocaleNumber(cols[smIdx]),
      rf: parseLocaleNumber(cols[rfIdx]),
      temp: parseLocaleNumber(cols[tempIdx]),
    });
  }

  return rows;
}

export function exportAnalyzedCsv(
  imputed: Array<{
    day: number;
    label: string;
    wt: number;
    sm: number;
    rf: number;
    temp: number;
    risk: { level: string };
    missingFlags: { wt: boolean; sm: boolean; rf: boolean; temp: boolean };
  }>,
  forecast: Array<{
    day: number;
    label: string;
    wt: number;
    smBaseline: number;
    rfBaseline: number;
    risk: { level: string };
  }>
): string {
  const header = [
    'Day',
    'Label',
    'Type',
    'Water_Table_m',
    'Soil_Moisture_pct',
    'Rainfall',
    'Temperature_C',
    'Risk_Class',
    'Imputed_Columns',
  ].join(',');

  const obsLines = imputed.map((row) => {
    const flags = (['wt', 'sm', 'rf', 'temp'] as const)
      .filter((k) => row.missingFlags[k])
      .map((k) => k.toUpperCase())
      .join('|');
    return [
      row.day,
      `"${row.label}"`,
      'Observasi_Imputasi',
      row.wt.toFixed(6),
      row.sm.toFixed(4),
      row.rf.toFixed(6),
      row.temp.toFixed(2),
      row.risk.level,
      `"${flags || 'Tidak ada'}"`,
    ].join(',');
  });

  const forecastLines = forecast.map((pt) =>
    [
      pt.day,
      `"${pt.label}"`,
      'Proyeksi_h4',
      pt.wt.toFixed(6),
      pt.smBaseline.toFixed(4),
      pt.rfBaseline.toFixed(6),
      '',
      pt.risk.level,
      '"Proyeksi Regresi Linier"',
    ].join(',')
  );

  return [header, ...obsLines, ...forecastLines].join('\n');
}
