import type { OperationImpact, OperationRecord, OperationResult } from './types';

const missingValues = new Set(['', 'null', 'undefined', 'na', 'n/a', 'nan']);
const isMissing = (value: string | undefined) => value == null || missingValues.has(value.trim().toLowerCase());
const cloneRows = (rows: Record<string, string>[]) => rows.map((row) => ({ ...row }));
const pythonString = (value: string) => JSON.stringify(value);

function baseImpact(headers: string[], rows: Record<string, string>[], nextHeaders: string[], nextRows: Record<string, string>[], columnsAffected: string[], details: string): OperationImpact {
  const missing = (data: Record<string, string>[], fields: string[]) => data.reduce((sum, row) => sum + fields.filter((field) => isMissing(row[field])).length, 0);
  return { rowsBefore: rows.length, rowsAfter: nextRows.length, columnsBefore: headers.length, columnsAfter: nextHeaders.length, rowsAffected: Math.abs(rows.length - nextRows.length), columnsAffected, missingBefore: missing(rows, headers), missingAfter: missing(nextRows, nextHeaders), details };
}

function valuesFor(rows: Record<string, string>[], column: string) { return rows.map((row) => row[column] ?? '').filter((value) => !isMissing(value)); }
function fillValue(rows: Record<string, string>[], column: string, strategy: string, constantValue: string) {
  if (strategy === 'constant') return constantValue;
  const values = valuesFor(rows, column);
  if (!values.length) return constantValue;
  if (strategy === 'mean' || strategy === 'median') {
    const numbers = values.map(Number).filter(Number.isFinite).sort((a, b) => a - b);
    if (!numbers.length) return values[0];
    if (strategy === 'mean') return String(numbers.reduce((sum, value) => sum + value, 0) / numbers.length);
    const middle = Math.floor(numbers.length / 2);
    return String(numbers.length % 2 ? numbers[middle] : (numbers[middle - 1] + numbers[middle]) / 2);
  }
  const counts = new Map<string, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  return [...counts.entries()].sort((left, right) => right[1] - left[1])[0][0];
}

function filterPredicate(row: Record<string, string>, parameters: Record<string, unknown>) {
  const column = String(parameters.column ?? '');
  const operator = String(parameters.operator ?? 'equals');
  const expected = String(parameters.value ?? '');
  const actual = row[column] ?? '';
  const numericActual = Number(actual);
  const numericExpected = Number(expected);
  switch (operator) {
    case 'not_equals': return actual !== expected;
    case 'greater_than': return Number.isFinite(numericActual) && Number.isFinite(numericExpected) && numericActual > numericExpected;
    case 'less_than': return Number.isFinite(numericActual) && Number.isFinite(numericExpected) && numericActual < numericExpected;
    case 'between': return Number.isFinite(numericActual) && Number.isFinite(numericExpected) && numericActual <= numericExpected && numericActual <= Number(parameters.maximum);
    case 'contains': return actual.toLowerCase().includes(expected.toLowerCase());
    case 'missing': return isMissing(actual);
    case 'not_missing': return !isMissing(actual);
    default: return actual === expected;
  }
}

export function applyCleaningOperation(headers: string[], rows: Record<string, string>[], type: string, parameters: Record<string, unknown>): OperationResult {
  const nextHeaders = [...headers];
  let nextRows = cloneRows(rows);
  let affectedColumns: string[] = [];
  let details = 'No rows or columns changed.';
  let python = '# No operation selected.';
  if (type === 'remove_duplicates') {
    const keys = Array.isArray(parameters.columns) && parameters.columns.length ? parameters.columns.map(String) : headers;
    const seen = new Set<string>();
    const keep = String(parameters.keep ?? 'first');
    if (keep === 'last') nextRows = [...nextRows].reverse().filter((row) => { const key = JSON.stringify(keys.map((column) => row[column] ?? '')); if (seen.has(key)) return false; seen.add(key); return true; }).reverse();
    else nextRows = nextRows.filter((row) => { const key = JSON.stringify(keys.map((column) => row[column] ?? '')); if (seen.has(key)) return false; seen.add(key); return true; });
    affectedColumns = keys;
    details = `Removed ${rows.length - nextRows.length} duplicate rows using ${keys.join(', ')}.`;
    python = `df = df.drop_duplicates(subset=${JSON.stringify(keys)}, keep=${pythonString(keep)})`;
  } else if (type === 'fill_missing') {
    const columns = Array.isArray(parameters.columns) ? parameters.columns.map(String) : headers;
    const strategy = String(parameters.strategy ?? 'mean');
    const constantValue = String(parameters.constantValue ?? 'missing');
    columns.forEach((column) => { const replacement = fillValue(nextRows, column, strategy, constantValue); nextRows.forEach((row) => { if (isMissing(row[column])) row[column] = replacement; }); });
    affectedColumns = columns;
    details = `Filled missing values in ${columns.length} column${columns.length === 1 ? '' : 's'} using ${strategy}.`;
    python = `for column in ${JSON.stringify(columns)}:\n    df[column] = df[column].fillna(${strategy === 'constant' ? pythonString(constantValue) : `df[column].${strategy}()`})`;
  } else if (type === 'drop_columns') {
    const columns = Array.isArray(parameters.columns) ? parameters.columns.map(String).filter((column) => headers.includes(column)) : [];
    columns.forEach((column) => nextHeaders.splice(nextHeaders.indexOf(column), 1));
    nextRows = nextRows.map((row) => Object.fromEntries(nextHeaders.map((header) => [header, row[header] ?? ''])));
    affectedColumns = columns;
    details = `Dropped ${columns.length} column${columns.length === 1 ? '' : 's'}.`;
    python = `df = df.drop(columns=${JSON.stringify(columns)})`;
  } else if (type === 'rename_column') {
    const from = String(parameters.from ?? '');
    const to = String(parameters.to ?? '').trim();
    if (!headers.includes(from) || !to || headers.includes(to)) throw new Error('Choose an existing column and a new, unique name.');
    nextHeaders[nextHeaders.indexOf(from)] = to;
    nextRows = nextRows.map((row) => { const renamed = { ...row, [to]: row[from] ?? '' }; delete renamed[from]; return Object.fromEntries(nextHeaders.map((header) => [header, renamed[header] ?? ''])); });
    affectedColumns = [from, to];
    details = `Renamed ${from} to ${to}.`;
    python = `df = df.rename(columns={${pythonString(from)}: ${pythonString(to)}})`;
  } else if (type === 'replace_values') {
    const column = String(parameters.column ?? '');
    const from = String(parameters.from ?? '');
    const to = String(parameters.to ?? '');
    let count = 0;
    nextRows.forEach((row) => { if (row[column] === from) { row[column] = to; count += 1; } });
    affectedColumns = [column];
    details = `Replaced ${count} value${count === 1 ? '' : 's'} in ${column}.`;
    python = `df[${pythonString(column)}] = df[${pythonString(column)}].replace({${pythonString(from)}: ${pythonString(to)}})`;
  } else if (type === 'trim_whitespace' || type === 'lowercase' || type === 'uppercase') {
    const columns = Array.isArray(parameters.columns) ? parameters.columns.map(String) : headers;
    columns.forEach((column) => nextRows.forEach((row) => { const value = row[column] ?? ''; row[column] = type === 'trim_whitespace' ? value.trim() : type === 'lowercase' ? value.toLowerCase() : value.toUpperCase(); }));
    affectedColumns = columns;
    details = `${type.replace('_', ' ')} applied to ${columns.length} column${columns.length === 1 ? '' : 's'}.`;
    const method = type === 'trim_whitespace' ? 'str.strip()' : type === 'lowercase' ? 'str.lower()' : 'str.upper()';
    python = `for column in ${JSON.stringify(columns)}:\n    df[column] = df[column].astype("string").${method}`;
  } else if (type === 'round_numeric') {
    const columns = Array.isArray(parameters.columns) ? parameters.columns.map(String) : [];
    const decimals = Number(parameters.decimals ?? 2);
    columns.forEach((column) => nextRows.forEach((row) => { const value = Number(row[column]); if (Number.isFinite(value)) row[column] = value.toFixed(decimals); }));
    affectedColumns = columns;
    details = `Rounded ${columns.length} numeric column${columns.length === 1 ? '' : 's'} to ${decimals} decimals.`;
    python = `df[${JSON.stringify(columns)}] = df[${JSON.stringify(columns)}].round(${decimals})`;
  } else if (type === 'filter_rows') {
    const before = nextRows.length;
    nextRows = nextRows.filter((row) => filterPredicate(row, parameters));
    details = `Kept ${nextRows.length} of ${before} rows using the selected filter.`;
    affectedColumns = [String(parameters.column ?? '')];
    python = `df = df[${pythonString(String(parameters.column ?? ''))}].${String(parameters.operator ?? 'equals')}(${pythonString(String(parameters.value ?? ''))})`;
  } else {
    throw new Error(`Unsupported cleaning operation: ${type}`);
  }
  return { headers: nextHeaders, rows: nextRows, impact: baseImpact(headers, rows, nextHeaders, nextRows, affectedColumns, details), python };
}

export function applyFeatureOperation(headers: string[], rows: Record<string, string>[], type: string, parameters: Record<string, unknown>): OperationResult {
  const nextHeaders = [...headers];
  const nextRows = cloneRows(rows);
  const name = String(parameters.name ?? '').trim();
  if (!name || nextHeaders.includes(name)) throw new Error('Choose a new feature name that is not already a column.');
  const left = String(parameters.left ?? '');
  const right = String(parameters.right ?? '');
  if (!nextHeaders.includes(left)) throw new Error(`Missing input column: ${left}`);
  if (type === 'arithmetic' && !nextHeaders.includes(right)) throw new Error(`Missing input column: ${right}`);
  nextRows.forEach((row) => {
    const leftValue = Number(row[left]);
    const rightValue = Number(row[right]);
    if (type === 'missing_indicator') row[name] = isMissing(row[left]) ? '1' : '0';
    else if (type === 'date_part') { const date = new Date(row[left]); const part = String(parameters.part ?? 'year'); row[name] = Number.isNaN(date.getTime()) ? '' : String(part === 'month' ? date.getUTCMonth() + 1 : part === 'day' ? date.getUTCDate() : part === 'weekday' ? date.getUTCDay() : date.getUTCFullYear()); }
    else if (type === 'arithmetic') { const operator = String(parameters.operator ?? 'divide'); const value = operator === 'add' ? leftValue + rightValue : operator === 'subtract' ? leftValue - rightValue : operator === 'multiply' ? leftValue * rightValue : rightValue === 0 ? NaN : leftValue / rightValue; row[name] = Number.isFinite(value) ? String(value) : ''; }
    else throw new Error(`Unsupported feature operation: ${type}`);
  });
  nextHeaders.push(name);
  const operation = type === 'missing_indicator' ? `df[${pythonString(name)}] = df[${pythonString(left)}].isna().astype(int)` : type === 'date_part' ? `df[${pythonString(name)}] = pd.to_datetime(df[${pythonString(left)}], errors="coerce").dt.${String(parameters.part ?? 'year')}` : `df[${pythonString(name)}] = df[${pythonString(left)}] ${String(parameters.operator ?? 'divide') === 'divide' ? '/' : String(parameters.operator ?? 'divide') === 'add' ? '+' : String(parameters.operator ?? 'divide') === 'subtract' ? '-' : '*'} df[${pythonString(right)}].replace(0, np.nan)`;
  return { headers: nextHeaders, rows: nextRows, impact: baseImpact(headers, rows, nextHeaders, nextRows, [name, left, ...(right ? [right] : [])], `Created feature ${name} from ${left}${right ? ` and ${right}` : ''}.`), python: operation };
}

export function operationRecord(inputDatasetId: string, outputDatasetId: string, type: string, kind: 'cleaning' | 'feature' | 'combination', parameters: Record<string, unknown>, description: string, scope: 'data_preparation' | 'ml_pipeline' = 'data_preparation'): OperationRecord {
  return { id: `operation_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, type, kind, inputDatasetId, outputDatasetId, parameters, enabled: true, scope, description, createdAt: new Date().toISOString() };
}
