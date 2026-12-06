import { Activity, BriefcaseBusiness, Coins, Gauge, TrendingUp } from 'lucide-react';
import type { ReactNode } from 'react';
import { formatSigned, t, type Language } from '../lib/i18n';

interface MacroPillarCardProps {
  title: string;
  eyebrow: string;
  value: string;
  unit?: string;
  change: number;
  weight: string;
  series: number[];
  color: string;
  icon: 'sentiment' | 'growth' | 'labor' | 'monetary';
  note: string;
  inverseChange?: boolean;
  language: Language;
}

const icons: Record<MacroPillarCardProps['icon'], ReactNode> = {
  sentiment: <Activity size={17} />,
  growth: <TrendingUp size={17} />,
  labor: <BriefcaseBusiness size={17} />,
  monetary: <Coins size={17} />,
};

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const points = values.map((value, index) => {
    const x = (index / Math.max(1, values.length - 1)) * 100;
    const y = 30 - ((value - min) / (max - min || 1)) * 25;
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg viewBox="0 0 100 34" preserveAspectRatio="none" className="sparkline" aria-hidden="true">
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function MacroPillarCard(props: MacroPillarCardProps) {
  const favorableChange = props.inverseChange ? -props.change : props.change;
  return (
    <article className="pillar-card">
      <div className="pillar-heading">
        <span className="pillar-icon" style={{ color: props.color, background: `${props.color}12` }}>{icons[props.icon]}</span>
        <span className="pillar-weight">{props.weight} {t(props.language, 'weight')}</span>
      </div>
      <p className="pillar-eyebrow">{props.eyebrow}</p>
      <h3>{props.title}</h3>
      <div className="pillar-value-row">
        <span className="pillar-value tabular-nums">{props.value}</span>
        {props.unit && <span className="pillar-unit">{props.unit}</span>}
        <span className={`pillar-change ${favorableChange > 0 ? 'positive' : favorableChange < 0 ? 'negative' : ''}`}>
          {formatSigned(props.change, props.language)} <span className="change-period">{props.language === 'sv' ? `1 ${t(props.language, 'monthsShort')}` : '1M'}</span>
        </span>
      </div>
      <div className="pillar-sparkline"><Sparkline values={props.series} color={props.color} /></div>
      <p className="pillar-note"><Gauge size={13} /> {props.note}</p>
    </article>
  );
}
