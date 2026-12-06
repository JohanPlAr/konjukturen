import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createSeedData, scoreComposite, temperatureFromIndex } from './scoring.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputFile = path.join(root, 'public/data/cycle-data.json');
const NIER_URL = 'https://statistik.konj.se/PxWeb/api/v1/sv/KonjBar/indikatorer/Indikatorm.px';
const SCB_URL = 'https://statistikdatabasen.scb.se/api/v2';
const RIKSBANK_URL = 'https://api.riksbank.se/swea/v1/Observations/SECBREPOEFF';

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { 'User-Agent': 'SwedenBusinessCycleMeter/1.0 (scheduled static data refresh)', ...options.headers },
    signal: AbortSignal.timeout(45_000),
  });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} from ${url}`);
  return response.json();
}

function dateToMonth(period) {
  const match = String(period).match(/^(\d{4})M(\d{1,2})$/);
  return match ? `${match[1]}-${match[2].padStart(2, '0')}` : null;
}

function getFlatValue(dataset, coordinates) {
  const ids = dataset.id;
  const sizes = dataset.size;
  const indexes = ids.map((id) => {
    const requested = coordinates[id];
    if (requested === undefined) throw new Error(`Missing selection for SCB dimension ${id}`);
    const index = dataset.dimension[id].category.index[requested];
    if (index === undefined) throw new Error(`Category ${requested} missing from SCB dimension ${id}`);
    return index;
  });
  let flatIndex = 0;
  for (let i = 0; i < indexes.length; i += 1) {
    const multiplier = sizes.slice(i + 1).reduce((product, size) => product * size, 1);
    flatIndex += indexes[i] * multiplier;
  }
  const value = dataset.value[flatIndex];
  return value === null || value === undefined ? null : Number(value);
}

function categoryByLabel(metadata, dimensionId, pattern) {
  const dimension = metadata.dimension[dimensionId];
  const match = Object.entries(dimension.category.label).find(([code, label]) =>
    pattern.test(`${code} ${label}`),
  );
  if (!match) throw new Error(`Could not find ${pattern} in SCB dimension ${dimensionId}`);
  return match[0];
}

function latestAtOrBefore(series, month) {
  if (!series) return undefined;
  return [...series]
    .filter(([date]) => date <= month)
    .sort(([left], [right]) => left.localeCompare(right))
    .at(-1)?.[1];
}

async function fetchScbSeries(tableId, count, selectors, transform = (value) => value) {
  const metadata = await fetchJson(`${SCB_URL}/tables/${tableId}/metadata?lang=en`);
  const timeId = metadata.role.time?.[0] ?? metadata.id.find((id) => /tid|time|month|quarter/i.test(id));
  if (!timeId) throw new Error(`No time dimension found for SCB table ${tableId}`);
  const codes = Object.keys(metadata.dimension[timeId].category.index).slice(-count);
  const selection = metadata.id.map((id) => {
    if (id === timeId) return { variableCode: id, valueCodes: codes };
    const defaultCode = Object.entries(metadata.dimension[id].category.index)
      .sort((a, b) => a[1] - b[1])[0]?.[0];
    const selectedCode = selectors[id] ?? defaultCode;
    if (selectedCode === undefined) throw new Error(`No selection available for SCB dimension ${id}`);
    return { variableCode: id, valueCodes: [selectedCode] };
  });
  const dataset = await fetchJson(`${SCB_URL}/tables/${tableId}/data?outputFormat=json-stat2&lang=en`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ selection }),
  });
  const series = new Map();
  for (const code of codes) {
    const match = code.match(/^(\d{4})M(\d{1,2})$/) ?? code.match(/^(\d{4})K([1-4])$/);
    if (!match) continue;
    const month = code.includes('K') ? `${match[1]}-${String((Number(match[2]) - 1) * 3 + 3).padStart(2, '0')}` : `${match[1]}-${match[2].padStart(2, '0')}`;
    const coordinates = {};
    for (const id of dataset.id) {
      if (id === timeId) continue;
      const defaultCode = Object.entries(dataset.dimension[id].category.index)
        .sort((a, b) => a[1] - b[1])[0]?.[0];
      if (defaultCode !== undefined) coordinates[id] = defaultCode;
    }
    Object.assign(coordinates, selectors, { [timeId]: code });
    const value = getFlatValue(dataset, coordinates);
    if (value !== null) series.set(month, transform(value));
  }
  return series;
}

async function resolveTable(query, fallback, predicate) {
  const results = await fetchJson(`${SCB_URL}/tables?query=${encodeURIComponent(query)}&lang=en&pageSize=50`);
  const tables = results.tables ?? [];
  return tables.find((table) => predicate(table.label))?.id ?? fallback;
}

async function fetchNier() {
  const metadata = await fetchJson(NIER_URL);
  const indicator = metadata.variables.find((variable) => variable.code === 'Indikator');
  const period = metadata.variables.find((variable) => variable.code === 'Period');
  if (!indicator || !period) throw new Error('NIER table did not include expected indicator and period dimensions');
  const indicatorIds = ['KIFI', 'BTVI', 'BBYG', 'BDHAN', 'BTJA', 'bhus'];
  const periodIds = period.values.slice(-36);
  const body = {
    query: [
      { code: 'Indikator', selection: { filter: 'item', values: indicatorIds } },
      { code: 'Period', selection: { filter: 'item', values: periodIds } },
    ],
    response: { format: 'json-stat2' },
  };
  const result = await fetchJson(NIER_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const indicatorIndexes = result.dimension.Indikator.category.index;
  const periodIndexes = result.dimension.Period.category.index;
  const periodCount = result.size[result.id.indexOf('Period')];
  const indicatorDim = result.id.indexOf('Indikator');
  const periodDim = result.id.indexOf('Period');
  const values = new Map();
  for (const [indicatorId, indicatorIndex] of Object.entries(indicatorIndexes)) {
    for (const [periodId, periodIndex] of Object.entries(periodIndexes)) {
      const positions = [];
      positions[indicatorDim] = indicatorIndex;
      positions[periodDim] = periodIndex;
      let offset = 0;
      for (let i = 0; i < positions.length; i += 1) {
        offset += positions[i] * result.size.slice(i + 1).reduce((a, b) => a * b, 1);
      }
      const month = dateToMonth(periodId);
      const value = result.value[offset];
      if (month && value !== null && value !== undefined) values.set(`${indicatorId}:${month}`, Number(value));
    }
  }
  if (!indicatorIndexes || !periodCount) throw new Error('NIER response did not contain usable monthly categories');
  return values;
}

async function fetchRiksbank() {
  const start = new Date();
  start.setUTCMonth(start.getUTCMonth() - 42);
  const fromDate = start.toISOString().slice(0, 10);
  let lastError;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const result = await fetchJson(`${RIKSBANK_URL}/${fromDate}`);
      const observations = Array.isArray(result) ? result : result.observations;
      if (!Array.isArray(observations)) throw new Error('Unexpected Riksbank observation response');
      const monthly = new Map();
      for (const item of observations) {
        if (typeof item.date !== 'string' || !Number.isFinite(Number(item.value))) continue;
        monthly.set(item.date.slice(0, 7), Number(item.value));
      }
      return monthly;
    } catch (error) {
      lastError = error;
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, (attempt + 1) * 12_500));
    }
  }
  throw lastError;
}

async function readExisting() {
  try {
    return JSON.parse(await readFile(outputFile, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return createSeedData();
  }
}

const existing = await readExisting();
const retained = new Map(existing.months.map((month) => [month.date, { ...month, verticals: { ...month.verticals } }]));
const warnings = [];
let nier;
let cpif;
let gdp;
let unemployment;
let policy;
let unemploymentAverage = existing.months.reduce((sum, month) => sum + month.unemployment, 0) / existing.months.length;

try {
  nier = await fetchNier();
} catch (error) {
  warnings.push(`NIER series retained: ${error.message}`);
}

try {
  const tableId = await resolveTable('CPIF annual changes', 'TAB6590', (label) => /CPIF.*2020=100/i.test(label));
  const meta = await fetchJson(`${SCB_URL}/tables/${tableId}/metadata?lang=en`);
  const contentId = meta.role.metric?.[0] ?? meta.id.find((id) => /contents/i.test(id));
  const content = categoryByLabel(meta, contentId, /annual changes/);
  cpif = await fetchScbSeries(tableId, 36, { [contentId]: content });
  const flashTableId = await resolveTable(
    'CPI flash estimate preliminary changes CPIF two decimals',
    'TAB6394',
    (label) => /CPI flash estimate.*two decimals/i.test(label),
  );
  const flashMeta = await fetchJson(`${SCB_URL}/tables/${flashTableId}/metadata?lang=en`);
  const aggregateId = flashMeta.id.find((id) => /prelaggr/i.test(id));
  const flashContentId = flashMeta.role.metric?.[0] ?? flashMeta.id.find((id) => /contents/i.test(id));
  const cpifAggregate = categoryByLabel(flashMeta, aggregateId, /fixed interest rate \(CPIF\)/i);
  const annualChange = categoryByLabel(flashMeta, flashContentId, /annual changes, percent/i);
  const flashCpif = await fetchScbSeries(flashTableId, 36, {
    [aggregateId]: cpifAggregate,
    [flashContentId]: annualChange,
  });
  for (const [month, value] of flashCpif) {
    if (!cpif.has(month)) cpif.set(month, value);
  }
  if (cpif.size < 36) warnings.push(`SCB CPIF returned ${cpif.size} of 36 requested months; prior values retained for older periods.`);
} catch (error) {
  warnings.push(`SCB CPIF series retained: ${error.message}`);
}

try {
  const tableId = await resolveTable('GDP indicator change in volume', 'TAB676', (label) => /GDP indicator.*change in volume.*Quarter/i.test(label));
  const meta = await fetchJson(`${SCB_URL}/tables/${tableId}/metadata?lang=en`);
  const contentId = meta.role.metric?.[0] ?? meta.id.find((id) => /contents/i.test(id));
  const content = categoryByLabel(meta, contentId, /seasonally adjusted.*previous quarter.*percent/i);
  gdp = await fetchScbSeries(tableId, 12, { [contentId]: content });
  if (gdp.size < 12) warnings.push(`SCB GDP returned ${gdp.size} of 12 requested quarters; prior values retained for older periods.`);
} catch (error) {
  warnings.push(`SCB GDP series retained: ${error.message}`);
}

try {
  const tableId = await resolveTable('population aged 15-74 labour status monthly', 'TAB6387', (label) => /population aged 15-74.*labour status.*Month/i.test(label));
  const meta = await fetchJson(`${SCB_URL}/tables/${tableId}/metadata?lang=en`);
  const dimensionIds = meta.id.filter((id) => !meta.role.time?.includes(id) && !meta.role.metric?.includes(id));
  const contentId = meta.role.metric?.[0] ?? meta.id.find((id) => /contents/i.test(id));
  const statusId = dimensionIds.find((id) => /labour|status/i.test(`${id} ${meta.dimension[id].label}`));
  const status = categoryByLabel(meta, statusId, /unemployment rate, percent/i);
  const selectors = { [statusId]: status, [contentId]: Object.keys(meta.dimension[contentId].category.index)[0] };
  const typeDataId = dimensionIds.find((id) => /type of data/i.test(meta.dimension[id].label));
  if (!typeDataId) throw new Error('SCB AKU table did not include a type-of-data dimension');
  for (const id of dimensionIds.filter((dimensionId) => dimensionId !== statusId)) {
    if (id === typeDataId) {
      const adjusted = Object.entries(meta.dimension[id].category.label)
        .find(([, label]) => label.trim().toLowerCase() === 'seasonally adjusted');
      if (!adjusted) throw new Error(`Could not find seasonally adjusted data in SCB dimension ${id}`);
      selectors[id] = adjusted[0];
    } else {
      selectors[id] = categoryByLabel(meta, id, /total|both sexes|15.?74/i);
    }
  }
  unemployment = await fetchScbSeries(tableId, 120, selectors);
  if (unemployment.size < 120) warnings.push(`SCB unemployment returned ${unemployment.size} of 120 requested months; prior values retained for older periods.`);
  const valid = [...unemployment.values()].filter(Number.isFinite);
  if (valid.length >= 60) unemploymentAverage = valid.reduce((sum, value) => sum + value, 0) / valid.length;
} catch (error) {
  warnings.push(`SCB unemployment series retained: ${error.message}`);
}

try {
  policy = await fetchRiksbank();
} catch (error) {
  warnings.push(`Riksbank policy-rate series retained: ${error.message}`);
}

const allAvailableMonths = [...new Set([
  ...retained.keys(),
  ...(nier ? [...nier.keys()].map((key) => key.split(':')[1]) : []),
  ...(cpif ? cpif.keys() : []),
  ...(gdp ? gdp.keys() : []),
  ...(unemployment ? unemployment.keys() : []),
  ...(policy ? policy.keys() : []),
])].sort();
const anchorMonths = nier
  ? [...new Set([...nier.keys()].map((key) => key.split(':')[1]))].sort()
  : [...retained.keys()].sort();
const latestMonth = anchorMonths.at(-1);
const allMonths = allAvailableMonths.filter((month) => !latestMonth || month <= latestMonth).slice(-36);
const indicatorIds = { overallIndex: 'KIFI', manufacturing: 'BTVI', construction: 'BBYG', retail: 'BDHAN', services: 'BTJA', households: 'bhus' };
const gdpValues = gdp ? [...gdp.entries()].sort(([a], [b]) => a.localeCompare(b)) : [];
const gdpForMonth = (month) => {
  if (!gdpValues.length) return undefined;
  const [year, monthNum] = month.split('-').map(Number);
  const quarterEndMonth = Math.ceil(monthNum / 3) * 3;
  const quarterDate = `${year}-${String(quarterEndMonth).padStart(2, '0')}`;
  const exact = gdp.get(quarterDate);
  if (exact !== undefined) return exact;
  const prior = gdpValues.filter(([date]) => date <= quarterDate).at(-1);
  return prior?.[1];
};
const updatedMonths = allMonths.map((date) => {
  const old = retained.get(date) ?? existing.months.at(-1);
  const values = { ...old, date, verticals: { ...old.verticals } };
  for (const [key, indicatorId] of Object.entries(indicatorIds)) {
    const fresh = nier?.get(`${indicatorId}:${date}`);
    if (fresh !== undefined && Number.isFinite(fresh)) {
      if (key === 'overallIndex') values.overallIndex = fresh;
      else values.verticals[key] = fresh;
    }
  }
  const cpifValue = latestAtOrBefore(cpif, date);
  if (cpifValue !== undefined) values.cpif = cpifValue;
  const unemploymentValue = latestAtOrBefore(unemployment, date);
  if (unemploymentValue !== undefined) values.unemployment = unemploymentValue;
  const gdpValue = gdpForMonth(date);
  if (gdpValue !== undefined) values.gdpGrowth = gdpValue;
  const policyValue = latestAtOrBefore(policy, date);
  if (policyValue !== undefined) values.policyRate = policyValue;
  return values;
});
const scoredMonths = updatedMonths.map((values, index) => {
  const previousRate = updatedMonths[index - 1]?.policyRate ?? values.policyRate;
  return {
    ...values,
    temperature: scoreComposite({
      sentiment: values.overallIndex,
      gdpGrowth: values.gdpGrowth,
      unemployment: values.unemployment,
      unemploymentAverage,
      cpif: values.cpif,
      policyRateChange: values.policyRate - previousRate,
    }),
  };
});

const finalMonths = scoredMonths.map((month) => ({
  ...month,
  temperature: Number.isFinite(month.temperature) ? month.temperature : temperatureFromIndex(month.overallIndex),
}));
const result = {
  ...existing,
  updatedAt: new Date().toISOString().slice(0, 10),
  source: 'NIER · Statistics Sweden (SCB) · Sveriges Riksbank',
  methodology: 'A weighted composite on a 0–100 scale: 45% Economic Tendency Indicator (NIER), 20% GDP growth trend, 20% seasonally adjusted unemployment relative to its 10-year average (inverted), and 15% CPIF distance from the 2% target plus policy-rate direction. NIER and vertical indices use a linear 80–120 mapping to 0–100. The household vertical uses NIER’s headline Household Confidence Indicator. A neutral composite reading is 50. Source data are revised by their publishers.',
  months: finalMonths,
};

await writeFile(outputFile, `${JSON.stringify(result, null, 2)}\n`);
for (const warning of warnings) console.warn(`Warning: ${warning}`);
console.log(`Updated ${finalMonths.length} months through ${finalMonths.at(-1)?.date}; ${warnings.length} warning(s).`);
