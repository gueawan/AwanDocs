import React, { useEffect, useState } from 'react';
import { Check, Columns2, Columns3, RectangleHorizontal, RectangleVertical, Ruler, Square, X } from 'lucide-react';
import {
  CitationStyle,
  ColumnLayout,
  PageNumberingScheme,
  PageOrientation,
  PageSetupConfig,
  PaperSizeKind,
} from '../../types/document';
import { formatCmFromMm, PAPER_SIZES_MM } from '../../utils/documentLogic';
import { useI18n } from '../../i18n';

interface PageSetupModalProps {
  open: boolean;
  pageSetup: PageSetupConfig;
  defaultColumnSep?: boolean;
  citationStyle: CitationStyle;
  onClose: () => void;
  onSave: (nextSetup: PageSetupConfig, nextCitationStyle: CitationStyle) => void;
}

export const PageSetupModal: React.FC<PageSetupModalProps> = ({
  open,
  pageSetup,
  defaultColumnSep = true,
  citationStyle,
  onClose,
  onSave,
}) => {
  const { t, pick } = useI18n();
  const [draft, setDraft] = useState<PageSetupConfig>(pageSetup);
  const [draftCitation, setDraftCitation] = useState<CitationStyle>(citationStyle);

  useEffect(() => {
    if (open) {
      setDraft({
        ...pageSetup,
        columnSep: pageSetup.columnSep !== undefined ? pageSetup.columnSep : defaultColumnSep,
        margins: { ...pageSetup.margins },
      });
      setDraftCitation(citationStyle);
    }
  }, [open, pageSetup, defaultColumnSep, citationStyle]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  if (!open) return null;

  const marginPresets = [
    { label: pick('Skripsi (4-4-3-3 cm)', 'Thesis (4-4-3-3 cm)'), top: 4, left: 4, bottom: 3, right: 3 },
    { label: pick('Makalah (3-3-3-3 cm)', 'Paper (3-3-3-3 cm)'), top: 3, left: 3, bottom: 3, right: 3 },
    { label: pick('Normal (2,54 cm)', 'Normal (2.54 cm)'), top: 2.54, left: 2.54, bottom: 2.54, right: 2.54 },
  ];

  const setMargin = (key: keyof PageSetupConfig['margins'], val: string) => {
    const parsed = parseFloat(val);
    const clamped = Number.isFinite(parsed) ? Math.min(8, Math.max(1, parsed)) : 3;
    setDraft((prev) => ({
      ...prev,
      margins: { ...prev.margins, [key]: clamped },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft, draftCitation);
    onClose();
  };

  return (
    <div
      className="no-print m3-backdrop-animate fixed inset-0 z-[60] p-3 sm:p-4 flex items-center justify-center bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label={t('pageSetup.ariaLabel')}
    >
      <div className="m3-modal-animate w-full max-w-xl max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl text-[var(--m3-on-surface)]">
        {/* Fixed Header */}
        <div className="shrink-0 px-5 py-4 bg-[var(--m3-surface-container)] flex items-start justify-between gap-4 border-b border-[var(--m3-outline-variant)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-2xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center shrink-0">
              <Ruler className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-[var(--m3-on-surface)]">
                {t('pageSetup.title')}
              </h3>
              <p className="text-xs text-[var(--m3-on-surface-variant)]">
                {t('pageSetup.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('pageSetup.closeAria')}
            className="m3-tactile h-9 w-9 sm:h-8 sm:w-8 shrink-0 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body + Sticky Footer inside Form */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 space-y-4">
            {/* Paper Size */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(['A4', 'F4', 'Letter', 'Legal', 'B5'] as PaperSizeKind[]).map((sizeKey) => {
                const info = PAPER_SIZES_MM[sizeKey];
                const active = draft.paperSize === sizeKey;
                return (
                  <button
                    key={sizeKey}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, paperSize: sizeKey }))}
                    className={`m3-tactile p-3 rounded-2xl border text-left cursor-pointer ${
                      active
                        ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                        : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)]'
                    }`}
                  >
                    <div className="text-sm font-bold flex items-center justify-between">
                      <span>{sizeKey === 'F4' ? 'F4 / Folio' : sizeKey}</span>
                      {active && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
                    </div>
                    <div className="text-[11px] opacity-80 mt-0.5 tabular-nums">
                      {formatCmFromMm(info.widthMm)} × {formatCmFromMm(info.heightMm)} cm
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Orientation & Page Numbering */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="block text-xs font-bold mb-1.5">{t('pageSetup.orientation')}</span>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'portrait' as PageOrientation, label: t('pageSetup.portrait'), Icon: RectangleVertical },
                      { id: 'landscape' as PageOrientation, label: t('pageSetup.landscape'), Icon: RectangleHorizontal },
                    ]
                  ).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, orientation: id }))}
                      className={`m3-tactile h-9 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                        draft.orientation === id
                          ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                          : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="modal-numbering" className="block text-xs font-bold mb-1.5">
                  {t('pageSetup.numbering')}
                </label>
                <select
                  id="modal-numbering"
                  value={draft.pageNumberingScheme || 'academic'}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      pageNumberingScheme: e.target.value as PageNumberingScheme,
                    }))
                  }
                  className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-xs font-semibold text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
                >
                  <option value="academic">{t('pageSetup.numbering.academic')}</option>
                  <option value="arabic">{t('pageSetup.numbering.arabic')}</option>
                  <option value="roman">{t('pageSetup.numbering.roman')}</option>
                </select>
              </div>
            </div>

            {/* Column Layout Selector */}
            <div>
              <span className="block text-xs font-bold mb-1.5">{t('pageSetup.columns')}</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    { id: 1 as ColumnLayout, label: t('pageSetup.col1'), Icon: Square },
                    { id: 2 as ColumnLayout, label: t('pageSetup.col2'), Icon: Columns2 },
                    { id: 3 as ColumnLayout, label: t('pageSetup.col3'), Icon: Columns3 },
                  ]
                ).map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, columns: id }))}
                    className={`m3-tactile h-9 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                      (draft.columns || 1) === id
                        ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                        : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {label}
                  </button>
                ))}
              </div>
              <label className="mt-2.5 flex items-start gap-2.5 p-2.5 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-surface-container)] cursor-pointer select-none transition-colors">
                <input
                  type="checkbox"
                  checked={draft.columnSep !== false}
                  onChange={(e) => setDraft((prev) => ({ ...prev, columnSep: e.target.checked }))}
                  style={{ accentColor: 'var(--m3-primary)' }}
                  className="mt-0.5 h-4 w-4 rounded cursor-pointer"
                />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-[var(--m3-on-surface)]">
                    {t('pageSetup.columnSep')}
                  </span>
                  <span className="block text-[11px] text-[var(--m3-on-surface-variant)]">
                    {t('pageSetup.columnSepDesc')}
                  </span>
                </span>
              </label>
            </div>

            {/* Margin Presets */}
            <div>
              <span className="block text-xs font-bold mb-2">{t('pageSetup.marginPresets')}</span>
              <div className="flex flex-wrap gap-2">
                {marginPresets.map((preset) => {
                  const active =
                    Math.abs(draft.margins.top - preset.top) < 0.05 &&
                    Math.abs(draft.margins.left - preset.left) < 0.05 &&
                    Math.abs(draft.margins.bottom - preset.bottom) < 0.05 &&
                    Math.abs(draft.margins.right - preset.right) < 0.05;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          margins: {
                            top: preset.top,
                            left: preset.left,
                            bottom: preset.bottom,
                            right: preset.right,
                          },
                        }))
                      }
                      className={`m3-tactile h-8 px-3.5 rounded-full text-xs font-semibold cursor-pointer ${
                        active
                          ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                          : 'bg-[var(--m3-surface-container)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Margins Input */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(
                [
                  ['top', t('pageSetup.margin.top')],
                  ['left', t('pageSetup.margin.left')],
                  ['bottom', t('pageSetup.margin.bottom')],
                  ['right', t('pageSetup.margin.right')],
                ] as const
              ).map(([field, label]) => (
                <div key={field} className="flex flex-col gap-1">
                  <label
                    htmlFor={`margin-${field}`}
                    className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)]"
                  >
                    {label}
                  </label>
                  <input
                    id={`margin-${field}`}
                    type="number"
                    step="0.1"
                    min="1"
                    max="8"
                    value={draft.margins[field]}
                    onChange={(e) => setMargin(field, e.target.value)}
                    className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-sm text-[var(--m3-on-surface)] tabular-nums focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
                  />
                </div>
              ))}
            </div>

            {/* Citation Style Preference */}
            <div className="pt-2 border-t border-[var(--m3-outline-variant)] flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold">{t('pageSetup.citationStyle')}</div>
                <div className="text-[11px] text-[var(--m3-on-surface-variant)]">
                  {t('pageSetup.citationStyleDesc')}
                </div>
              </div>
              <div className="inline-flex rounded-full border border-[var(--m3-outline-variant)] overflow-hidden h-9">
                {(['APA', 'IEEE'] as CitationStyle[]).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setDraftCitation(style)}
                    className={`px-4 text-xs font-semibold cursor-pointer transition-colors ${
                      draftCitation === style
                        ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                        : 'bg-[var(--m3-surface)] text-[var(--m3-on-surface-variant)]'
                    }`}
                  >
                    {style === 'APA' ? 'APA 7th' : 'IEEE'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="shrink-0 px-5 py-3.5 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
            >
              {t('modal.common.cancel')}
            </button>
            <button
              type="submit"
              className="m3-tactile h-9 px-6 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
            >
              {t('pageSetup.apply')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
