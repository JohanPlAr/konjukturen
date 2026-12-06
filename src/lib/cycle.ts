import type { CycleData, MonthlyObservation, Regime } from '../types';
import { formatNumber, verticalName, type Language } from './i18n';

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

export const getExecutiveBrief = (data: CycleData, language: Language): string => {
  const current = currentObservation(data);
  const previous = data.months[data.months.length - 2];
  const strongest = Object.entries(current.verticals).sort((a, b) => b[1] - a[1])[0];
  const weakest = Object.entries(current.verticals).sort((a, b) => a[1] - b[1])[0];
  const direction =
    current.temperature - previous.temperature > 0.4
      ? language === 'sv' ? 'stärks' : 'is gaining momentum'
      : current.temperature - previous.temperature < -0.4
        ? language === 'sv' ? 'tappar fart' : 'is losing momentum'
        : language === 'sv' ? 'är i stort sett oförändrad' : 'is broadly steady';
  const strongestName = verticalName(strongest[0], language);
  const weakestName = verticalName(weakest[0], language).toLowerCase();
  const strongestValue = formatNumber(strongest[1], language);
  const weakestValue = formatNumber(weakest[1], language);
  const overallValue = formatNumber(current.overallIndex, language);
  if (language === 'sv') {
    const phase: Record<Regime, string> = {
      Contraction: 'lågkonjunktur',
      Slowdown: 'avmattning',
      Normal: 'normalläge',
      Expansion: 'expansion',
      Overheating: 'överhettning',
    };
    return `Sverige befinner sig i ${phase[regimeFor(current.temperature)]} och konjunkturen ${direction}, med barometerindikatorn på ${overallValue}. ${strongestName} är den starkaste sektorn med värdet ${strongestValue}, medan ${weakestName} är den tydligaste motvinden med värdet ${weakestValue}.`;
  }
  return `Sweden is in a ${regimeFor(current.temperature).toLowerCase()} phase and ${direction}, with the national barometer at ${overallValue}. ${strongestName} is the strongest vertical at ${strongestValue}, while ${weakestName} remains the biggest drag at ${weakestValue}.`;
};
