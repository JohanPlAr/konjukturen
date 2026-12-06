import type { CycleData, MonthlyObservation, Regime } from '../types';

export const regimeFor = (score: number): Regime => {
  if (score < 30) return 'Contraction';
  if (score < 45) return 'Slowdown';
  if (score <= 55) return 'Normal';
  if (score <= 70) return 'Expansion';
  return 'Overheating';
};

export const colorFor = (score: number): string => {
  if (score < 30) return '#1d4ed8';
  if (score < 45) return '#0284c7';
  if (score <= 55) return '#0f766e';
  if (score <= 70) return '#d97706';
  return '#dc2626';
};

export const asTemperature = (index: number): number =>
  Math.max(0, Math.min(100, (index - 80) * 2.5));

export const currentObservation = (data: CycleData): MonthlyObservation =>
  data.months[data.months.length - 1];

export const delta = (values: number[], periods: number): number => {
  if (values.length <= periods) return 0;
  return values[values.length - 1] - values[values.length - 1 - periods];
};

export const formatMonth = (date: string, options?: Intl.DateTimeFormatOptions): string => {
  const [year, month] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('en-GB', options ?? { month: 'short', year: '2-digit' }).format(
    new Date(year, month - 1, 1),
  );
};

export const formatSigned = (value: number, digits = 1): string =>
  `${value > 0 ? '+' : ''}${value.toFixed(digits)}`;

export const formatDate = (date: string): string =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(date),
  );

export const getExecutiveBrief = (data: CycleData): string => {
  const current = currentObservation(data);
  const previous = data.months[data.months.length - 2];
  const strongest = Object.entries(current.verticals).sort((a, b) => b[1] - a[1])[0];
  const weakest = Object.entries(current.verticals).sort((a, b) => a[1] - b[1])[0];
  const verticalNames: Record<string, string> = {
    manufacturing: 'manufacturing',
    construction: 'construction',
    retail: 'retail trade',
    services: 'private services',
    households: 'households',
  };
  const capitalise = (value: string) => `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
  const direction =
    current.temperature - previous.temperature > 0.4
      ? 'is gaining momentum'
      : current.temperature - previous.temperature < -0.4
        ? 'is losing momentum'
        : 'is broadly steady';
  return `Sweden is in a ${regimeFor(current.temperature).toLowerCase()} phase and ${direction}, with the national barometer at ${current.overallIndex.toFixed(1)}. ${capitalise(verticalNames[strongest[0]])} is the strongest vertical at ${strongest[1].toFixed(1)}, while ${verticalNames[weakest[0]]} remains the biggest drag at ${weakest[1].toFixed(1)}.`;
};
