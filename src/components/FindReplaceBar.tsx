import React, { useEffect, useMemo, useState } from 'react';
import { Replace, Search, X } from 'lucide-react';
import { stripHtml } from '../utils/documentLogic';
import { useI18n } from '../i18n';

interface FindReplaceBarProps {
  open: boolean;
  currentHtml: string;
  externalFindQuery?: string;
  externalQueryToken?: number;
  onClose: () => void;
  onReplaceAll: (findText: string, replaceText: string) => number;
  onReplaceOne: (findText: string, replaceText: string) => boolean;
}

export const FindReplaceBar: React.FC<FindReplaceBarProps> = ({
  open,
  currentHtml,
  externalFindQuery,
  externalQueryToken = 0,
  onClose,
  onReplaceAll,
  onReplaceOne,
}) => {
  const { t } = useI18n();
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (externalQueryToken > 0 && typeof externalFindQuery === 'string') {
      setFindQuery(externalFindQuery);
      setFeedback('');
    }
  }, [externalQueryToken, externalFindQuery]);

  const matchCount = useMemo(() => {
    const q = findQuery.trim();
    if (!q) return 0;
    const plain = stripHtml(currentHtml);
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matches = plain.match(new RegExp(escaped, 'gi'));
    return matches ? matches.length : 0;
  }, [findQuery, currentHtml]);

  if (!open) return null;

  return (
    <div
      role="region"
      aria-label={t('findBar.regionAria')}
      className="no-print m3-slide-down w-full max-w-2xl mx-auto mb-3 bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] rounded-2xl shadow-sm px-3.5 py-2.5 flex flex-wrap items-center gap-2"
    >
      <div className="flex items-center gap-2 flex-1 min-w-[180px] bg-[var(--m3-surface-container-low)] rounded-xl px-2.5 h-8 border border-[var(--m3-outline-variant)] focus-within:border-[var(--m3-primary)] focus-within:ring-2 focus-within:ring-[var(--m3-primary)]/35 transition-colors">
        <Search className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)] shrink-0" />
        <input
          type="text"
          aria-label={t('findBar.findAria')}
          value={findQuery}
          onChange={(e) => {
            setFindQuery(e.target.value);
            setFeedback('');
          }}
          placeholder={t('findBar.findPlaceholder')}
          className="w-full bg-transparent text-xs text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus-visible:shadow-none"
        />
        {findQuery.trim() && (
          <span className="text-[11px] font-mono tabular-nums text-[var(--m3-primary)] shrink-0">
            {t('findBar.matchCount', { count: matchCount })}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 flex-1 min-w-[180px] bg-[var(--m3-surface-container-low)] rounded-xl px-2.5 h-8 border border-[var(--m3-outline-variant)] focus-within:border-[var(--m3-primary)] focus-within:ring-2 focus-within:ring-[var(--m3-primary)]/35 transition-colors">
        <Replace className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)] shrink-0" />
        <input
          type="text"
          aria-label={t('findBar.replaceAria')}
          value={replaceQuery}
          onChange={(e) => setReplaceQuery(e.target.value)}
          placeholder={t('findBar.replacePlaceholder')}
          className="w-full bg-transparent text-xs text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus-visible:shadow-none"
        />
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={!findQuery.trim() || matchCount === 0}
          onClick={() => {
            const ok = onReplaceOne(findQuery, replaceQuery);
            setFeedback(ok ? t('findBar.replacedOne') : t('findBar.notFound'));
          }}
          className="m3-tactile h-8 px-3 rounded-full bg-[var(--m3-surface-container)] hover:bg-[var(--m3-secondary-container)] disabled:opacity-45 text-[var(--m3-on-surface)] text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          {t('findBar.replaceOneBtn')}
        </button>
        <button
          type="button"
          disabled={!findQuery.trim() || matchCount === 0}
          onClick={() => {
            const count = onReplaceAll(findQuery, replaceQuery);
            setFeedback(t('findBar.replacedAll', { count }));
          }}
          className="m3-tactile h-8 px-3.5 rounded-full bg-[var(--m3-primary)] disabled:opacity-45 text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          {t('findBar.replaceAllBtn')}
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('findBar.closeAria')}
          className="m3-tactile h-8 w-8 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {feedback && (
        <div className="w-full text-[11px] font-medium text-[var(--m3-primary)] px-1">
          {feedback}
        </div>
      )}
    </div>
  );
};
