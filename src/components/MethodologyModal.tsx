import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { t, type Language } from '../lib/i18n';

interface MethodologyModalProps {
  open: boolean;
  onClose: () => void;
  description: string;
  language: Language;
}

export default function MethodologyModal({ open, onClose, description, language }: MethodologyModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}>
          <motion.section className="methodology-modal" role="dialog" aria-modal="true" aria-labelledby="methodology-title" initial={{ opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }}>
            <div className="modal-top">
              <div><span className="section-kicker">{t(language, 'methodologyKicker')}</span><h2 id="methodology-title">{t(language, 'methodologyTitle')}</h2></div>
              <button className="icon-button" aria-label={language === 'sv' ? 'Stäng metodfönstret' : 'Close methodology'} onClick={onClose}><X size={18} /></button>
            </div>
            <p className="modal-copy">{description}</p>
            <div className="methodology-score">
              <div><strong>45%</strong><span>{t(language, 'sentimentWeight')}</span></div>
              <div><strong>20%</strong><span>{t(language, 'growthWeight')}</span></div>
              <div><strong>20%</strong><span>{t(language, 'laborWeight')}</span></div>
              <div><strong>15%</strong><span>{t(language, 'monetaryWeight')}</span></div>
            </div>
            <div className="source-list">
              <p><span>01</span><strong>{t(language, 'sourceNameNier')}</strong><small>{t(language, 'sourceTitleNier')}</small></p>
              <p><span>02</span><strong>{t(language, 'sourceNameScb')}</strong><small>{t(language, 'sourceTitleScb')}</small></p>
              <p><span>03</span><strong>Sveriges Riksbank</strong><small>{t(language, 'sourceTitleRiksbank')}</small></p>
            </div>
            <p className="modal-footnote">{t(language, 'modalFootnote')}</p>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
