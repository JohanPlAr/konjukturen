import { motion } from 'framer-motion';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import {
  CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import type { CycleData, VerticalDefinition } from '../types';
import { VERTICALS } from '../types';
import { colorFor, currentObservation, delta, formatMonth, formatSigned, regimeFor } from '../lib/cycle';
import TemperatureGauge from './TemperatureGauge';
import { Link } from './hash';

interface VerticalDrilldownProps {
  data: CycleData;
  vertical: VerticalDefinition;
}

function TrendTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number; name: string; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip"><span className="tooltip-date">{formatMonth(String(label), { month: 'long', year: 'numeric' })}</span>{payload.map((point) => <div key={point.name} className="tooltip-reading"><i style={{ background: point.color }} />{point.name}<strong>{point.value.toFixed(1)}</strong></div>)}</div>;
}

export default function VerticalDrilldown({ data, vertical }: VerticalDrilldownProps) {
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
  const tableRows = data.months.slice(-12).reverse();
  const verticalPhrase = spread > 4 ? 'is running ahead of the national cycle' : spread < -4 ? 'is trailing the national cycle' : 'is moving broadly in step with the national cycle';

  return (
    <motion.main className="page-shell drilldown-page" key={vertical.slug} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.32 }}>
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="#/">Executive view</Link><ChevronRight size={14} /><span>{vertical.name}</span></nav>
      <div className="vertical-switcher" aria-label="Switch vertical">
        {VERTICALS.map((item) => <Link key={item.slug} to={`#/vertical/${item.slug}`} className={`switcher-pill ${item.slug === vertical.slug ? 'selected' : ''}`} style={item.slug === vertical.slug ? { '--switch-color': item.color } as React.CSSProperties : undefined}><span style={{ background: item.color }} />{item.shortName}</Link>)}
      </div>

      <section className="drill-hero">
        <div className="drill-hero-copy">
          <span className="section-kicker">{vertical.swedishName} · sector pulse</span>
          <h1>{vertical.name}<br /><span>in the cycle.</span></h1>
          <p className="vertical-description">{vertical.description}</p>
          <p className="vertical-takeaway">At <strong>{current.verticals[vertical.slug].toFixed(1)}</strong>, {vertical.name.toLowerCase()} is in a <strong>{regimeFor(score).toLowerCase()}</strong> phase and {verticalPhrase}.</p>
          <div className="vertical-stat-pills">
            <div><span>1M change</span><strong className="tabular-nums">{formatSigned(delta(values, 1))}</strong></div>
            <div><span>3M momentum</span><strong className="tabular-nums">{formatSigned(delta(values, 3))}</strong></div>
            <div><span>12M change</span><strong className="tabular-nums">{formatSigned(delta(values, 12))}</strong></div>
            <div><span>Vs. national</span><strong className={`tabular-nums ${spread > 0 ? 'positive' : spread < 0 ? 'negative' : ''}`}>{formatSigned(spread, 1)} pts</strong></div>
          </div>
        </div>
        <article className="drill-gauge-card" style={{ '--gauge-color': colorFor(score) } as React.CSSProperties}>
          <div className="hero-card-head"><span className="section-kicker">Vertical temperature</span><span className="vertical-color-mark" style={{ background: vertical.color }} /></div>
          <TemperatureGauge score={score} delta1m={delta(values, 1)} delta3m={delta(values, 3)} compact />
          <div className="raw-index-callout"><span>NIER confidence index</span><strong className="tabular-nums">{current.verticals[vertical.slug].toFixed(1)} <small>/ 100 norm</small></strong></div>
        </article>
      </section>

      <section className="content-section">
        <div className="section-heading">
          <div><span className="section-kicker">36 months · confidence index</span><h2>Sector against Sweden</h2></div>
          <div className="dual-legend"><span><i style={{ background: vertical.color }} />{vertical.name}</span><span><i className="dashed-legend" />National barometer</span><span><i className="baseline-legend" />100 normal</span></div>
        </div>
        <div className="history-chart-card">
          <div className="chart-topline"><span>Economic tendency index</span><span>100 = historical norm</span></div>
          <div className="drill-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 12, right: 14, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 5" />
                <XAxis dataKey="date" tickFormatter={(value) => formatMonth(value)} tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} interval={5} />
                <YAxis domain={['dataMin - 8', 'dataMax + 8']} tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} />
                <ReferenceLine y={100} stroke="var(--muted)" strokeDasharray="2 5" strokeOpacity={0.55} />
                <Tooltip content={<TrendTooltip />} />
                <Line type="monotone" dataKey="vertical" name={vertical.name} stroke={vertical.color} strokeWidth={2.8} dot={false} activeDot={{ r: 5, strokeWidth: 3, stroke: 'var(--surface)' }} />
                <Line type="monotone" dataKey="national" name="National barometer" stroke="var(--neutral-line)" strokeWidth={1.8} strokeDasharray="5 5" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="content-section momentum-grid">
        <article className="range-card">
          <div className="section-heading compact-heading"><div><span className="section-kicker">Historical position</span><h2>Three-year range</h2></div><span className="range-period">36 months</span></div>
          <p className="range-intro">The current reading sits <strong>{((current.verticals[vertical.slug] - min) / (max - min || 1) * 100).toFixed(0)}%</strong> of the way from its period low to its high.</p>
          <div className="range-values"><span>Low <b className="tabular-nums">{min.toFixed(1)}</b></span><span>Current <b className="tabular-nums">{current.verticals[vertical.slug].toFixed(1)}</b></span><span>High <b className="tabular-nums">{max.toFixed(1)}</b></span></div>
          <div className="range-track"><span className="range-fill" style={{ width: `${(current.verticals[vertical.slug] - min) / (max - min || 1) * 100}%`, background: vertical.color }} /><i className="range-marker" style={{ left: `${(current.verticals[vertical.slug] - min) / (max - min || 1) * 100}%`, background: vertical.color }} /></div>
          <div className="range-ends"><span>{formatMonth(data.months[0].date)}</span><span>{formatMonth(current.date)}</span></div>
          <div className="range-context"><span className="context-dot" style={{ background: colorFor(score) }} /><span>Current cycle position</span><strong>{regimeFor(score)}</strong></div>
        </article>
        <article className="readings-card">
          <div className="section-heading compact-heading"><div><span className="section-kicker">Monthly history</span><h2>Recent readings</h2></div><span className="range-period">Last 12 months</span></div>
          <div className="readings-table-wrap">
            <table className="readings-table"><thead><tr><th>Month</th><th>Index</th><th>MoM</th><th>Cycle</th></tr></thead><tbody>
              {tableRows.map((month) => {
                const index = month.verticals[vertical.slug] ?? 100;
                const previousIndex = data.months[data.months.indexOf(month) - 1]?.verticals[vertical.slug] ?? index;
                const monthTemp = (index - 80) * 2.5;
                return <tr key={month.date}><td>{formatMonth(month.date, { month: 'short', year: '2-digit' })}</td><td className="tabular-nums">{index.toFixed(1)}</td><td className={`tabular-nums ${index > previousIndex ? 'positive' : index < previousIndex ? 'negative' : ''}`}>{formatSigned(index - previousIndex)}</td><td><span className="table-regime"><i style={{ background: colorFor(monthTemp) }} />{regimeFor(monthTemp)}</span></td></tr>;
              })}
            </tbody></table>
          </div>
        </article>
      </section>
      <div className="back-link-row"><Link to="#/" className="back-link"><ArrowLeft size={15} /> Back to executive view</Link><span>NIER confidence index · Monthly observations</span></div>
      <footer className="page-footer"><span>Made for perspective, not prediction.</span><span>Source: Konjunkturinstitutet (NIER)</span></footer>
    </motion.main>
  );
}
