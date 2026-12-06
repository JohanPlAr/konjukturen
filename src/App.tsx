import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Activity, Moon, Sun } from 'lucide-react';
import ExecutiveView from './components/ExecutiveView';
import VerticalDrilldown from './components/VerticalDrilldown';
import MethodologyModal from './components/MethodologyModal';
import { VERTICALS, type CycleData } from './types';
import { formatDate, methodologyText, t, type Language } from './lib/i18n';

type Theme = 'light' | 'dark';

function getPreferredTheme(): Theme {
  const saved = localStorage.getItem('cycle-meter-theme');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getPreferredLanguage(): Language {
  const saved = localStorage.getItem('cycle-meter-language');
  return saved === 'en' ? 'en' : 'sv';
}

function getRoute() {
  const match = window.location.hash.match(/^#\/vertical\/([a-z-]+)\/?$/);
  return { slug: match?.[1] ?? null };
}

export default function App() {
  const [data, setData] = useState<CycleData | null>(null);
  const [error, setError] = useState('');
  const [theme, setTheme] = useState<Theme>(getPreferredTheme);
  const [language, setLanguage] = useState<Language>(getPreferredLanguage);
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
    document.documentElement.lang = language;
    document.title = t(language, 'brand');
    localStorage.setItem('cycle-meter-language', language);
  }, [language]);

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
        <a className="brand" href="#/" aria-label={`${t(language, 'brand')} ${t(language, 'home')}`}>
          <span className="brand-symbol"><Activity size={17} strokeWidth={2.2} /></span>
          <span className="brand-name"><b>{t(language, 'brand')}</b><small>{t(language, 'brandSubtitle')}</small></span>
        </a>
        <div className="topbar-center"><span className="country-badge"><span className="sweden-flag">✳</span> {t(language, 'macroBadge')}</span></div>
        <div className="topbar-actions">
          {data && <span className="updated-at"><span className="updated-label">{t(language, 'updated')}</span> {formatDate(data.updatedAt, language)}</span>}
          <button className="language-toggle" onClick={() => setLanguage(language === 'sv' ? 'en' : 'sv')} aria-label={t(language, language === 'sv' ? 'switchToEnglish' : 'switchToSwedish')} title={t(language, language === 'sv' ? 'switchToEnglish' : 'switchToSwedish')}>
            {language === 'sv' ? 'EN' : 'SV'}
          </button>
          <button className="topbar-method" onClick={() => setMethodologyOpen(true)}>{t(language, 'methodology')}</button>
          <button className="theme-toggle" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label={t(language, theme === 'light' ? 'switchToDark' : 'switchToLight')} title={t(language, theme === 'light' ? 'switchToDark' : 'switchToLight')}>
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>
      </header>
      {error && (
        <div className="error-banner" role="alert">
          <span>{t(language, 'loadError')}: {error}</span><button onClick={() => void loadData()}>{t(language, 'retry')}</button>
        </div>
      )}
      {!data && !error && <div className="loading-state"><span className="loading-mark"><Activity size={20} /></span><span>{t(language, 'loading')}</span></div>}
      {data && (
        <AnimatePresence mode="wait">
          {isDrilldown && selectedVertical ? (
            <VerticalDrilldown key={selectedVertical.slug} data={data} vertical={selectedVertical} language={language} />
          ) : (
            <ExecutiveView key="executive" data={data} language={language} onMethodology={() => setMethodologyOpen(true)} />
          )}
        </AnimatePresence>
      )}
      <MethodologyModal
        open={methodologyOpen}
        onClose={() => setMethodologyOpen(false)}
        language={language}
        description={methodologyText(language, data?.source.startsWith('Seed data') ?? true, data?.methodology ?? t(language, 'methodologyDescription'))}
      />
    </div>
  );
}
