import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));

export function scoreComposite({ sentiment, gdpGrowth, unemployment, unemploymentAverage, cpif, policyRateChange }) {
  const sentimentScore = clamp((sentiment - 80) * 2.5);
  const growthScore = clamp(50 + gdpGrowth * 15);
  const labourScore = clamp(50 + (unemploymentAverage - unemployment) * 6);
  const monetaryScore = clamp(50 - Math.abs(cpif - 2) * 12 - Math.max(policyRateChange, 0) * 5 + Math.max(-policyRateChange, 0) * 5);
  return Math.round((sentimentScore * 0.45 + growthScore * 0.2 + labourScore * 0.2 + monetaryScore * 0.15) * 10) / 10;
}

export function temperatureFromIndex(index) {
  return Math.round(clamp((index - 80) * 2.5) * 10) / 10;
}

function monthSequence(count, end = new Date('2026-11-01T00:00:00Z')) {
  const months = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - offset, 1));
    months.push(`${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`);
  }
  return months;
}

export function createSeedData() {
  const sentiment = [92, 91, 91, 90, 90, 89, 88, 88, 89, 90, 91, 92, 93, 93, 94, 94, 95, 96, 97, 96, 96, 97, 98, 97, 96, 96, 97, 98, 99, 99, 100, 100, 101, 100, 101, 102];
  const growth = [-0.2, -0.1, 0.1, 0.2, 0.1, 0.2, 0.3, 0.2, 0.1, 0.3, 0.2, 0.4, 0.4, 0.2, 0.5, 0.3, 0.4, 0.2, 0.6, 0.4, 0.3, 0.5, 0.4, 0.6, 0.3, 0.5, 0.4, 0.6, 0.5, 0.7, 0.5, 0.6, 0.8, 0.6, 0.7, 0.8];
  const unemployment = [8.4, 8.5, 8.6, 8.6, 8.7, 8.6, 8.7, 8.6, 8.5, 8.5, 8.4, 8.4, 8.3, 8.4, 8.3, 8.2, 8.3, 8.2, 8.2, 8.1, 8.2, 8.1, 8.0, 8.1, 8.0, 8.0, 8.1, 8.0, 7.9, 8.0, 7.9, 7.9, 7.8, 7.9, 7.8, 7.8];
  const cpif = [4.1, 4.0, 3.9, 3.8, 3.7, 3.6, 3.5, 3.4, 3.3, 3.2, 3.1, 3.0, 2.9, 2.8, 2.7, 2.6, 2.5, 2.5, 2.4, 2.4, 2.3, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.8, 2.9, 2.8, 2.7, 2.6, 2.5, 2.4, 2.3, 2.2];
  const rates = [4, 4, 4, 4, 4, 4, 3.75, 3.75, 3.5, 3.5, 3.25, 3.25, 3, 3, 2.75, 2.75, 2.5, 2.5, 2.25, 2.25, 2, 2, 2, 2, 2, 2, 2, 1.75, 1.75, 1.75, 1.75, 1.75, 1.75, 1.75, 1.75, 1.75];
  const verticalSeries = {
    manufacturing: [91, 90, 90, 89, 90, 89, 90, 91, 92, 93, 93, 94, 95, 96, 97, 97, 98, 99, 99, 98, 99, 100, 100, 99, 99, 100, 101, 101, 102, 102, 103, 103, 102, 103, 104, 105],
    construction: [86, 85, 84, 84, 83, 82, 81, 81, 82, 82, 83, 84, 85, 85, 86, 87, 87, 88, 88, 89, 90, 91, 90, 89, 89, 90, 91, 91, 92, 93, 93, 94, 93, 94, 95, 96],
    retail: [91, 90, 91, 91, 90, 91, 92, 92, 93, 93, 94, 94, 94, 95, 96, 96, 97, 97, 98, 98, 97, 98, 99, 98, 98, 99, 100, 101, 101, 102, 103, 103, 104, 104, 105, 106],
    services: [94, 93, 93, 92, 92, 91, 91, 92, 92, 93, 93, 94, 94, 95, 95, 96, 96, 97, 97, 98, 98, 99, 99, 98, 99, 100, 100, 101, 101, 102, 102, 103, 103, 104, 104, 105],
    households: [78, 79, 80, 81, 82, 83, 84, 85, 85, 86, 87, 88, 89, 89, 90, 91, 92, 93, 93, 94, 95, 95, 96, 95, 96, 97, 98, 98, 99, 100, 100, 101, 101, 102, 102, 103],
  };
  const dates = monthSequence(36);
  const unemploymentAverage = 8.1;
  const months = dates.map((date, index) => {
    const previousRate = rates[Math.max(0, index - 1)];
    const temperature = scoreComposite({
      sentiment: sentiment[index],
      gdpGrowth: growth[index],
      unemployment: unemployment[index],
      unemploymentAverage,
      cpif: cpif[index],
      policyRateChange: rates[index] - previousRate,
    });
    return {
      date,
      overallIndex: sentiment[index],
      temperature,
      gdpGrowth: growth[index],
      unemployment: unemployment[index],
      cpif: cpif[index],
      policyRate: rates[index],
      verticals: Object.fromEntries(Object.entries(verticalSeries).map(([slug, series]) => [slug, series[index]])),
    };
  });

  return {
    updatedAt: '2026-11-30',
    source: 'Seed data · illustrative values pending automated source refresh',
    methodology: 'A weighted composite on a 0–100 scale: 45% Economic Tendency Indicator (NIER), 20% GDP growth trend, 20% seasonally adjusted unemployment relative to its 10-year average (inverted), and 15% CPIF distance from the 2% target plus policy-rate direction. NIER and vertical indices use a linear 80–120 mapping to 0–100. The household vertical uses NIER’s headline Household Confidence Indicator. The neutral composite reading is 50. Seed observations are illustrative, not official source readings.',
    months,
  };
}

if (process.argv.includes('--seed')) {
  const file = path.join(root, 'public/data/cycle-data.json');
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(createSeedData(), null, 2)}\n`);
  console.log(`Wrote illustrative 36-month seed to ${file}`);
}
