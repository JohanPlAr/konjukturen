import { ArrowUpRight, ArrowDownRight, MoveUpRight } from 'lucide-react';
import { Link } from './hash';
import type { VerticalDefinition } from '../types';
import { formatSigned } from '../lib/cycle';

interface VerticalCardProps {
  vertical: VerticalDefinition;
  index: number;
  temperature: number;
  change: number;
  isLeading: boolean;
  series: number[];
}

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const path = values.map((value, i) => {
    const x = (i / (values.length - 1)) * 120;
    const y = 28 - ((value - min) / (max - min || 1)) * 23;
    return `${i ? 'L' : 'M'}${x} ${y}`;
  }).join(' ');
  return <svg viewBox="0 0 120 32" className="vertical-sparkline" aria-hidden="true"><path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" /></svg>;
}

export default function VerticalCard({ vertical, index, temperature, change, isLeading, series }: VerticalCardProps) {
  return (
    <Link to={`#/vertical/${vertical.slug}`} className="vertical-card">
      <div className="vertical-card-top">
        <span className="vertical-mark" style={{ background: vertical.color }} />
        <span className="vertical-name">{vertical.name}</span>
        <MoveUpRight size={16} className="vertical-open" />
      </div>
      <div className="vertical-card-main">
        <div>
          <span className="vertical-index tabular-nums">{index.toFixed(1)}</span>
          <span className="vertical-index-label">index · 100 norm</span>
        </div>
        <div className="vertical-card-score">
          <span className="vertical-score tabular-nums">{temperature.toFixed(0)}</span>
          <span className="vertical-score-label">°CYCLE</span>
        </div>
      </div>
      <div className="temperature-track"><span style={{ width: `${temperature}%`, background: vertical.color }} /></div>
      <div className="vertical-card-bottom">
        <span className={`leader-badge ${isLeading ? 'leading' : 'lagging'}`}>
          {isLeading ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          {isLeading ? 'Leading Sweden' : 'Lagging Sweden'}
        </span>
        <span className={`vertical-change tabular-nums ${change > 0 ? 'positive' : change < 0 ? 'negative' : ''}`}>{formatSigned(change)}</span>
        <Sparkline values={series} color={vertical.color} />
      </div>
      <span className="vertical-card-hint">Explore sector <MoveUpRight size={12} /></span>
    </Link>
  );
}
