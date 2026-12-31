import Papa from 'papaparse';
import type { CategorySummary, ColumnKind, ColumnProfile, DatasetProfile } from '../../types';

export const CSV_LIMITS = { maxBytes: 10 * 1024 * 1024, maxRows: 50000, maxColumns: 100, maxCells: 2500000 } as const;

const MISSING = new Set(['', 'null', 'undefined', 'na', 'n/a', 'nan']);
const BOOLEAN_VALUES = new Set(['true', 'false', 'yes', 'no', '0', '1']);

function isMissing(value: unknown) { return value == null || MISSING.has(String(value).trim().toLowerCase()); }
function asString(value: unknown) { return value == null ? '' : String(value).trim(); }
function isFiniteNumeric(value: string) { return value !== '' && Number.isFinite(Number(value)); }
function isDateLike(value: string) { const timestamp = Date.parse(value); return value.length >= 6 && Number.isFinite(timestamp) && /[-/:]/.test(value); }

function inferKind(values: string[]): ColumnKind {
  const present = values.filter((value) => !isMissing(value));
  if (!present.length) return 'unknown';
  if (present.every((value) => isFiniteNumeric(value))) return 'number';
  if (present.every((value) => BOOLEAN_VALUES.has(value.toLowerCase()))) return 'boolean';
  if (present.filter(isDateLike).length / present.length >= 0.8) return 'datetime';
  return 'categorical';
}

function summarizeCategories(values: string[], total: number): CategorySummary[] {
  const counts = new Map<string, number>();
  values.filter((value) => !isMissing(value)).forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([value, count]) => ({ value, count, percentage: total ? count / total : 0 }));
}

function summarizeNumeric(values: string[]): ColumnProfile['numeric'] {
  const numbers = values.filter((value) => !isMissing(value)).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (!numbers.length) return undefined;
  const mean = numbers.reduce((sum, value) => sum + value, 0) / numbers.length;
  const variance = numbers.reduce((sum, value) => sum + (value - mean) ** 2, 0) / numbers.length;
  return { min: numbers[0], max: numbers[numbers.length - 1], mean, median: numbers[Math.floor(numbers.length / 2)], stdDev: Math.sqrt(variance) };
}

export function profileRows(headers: string[], rows: Record<string, string>[], fileName: string, delimiter = ','): DatasetProfile {
  const rowCount = rows.length;
  const columns = headers.map((name) => {
    const values = rows.map((row) => asString(row[name]));
    const present = values.filter((value) => !isMissing(value));
    const uniqueCount = new Set(present).size;
    const kind = inferKind(values);
    const isIdentifier = uniqueCount >= Math.max(10, rowCount * 0.9) && rowCount > 10;
    const isConstant = uniqueCount <= 1 && rowCount > 0;
    const isHighCardinality = kind === 'categorical' && uniqueCount >= Math.max(20, rowCount * 0.5);
    return { name, kind, uniqueCount, missingCount: rowCount - present.length, missingPercentage: rowCount ? (rowCount - present.length) / rowCount : 0, isIdentifier, isConstant, isHighCardinality, numeric: kind === 'number' ? summarizeNumeric(values) : undefined, categories: kind !== 'number' ? summarizeCategories(values, rowCount) : undefined } satisfies ColumnProfile;
  });
  const fingerprints = new Set<string>();
  let duplicateRowCount = 0;
  rows.forEach((row) => { const fingerprint = JSON.stringify(headers.map((header) => row[header] ?? '')); if (fingerprints.has(fingerprint)) duplicateRowCount += 1; fingerprints.add(fingerprint); });
  const missingCount = columns.reduce((sum, column) => sum + column.missingCount, 0);
  const potentialIdentifierColumns = columns.filter((column) => column.isIdentifier).map((column) => column.name);
  const constantColumns = columns.filter((column) => column.isConstant).map((column) => column.name);
  const highCardinalityColumns = columns.filter((column) => column.isHighCardinality).map((column) => column.name);
  const warnings = [
    ...(missingCount ? [`${missingCount.toLocaleString()} missing values need a preprocessing decision.`] : []),
    ...(potentialIdentifierColumns.length ? [`Potential identifier columns: ${potentialIdentifierColumns.join(', ')}.`] : []),
    ...(constantColumns.length ? [`Constant columns contain no learning signal: ${constantColumns.join(', ')}.`] : []),
    ...(highCardinalityColumns.length ? [`High-cardinality categoricals may expand the feature space: ${highCardinalityColumns.join(', ')}.`] : []),
    ...(duplicateRowCount ? [`${duplicateRowCount} duplicate rows detected; duplicate handling is explicit in preprocessing.`] : []),
  ];
  return { fileName, delimiter, rowCount, columnCount: headers.length, missingCount, duplicateRowCount, numericalColumnCount: columns.filter((column) => column.kind === 'number').length, categoricalColumnCount: columns.filter((column) => column.kind === 'categorical').length, booleanColumnCount: columns.filter((column) => column.kind === 'boolean').length, datetimeColumnCount: columns.filter((column) => column.kind === 'datetime').length, potentialIdentifierColumns, constantColumns, highCardinalityColumns, columns, classDistribution: [], warnings };
}

export interface ParsedCsv { headers: string[]; rows: Record<string, string>[]; delimiter: string; profile: DatasetProfile; }

export function parseCsvText(text: string, fileName: string): ParsedCsv {
  const bytes = new TextEncoder().encode(text).byteLength;
  if (bytes > CSV_LIMITS.maxBytes) throw new Error('This CSV is larger than the 10 MB browser limit.');
  if (!text.trim()) throw new Error('The CSV is empty. Add a header row and at least one data row.');
  const firstLine = Papa.parse<string[]>(text, { preview: 1, header: false, skipEmptyLines: false }).data[0] ?? [];
  const rawHeaders = firstLine.map((header) => asString(header));
  if (!rawHeaders.length || rawHeaders.every((header) => !header)) throw new Error('The CSV is missing a header row.');
  const normalizedHeaders = rawHeaders.map((header) => header || 'unnamed_column');
  const duplicates = normalizedHeaders.filter((header, index) => normalizedHeaders.indexOf(header) !== index);
  if (duplicates.length) throw new Error(`Duplicate column names are not supported: ${[...new Set(duplicates)].join(', ')}.`);
  const result = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: 'greedy', dynamicTyping: false, worker: false, transformHeader: (header) => asString(header) });
  if (result.errors.length) {
    const firstError = result.errors[0];
    throw new Error(`Could not parse row ${firstError.row ?? 'unknown'}: ${firstError.message}.`);
  }
  const rows = result.data.map((row) => Object.fromEntries(normalizedHeaders.map((header) => [header, asString(row[header])]))) as Record<string, string>[];
  if (!rows.length) throw new Error('The CSV has headers but no data rows.');
  if (rows.length > CSV_LIMITS.maxRows) throw new Error(`This CSV has more than ${CSV_LIMITS.maxRows.toLocaleString()} rows.`);
  if (normalizedHeaders.length > CSV_LIMITS.maxColumns) throw new Error(`This CSV has more than ${CSV_LIMITS.maxColumns} columns.`);
  if (rows.length * normalizedHeaders.length > CSV_LIMITS.maxCells) throw new Error('This CSV exceeds the total cell safety limit.');
  const profile = profileRows(normalizedHeaders, rows, fileName, result.meta.delimiter || ',');
  return { headers: normalizedHeaders, rows, delimiter: result.meta.delimiter || ',', profile };
}

export function withTargetDistribution(profile: DatasetProfile, rows: Record<string, string>[], targetColumn: string): DatasetProfile {
  const column = profile.columns.find((candidate) => candidate.name === targetColumn);
  return { ...profile, classDistribution: column ? summarizeCategories(rows.map((row) => row[targetColumn] ?? ''), rows.length) : [] };
}
