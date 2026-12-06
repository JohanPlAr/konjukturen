import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowUpRightFromSquare, Info } from 'lucide-react';
import {
  Area, AreaChart, CartesianGrid, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import type { CycleData } from '../types';
import { VERTICALS } from '../types';
import { asTemperature, colorFor, currentObservation, delta, formatMonth, formatSigned, getExecutiveBrief } from '../lib/cycle';
import TemperatureGauge from './TemperatureGauge';
import MacroPillarCard from './MacroPillarCard';
import VerticalCard from './VerticalCard';

interface ExecutiveViewProps {
  data: CycleData;
  onMethodology: () => void;
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number; color: string; name: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <span className="tooltip-date">{formatMonth(String(label), { month: 'long', year: 'numeric' })}</span>
      <div className="tooltip-reading"><i style={{ background: payload[0].color }} />Cycle temperature <strong>{Number(payload[0].value).toFixed(1)}</strong></div>
      <small>Composite index · 50 is neutral</small>
    </div>
  );
}

function RegimeScale({ active }: { active: number }) {
  const bands = [
    { name: 'Contraction', range: '<30', color: '#1d4ed8' },
    { name: 'Slowdown', range: '30–45', color: '#0284c7' },
    { name: 'Normal', range: '45–55', color: '#0f766e' },
    { name: 'Expansion', range: '55–70', color: '#d97706' },
    { name: 'Overheating', range: '>70', color: '#dc2626' },
  ];
  return (
    <div className="regime-scale">
      <div className="scale-heading"><span>Cycle regime scale</span><span className="scale-current"><i style={{ background: colorFor(active) }} /> Current: {active.toFixed(0)}</span></div>
      <div className="scale-track">{bands.map((band) => <span key={band.name} style={{ background: band.color }} />)}</div>
      <div className="scale-items">{bands.map((band) => <span key={band.name}><b>{band.range}</b>{band.name}</span>)}</div>
    </div>
  );
}

export default function ExecutiveView({ data, onMethodology }: ExecutiveViewProps) {
  const current = currentObservation(data);
  const temps = data.months.map((month) => month.temperature);
  const overallDelta1m = delta(temps, 1);
  const overallDelta3m = delta(temps, 3);
  const last = data.months.slice(-36).map((item) => ({ ...item, label: item.date }));

  return (
    <motion.main className="page-shell" key="executive" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.32 }}>
      <section className="page-intro">
        <div>
          <span className="section-kicker">The current read</span>
          <h1>Sweden’s economy,<br className="desktop-break" /> at a glance.</h1>
          <p>A considered view of where the business cycle is, and what’s moving it.</p>
        </div>
        <div className="intro-side-note"><span className="live-dot" /> Monthly data pulse <span className="note-divider" /> 36-month lens</div>
      </section>

      <section className="hero-grid">
        <article className="hero-gauge-card" style={{ '--gauge-color': colorFor(current.temperature) } as React.CSSProperties}>
          <div className="hero-card-head"><span className="section-kicker">Sweden · business cycle temperature</span><button className="text-button" onClick={onMethodology}>How is this made? <Info size={14} /></button></div>
          <TemperatureGauge score={current.temperature} delta1m={overallDelta1m} delta3m={overallDelta3m} />
          <div className="gauge-context"><span>Weak</span><span>Long-run normal</span><span>Strong</span></div>
        </article>
        <article className="brief-card">
          <div className="brief-label"><span className="brief-icon"><ArrowUpRight size={17} /></span><span className="section-kicker">Executive brief</span></div>
          <h2>One number.<br />A wider perspective.</h2>
          <p className="brief-copy">{getExecutiveBrief(data)}</p>
          <div className="brief-divider" />
          <RegimeScale active={current.temperature} />
          <div className="brief-foot"><span>Composite temperature</span><strong className="tabular-nums">{current.temperature.toFixed(1)} <small>/ 100</small></strong></div>
        </article>
      </section>

      <section className="content-section">
        <div className="section-heading">
          <div><span className="section-kicker">Four signals · one economy</span><h2>Macro pillars</h2></div>
          <span className="section-aside">Current readings <span>·</span> 1M change</span>
        </div>
        <div className="pillar-grid">
          <MacroPillarCard title="Sentiment" eyebrow="Economic tendency indicator" value={current.overallIndex.toFixed(1)} unit="index" change={delta(data.months.map((m) => m.overallIndex), 1)} weight="45%" series={data.months.slice(-36).map((m) => m.overallIndex)} color="#3885be" icon="sentiment" note="NIER · long-run mean 100" />
          <MacroPillarCard title="Growth" eyebrow="GDP, seasonally adjusted" value={formatSigned(current.gdpGrowth)} unit="QoQ %" change={delta(data.months.map((m) => m.gdpGrowth), 3)} weight="20%" series={data.months.slice(-36).map((m) => m.gdpGrowth)} color="#6e9a73" icon="growth" note="SCB · quarterly trend" />
          <MacroPillarCard title="Labour" eyebrow="Unemployment, seasonally adjusted" value={current.unemployment.toFixed(1)} unit="%" change={delta(data.months.map((m) => m.unemployment), 1)} inverseChange weight="20%" series={data.months.slice(-36).map((m) => m.unemployment)} color="#c27f5e" icon="labor" note="SCB · lower is stronger" />
          <MacroPillarCard title="Monetary" eyebrow="CPIF inflation · policy rate" value={current.cpif.toFixed(1)} unit={`% · ${current.policyRate.toFixed(2)}% rate`} change={delta(data.months.map((m) => m.cpif), 1)} inverseChange weight="15%" series={data.months.slice(-36).map((m) => m.cpif)} color="#927db2" icon="monetary" note="SCB + Riksbank · target 2%" />
        </div>
      </section>

      <section className="content-section">
        <div className="section-heading">
          <div><span className="section-kicker">Five perspectives · one cycle</span><h2>Explore by sector</h2></div>
          <span className="section-aside">Index <b>100</b> = historical norm <ArrowUpRightFromSquare size={13} /></span>
        </div>
        <div className="vertical-grid">
          {VERTICALS.map((vertical) => {
            const values = data.months.map((month) => month.verticals[vertical.slug] ?? 100);
            return <VerticalCard key={vertical.slug} vertical={vertical} index={current.verticals[vertical.slug] ?? 100} temperature={asTemperature(current.verticals[vertical.slug] ?? 100)} change={delta(values, 1)} isLeading={(current.verticals[vertical.slug] ?? 100) >= current.overallIndex} series={values.slice(-12)} />;
          })}
        </div>
      </section>

      <section className="content-section history-section">
        <div className="section-heading">
          <div><span className="section-kicker">36 months · composite score</span><h2>The cycle, over time</h2></div>
          <span className="chart-legend"><i style={{ background: colorFor(current.temperature) }} /> Sweden temperature</span>
        </div>
        <div className="history-chart-card">
          <div className="chart-topline"><span>Temperature index</span><span>0–100 scale <span className="chart-dot">·</span> Neutral at 50</span></div>
          <div className="history-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={last} margin={{ top: 12, right: 12, left: -18, bottom: 0 }}>
                <defs><linearGradient id="temperatureFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={colorFor(current.temperature)} stopOpacity={0.2} /><stop offset="95%" stopColor={colorFor(current.temperature)} stopOpacity={0.015} /></linearGradient></defs>
                <ReferenceArea y1={0} y2={30} fill="#1d4ed8" fillOpacity={0.035} />
                <ReferenceArea y1={30} y2={45} fill="#0284c7" fillOpacity={0.035} />
                <ReferenceArea y1={45} y2={55} fill="#0f766e" fillOpacity={0.045} />
                <ReferenceArea y1={55} y2={70} fill="#d97706" fillOpacity={0.035} />
                <ReferenceArea y1={70} y2={100} fill="#dc2626" fillOpacity={0.03} />
                <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 5" />
                <XAxis dataKey="label" tickFormatter={(value) => formatMonth(value)} tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} interval={5} />
                <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="temperature" stroke={colorFor(current.temperature)} strokeWidth={2.5} fill="url(#temperatureFill)" activeDot={{ r: 5, strokeWidth: 3, stroke: 'var(--surface)' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-band-labels"><span>Contraction</span><span>Slowdown</span><span>Normal</span><span>Expansion</span><span>Overheating</span></div>
        </div>
      </section>
      <footer className="page-footer"><span>Made for perspective, not prediction.</span><span>Sources: NIER · Statistics Sweden · Sveriges Riksbank</span></footer>
    </motion.main>
  );
}
