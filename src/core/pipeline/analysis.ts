import type { DatasetProfile } from '../../types';
import type { StatisticalColumnReport, StatisticalReport } from './types';

const missingValues = new Set(['', 'null', 'undefined', 'na', 'n/a', 'nan']);
const isMissing = (value: string | undefined) => value == null || missingValues.has(value.trim().toLowerCase());
const numericValues = (values: string[]) => values.filter((value) => !isMissing(value)).map(Number).filter(Number.isFinite);
const quantile = (values: number[], fraction: number) => {
  if (!values.length) return 0;
  const position = (values.length - 1) * fraction;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  return values[lower] + ((values[upper] - values[lower]) * (position - lower));
};

function mode(values: string[]) {
  const counts = new Map<string, number>();
  values.filter((value) => !isMissing(value)).forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

function numericalReport(values: number[]): StatisticalColumnReport['numerical'] {
  if (!values.length) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance = values.reduce((sum, value) => sum + ((value - mean) ** 2), 0) / values.length;
  const standardDeviation = Math.sqrt(variance);
  const firstQuartile = quantile(sorted, 0.25);
  const thirdQuartile = quantile(sorted, 0.75);
  const interquartileRange = thirdQuartile - firstQuartile;
  const lowerFence = firstQuartile - (1.5 * interquartileRange);
  const upperFence = thirdQuartile + (1.5 * interquartileRange);
  const skewness = standardDeviation ? values.reduce((sum, value) => sum + (((value - mean) / standardDeviation) ** 3), 0) / values.length : null;
  return {
    mean,
    median: quantile(sorted, 0.5),
    minimum: sorted[0],
    maximum: sorted[sorted.length - 1],
    range: sorted[sorted.length - 1] - sorted[0],
    variance,
    standardDeviation,
    firstQuartile,
    thirdQuartile,
    interquartileRange,
    skewness,
    outlierCount: values.filter((value) => value < lowerFence || value > upperFence).length,
  };
}

function categories(values: string[]) {
  const counts = new Map<string, number>();
  values.filter((value) => !isMissing(value)).forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  const total = values.length || 1;
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([value, count]) => ({ value, count, percentage: count / total }));
}

function pearson(left: number[], right: number[]) {
  if (left.length < 2 || left.length !== right.length) return null;
  const leftMean = left.reduce((sum, value) => sum + value, 0) / left.length;
  const rightMean = right.reduce((sum, value) => sum + value, 0) / right.length;
  const numerator = left.reduce((sum, value, index) => sum + ((value - leftMean) * (right[index] - rightMean)), 0);
  const leftDenominator = Math.sqrt(left.reduce((sum, value) => sum + ((value - leftMean) ** 2), 0));
  const rightDenominator = Math.sqrt(right.reduce((sum, value) => sum + ((value - rightMean) ** 2), 0));
  return leftDenominator && rightDenominator ? numerator / (leftDenominator * rightDenominator) : null;
}

export function createStatisticalReport(headers: string[], rows: Record<string, string>[], profile: DatasetProfile, id?: string): StatisticalReport {
  const columns = headers.map((name) => {
    const values = rows.map((row) => row[name] ?? '');
    const present = values.filter((value) => !isMissing(value));
    const numbers = numericValues(values);
    return {
      name,
      kind: profile.columns.find((column) => column.name === name)?.kind ?? 'unknown',
      count: present.length,
      missingCount: values.length - present.length,
      missingPercentage: values.length ? (values.length - present.length) / values.length : 0,
      uniqueCount: new Set(present).size,
      mode: mode(values),
      numerical: numbers.length === present.length && numbers.length ? numericalReport(numbers) : undefined,
      categories: numbers.length === present.length ? undefined : categories(values),
    } satisfies StatisticalColumnReport;
  });
  const numericColumns = columns.filter((column) => column.numerical).map((column) => column.name);
  const correlations: StatisticalReport['correlations'] = [];
  for (let leftIndex = 0; leftIndex < numericColumns.length; leftIndex += 1) {
    for (let rightIndex = leftIndex + 1; rightIndex < numericColumns.length; rightIndex += 1) {
      const leftName = numericColumns[leftIndex];
      const rightName = numericColumns[rightIndex];
      const pairs = rows.map((row) => [Number(row[leftName]), Number(row[rightName])] as const).filter(([left, right]) => Number.isFinite(left) && Number.isFinite(right));
      const coefficient = pearson(pairs.map(([left]) => left), pairs.map(([, right]) => right));
      if (coefficient != null) correlations.push({ left: leftName, right: rightName, coefficient });
    }
  }
  return {
    reportVersion: 1,
    generatedAt: new Date().toISOString(),
    dataset: { id, filename: profile.fileName, rows: rows.length, columns: headers.length, missingCells: profile.missingCount, duplicateRows: profile.duplicateRowCount, approximateMemoryBytes: rows.reduce((sum, row) => sum + headers.reduce((rowSum, header) => rowSum + (row[header]?.length ?? 0) * 2, 0), 0) },
    columns,
    correlations,
  };
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character] ?? character));

export function statisticalReportHtml(report: StatisticalReport) {
  const rows = report.columns.map((column) => `<tr><td>${escapeHtml(column.name)}</td><td>${column.kind}</td><td>${column.count}</td><td>${column.missingCount}</td><td>${column.uniqueCount}</td><td>${column.numerical ? column.numerical.mean.toFixed(4) : escapeHtml(column.mode ?? '—')}</td><td>${column.numerical ? column.numerical.outlierCount : '—'}</td></tr>`).join('');
  const correlations = report.correlations.sort((a, b) => Math.abs(b.coefficient) - Math.abs(a.coefficient)).slice(0, 12).map((item) => `<li><code>${escapeHtml(item.left)}</code> ↔ <code>${escapeHtml(item.right)}</code>: ${item.coefficient.toFixed(4)}</li>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EpochDraft statistical report — ${escapeHtml(report.dataset.filename)}</title><style>body{font-family:system-ui,sans-serif;color:#17221f;background:#eef2ef;margin:0;padding:32px}main{max-width:1100px;margin:auto;background:#f8faf7;border:1px solid #d5dfda;padding:28px}h1{margin-top:0}table{width:100%;border-collapse:collapse;margin-top:18px}th,td{padding:9px;border-bottom:1px solid #d5dfda;text-align:left;font-size:14px}th{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#5e6d67}code{font-family:ui-monospace,monospace}aside{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}aside div{border:1px solid #d5dfda;padding:12px;background:#fff}strong{display:block;font-size:20px}</style></head><body><main><p>EpochDraft · local statistical report</p><h1>${escapeHtml(report.dataset.filename)}</h1><aside><div><span>Rows</span><strong>${report.dataset.rows.toLocaleString()}</strong></div><div><span>Columns</span><strong>${report.dataset.columns}</strong></div><div><span>Missing cells</span><strong>${report.dataset.missingCells.toLocaleString()}</strong></div><div><span>Duplicate rows</span><strong>${report.dataset.duplicateRows.toLocaleString()}</strong></div></aside><h2>Column statistics</h2><table><thead><tr><th>Column</th><th>Kind</th><th>Present</th><th>Missing</th><th>Unique</th><th>Mean / mode</th><th>Outliers</th></tr></thead><tbody>${rows}</tbody></table><h2>Largest correlations</h2><ul>${correlations || '<li>No valid numeric pairs.</li>'}</ul><p>Generated locally by EpochDraft at ${escapeHtml(report.generatedAt)}. Correlation is descriptive, not causal.</p></main></body></html>`;
}
