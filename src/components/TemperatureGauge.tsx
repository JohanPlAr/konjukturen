import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { colorFor, regimeFor } from '../lib/cycle';
import { formatNumber, formatSigned, regimeLabel, t, type Language } from '../lib/i18n';

interface TemperatureGaugeProps {
  score: number;
  delta1m: number;
  delta3m: number;
  compact?: boolean;
  language: Language;
}

export default function TemperatureGauge({
  score,
  delta1m,
  delta3m,
  compact = false,
  language,
}: TemperatureGaugeProps) {
  const color = colorFor(score);
  const angle = -Math.PI + (Math.PI * score) / 100;
  const x = 160 + Math.cos(angle) * 90;
  const y = 140 + Math.sin(angle) * 90;
  const DeltaIcon = ({ value }: { value: number }) =>
    value > 0.05 ? <ArrowUpRight size={13} /> : value < -0.05 ? <ArrowDownRight size={13} /> : <Minus size={13} />;
  const deltaTone = (value: number) => value > 0.05 ? 'positive' : value < -0.05 ? 'negative' : '';

  return (
    <div className={`gauge-wrap ${compact ? 'gauge-compact' : ''}`} style={{ '--gauge-color': color } as React.CSSProperties}>
      <svg className="gauge-svg" viewBox="0 0 320 174" role="img" aria-label={`${t(language, 'gaugeAria')} ${formatNumber(score, language)} / 100`}>
        <path d="M 28 140 A 132 132 0 0 1 292 140" className="gauge-track" pathLength="100" />
        <motion.path
          d="M 28 140 A 132 132 0 0 1 292 140"
          className="gauge-progress"
          pathLength="100"
          initial={{ strokeDasharray: '0 100' }}
          animate={{ strokeDasharray: `${score} 100` }}
          transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
        />
        {[0, 25, 50, 75, 100].map((tick) => {
          const a = -Math.PI + (Math.PI * tick) / 100;
          return (
            <g key={tick}>
              <circle cx={160 + Math.cos(a) * 143} cy={140 + Math.sin(a) * 143} r="2" className="gauge-tick" />
              <text x={160 + Math.cos(a) * 161} y={140 + Math.sin(a) * 161 + 3} className="gauge-label" textAnchor="middle">
                {tick}
              </text>
            </g>
          );
        })}
        <motion.line
          x1="160"
          y1="140"
          initial={{ x2: 160, y2: 140 }}
          animate={{ x2: x, y2: y }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          className="gauge-needle"
        />
        <circle cx="160" cy="140" r="7" className="gauge-hub" />
      </svg>
      <div className="gauge-score-block">
        <div className="gauge-score tabular-nums">{formatNumber(score, language)}</div>
        <span className="gauge-unit">/ 100</span>
      </div>
      <div className="gauge-bottom">
        <span className="regime-badge" style={{ color, backgroundColor: `${color}14`, borderColor: `${color}32` }}>
          <span className="regime-dot" style={{ backgroundColor: color }} />
          {regimeLabel(regimeFor(score), language)}
        </span>
        <div className="delta-pills">
          <span className={`delta-pill ${deltaTone(delta1m)}`}><DeltaIcon value={delta1m} />{language === 'sv' ? `1 ${t(language, 'monthsShort')}` : '1M'} {formatSigned(delta1m, language)}</span>
          <span className={`delta-pill ${deltaTone(delta3m)}`}><DeltaIcon value={delta3m} />{language === 'sv' ? `3 ${t(language, 'monthsShort')}` : '3M'} {formatSigned(delta3m, language)}</span>
        </div>
      </div>
    </div>
  );
}
