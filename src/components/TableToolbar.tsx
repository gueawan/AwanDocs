import React from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Columns,
  Combine,
  Maximize2,
  Repeat2,
  Rows,
  SplitSquareHorizontal,
  Table2,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n';

export type TableBorderPreset = 'academic' | 'all' | 'none';

export interface TableToolbarProps {
  open: boolean;
  borderPreset: TableBorderPreset;
  repeatHeaderRow: boolean;
  onAddRowAbove: () => void;
  onAddRowBelow: () => void;
  onDeleteRow: () => void;
  onAddColLeft: () => void;
  onAddColRight: () => void;
  onDeleteCol: () => void;
  onMergeRight: () => void;
  onSplitCell: () => void;
  onToggleAutoFit: () => void;
  onSetBorderPreset: (preset: TableBorderPreset) => void;
  onToggleRepeatHeaderRow: () => void;
  onSetCellAlign: (vAlign: 'top' | 'middle' | 'bottom', hAlign: 'left' | 'center' | 'right') => void;
  onSetCellBgColor: (hex: string) => void;
  onInsertTableCaption?: () => void;
  onClose: () => void;
}

const CELL_BG_SWATCHES = [
  { labelId: 'Transparan', labelEn: 'Transparent', value: 'transparent' },
  { labelId: 'Putih', labelEn: 'White', value: '#FFFFFF' },
  { labelId: 'Biru Lembut', labelEn: 'Soft Blue', value: '#EDF2FA' },
  { labelId: 'Abu Lembut', labelEn: 'Soft Gray', value: '#F1F5F9' },
  { labelId: 'Kuning Sorot', labelEn: 'Highlight Yellow', value: '#FEF9C3' },
  { labelId: 'Hijau Lembut', labelEn: 'Soft Green', value: '#DCFCE7' },
];

export const TableToolbar: React.FC<TableToolbarProps> = React.memo(({
  open,
  borderPreset,
  repeatHeaderRow,
  onAddRowAbove,
  onAddRowBelow,
  onDeleteRow,
  onAddColLeft,
  onAddColRight,
  onDeleteCol,
  onMergeRight,
  onSplitCell,
  onToggleAutoFit,
  onSetBorderPreset,
  onToggleRepeatHeaderRow,
  onSetCellAlign,
  onSetCellBgColor,
  onInsertTableCaption,
  onClose,
}) => {
  const { t, pick } = useI18n();
  if (!open) return null;

  const vAlignLabel = (va: 'top' | 'middle' | 'bottom') =>
    va === 'top' ? pick('Atas', 'Top') : va === 'middle' ? pick('Tengah', 'Middle') : pick('Bawah', 'Bottom');
  const hAlignLabel = (ha: 'left' | 'center' | 'right') =>
    ha === 'left' ? pick('Kiri', 'Left') : ha === 'center' ? pick('Tengah', 'Center') : pick('Kanan', 'Right');

  return (
    <div
      role="toolbar"
      aria-label={t('tableBar.toolbarAria')}
      data-table-toolbar="true"
      onMouseDown={(e) => {
        if ((e.target as HTMLElement).tagName !== 'SELECT') {
          e.preventDefault();
        }
      }}
      className="m3-popover-enter no-print mb-2.5 flex flex-wrap items-center gap-1.5 rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] px-2.5 py-2 text-[11px] font-sans text-[var(--m3-on-surface)] shadow-sm"
    >
      <span className="inline-flex items-center gap-1 font-bold text-[var(--m3-primary)] pr-1">
        <Table2 className="w-3.5 h-3.5 shrink-0" /> {t('tableBar.label')}
      </span>

      {/* Row Operations */}
      <div className="inline-flex items-center gap-1">
        <button
          type="button"
          onClick={onAddRowAbove}
          title={t('tableBar.addRowAboveTitle')}
          className="m3-tactile h-7 px-2 rounded-lg bg-[var(--m3-surface)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] font-semibold flex items-center gap-1 cursor-pointer border border-[var(--m3-outline-variant)]"
        >
          <Rows className="w-3 h-3" /> {t('tableBar.addRowAbove')}
        </button>
        <button
          type="button"
          onClick={onAddRowBelow}
          title={t('tableBar.addRowBelowTitle')}
          className="m3-tactile h-7 px-2 rounded-lg bg-[var(--m3-surface)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] font-semibold flex items-center gap-1 cursor-pointer border border-[var(--m3-outline-variant)]"
        >
          <Rows className="w-3 h-3" /> {t('tableBar.addRowBelow')}
        </button>
        <button
          type="button"
          onClick={onDeleteRow}
          title={t('tableBar.deleteRowTitle')}
          className="m3-tactile h-7 px-2 rounded-lg bg-[var(--m3-surface)] text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 font-semibold flex items-center gap-1 cursor-pointer border border-[var(--m3-outline-variant)]"
        >
          <Trash2 className="w-3 h-3" /> {t('tableBar.deleteRow')}
        </button>
      </div>

      {/* Column Operations */}
      <div className="inline-flex items-center gap-1 pl-1 border-l border-[var(--m3-outline-variant)]">
        <button
          type="button"
          onClick={onAddColLeft}
          title={t('tableBar.addColLeftTitle')}
          className="m3-tactile h-7 px-2 rounded-lg bg-[var(--m3-surface)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] font-semibold flex items-center gap-1 cursor-pointer border border-[var(--m3-outline-variant)]"
        >
          <Columns className="w-3 h-3" /> {t('tableBar.addColLeft')}
        </button>
        <button
          type="button"
          onClick={onAddColRight}
          title={t('tableBar.addColRightTitle')}
          className="m3-tactile h-7 px-2 rounded-lg bg-[var(--m3-surface)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] font-semibold flex items-center gap-1 cursor-pointer border border-[var(--m3-outline-variant)]"
        >
          <Columns className="w-3 h-3" /> {t('tableBar.addColRight')}
        </button>
        <button
          type="button"
          onClick={onDeleteCol}
          title={t('tableBar.deleteColTitle')}
          className="m3-tactile h-7 px-2 rounded-lg bg-[var(--m3-surface)] text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 font-semibold flex items-center gap-1 cursor-pointer border border-[var(--m3-outline-variant)]"
        >
          <Trash2 className="w-3 h-3" /> {t('tableBar.deleteCol')}
        </button>
      </div>

      {/* Merge / Split / AutoFit */}
      <div className="inline-flex items-center gap-1 pl-1 border-l border-[var(--m3-outline-variant)]">
        <button
          type="button"
          onClick={onMergeRight}
          title={t('tableBar.mergeTitle')}
          className="m3-tactile h-7 px-2 rounded-lg bg-[var(--m3-surface)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] font-semibold flex items-center gap-1 cursor-pointer border border-[var(--m3-outline-variant)]"
        >
          <Combine className="w-3 h-3" /> {t('tableBar.merge')}
        </button>
        <button
          type="button"
          onClick={onSplitCell}
          title={t('tableBar.splitTitle')}
          className="m3-tactile h-7 px-2 rounded-lg bg-[var(--m3-surface)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] font-semibold flex items-center gap-1 cursor-pointer border border-[var(--m3-outline-variant)]"
        >
          <SplitSquareHorizontal className="w-3 h-3" /> {t('tableBar.split')}
        </button>
        <button
          type="button"
          onClick={onToggleAutoFit}
          title={t('tableBar.autoFitTitle')}
          className="m3-tactile h-7 px-2 rounded-lg bg-[var(--m3-surface)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] font-semibold flex items-center gap-1 cursor-pointer border border-[var(--m3-outline-variant)]"
        >
          <Maximize2 className="w-3 h-3" /> {t('tableBar.autoFit')}
        </button>
      </div>

      {/* Border Style & Repeat Header Row */}
      <div className="inline-flex items-center gap-1 pl-1 border-l border-[var(--m3-outline-variant)]">
        <select
          aria-label={t('tableBar.borderStyleAria')}
          value={borderPreset}
          onChange={(e) => onSetBorderPreset(e.target.value as TableBorderPreset)}
          className="h-7 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-2 text-[11px] font-semibold cursor-pointer"
        >
          <option value="academic">{t('tableBar.borderAcademic')}</option>
          <option value="all">{t('tableBar.borderAll')}</option>
          <option value="none">{t('tableBar.borderNone')}</option>
        </select>
        <button
          type="button"
          aria-pressed={repeatHeaderRow}
          onClick={onToggleRepeatHeaderRow}
          title={t('tableBar.repeatHeaderTitle')}
          className={`m3-tactile h-7 px-2 rounded-lg font-semibold flex items-center gap-1 cursor-pointer border ${
            repeatHeaderRow
              ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] border-[var(--m3-primary)]'
              : 'bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border-[var(--m3-outline-variant)] hover:bg-[var(--m3-surface-container-high)]'
          }`}
        >
          <Repeat2 className="w-3 h-3" /> {t('tableBar.repeatHeader')}
        </button>
      </div>

      {/* Horizontal Alignment + 9-Position Cell Grid */}
      <div className="inline-flex items-center gap-1 pl-1 border-l border-[var(--m3-outline-variant)]">
        <button
          type="button"
          title={t('tableBar.alignLeft')}
          aria-label={t('tableBar.alignLeft')}
          onClick={() => onSetCellAlign('middle', 'left')}
          className="m3-tactile h-7 w-7 rounded-lg bg-[var(--m3-surface)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] flex items-center justify-center border border-[var(--m3-outline-variant)] cursor-pointer"
        >
          <AlignLeft className="w-3 h-3" />
        </button>
        <button
          type="button"
          title={t('tableBar.alignCenter')}
          aria-label={t('tableBar.alignCenter')}
          onClick={() => onSetCellAlign('middle', 'center')}
          className="m3-tactile h-7 w-7 rounded-lg bg-[var(--m3-surface)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] flex items-center justify-center border border-[var(--m3-outline-variant)] cursor-pointer"
        >
          <AlignCenter className="w-3 h-3" />
        </button>
        <button
          type="button"
          title={t('tableBar.alignRight')}
          aria-label={t('tableBar.alignRight')}
          onClick={() => onSetCellAlign('middle', 'right')}
          className="m3-tactile h-7 w-7 rounded-lg bg-[var(--m3-surface)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] flex items-center justify-center border border-[var(--m3-outline-variant)] cursor-pointer"
        >
          <AlignRight className="w-3 h-3" />
        </button>
        <div
          className="grid grid-cols-3 gap-0.5 pl-1"
          title={t('tableBar.alignGridTitle')}
        >
          {(['top', 'middle', 'bottom'] as const).map((va) =>
            (['left', 'center', 'right'] as const).map((ha) => (
              <button
                key={`${va}-${ha}`}
                type="button"
                title={t('tableBar.alignCellTitle', { v: vAlignLabel(va), h: hAlignLabel(ha) })}
                aria-label={t('tableBar.alignCellAria', { v: vAlignLabel(va), h: hAlignLabel(ha) })}
                onClick={() => onSetCellAlign(va, ha)}
                className="h-2.5 w-2.5 rounded-[2px] bg-[var(--m3-outline-variant)] hover:bg-[var(--m3-primary)] cursor-pointer"
              />
            ))
          )}
        </div>
      </div>

      {/* Cell Shading Swatches */}
      <div className="flex items-center gap-1 pl-1 border-l border-[var(--m3-outline-variant)]">
        {CELL_BG_SWATCHES.map((sw) => {
          const swLabel = pick(sw.labelId, sw.labelEn);
          return (
            <button
              key={sw.value}
              type="button"
              title={t('tableBar.shadingTitle', { label: swLabel })}
              aria-label={t('tableBar.shadingAria', { label: swLabel })}
              onClick={() => onSetCellBgColor(sw.value)}
              style={{ backgroundColor: sw.value === 'transparent' ? '#FFFFFF' : sw.value }}
              className="w-5 h-5 rounded-full border border-black/25 cursor-pointer hover:scale-110 transition-transform flex items-center justify-center text-[9px] font-bold text-slate-600"
            >
              {sw.value === 'transparent' ? '×' : ''}
            </button>
          );
        })}
      </div>

      {onInsertTableCaption && (
        <button
          type="button"
          onClick={onInsertTableCaption}
          title={t('tableBar.captionTitle')}
          className="m3-tactile h-7 px-2 rounded-lg bg-[var(--m3-surface)] text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] font-semibold flex items-center gap-1 cursor-pointer border border-[var(--m3-outline-variant)]"
        >
          <Tag className="w-3 h-3" /> {t('tableBar.caption')}
        </button>
      )}

      <button
        type="button"
        onClick={onClose}
        aria-label={t('tableBar.closeAria')}
        className="ml-auto h-6 w-6 rounded-lg hover:bg-[var(--m3-surface)] flex items-center justify-center cursor-pointer text-[var(--m3-on-surface-variant)]"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
});
