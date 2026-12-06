import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

interface MethodologyModalProps {
  open: boolean;
  onClose: () => void;
  description: string;
}

export default function MethodologyModal({ open, onClose, description }: MethodologyModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}>
          <motion.section className="methodology-modal" role="dialog" aria-modal="true" aria-labelledby="methodology-title" initial={{ opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }}>
            <div className="modal-top">
              <div><span className="section-kicker">How to read this</span><h2 id="methodology-title">Methodology & sources</h2></div>
              <button className="icon-button" aria-label="Close methodology" onClick={onClose}><X size={18} /></button>
            </div>
            <p className="modal-copy">{description}</p>
            <div className="methodology-score">
              <div><strong>45%</strong><span>Economic tendency indicator</span></div>
              <div><strong>20%</strong><span>GDP growth trend</span></div>
              <div><strong>20%</strong><span>Labour market, inverted</span></div>
              <div><strong>15%</strong><span>Inflation & policy rate pressure</span></div>
            </div>
            <div className="source-list">
              <p><span>01</span><strong>Konjunkturinstitutet (NIER)</strong><small>Economic Tendency Indicator and sector confidence series</small></p>
              <p><span>02</span><strong>Statistics Sweden (SCB)</strong><small>CPIF, GDP indicator and labour market statistics</small></p>
              <p><span>03</span><strong>Sveriges Riksbank</strong><small>Policy rate observations</small></p>
            </div>
            <p className="modal-footnote">The composite is an editorial signal for comparison, not an official forecast or a replacement for the source statistics. Historical readings may be revised as source data are updated.</p>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
