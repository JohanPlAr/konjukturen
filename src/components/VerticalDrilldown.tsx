import { motion } from 'framer-motion';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import {
  CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import type { CycleData, VerticalDefinition } from '../types';
import { VERTICALS } from '../types';
import { colorFor, currentObservation, delta, regimeFor } from '../lib/cycle';
import { formatMonth, formatNumber, formatSigned, regimeLabel, t, verticalDescription, verticalName, verticalShortName, type Language } from '../lib/i18n';
import TemperatureGauge from './TemperatureGauge';
import { Link } from './hash';

interface VerticalDrilldownProps {
  data: CycleData;
  vertical: VerticalDefinition;
  language: Language;
}

function TrendTooltip({ active, payload, label, language }: { active?: boolean; payload?: { value: number; name: string; color: string }[]; label?: string; language: Language }) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip"><span className="tooltip-date">{formatMonth(String(label), language, { month: 'long', year: 'numeric' })}</span>{payload.map((point) => <div key={point.name} className="tooltip-reading"><i style={{ background: point.color }} />{point.name}<strong>{formatNumber(point.value, language)}</strong></div>)}</div>;
}

export default function VerticalDrilldown({ data, vertical, language }: VerticalDrilldownProps) {
  const current = currentObservation(data);
  const values = data.months.map((month) => month.verticals[vertical.slug] ?? 100);
  const score = Math.max(0, Math.min(100, (values[values.length - 1] - 80) * 2.5));
  const nationalScore = Math.max(0, Math.min(100, (current.overallIndex - 80) * 2.5));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const spread = score - nationalScore;
  const trend = data.months.map((month) => ({
    date: month.date,
    vertical: month.verticals[vertical.slug] ?? 100,
    national: month.overallIndex,
  }));
  const chartValues = trend.flatMap((month) => [month.vertical, month.national]);
  let yAxisMin = Math.min(100, Math.floor(Math.min(...chartValues) / 10) * 10);
  let yAxisMax = Math.max(100, Math.ceil(Math.max(...chartValues) / 10) * 10);
  if (yAxisMin === yAxisMax) {
    yAxisMin -= 10;
    yAxisMax += 10;
  }
  const yAxisTicks = Array.from(
    { length: Math.round((yAxisMax - yAxisMin) / 10) + 1 },
    (_, index) => yAxisMin + index * 10,
  );
  const tableRows = data.months.slice(-12).reverse();
  const verticalPhrase = spread > 4
    ? t(language, 'phraseAhead')
    : spread < -4
      ? t(language, 'phraseTrailing')
      : t(language, 'phraseInStep');
  const localizedName = verticalName(vertical.slug, language);
  const regime = regimeFor(score);
  const localizedRegime = regimeLabel(regime, language).toLowerCase();
  const swedishRegimePhrase = regime === 'Contraction'
    ? 'i lågkonjunktur'
    : regime === 'Slowdown'
      ? 'i en avmattning'
      : regime === 'Normal'
        ? 'i normalläge'
        : regime === 'Expansion'
          ? 'i en expansion'
          : 'i överhettning';
  const latestIndex = formatNumber(current.verticals[vertical.slug], language);
  const formattedSpread = formatSigned(spread, language);

  return (
    <motion.main className="page-shell drilldown-page" key={vertical.slug} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.32 }}>
      <nav className="breadcrumbs" aria-label={t(language, 'breadcrumb')}><Link to="#/">{t(language, 'executiveView')}</Link><ChevronRight size={14} /><span>{localizedName}</span></nav>
      <div className="vertical-switcher" aria-label={t(language, 'switchVertical')}>
        {VERTICALS.map((item) => <Link key={item.slug} to={`#/vertical/${item.slug}`} className={`switcher-pill ${item.slug === vertical.slug ? 'selected' : ''}`} style={item.slug === vertical.slug ? { '--switch-color': item.color } as React.CSSProperties : undefined}><span style={{ background: item.color }} />{verticalShortName(item.slug, language)}</Link>)}
      </div>

      <section className="drill-hero">
        <div className="drill-hero-copy">
          <span className="section-kicker">{localizedName} · {t(language, 'sectorPulse')}</span>
          <h1>{localizedName}<br /><span>{language === 'sv' ? 'i konjunkturen.' : 'in the cycle.'}</span></h1>
          <p className="vertical-description">{verticalDescription(vertical.slug, language, vertical.description)}</p>
          <p className="vertical-takeaway">
            {language === 'sv' ? <>Vid <strong>{latestIndex}</strong> befinner sig {localizedName.toLowerCase()} <strong>{swedishRegimePhrase}</strong> och {verticalPhrase}.</> : <>At <strong>{latestIndex}</strong>, {localizedName.toLowerCase()} is in a <strong>{localizedRegime}</strong> phase and {verticalPhrase}.</>}
          </p>
          <div className="vertical-stat-pills">
            <div><span>{t(language, 'oneMonth')}</span><strong className="tabular-nums">{formatSigned(delta(values, 1), language)}</strong></div>
            <div><span>{t(language, 'threeMonthMomentum')}</span><strong className="tabular-nums">{formatSigned(delta(values, 3), language)}</strong></div>
            <div><span>{t(language, 'twelveMonthChange')}</span><strong className="tabular-nums">{formatSigned(delta(values, 12), language)}</strong></div>
            <div><span>{t(language, 'versusNational')}</span><strong className={`tabular-nums ${spread > 0 ? 'positive' : spread < 0 ? 'negative' : ''}`}>{formattedSpread} {t(language, 'points')}</strong></div>
          </div>
        </div>
        <article className="drill-gauge-card" style={{ '--gauge-color': colorFor(score) } as React.CSSProperties}>
          <div className="hero-card-head"><span className="section-kicker">{t(language, 'verticalTemperature')}</span><span className="vertical-color-mark" style={{ background: vertical.color }} /></div>
          <TemperatureGauge score={score} delta1m={delta(values, 1)} delta3m={delta(values, 3)} compact language={language} />
          <div className="raw-index-callout"><span>NIER · {t(language, 'confidenceIndex').split('·')[1].trim()}</span><strong className="tabular-nums">{latestIndex} <small>/ 100 norm</small></strong></div>
        </article>
      </section>

      <section className="content-section">
        <div className="section-heading">
          <div><span className="section-kicker">{t(language, 'confidenceIndex')}</span><h2>{t(language, 'sectorVsSweden')}</h2></div>
          <div className="dual-legend"><span><i style={{ background: vertical.color }} />{localizedName}</span><span><i className="dashed-legend" />{t(language, 'nationalBarometer')}</span><span><i className="baseline-legend" />100 {t(language, 'normal').toLowerCase()}</span></div>
        </div>
        <div className="history-chart-card">
          <div className="chart-topline"><span>{t(language, 'economicTendency')}</span><span>{t(language, 'oneHundredNormal')}</span></div>
          <div className="drill-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 12, right: 14, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 5" />
                <XAxis dataKey="date" tickFormatter={(value) => formatMonth(value, language)} tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} interval={5} />
                <YAxis domain={[yAxisMin, yAxisMax]} ticks={yAxisTicks} tickFormatter={(value) => formatNumber(Number(value), language, 0)} tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} />
                <ReferenceLine y={100} stroke="var(--muted)" strokeDasharray="2 5" strokeOpacity={0.55} />
                <Tooltip content={<TrendTooltip language={language} />} />
                <Line type="monotone" dataKey="vertical" name={localizedName} stroke={vertical.color} strokeWidth={2.8} dot={false} activeDot={{ r: 5, strokeWidth: 3, stroke: 'var(--surface)' }} />
                <Line type="monotone" dataKey="national" name={t(language, 'nationalBarometer')} stroke="var(--neutral-line)" strokeWidth={1.8} strokeDasharray="5 5" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="content-section momentum-grid">
        <article className="range-card">
          <div className="section-heading compact-heading"><div><span className="section-kicker">{t(language, 'historicalPosition')}</span><h2>{t(language, 'threeYearRange')}</h2></div><span className="range-period">{t(language, 'period36')}</span></div>
          <p className="range-intro">{t(language, 'rangeIntro')} <strong>{formatNumber((current.verticals[vertical.slug] - min) / (max - min || 1) * 100, language, 0)}%</strong> {t(language, 'rangeMid')}</p>
          <div className="range-values"><span>{t(language, 'low')} <b className="tabular-nums">{formatNumber(min, language)}</b></span><span>{t(language, 'current')} <b className="tabular-nums">{latestIndex}</b></span><span>{t(language, 'high')} <b className="tabular-nums">{formatNumber(max, language)}</b></span></div>
          <div className="range-track"><span className="range-fill" style={{ width: `${(current.verticals[vertical.slug] - min) / (max - min || 1) * 100}%`, background: vertical.color }} /><i className="range-marker" style={{ left: `${(current.verticals[vertical.slug] - min) / (max - min || 1) * 100}%`, background: vertical.color }} /></div>
          <div className="range-ends"><span>{formatMonth(data.months[0].date, language)}</span><span>{formatMonth(current.date, language)}</span></div>
          <div className="range-context"><span className="context-dot" style={{ background: colorFor(score) }} /><span>{t(language, 'currentCyclePosition')}</span><strong>{regimeLabel(regimeFor(score), language)}</strong></div>
        </article>
        <article className="readings-card">
          <div className="section-heading compact-heading"><div><span className="section-kicker">{t(language, 'monthlyHistory')}</span><h2>{t(language, 'recentReadings')}</h2></div><span className="range-period">{t(language, 'last12Months')}</span></div>
          <div className="readings-table-wrap">
            <table className="readings-table"><thead><tr><th>{t(language, 'month')}</th><th>{t(language, 'index')}</th><th>{t(language, 'mom')}</th><th>{t(language, 'cycle')}</th></tr></thead><tbody>
              {tableRows.map((month) => {
                const index = month.verticals[vertical.slug] ?? 100;
                const previousIndex = data.months[data.months.indexOf(month) - 1]?.verticals[vertical.slug] ?? index;
                const monthTemp = (index - 80) * 2.5;
                return <tr key={month.date}><td>{formatMonth(month.date, language, { month: 'short', year: '2-digit' })}</td><td className="tabular-nums">{formatNumber(index, language)}</td><td className={`tabular-nums ${index > previousIndex ? 'positive' : index < previousIndex ? 'negative' : ''}`}>{formatSigned(index - previousIndex, language)}</td><td><span className="table-regime"><i style={{ background: colorFor(monthTemp) }} />{regimeLabel(regimeFor(monthTemp), language)}</span></td></tr>;
              })}
            </tbody></table>
          </div>
        </article>
      </section>
      <div className="back-link-row"><Link to="#/" className="back-link"><ArrowLeft size={15} /> {t(language, 'backToExecutive')}</Link><span>{t(language, 'nierMonthly')}</span></div>
      <footer className="page-footer"><span>{t(language, 'madeForPerspective')}</span><span>{t(language, 'sourceNier')}</span></footer>
    </motion.main>
  );
}
