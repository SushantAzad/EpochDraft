import type { WorkspaceDataset } from './types';

export interface CombinationResult {
  headers: string[];
  rows: Record<string, string>[];
  details: {
    leftRows: number;
    rightRows: number;
    outputRows: number;
    unmatchedLeft: number;
    unmatchedRight: number;
    manyToMany: boolean;
  };
  python: string;
}

export function concatenateDatasets(datasets: WorkspaceDataset[], includeSource = true): CombinationResult {
  if (datasets.length < 2) throw new Error('Select at least two datasets to concatenate.');
  const headers = [...new Set(datasets.flatMap((dataset) => dataset.headers))];
  const outputHeaders = includeSource ? [...headers, '_source_dataset'] : headers;
  const rows = datasets.flatMap((dataset) => dataset.rows.map((row) => ({ ...Object.fromEntries(headers.map((header) => [header, row[header] ?? ''])), ...(includeSource ? { _source_dataset: dataset.displayName } : {}) })));
  return { headers: outputHeaders, rows, details: { leftRows: datasets[0].rows.length, rightRows: datasets.slice(1).reduce((sum, dataset) => sum + dataset.rows.length, 0), outputRows: rows.length, unmatchedLeft: 0, unmatchedRight: 0, manyToMany: false }, python: `df = pd.concat([${datasets.map((dataset) => `load_csv(${JSON.stringify(dataset.originalFileName)})`).join(', ')}], ignore_index=True, sort=False)${includeSource ? "\ndf['_source_dataset'] = source_names" : ''}` };
}

export function joinDatasets(left: WorkspaceDataset, right: WorkspaceDataset, keys: string[], how: 'inner' | 'left' | 'right' | 'outer', suffixes: [string, string] = ['_left', '_right']): CombinationResult {
  if (!keys.length || keys.some((key) => !left.headers.includes(key) || !right.headers.includes(key))) throw new Error('Select at least one join key that exists in both datasets.');
  const rightNonKeys = right.headers.filter((header) => !keys.includes(header));
  const outputHeaders = [...left.headers, ...rightNonKeys.map((header) => left.headers.includes(header) ? `${header}${suffixes[1]}` : header)];
  const rightIndex = new Map<string, Record<string, string>[]>();
  right.rows.forEach((row) => { const key = JSON.stringify(keys.map((name) => row[name] ?? '')); rightIndex.set(key, [...(rightIndex.get(key) ?? []), row]); });
  const leftKeys = new Set<string>();
  const rows: Record<string, string>[] = [];
  left.rows.forEach((leftRow) => {
    const key = JSON.stringify(keys.map((name) => leftRow[name] ?? ''));
    leftKeys.add(key);
    const matches = rightIndex.get(key) ?? [];
    if (matches.length) matches.forEach((rightRow) => rows.push({ ...leftRow, ...Object.fromEntries(rightNonKeys.map((header) => [left.headers.includes(header) ? `${header}${suffixes[1]}` : header, rightRow[header] ?? ''])) }));
    else if (how === 'left' || how === 'outer') rows.push({ ...leftRow, ...Object.fromEntries(rightNonKeys.map((header) => [left.headers.includes(header) ? `${header}${suffixes[1]}` : header, ''])) });
  });
  if (how === 'right' || how === 'outer') right.rows.forEach((rightRow) => { const key = JSON.stringify(keys.map((name) => rightRow[name] ?? '')); if (!leftKeys.has(key)) rows.push({ ...Object.fromEntries(left.headers.map((header) => [header, rightRow[header] ?? ''])), ...Object.fromEntries(rightNonKeys.map((header) => [left.headers.includes(header) ? `${header}${suffixes[1]}` : header, rightRow[header] ?? ''])) }); });
  const leftCounts = new Map<string, number>(); left.rows.forEach((row) => { const key = JSON.stringify(keys.map((name) => row[name] ?? '')); leftCounts.set(key, (leftCounts.get(key) ?? 0) + 1); });
  const rightCounts = new Map<string, number>(); right.rows.forEach((row) => { const key = JSON.stringify(keys.map((name) => row[name] ?? '')); rightCounts.set(key, (rightCounts.get(key) ?? 0) + 1); });
  const manyToMany = [...leftCounts.keys()].some((key) => (leftCounts.get(key) ?? 0) > 1 && (rightCounts.get(key) ?? 0) > 1);
  return { headers: outputHeaders, rows, details: { leftRows: left.rows.length, rightRows: right.rows.length, outputRows: rows.length, unmatchedLeft: [...leftCounts.keys()].filter((key) => !rightCounts.has(key)).length, unmatchedRight: [...rightCounts.keys()].filter((key) => !leftCounts.has(key)).length, manyToMany }, python: `left = load_csv(${JSON.stringify(left.originalFileName)})\nright = load_csv(${JSON.stringify(right.originalFileName)})\ndf = left.merge(right, on=${JSON.stringify(keys)}, how=${JSON.stringify(how)}, suffixes=${JSON.stringify(suffixes)})` };
}
