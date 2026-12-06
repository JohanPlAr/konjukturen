import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Activity, Moon, Sun } from 'lucide-react';
import ExecutiveView from './components/ExecutiveView';
import VerticalDrilldown from './components/VerticalDrilldown';
import MethodologyModal from './components/MethodologyModal';
import { VERTICALS, type CycleData } from './types';
import { formatDate } from './lib/cycle';

type Theme = 'light' | 'dark';

function getPreferredTheme(): Theme {
  const saved = localStorage.getItem('cycle-meter-theme');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getRoute() {
  const match = window.location.hash.match(/^#\/vertical\/([a-z-]+)\/?$/);
  return { slug: match?.[1] ?? null };
}

export default function App() {
  const [data, setData] = useState<CycleData | null>(null);
  const [error, setError] = useState('');
  const [theme, setTheme] = useState<Theme>(getPreferredTheme);
  const [route, setRoute] = useState(getRoute);
  const [methodologyOpen, setMethodologyOpen] = useState(false);

  const loadData = useCallback(async () => {
    setError('');
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}data/cycle-data.json`, { cache: 'no-cache' });
      if (!response.ok) throw new Error(`Data request failed (${response.status})`);
      const result = await response.json() as CycleData;
      if (!Array.isArray(result.months) || result.months.length === 0) throw new Error('The published cycle data is empty.');
      setData(result);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load the published cycle data.');
    }
  }, []);

  useEffect(() => {
    void loadData();
    const updateRoute = () => setRoute(getRoute());
    window.addEventListener('hashchange', updateRoute);
    return () => window.removeEventListener('hashchange', updateRoute);
  }, [loadData]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('cycle-meter-theme', theme);
  }, [theme]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMethodologyOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, []);

  const selectedVertical = useMemo(() => VERTICALS.find((item) => item.slug === route.slug), [route.slug]);
  const isDrilldown = Boolean(selectedVertical);

  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="#/" aria-label="Sweden Business Cycle Meter home">
          <span className="brand-symbol"><Activity size={17} strokeWidth={2.2} /></span>
          <span className="brand-name">Sweden <b>Business Cycle Meter</b><small>Konjunkturtermometer</small></span>
        </a>
        <div className="topbar-center"><span className="country-badge"><span className="sweden-flag">✳</span> Sweden Macro Pulse</span></div>
        <div className="topbar-actions">
          {data && <span className="updated-at"><span className="updated-label">Updated</span> {formatDate(data.updatedAt)}</span>}
          <button className="topbar-method" onClick={() => setMethodologyOpen(true)}>Methodology</button>
          <button className="theme-toggle" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>
      </header>
      {error && (
        <div className="error-banner" role="alert">
          <span>Couldn’t load cycle data: {error}</span><button onClick={() => void loadData()}>Try again</button>
        </div>
      )}
      {!data && !error && <div className="loading-state"><span className="loading-mark"><Activity size={20} /></span><span>Reading the cycle…</span></div>}
      {data && (
        <AnimatePresence mode="wait">
          {isDrilldown && selectedVertical ? (
            <VerticalDrilldown key={selectedVertical.slug} data={data} vertical={selectedVertical} />
          ) : (
            <ExecutiveView key="executive" data={data} onMethodology={() => setMethodologyOpen(true)} />
          )}
        </AnimatePresence>
      )}
      <MethodologyModal open={methodologyOpen} onClose={() => setMethodologyOpen(false)} description={data?.methodology ?? 'The cycle temperature combines confidence, growth, labour-market and monetary conditions into a 0–100 indicator. A reading of 50 is neutral.'} />
    </div>
  );
}
