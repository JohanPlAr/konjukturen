import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowUpRightFromSquare, Info } from 'lucide-react';
import {
  Area, AreaChart, CartesianGrid, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import type { CycleData } from '../types';
import { VERTICALS } from '../types';
import { asTemperature, colorFor, currentObservation, delta, getExecutiveBrief } from '../lib/cycle';
import { formatMonth, formatNumber, formatSigned, regimeLabel, t, type Language } from '../lib/i18n';
import TemperatureGauge from './TemperatureGauge';
import MacroPillarCard from './MacroPillarCard';
import VerticalCard from './VerticalCard';

interface ExecutiveViewProps {
  data: CycleData;
  onMethodology: () => void;
  language: Language;
}

function ChartTooltip({ active, payload, label, language }: { active?: boolean; payload?: { value: number; color: string; name: string }[]; label?: string; language: Language }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <span className="tooltip-date">{formatMonth(String(label), language, { month: 'long', year: 'numeric' })}</span>
      <div className="tooltip-reading"><i style={{ background: payload[0].color }} />{t(language, 'cycleTemperature')} <strong>{formatNumber(Number(payload[0].value), language)}</strong></div>
      <small>{t(language, 'compositeIndex')}</small>
    </div>
  );
}

function RegimeScale({ active, language }: { active: number; language: Language }) {
  const bands = [
    { regime: 'Contraction', range: '<30', color: '#1d4ed8' },
    { regime: 'Slowdown', range: '30–45', color: '#0284c7' },
    { regime: 'Normal', range: '45–55', color: '#0f766e' },
    { regime: 'Expansion', range: '55–70', color: '#d97706' },
    { regime: 'Overheating', range: '>70', color: '#dc2626' },
  ];
  return (
    <div className="regime-scale">
      <div className="scale-heading"><span>{t(language, 'cycleScale')}</span><span className="scale-current"><i style={{ background: colorFor(active) }} /> {t(language, 'current')}: {formatNumber(active, language)}</span></div>
      <div className="scale-track">{bands.map((band) => <span key={band.regime} style={{ background: band.color }} />)}</div>
      <div className="scale-items">{bands.map((band) => <span key={band.regime}><b>{band.range}</b>{regimeLabel(band.regime, language)}</span>)}</div>
    </div>
  );
}

export default function ExecutiveView({ data, onMethodology, language }: ExecutiveViewProps) {
  const current = currentObservation(data);
  const temps = data.months.map((month) => month.temperature);
  const overallDelta1m = delta(temps, 1);
  const overallDelta3m = delta(temps, 3);
  const last = data.months.slice(-36).map((item) => ({ ...item, label: item.date }));

  return (
    <motion.main className="page-shell" key="executive" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.32 }}>
      <section className="page-intro">
        <div>
          <span className="section-kicker">{t(language, 'introKicker')}</span>
          <h1>{language === 'sv' ? <>Sveriges ekonomi,<br className="desktop-break" /> i korthet.</> : <>Sweden’s economy,<br className="desktop-break" /> at a glance.</>}</h1>
          <p>{t(language, 'introDescription')}</p>
        </div>
        <div className="intro-side-note"><span className="live-dot" /> {t(language, 'monthlyPulse')} <span className="note-divider" /> {t(language, 'rollingLens')}</div>
      </section>

      <section className="hero-grid">
        <article className="hero-gauge-card" style={{ '--gauge-color': colorFor(current.temperature) } as React.CSSProperties}>
          <div className="hero-card-head"><span className="section-kicker">{t(language, 'nationalTemperature')}</span><button className="text-button" onClick={onMethodology}>{t(language, 'howMade')} <Info size={14} /></button></div>
          <TemperatureGauge score={current.temperature} delta1m={overallDelta1m} delta3m={overallDelta3m} language={language} />
          <div className="gauge-context"><span>{t(language, 'weak')}</span><span>{t(language, 'longRunNormal')}</span><span>{t(language, 'strong')}</span></div>
        </article>
        <article className="brief-card">
          <div className="brief-label"><span className="brief-icon"><ArrowUpRight size={17} /></span><span className="section-kicker">{t(language, 'brief')}</span></div>
          <h2>{language === 'sv' ? <>En siffra.<br />Ett större perspektiv.</> : <>One number.<br />A wider perspective.</>}</h2>
          <p className="brief-copy">{getExecutiveBrief(data, language)}</p>
          <div className="brief-divider" />
          <RegimeScale active={current.temperature} language={language} />
          <div className="brief-foot"><span>{t(language, 'compositeTemperature')}</span><strong className="tabular-nums">{formatNumber(current.temperature, language)} <small>/ 100</small></strong></div>
        </article>
      </section>

      <section className="content-section">
        <div className="section-heading">
          <div><span className="section-kicker">{t(language, 'signals')}</span><h2>{t(language, 'macroPillars')}</h2></div>
          <span className="section-aside">{t(language, 'currentReadings')} <span>·</span> {t(language, 'oneMonthChange')}</span>
        </div>
        <div className="pillar-grid">
          <MacroPillarCard language={language} title={t(language, 'sentiment')} eyebrow={t(language, 'sentimentEyebrow')} value={formatNumber(current.overallIndex, language)} unit="index" change={delta(data.months.map((m) => m.overallIndex), 1)} weight="45%" series={data.months.slice(-36).map((m) => m.overallIndex)} color="#3885be" icon="sentiment" note={t(language, 'niERMean')} />
          <MacroPillarCard language={language} title={t(language, 'growth')} eyebrow={t(language, 'growthEyebrow')} value={formatSigned(current.gdpGrowth, language)} unit={t(language, 'qoq')} change={delta(data.months.map((m) => m.gdpGrowth), 3)} weight="20%" series={data.months.slice(-36).map((m) => m.gdpGrowth)} color="#6e9a73" icon="growth" note={t(language, 'gdpTrend')} />
          <MacroPillarCard language={language} title={t(language, 'labor')} eyebrow={t(language, 'laborEyebrow')} value={formatNumber(current.unemployment, language)} unit="%" change={delta(data.months.map((m) => m.unemployment), 1)} inverseChange weight="20%" series={data.months.slice(-36).map((m) => m.unemployment)} color="#c27f5e" icon="labor" note={t(language, 'lowerStronger')} />
          <MacroPillarCard language={language} title={t(language, 'monetary')} eyebrow={t(language, 'monetaryEyebrow')} value={formatNumber(current.cpif, language)} unit={`% · ${formatNumber(current.policyRate, language, 2)}% ${t(language, 'rate')}`} change={delta(data.months.map((m) => m.cpif), 1)} inverseChange weight="15%" series={data.months.slice(-36).map((m) => m.cpif)} color="#927db2" icon="monetary" note={t(language, 'targetTwo')} />
        </div>
      </section>

      <section className="content-section">
        <div className="section-heading">
          <div><span className="section-kicker">{t(language, 'verticalPerspective')}</span><h2>{t(language, 'exploreSectors')}</h2></div>
          <span className="section-aside">{t(language, 'indexNorm')} <ArrowUpRightFromSquare size={13} /></span>
        </div>
        <div className="vertical-grid">
          {VERTICALS.map((vertical) => {
            const values = data.months.map((month) => month.verticals[vertical.slug] ?? 100);
            return <VerticalCard key={vertical.slug} vertical={vertical} index={current.verticals[vertical.slug] ?? 100} temperature={asTemperature(current.verticals[vertical.slug] ?? 100)} change={delta(values, 1)} isLeading={(current.verticals[vertical.slug] ?? 100) >= current.overallIndex} series={values.slice(-12)} language={language} />;
          })}
        </div>
      </section>

      <section className="content-section history-section">
        <div className="section-heading">
          <div><span className="section-kicker">{t(language, 'compositeScore')}</span><h2>{t(language, 'cycleOverTime')}</h2></div>
          <span className="chart-legend"><i style={{ background: colorFor(current.temperature) }} /> {t(language, 'swedenTemperature')}</span>
        </div>
        <div className="history-chart-card">
          <div className="chart-topline"><span>{t(language, 'temperatureIndex')}</span><span>{t(language, 'neutralAt')}</span></div>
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
                <XAxis dataKey="label" tickFormatter={(value) => formatMonth(value, language)} tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} interval={5} />
                <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(value) => formatNumber(Number(value), language, 0)} tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} />
                <Tooltip content={<ChartTooltip language={language} />} />
                <Area type="monotone" dataKey="temperature" stroke={colorFor(current.temperature)} strokeWidth={2.5} fill="url(#temperatureFill)" activeDot={{ r: 5, strokeWidth: 3, stroke: 'var(--surface)' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-band-labels"><span>{t(language, 'contraction')}</span><span>{t(language, 'slowdown')}</span><span>{t(language, 'normal')}</span><span>{t(language, 'expansion')}</span><span>{t(language, 'overheating')}</span></div>
        </div>
      </section>
      <footer className="page-footer"><span>{t(language, 'madeForPerspective')}</span><span>{t(language, 'allSources')}</span></footer>
    </motion.main>
  );
}
