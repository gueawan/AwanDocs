import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, Check, Globe, Heading, ImagePlus, Link2, Plus, Search, Table2, Upload, X } from 'lucide-react';
import { TEMPLATE_PRESETS } from '../../data/templates';
import { DocSection, TemplateKind } from '../../types/document';
import { useI18n } from '../../i18n';
import type { DocumentBookmarkTarget, DocumentHeadingTarget } from '../../utils/richFootnoteAndBookmark';

interface ModalShellProps {
  open: boolean;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  onClose: () => void;
  onSubmit?: (e: React.FormEvent) => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({
  open,
  title,
  subtitle,
  maxWidthClass = 'max-w-lg',
  onClose,
  onSubmit,
  footer,
  children,
}) => {
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const content = (
    <>
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
      {footer && (
        <div className="shrink-0 px-5 py-3.5 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-end gap-2">
          {footer}
        </div>
      )}
    </>
  );

  return (
    <div
      className="no-print m3-backdrop-animate fixed inset-0 z-[60] p-3 sm:p-4 flex items-center justify-center bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className={`m3-modal-animate w-full ${maxWidthClass} max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl text-[var(--m3-on-surface)]`}>
        <div className="shrink-0 px-5 py-4 bg-[var(--m3-surface-container)] flex items-start justify-between gap-4 border-b border-[var(--m3-outline-variant)]">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-[var(--m3-on-surface)]">{title}</h3>
            {subtitle && <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('modal.common.closeNamed', { title })}
            className="m3-tactile h-9 w-9 sm:h-8 sm:w-8 shrink-0 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {onSubmit ? (
          <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            {content}
          </form>
        ) : (
          <div className="flex flex-col flex-1 min-h-0 overflow-hidden">{content}</div>
        )}
      </div>
    </div>
  );
};

/* 1. Add Bab / Sub-bab Modal */
interface AddSectionModalProps {
  open: boolean;
  babList: DocSection[];
  defaultParentId?: string;
  onClose: () => void;
  onConfirm: (payload: { kind: 'bab' | 'subbab'; title: string; parentId?: string }) => void;
}

export const AddSectionModal: React.FC<AddSectionModalProps> = ({
  open,
  babList,
  defaultParentId,
  onClose,
  onConfirm,
}) => {
  const { t, pick } = useI18n();
  const [kind, setKind] = useState<'bab' | 'subbab'>('subbab');
  const [parentId, setParentId] = useState<string>(defaultParentId || babList[0]?.id || '');
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');

  const effectiveParentId = parentId || babList[0]?.id || '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError(t('addSection.requiredError'));
      return;
    }
    onConfirm({
      kind,
      title: title.trim(),
      parentId: kind === 'subbab' ? effectiveParentId : undefined,
    });
    setTitle('');
    setError('');
    onClose();
  };

  return (
    <ModalShell
      open={open}
      title={t('addSection.title')}
      subtitle={t('addSection.subtitle')}
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            {t('modal.common.cancel')}
          </button>
          <button
            type="submit"
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t('addSection.submit')}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex rounded-full border border-[var(--m3-outline-variant)] overflow-hidden h-10">
          <button
            type="button"
            onClick={() => setKind('subbab')}
            className={`flex-1 text-xs font-semibold cursor-pointer transition-colors border-r border-[var(--m3-outline-variant)] ${
              kind === 'subbab'
                ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                : 'bg-[var(--m3-surface)] text-[var(--m3-on-surface-variant)]'
            }`}
          >
            {t('addSection.subchapter')}
          </button>
          <button
            type="button"
            onClick={() => setKind('bab')}
            className={`flex-1 text-xs font-semibold cursor-pointer transition-colors ${
              kind === 'bab'
                ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                : 'bg-[var(--m3-surface)] text-[var(--m3-on-surface-variant)]'
            }`}
          >
            {t('addSection.chapter')}
          </button>
        </div>

        {kind === 'subbab' && babList.length > 0 && (
          <div className="flex flex-col gap-1">
            <label htmlFor="add-sec-parent" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
              {t('addSection.parentChapter')}
            </label>
            <select
              id="add-sec-parent"
              value={effectiveParentId}
              onChange={(e) => setParentId(e.target.value)}
              className="h-10 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3.5 text-sm text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
            >
              {babList.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-col gap-1">
          <label htmlFor="add-sec-title" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
            {kind === 'bab' ? t('addSection.chapterTitle') : t('addSection.subchapterTitle')}
          </label>
          <input
            id="add-sec-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setError('');
            }}
            placeholder={
              kind === 'bab'
                ? pick('Contoh: BAB VI LAMPIRAN PENELITIAN', 'Example: CHAPTER VI RESEARCH APPENDIX')
                : pick('Contoh: 1.8 Hipotesis Penelitian', 'Example: 1.8 Research Hypothesis')
            }
            className="h-10 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3.5 text-sm text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
          />
          {error && <span className="text-xs text-red-700 dark:text-red-400 px-1">{error}</span>}
        </div>
      </div>
    </ModalShell>
  );
};

/* 2. Template Picker Modal with Geometric Miniature SVG Previews */
const PRESET_EN_META: Record<
  TemplateKind,
  { name: string; chapterCountLabel: string; description: string }
> = {
  skripsi: {
    name: 'Complete Thesis / Final Project',
    chapterCountLabel: 'Cover + 8 Front Pages + 5 Chapters',
    description:
      'Complete thesis structure including Cover, Approval & Ratification pages, ID/EN Abstracts, Preface, auto Table of Contents/Figures/Tables, Chapters I to V, and Bibliography.',
  },
  proposal: {
    name: 'Thesis Proposal',
    chapterCountLabel: 'Cover + Approval + 3 Chapters',
    description:
      'Formal research proposal format with Cover, Approval Page, automatic Table of Contents, Chapter I Introduction, Chapter II Literature Review, Chapter III Methodology, and Bibliography.',
  },
  makalah: {
    name: 'Academic Course Paper',
    chapterCountLabel: 'Cover + Preface + 3 Chapters',
    description:
      'Concise academic paper layout with 3-3-3-3 cm margins, Preface, automatic Table of Contents, Introduction, Discussion, Conclusion, and Bibliography.',
  },
  laporan: {
    name: 'Lab / Internship Report',
    chapterCountLabel: 'Cover + Ratification + 4 Chapters',
    description:
      'Structured technical or lab report focused on methods, observation results, tabular data analysis, and conclusion.',
  },
  soal_ujian: {
    name: 'Exam Paper (2 Columns)',
    chapterCountLabel: '1-Column Header + 2-Column Questions + Key',
    description:
      'Print-ready F4 exam layout with 2 cm margins, full-width letterhead, exam info table, 2-column multiple-choice & essay questions, plus Answer Key.',
  },
  kosong: {
    name: 'Blank Document (Word Canvas)',
    chapterCountLabel: '1 Free Workspace Page',
    description:
      'Clean blank canvas ready to type without sample text — ideal for letters, essays, articles, or custom chapter structures.',
  },
};

const PresetMiniatureSvg: React.FC<{ kind: TemplateKind }> = ({ kind }) => {
  return (
    <svg
      viewBox="0 0 96 128"
      className="w-[72px] h-[96px] shrink-0 rounded-lg border border-slate-300 bg-white shadow-xs"
      role="img"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="96" height="128" fill="#FFFFFF" />

      {kind === 'skripsi' && (
        <>
          {/* Centered Thesis Title Block */}
          <rect x="18" y="12" width="60" height="4" rx="1" fill="#0F172A" />
          <rect x="24" y="19" width="48" height="3.5" rx="1" fill="#334155" />
          <rect x="34" y="26" width="28" height="2.5" rx="1" fill="#0B57D0" />
          {/* Hexagonal Academic Emblem */}
          <polygon
            points="48,38 62,46 62,62 48,70 34,62 34,46"
            fill="#EDF2FA"
            stroke="#0B57D0"
            strokeWidth="2"
          />
          <circle cx="48" cy="54" r="4" fill="#0B57D0" />
          {/* Author & NIM */}
          <rect x="32" y="80" width="32" height="2.5" rx="1" fill="#475569" />
          <rect x="28" y="85" width="40" height="3" rx="1" fill="#0F172A" />
          <rect x="36" y="90" width="24" height="2" rx="1" fill="#64748B" />
          {/* University Footer */}
          <rect x="22" y="106" width="52" height="3" rx="1" fill="#1E293B" />
          <rect x="28" y="112" width="40" height="2.5" rx="1" fill="#475569" />
          <rect x="36" y="117" width="24" height="2.5" rx="1" fill="#64748B" />
        </>
      )}

      {kind === 'proposal' && (
        <>
          {/* Header Accent & BAB I */}
          <rect x="14" y="11" width="68" height="4" rx="1" fill="#0F172A" />
          <rect x="30" y="18" width="36" height="3" rx="1" fill="#0B57D0" />
          <line x1="14" y1="25" x2="82" y2="25" stroke="#CBD5E1" strokeWidth="1" />
          {/* Intro Lines */}
          <rect x="14" y="30" width="28" height="2.5" rx="1" fill="#0B57D0" />
          <rect x="14" y="36" width="68" height="2" rx="1" fill="#94A3B8" />
          <rect x="14" y="40" width="62" height="2" rx="1" fill="#94A3B8" />
          {/* Methodology Flowchart */}
          <rect x="14" y="50" width="18" height="14" rx="2.5" fill="#EDF2FA" stroke="#0B57D0" strokeWidth="1.2" />
          <line x1="32" y1="57" x2="39" y2="57" stroke="#0B57D0" strokeWidth="1.2" />
          <rect x="39" y="50" width="18" height="14" rx="2.5" fill="#D3E3FD" stroke="#0B57D0" strokeWidth="1.2" />
          <line x1="57" y1="57" x2="64" y2="57" stroke="#0B57D0" strokeWidth="1.2" />
          <rect x="64" y="50" width="18" height="14" rx="2.5" fill="#EDF2FA" stroke="#0B57D0" strokeWidth="1.2" />
          {/* Schedule / Research Timeline */}
          <rect x="14" y="74" width="34" height="2.5" rx="1" fill="#334155" />
          <rect x="14" y="81" width="68" height="6" rx="1.5" fill="#F1F5F9" />
          <rect x="16" y="83" width="24" height="2" rx="1" fill="#0B57D0" />
          <rect x="14" y="90" width="68" height="6" rx="1.5" fill="#F1F5F9" />
          <rect x="32" y="92" width="28" height="2" rx="1" fill="#0B57D0" />
          <rect x="14" y="99" width="68" height="6" rx="1.5" fill="#F1F5F9" />
          <rect x="52" y="101" width="26" height="2" rx="1" fill="#0B57D0" />
          <rect x="44" y="116" width="8" height="2" rx="1" fill="#94A3B8" />
        </>
      )}

      {kind === 'makalah' && (
        <>
          {/* Paper Title & Author */}
          <rect x="20" y="12" width="56" height="4" rx="1" fill="#0F172A" />
          <rect x="30" y="19" width="36" height="2.5" rx="1" fill="#64748B" />
          {/* Abstract Highlight Box */}
          <rect x="14" y="28" width="68" height="20" rx="3" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="19" y="33" width="22" height="2.5" rx="1" fill="#0B57D0" />
          <rect x="19" y="38" width="58" height="2" rx="1" fill="#94A3B8" />
          <rect x="19" y="42" width="50" height="2" rx="1" fill="#94A3B8" />
          {/* Body Sections */}
          <rect x="14" y="56" width="34" height="3" rx="1" fill="#0F172A" />
          <rect x="18" y="63" width="64" height="2" rx="1" fill="#94A3B8" />
          <rect x="14" y="68" width="68" height="2" rx="1" fill="#94A3B8" />
          <rect x="14" y="73" width="60" height="2" rx="1" fill="#94A3B8" />
          <rect x="14" y="84" width="38" height="3" rx="1" fill="#0F172A" />
          <rect x="18" y="91" width="64" height="2" rx="1" fill="#94A3B8" />
          <rect x="14" y="96" width="68" height="2" rx="1" fill="#94A3B8" />
          <rect x="14" y="101" width="52" height="2" rx="1" fill="#94A3B8" />
          <rect x="44" y="116" width="8" height="2" rx="1" fill="#94A3B8" />
        </>
      )}

      {kind === 'laporan' && (
        <>
          {/* Lab Report Header */}
          <rect x="14" y="11" width="54" height="4" rx="1" fill="#0F172A" />
          <rect x="14" y="18" width="34" height="2.5" rx="1" fill="#146C2E" />
          {/* Data Table */}
          <rect x="14" y="26" width="68" height="8" fill="#EDF2FA" stroke="#94A3B8" strokeWidth="0.8" />
          <rect x="14" y="34" width="68" height="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.8" />
          <rect x="14" y="42" width="68" height="8" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.8" />
          <rect x="14" y="50" width="68" height="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.8" />
          <line x1="36" y1="26" x2="36" y2="58" stroke="#CBD5E1" strokeWidth="0.8" />
          <line x1="60" y1="26" x2="60" y2="58" stroke="#CBD5E1" strokeWidth="0.8" />
          {/* Bar Chart Illustration */}
          <rect x="14" y="66" width="68" height="36" rx="3" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.9" />
          <line x1="22" y1="94" x2="76" y2="94" stroke="#64748B" strokeWidth="1" />
          <rect x="26" y="82" width="8" height="12" rx="1" fill="#0B57D0" />
          <rect x="39" y="75" width="8" height="19" rx="1" fill="#146C2E" />
          <rect x="52" y="71" width="8" height="23" rx="1" fill="#0B57D0" />
          <rect x="65" y="78" width="8" height="16" rx="1" fill="#3B82F6" />
          {/* Caption & Summary */}
          <rect x="14" y="108" width="64" height="2" rx="1" fill="#94A3B8" />
          <rect x="14" y="113" width="48" height="2" rx="1" fill="#94A3B8" />
        </>
      )}

      {kind === 'soal_ujian' && (
        <>
          {/* Full-Width 1-Column Kop Ujian */}
          <circle cx="18" cy="17" r="5" fill="#EDF2FA" stroke="#0F172A" strokeWidth="1.2" />
          <rect x="27" y="12" width="54" height="3" rx="1" fill="#0F172A" />
          <rect x="31" y="17" width="46" height="2.2" rx="1" fill="#475569" />
          <rect x="35" y="21" width="38" height="1.8" rx="1" fill="#94A3B8" />
          {/* Double Kop Rule */}
          <line x1="12" y1="27" x2="84" y2="27" stroke="#0F172A" strokeWidth="1.6" />
          <line x1="12" y1="29.5" x2="84" y2="29.5" stroke="#0F172A" strokeWidth="0.7" />
          {/* Exam Identity Box */}
          <rect x="12" y="33" width="72" height="14" rx="1.5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.9" />
          <rect x="15" y="36" width="28" height="2" rx="1" fill="#475569" />
          <rect x="51" y="36" width="28" height="2" rx="1" fill="#475569" />
          <rect x="15" y="41" width="24" height="2" rx="1" fill="#94A3B8" />
          <rect x="51" y="41" width="24" height="2" rx="1" fill="#94A3B8" />
          {/* 2-Column Vertical Divider Rule */}
          <line x1="48" y1="53" x2="48" y2="118" stroke="#CBD5E1" strokeWidth="1" />
          {/* Left Column Questions (1 & 2) */}
          <rect x="12" y="54" width="32" height="2.5" rx="1" fill="#0B57D0" />
          <rect x="12" y="59" width="31" height="2" rx="1" fill="#334155" />
          <rect x="15" y="63" width="22" height="1.8" rx="1" fill="#94A3B8" />
          <rect x="15" y="67" width="24" height="1.8" rx="1" fill="#94A3B8" />
          <rect x="15" y="71" width="20" height="1.8" rx="1" fill="#94A3B8" />
          <rect x="12" y="81" width="31" height="2" rx="1" fill="#334155" />
          <rect x="15" y="85" width="25" height="1.8" rx="1" fill="#94A3B8" />
          <rect x="15" y="89" width="21" height="1.8" rx="1" fill="#94A3B8" />
          <rect x="15" y="93" width="23" height="1.8" rx="1" fill="#94A3B8" />
          <rect x="12" y="103" width="31" height="2" rx="1" fill="#334155" />
          <rect x="15" y="107" width="20" height="1.8" rx="1" fill="#94A3B8" />
          <rect x="15" y="111" width="24" height="1.8" rx="1" fill="#94A3B8" />
          {/* Right Column Questions (3 & 4) */}
          <rect x="52" y="54" width="31" height="2" rx="1" fill="#334155" />
          <rect x="55" y="58" width="24" height="1.8" rx="1" fill="#94A3B8" />
          <rect x="55" y="62" width="20" height="1.8" rx="1" fill="#94A3B8" />
          <rect x="55" y="66" width="25" height="1.8" rx="1" fill="#94A3B8" />
          <rect x="52" y="76" width="31" height="2" rx="1" fill="#334155" />
          <rect x="55" y="80" width="22" height="1.8" rx="1" fill="#94A3B8" />
          <rect x="55" y="84" width="25" height="1.8" rx="1" fill="#94A3B8" />
          <rect x="55" y="88" width="19" height="1.8" rx="1" fill="#94A3B8" />
          <rect x="52" y="99" width="32" height="2.5" rx="1" fill="#0B57D0" />
          <rect x="52" y="104" width="30" height="2" rx="1" fill="#94A3B8" />
          <rect x="52" y="109" width="26" height="2" rx="1" fill="#94A3B8" />
        </>
      )}

      {kind === 'kosong' && (
        <>
          {/* Clean Margin Frame Guides + Cursor */}
          <rect
            x="14"
            y="14"
            width="68"
            height="100"
            rx="1.5"
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <rect x="20" y="22" width="2" height="11" rx="0.8" fill="#0B57D0" />
          <rect x="25" y="25" width="30" height="2.5" rx="1" fill="#CBD5E1" />
        </>
      )}
    </svg>
  );
};

interface TemplatePickerModalProps {
  open: boolean;
  currentTemplate: TemplateKind;
  onClose: () => void;
  onSelectTemplate: (kind: TemplateKind) => void;
}

export const TemplatePickerModal: React.FC<TemplatePickerModalProps> = ({
  open,
  currentTemplate,
  onClose,
  onSelectTemplate,
}) => {
  const { isEn, t } = useI18n();

  return (
    <ModalShell
      open={open}
      title={t('templatePicker.title')}
      subtitle={t('templatePicker.subtitle')}
      maxWidthClass="max-w-3xl"
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
        >
          {t('modal.common.close')}
        </button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {TEMPLATE_PRESETS.map((preset) => {
          const isCurrent = preset.id === currentTemplate;
          const en = PRESET_EN_META[preset.id];
          const displayName = isEn ? en.name : preset.name;
          const displayCount = isEn ? en.chapterCountLabel : preset.chapterCountLabel;
          const displayDesc = isEn ? en.description : preset.description;

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                onSelectTemplate(preset.id);
                onClose();
              }}
              className={`m3-tactile w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3.5 ${
                isCurrent
                  ? 'border-[var(--m3-primary)] bg-[var(--m3-surface-container)] ring-2 ring-[var(--m3-primary)]/20'
                  : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] hover:border-[var(--m3-primary)] hover:bg-[var(--m3-surface-container-low)]'
              }`}
            >
              <PresetMiniatureSvg kind={preset.id} />

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-bold text-[var(--m3-on-surface)] leading-snug">
                    {displayName}
                  </div>
                  {isCurrent && (
                    <span className="text-[11px] font-bold text-[var(--m3-primary)] flex items-center gap-0.5 shrink-0 bg-[var(--m3-secondary-container)] px-2 py-0.5 rounded-full">
                      <Check className="w-3 h-3" />
                      {t('modal.common.active')}
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-semibold text-[var(--m3-primary)] mt-0.5">
                  {displayCount}
                </div>
                <p className="text-[11.5px] text-[var(--m3-on-surface-variant)] mt-1.5 leading-relaxed line-clamp-3">
                  {displayDesc}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </ModalShell>
  );
};

/* 3. Insert Table Modal */
interface InsertTableModalProps {
  open: boolean;
  suggestedPrefix: string;
  onClose: () => void;
  onInsert: (html: string) => void;
}

export const InsertTableModal: React.FC<InsertTableModalProps> = ({
  open,
  suggestedPrefix,
  onClose,
  onInsert,
}) => {
  const { t, pick } = useI18n();
  const [captionTitle, setCaptionTitle] = useState(() =>
    pick('Ringkasan Data Penelitian', 'Research Data Summary')
  );
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeRows = Math.min(10, Math.max(1, rows));
    const safeCols = Math.min(8, Math.max(1, cols));
    const fullCaption = `${suggestedPrefix} ${captionTitle.trim() || pick('Data Penelitian', 'Research Data')}`;

    const colWord = pick('Kolom', 'Column');
    const headers = Array.from({ length: safeCols }, (_, idx) => `<th>${colWord} ${idx + 1}</th>`).join('');
    const bodyRows = Array.from({ length: safeRows }, (_, rIdx) => {
      const cells = Array.from(
        { length: safeCols },
        (_, cIdx) => `<td>Data ${rIdx + 1}.${cIdx + 1}</td>`
      ).join('');
      return `<tr>${cells}</tr>`;
    }).join('');

    const html = `<p class="table-caption">${fullCaption}</p><table class="academic-table"><thead><tr>${headers}</tr></thead><tbody>${bodyRows}</tbody></table><p></p>`;
    onInsert(html);
    onClose();
  };

  return (
    <ModalShell
      open={open}
      title={t('insertTable.title')}
      subtitle={t('insertTable.subtitle')}
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            {t('modal.common.cancel')}
          </button>
          <button
            type="submit"
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Table2 className="w-4 h-4" />
            {t('insertTable.submit')}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="tbl-caption" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
            {t('insertTable.captionLabel', { prefix: suggestedPrefix })}
          </label>
          <input
            id="tbl-caption"
            type="text"
            value={captionTitle}
            onChange={(e) => setCaptionTitle(e.target.value)}
            className="h-10 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3.5 text-sm text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="tbl-rows" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
              {t('insertTable.rowsLabel')}
            </label>
            <input
              id="tbl-rows"
              type="number"
              min={1}
              max={10}
              value={rows}
              onChange={(e) => setRows(Number(e.target.value))}
              className="h-10 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3.5 text-sm text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="tbl-cols" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
              {t('insertTable.colsLabel')}
            </label>
            <input
              id="tbl-cols"
              type="number"
              min={1}
              max={8}
              value={cols}
              onChange={(e) => setCols(Number(e.target.value))}
              className="h-10 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3.5 text-sm text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
            />
          </div>
        </div>
      </div>
    </ModalShell>
  );
};

/* 4. Insert Image with Automatic Caption Modal */
interface InsertImageModalProps {
  open: boolean;
  suggestedPrefix: string;
  onClose: () => void;
  onInsert: (html: string) => void;
}

const DEFAULT_DIAGRAM_DATA_URL = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="200" viewBox="0 0 520 200">
    <rect width="520" height="200" fill="#ffffff"/>
    <rect x="24" y="56" width="130" height="76" rx="8" fill="#EDF2FA" stroke="#0B57D0" stroke-width="1.5"/>
    <text x="89" y="98" text-anchor="middle" font-family="Times New Roman, serif" font-size="13" font-weight="bold" fill="#041E49">Input Data</text>
    <line x1="154" y1="94" x2="194" y2="94" stroke="#1F1F1F" stroke-width="1.5"/>
    <polygon points="194,89 204,94 194,99" fill="#1F1F1F"/>
    <rect x="204" y="56" width="130" height="76" rx="8" fill="#D3E3FD" stroke="#0B57D0" stroke-width="1.5"/>
    <text x="269" y="98" text-anchor="middle" font-family="Times New Roman, serif" font-size="13" font-weight="bold" fill="#041E49">Proses Sistem</text>
    <line x1="334" y1="94" x2="374" y2="94" stroke="#1F1F1F" stroke-width="1.5"/>
    <polygon points="374,89 384,94 374,99" fill="#1F1F1F"/>
    <rect x="384" y="56" width="112" height="76" rx="8" fill="#EDF2FA" stroke="#0B57D0" stroke-width="1.5"/>
    <text x="440" y="98" text-anchor="middle" font-family="Times New Roman, serif" font-size="13" font-weight="bold" fill="#041E49">Luaran</text>
    <text x="260" y="30" text-anchor="middle" font-family="Times New Roman, serif" font-size="13" font-weight="bold" fill="#1F1F1F">Diagram Blok Arsitektur</text>
  </svg>`
)}`;

export const InsertImageModal: React.FC<InsertImageModalProps> = ({
  open,
  suggestedPrefix,
  onClose,
  onInsert,
}) => {
  const { t, pick } = useI18n();
  const [captionTitle, setCaptionTitle] = useState(() =>
    pick('Diagram Arsitektur Sistem', 'System Architecture Diagram')
  );
  const [imageDataUrl, setImageDataUrl] = useState<string>(DEFAULT_DIAGRAM_DATA_URL);
  const [customFileName, setCustomFileName] = useState<string | null>(null);

  const displayFileName =
    customFileName || pick('Diagram Blok Default (Siap Pakai)', 'Default Block Diagram (Ready to Use)');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCustomFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fullCaption = `${suggestedPrefix} ${captionTitle.trim() || pick('Ilustrasi Penelitian', 'Research Illustration')}`;
    const html = `<figure class="academic-figure"><img src="${imageDataUrl}" alt="${fullCaption}" /><figcaption>${fullCaption}</figcaption></figure><p></p>`;
    onInsert(html);
    onClose();
  };

  return (
    <ModalShell
      open={open}
      title={t('insertImage.title')}
      subtitle={t('insertImage.subtitle')}
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            {t('modal.common.cancel')}
          </button>
          <button
            type="submit"
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <ImagePlus className="w-4 h-4" />
            {t('insertImage.submit')}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="img-caption" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
            {t('insertImage.captionLabel', { prefix: suggestedPrefix })}
          </label>
          <input
            id="img-caption"
            type="text"
            value={captionTitle}
            onChange={(e) => setCaptionTitle(e.target.value)}
            className="h-10 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3.5 text-sm text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
          />
        </div>

        <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] p-3 text-center">
          <img
            src={imageDataUrl}
            alt={t('insertImage.previewAlt')}
            referrerPolicy="no-referrer"
            className="max-h-36 mx-auto rounded-lg bg-white border border-[var(--m3-outline-variant)] object-contain"
          />
          <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="text-[var(--m3-on-surface-variant)] truncate">{displayFileName}</span>
            <label className="m3-tactile inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] text-[var(--m3-on-surface)] font-semibold cursor-pointer shrink-0">
              <Upload className="w-3.5 h-3.5" />
              {t('insertImage.chooseFile')}
              <input type="file" accept="image/*" onChange={handleFileChange} className="sr-only" />
            </label>
          </div>
        </div>
      </div>
    </ModalShell>
  );
};

/* 5. Insert Hyperlink Modal (Ctrl+K) — External URL + Internal Bookmark/Heading Anchor */
export interface InsertHyperlinkPayload {
  url?: string;
  anchor?: string;
  targetSectionId?: string;
  targetHeadingTitle?: string;
  label: string;
}

interface InsertHyperlinkModalProps {
  open: boolean;
  initialText?: string;
  initialUrl?: string;
  isMediaTarget?: boolean;
  bookmarks?: DocumentBookmarkTarget[];
  headings?: DocumentHeadingTarget[];
  onClose: () => void;
  onInsert: (payload: InsertHyperlinkPayload) => void;
  onRemoveLink?: () => void;
}

export const InsertHyperlinkModal: React.FC<InsertHyperlinkModalProps> = ({
  open,
  initialText = '',
  initialUrl = '',
  isMediaTarget = false,
  bookmarks = [],
  headings = [],
  onClose,
  onInsert,
  onRemoveLink,
}) => {
  const { t, pick } = useI18n();
  const [linkKind, setLinkKind] = useState<'external' | 'internal'>('external');
  const [label, setLabel] = useState(initialText);
  const [url, setUrl] = useState(initialUrl || 'https://');
  const [selectedAnchor, setSelectedAnchor] = useState('');
  const [selectedMeta, setSelectedMeta] = useState<{
    sectionId?: string;
    headingTitle?: string;
    defaultLabel?: string;
  }>({});
  const [filterQuery, setFilterQuery] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      if (initialUrl && initialUrl.startsWith('#')) {
        setLinkKind('internal');
        setSelectedAnchor(initialUrl.slice(1));
        setUrl('https://');
      } else {
        setLinkKind('external');
        setSelectedAnchor('');
        setUrl(initialUrl || 'https://');
      }
      setLabel(initialText);
      setSelectedMeta({});
      setFilterQuery('');
      setError('');
    }
  }, [open, initialText, initialUrl]);

  const normalizedQuery = filterQuery.trim().toLowerCase();
  const filteredBookmarks = useMemo(
    () =>
      bookmarks.filter(
        (b) =>
          !normalizedQuery ||
          b.name.toLowerCase().includes(normalizedQuery) ||
          b.sectionTitle.toLowerCase().includes(normalizedQuery)
      ),
    [bookmarks, normalizedQuery]
  );
  const filteredHeadings = useMemo(
    () =>
      headings.filter(
        (h) =>
          !normalizedQuery ||
          h.title.toLowerCase().includes(normalizedQuery) ||
          h.anchorName.toLowerCase().includes(normalizedQuery)
      ),
    [headings, normalizedQuery]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (linkKind === 'internal') {
      if (!selectedAnchor) {
        setError(t('insertLink.internalRequired'));
        return;
      }
      const displayLabel = label.trim() || selectedMeta.defaultLabel || selectedAnchor;
      onInsert({
        anchor: selectedAnchor,
        targetSectionId: selectedMeta.sectionId,
        targetHeadingTitle: selectedMeta.headingTitle,
        label: displayLabel,
      });
      onClose();
      return;
    }

    const rawUrl = url.trim();
    if (!rawUrl || rawUrl === 'https://') {
      setError(t('insertLink.urlRequired'));
      return;
    }
    const normalizedUrl = /^https?:\/\/|^mailto:/i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const displayLabel = label.trim() || normalizedUrl;
    onInsert({ url: normalizedUrl, label: displayLabel });
    onClose();
  };

  return (
    <ModalShell
      open={open}
      title={t('insertLink.title')}
      subtitle={t('insertLink.subtitle')}
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          {isMediaTarget && initialUrl && onRemoveLink && (
            <button
              type="button"
              onClick={() => {
                onRemoveLink();
                onClose();
              }}
              className="m3-tactile h-9 px-4 mr-auto rounded-full text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
            >
              {pick('Hapus Tautan', 'Remove Link')}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            {t('modal.common.cancel')}
          </button>
          <button
            type="submit"
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Link2 className="w-4 h-4" />
            {t('insertLink.submit')}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Link Type Segmented Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)]">
          <button
            type="button"
            onClick={() => {
              setLinkKind('external');
              setError('');
            }}
            className={`h-8 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              linkKind === 'external'
                ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] shadow-xs'
                : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)]'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            {t('insertLink.tabExternal')}
          </button>
          <button
            type="button"
            onClick={() => {
              setLinkKind('internal');
              setError('');
            }}
            className={`h-8 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              linkKind === 'internal'
                ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] shadow-xs'
                : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            {t('insertLink.tabInternal')}
          </button>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="link-label-input"
            className="text-xs font-semibold text-[var(--m3-on-surface-variant)]"
          >
            {t('insertLink.textLabel')}
          </label>
          <input
            id="link-label-input"
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={t('insertLink.textPlaceholder')}
            className="h-10 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3.5 text-sm text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
          />
        </div>

        {linkKind === 'external' ? (
          <div className="flex flex-col gap-1">
            <label
              htmlFor="link-url-input"
              className="text-xs font-semibold text-[var(--m3-on-surface-variant)]"
            >
              {t('insertLink.urlLabel')}
            </label>
            <input
              id="link-url-input"
              type="text"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setError('');
              }}
              placeholder="https://scholar.google.com"
              className="h-10 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3.5 text-sm text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
            />
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder={t('insertLink.searchTargets')}
                className="w-full h-9 pl-8 pr-3 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-xs text-[var(--m3-on-surface)] focus:outline-none focus:border-[var(--m3-primary)]"
              />
            </div>

            <div className="space-y-2">
              {filteredBookmarks.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1 flex items-center gap-1">
                    <Bookmark className="w-3 h-3" />
                    {t('insertLink.bookmarksGroup')} ({filteredBookmarks.length})
                  </div>
                  {filteredBookmarks.map((bm) => {
                    const active = selectedAnchor === bm.name;
                    return (
                      <button
                        key={`bm-${bm.name}`}
                        type="button"
                        onClick={() => {
                          setSelectedAnchor(bm.name);
                          setSelectedMeta({ sectionId: bm.sectionId, defaultLabel: bm.name });
                          if (!label.trim()) setLabel(bm.name);
                          setError('');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--m3-primary-container)] border-[var(--m3-primary)] text-[var(--m3-on-primary-container)]'
                            : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold truncate">#{bm.name}</div>
                          <div className="text-[10px] opacity-75 truncate">{bm.sectionTitle}</div>
                        </div>
                        {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {filteredHeadings.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1 flex items-center gap-1">
                    <Heading className="w-3 h-3" />
                    {t('insertLink.headingsGroup')} ({filteredHeadings.length})
                  </div>
                  {filteredHeadings.map((hdg) => {
                    const active = selectedAnchor === hdg.anchorName;
                    return (
                      <button
                        key={`hdg-${hdg.sectionId}-${hdg.anchorName}`}
                        type="button"
                        onClick={() => {
                          setSelectedAnchor(hdg.anchorName);
                          setSelectedMeta({
                            sectionId: hdg.sectionId,
                            headingTitle: hdg.title,
                            defaultLabel: hdg.title,
                          });
                          if (!label.trim()) setLabel(hdg.title);
                          setError('');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--m3-primary-container)] border-[var(--m3-primary)] text-[var(--m3-on-primary-container)]'
                            : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'
                        }`}
                      >
                        <div className="min-w-0 flex items-center gap-2">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)] shrink-0">
                            H{hdg.level}
                          </span>
                          <span className="font-medium truncate">{hdg.title}</span>
                        </div>
                        {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {filteredBookmarks.length === 0 && filteredHeadings.length === 0 && (
                <p className="text-xs text-[var(--m3-on-surface-variant)] bg-[var(--m3-surface-container-low)] rounded-xl p-3 text-center">
                  {t('insertLink.noTargets')}
                </p>
              )}
            </div>
          </div>
        )}

        {error && <span className="block text-xs text-red-600 dark:text-red-400 px-1">{error}</span>}
      </div>
    </ModalShell>
  );
};
