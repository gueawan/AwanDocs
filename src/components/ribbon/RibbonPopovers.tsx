import React from 'react';
import {
  ArrowDownAZ, ArrowUpZA, Check, RemoveFormatting, SlidersHorizontal, X
} from 'lucide-react';
import { useI18n } from '../../i18n';
import type {
  ColumnPresetKind,
  DocAccentColor,
  LineNumberMode,
  MailMergeDocType,
  MarkupViewMode,
  PageBorderStyle,
  PageColorKind,
  PageNumberingScheme,
  PageNumberPosition,
  PaperSizeKind,
  ShapeEffectPreset,
} from '../../types/document';
import { DOC_ACCENT_HEX, PAGE_COLOR_HEX, PAPER_SIZES_MM, WORD_FONT_OPTIONS } from '../../utils/documentLogic';
import { WORDART_STYLES, type WordArtStyleId } from '../../data/wordArtPresets';
import {
  BORDER_OPTIONS, CASE_OPTIONS, DOCUMENT_FONT_PAIRINGS, DOCUMENT_THEMES, HIGHLIGHT_SWATCHES, isMarginEqual, LINE_SPACINGS, MARGIN_PRESETS, normalizeHexColor, PARAGRAPH_SPACING_PRESETS, PopoverKind, RIBBON_FONT_SIZES, RibbonPortalPopover, SHADING_COLORS, SPECIAL_SYMBOLS, STANDARD_COLORS, STYLE_SETS, TEXT_EFFECT_PRESETS, THEME_COLOR_ROWS, VISUAL_STYLES, WATERMARK_PRESETS, WordRibbonProps
} from './RibbonControls';

const LazyShapesGalleryPopoverContent = React.lazy(() =>
  import('../modals/WordShapesCatalog').then((m) => ({ default: m.ShapesGalleryPopoverContent }))
);

const DOC_ACCENT_LABEL_EN: Record<DocAccentColor, string> = {
  ocean: 'Academic Blue',
  'classic-black': 'Classic Black',
  emerald: 'Emerald Green',
  maroon: 'Maroon',
  violet: 'Elegant Violet',
};

const PAGE_COLOR_LABEL_EN: Record<PageColorKind, string> = {
  white: 'Pure White',
  cream: 'Reading Cream',
  'soft-gray': 'Soft Gray',
};

const PAPER_SIZE_LABEL_EN: Record<PaperSizeKind, string> = {
  A4: 'A4 (21 × 29.7 cm)',
  F4: 'F4 / Folio (21.5 × 33 cm)',
  Letter: 'Letter (21.59 × 27.94 cm)',
  Legal: 'Legal (21.59 × 35.56 cm)',
  B5: 'B5 (17.6 × 25 cm)',
};

const WORDART_LABEL_EN: Record<WordArtStyleId, string> = {
  'ocean-grad': 'Ocean Gradient',
  'classic-shadow': 'Classic Shadow',
  'clean-outline': 'Clean Outline',
  'emerald-accent': 'Emerald Accent',
  'maroon-banner': 'Official Maroon Banner',
  'amber-editorial': 'Amber Editorial',
};

export interface RibbonPopoversProps {
  ribbonProps: WordRibbonProps;
  openPopover: PopoverKind;
  popoverAnchor: HTMLElement | null;
  closePopover: () => void;
  gridHover: { rows: number; cols: number };
  setGridHover: React.Dispatch<React.SetStateAction<{ rows: number; cols: number }>>;
  customWatermark: string;
  setCustomWatermark: React.Dispatch<React.SetStateAction<string>>;
  activeFontColor: string;
  activeHighlightColor: string;
  customHexInput: string;
  setCustomHexInput: React.Dispatch<React.SetStateAction<string>>;
  applyFontColor: (hex: string) => void;
  applyHighlightColor: (color: string) => void;
}

export const RibbonPopovers: React.FC<RibbonPopoversProps> = ({
  ribbonProps,
  openPopover,
  popoverAnchor,
  closePopover,
  gridHover,
  setGridHover,
  customWatermark,
  setCustomWatermark,
  activeFontColor,
  activeHighlightColor,
  customHexInput,
  setCustomHexInput,
  applyFontColor,
  applyHighlightColor,
}) => {
  const { t, pick, lang, setLang } = useI18n();
  const {
    pageSetup,
    onJumpToSectionKind,
    onClipboardPaste,
    onExecCommand,
    onApplyVisualStyle,
    activeVisualStyle,
    onChangeFontFamily,
    onChangeFontSize,
    onTransformCase,
    onChangeLineSpacing,
    onApplyParagraphShading,
    onApplyParagraphBorder,
    onSortText,
    onSelectAllEditor,
    onInsertBreak,
    onQuickInsertTable,
    onOpenInsertTable,
    onInsertShape,
    onOpenDrawingCanvas,
    onOpenFreeformDraw,
    onInsertQuickPart,
    onInsertWordArt,
    onInsertSymbol,
    onUpdatePageSetup,
    onOpenPageSetupModal,
    onInsertMailMergeField,
    onPasteWithMode,
    onApplyUnderlineStyle,
    onApplyTextEffect,
    onInsertNumberingStyle,
    onSelectObjects,
    onOpenFontModal,
    onApplyCoverPreset,
    onArrangeMedia,
    onAddTextTocLevel,
    onApplyStyleSet,
    onApplyDocumentTheme,
    onOpenPageBordersModal,
    onApplyTocPreset,
    onRemoveToc,
    onNavigateFootnote,
    onOpenMailMergeModal,
    mailMergeDocType = 'surat',
    onSelectMailMergeDocType,
    onImportMailMergeCsv,
    onGenerateAllMailMergePages,
    onPrintAllMailMerge,
    onExportMailMergeDocx,
    readAloudRate = 1,
    onChangeReadAloudRate,
    proofingLanguage = 'id',
    onChangeProofingLanguage,
    onOpenTranslate,
    markupView = 'all',
    onChangeMarkupView,
    markupFilters = { comments: true, insertions: true, formatting: true },
    onToggleMarkupFilter,
  } = ribbonProps;

  return (
    <>
      {/* ================= SHARED PORTAL POPOVERS (Zero Duplication, Zero Clipping) ================= */}
      <RibbonPortalPopover open={openPopover === 'pasteMode'} anchorEl={popoverAnchor} widthPx={244} ariaLabel={pick('Opsi Tempel', 'Paste Options')} className="p-1.5 space-y-0.5">
        {([
          ['keep', pick('Tempel Rapi (Smart Sanitize)', 'Keep Clean Formatting (Smart Sanitize)')],
          ['merge', pick('Gabungkan Format (Merge)', 'Merge Formatting')],
          ['plain', pick('Tempel Tanpa Format (Ctrl+Shift+V)', 'Keep Text Only (Ctrl+Shift+V)')],
        ] as const).map(([m, lbl]) => (
          <button key={m} type="button" role="menuitem" onClick={() => { (onPasteWithMode ? () => onPasteWithMode(m) : onClipboardPaste)(); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'fontFamily'} anchorEl={popoverAnchor} widthPx={256} role="listbox" ariaLabel={pick('Pilih Jenis Huruf', 'Choose Font Family')} className="p-1.5 space-y-0.5">
        <div className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
          {pick('Pilih Jenis Huruf (16 Font)', 'Choose Font Family (16 Fonts)')}
        </div>
        {WORD_FONT_OPTIONS.map((font) => {
          const selected = pageSetup.defaultFontFamily.toLowerCase() === font.value.toLowerCase();
          return (
            <button key={font.value} type="button" role="option" aria-selected={selected} onMouseDown={(e) => e.preventDefault()} onClick={() => { onChangeFontFamily(font.value); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left cursor-pointer ${selected ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>
              <span style={{ fontFamily: font.cssStack }} className="text-[13px] font-medium truncate">{font.label}</span>
              <span className="flex items-center gap-1.5 shrink-0">
                <span className="text-[9.5px] font-sans uppercase text-[var(--m3-on-surface-variant)]">{font.category}</span>
                {selected && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
              </span>
            </button>
          );
        })}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'fontSize'} anchorEl={popoverAnchor} widthPx={116} role="listbox" ariaLabel={pick('Pilih Ukuran Huruf', 'Choose Font Size')} className="p-1.5 space-y-0.5">
        {Array.from(new Set([...RIBBON_FONT_SIZES, pageSetup.defaultFontSizePt])).sort((a, b) => a - b).map((pt) => {
          const selected = pageSetup.defaultFontSizePt === pt;
          return (
            <button key={pt} type="button" role="option" aria-selected={selected} onMouseDown={(e) => e.preventDefault()} onClick={() => { onChangeFontSize(pt); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-mono font-semibold cursor-pointer ${selected ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>
              <span>{pt} pt</span>
              {selected && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            </button>
          );
        })}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'caseMenu'} anchorEl={popoverAnchor} widthPx={224} ariaLabel={pick('Ubah Kapitalisasi', 'Change Case')} className="p-1.5 space-y-0.5">
        {CASE_OPTIONS.map((opt) => (
          <button key={opt.mode} type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onTransformCase(opt.mode); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
            <div className="text-xs font-semibold">{opt.label}</div>
            <div className="text-[10px] text-[var(--m3-on-surface-variant)]">{pick(opt.example, opt.exampleEn)}</div>
          </button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'underlineStyle'} anchorEl={popoverAnchor} widthPx={204} ariaLabel={pick('Gaya Garis Bawah', 'Underline Styles')} className="p-1.5 space-y-0.5">
        <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onExecCommand('underline'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          {pick('Garis Bawah Tunggal (Ctrl+U)', 'Single Underline (Ctrl+U)')}
        </button>
        <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onApplyUnderlineStyle?.('double'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          {pick('Garis Bawah Ganda (Double)', 'Double Underline')}
        </button>
        <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onApplyUnderlineStyle?.('dashed'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          {pick('Garis Bawah Putus-putus', 'Dashed Underline')}
        </button>
      </RibbonPortalPopover>

      {/* 15-Card Visual Text Effects & Typography Gallery */}
      <RibbonPortalPopover open={openPopover === 'textEffects'} anchorEl={popoverAnchor} widthPx={270} role="dialog" ariaLabel={pick('Galeri Efek Teks dan Tipografi', 'Text Effects and Typography Gallery')} className="p-2.5">
        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-0.5 mb-2">
          {pick('Efek Teks & Tipografi (15 Gaya)', 'Text Effects & Typography (15 Styles)')}
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {TEXT_EFFECT_PRESETS.map((preset) => {
            const presetLabel = pick(preset.label, preset.labelEn);
            return (
              <button
                key={preset.id}
                type="button"
                title={presetLabel}
                aria-label={pick(`Efek Teks: ${preset.label}`, `Text Effect: ${preset.labelEn}`)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onApplyTextEffect?.(preset.id);
                  closePopover();
                }}
                className={`m3-tactile h-11 w-full rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                  preset.darkPreviewBg
                    ? 'bg-[#0F172A] border-slate-700 hover:border-[var(--m3-primary)]'
                    : 'bg-white border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] hover:bg-[#F8FAFC]'
                }`}
              >
                <span aria-hidden="true" className="text-[20px] leading-none select-none" style={preset.previewStyle}>
                  A
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-2.5 pt-2 border-t border-[var(--m3-outline-variant)] space-y-0.5">
          <button
            type="button"
            role="menuitem"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onApplyTextEffect?.('clear');
              closePopover();
            }}
            className="m3-tactile w-full flex items-center gap-2 text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer"
          >
            <RemoveFormatting className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)]" />
            <span>{pick('Hapus Efek Teks', 'Clear Text Effects')}</span>
          </button>
          {onOpenFontModal && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onOpenFontModal();
                closePopover();
              }}
              className="m3-tactile w-full flex items-center gap-2 text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{pick('Dialog Font Detail...', 'Font Dialog...')}</span>
            </button>
          )}
        </div>
      </RibbonPortalPopover>

      {/* MS Word Full Font Color Picker: Automatic + 10x6 Theme Colors + 10 Standard Colors + Custom HEX */}
      <RibbonPortalPopover open={openPopover === 'textColor'} anchorEl={popoverAnchor} widthPx={252} role="dialog" ariaLabel={pick('Palet Warna Huruf', 'Font Color Palette')} className="p-3 space-y-2.5">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => applyFontColor('#000000')}
          className="m3-tactile w-full h-8 px-2.5 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] flex items-center gap-2 text-xs font-semibold cursor-pointer"
        >
          <span className="w-4 h-4 rounded-xs bg-[#000000] border border-black/25 shrink-0" />
          <span>{pick('Otomatis (Hitam)', 'Automatic (Black)')}</span>
        </button>

        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] mb-1.5">
            {pick('Warna Tema', 'Theme Colors')}
          </div>
          <div className="space-y-1">
            {THEME_COLOR_ROWS.map((row, rowIdx) => (
              <div
                key={rowIdx}
                className={`grid grid-cols-10 gap-1 ${rowIdx === 0 ? 'pb-1 mb-1 border-b border-[var(--m3-outline-variant)]/60' : ''}`}
              >
                {row.map((swatch, colIdx) => {
                  const isActive = activeFontColor.toUpperCase() === swatch.hex.toUpperCase();
                  const swatchLabel = pick(swatch.label, swatch.labelEn);
                  return (
                    <button
                      key={`${rowIdx}-${colIdx}`}
                      type="button"
                      title={`${swatchLabel} (${swatch.hex})`}
                      aria-label={pick(`Warna tema ${swatch.label}`, `Theme color ${swatch.labelEn}`)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyFontColor(swatch.hex)}
                      className={`w-full aspect-square rounded-[3px] border cursor-pointer transition-transform hover:scale-115 ${
                        isActive
                          ? 'ring-2 ring-[var(--m3-primary)] ring-offset-1 border-black/40 z-10'
                          : 'border-black/20'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] mb-1.5">
            {pick('Warna Standar', 'Standard Colors')}
          </div>
          <div className="grid grid-cols-10 gap-1">
            {STANDARD_COLORS.map((swatch) => {
              const isActive = activeFontColor.toUpperCase() === swatch.hex.toUpperCase();
              const swatchLabel = pick(swatch.label, swatch.labelEn);
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  title={`${swatchLabel} (${swatch.hex})`}
                  aria-label={pick(`Warna standar ${swatch.label}`, `Standard color ${swatch.labelEn}`)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyFontColor(swatch.hex)}
                  className={`w-full aspect-square rounded-[3px] border cursor-pointer transition-transform hover:scale-115 ${
                    isActive
                      ? 'ring-2 ring-[var(--m3-primary)] ring-offset-1 border-black/40 z-10'
                      : 'border-black/20'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              );
            })}
          </div>
        </div>

        <div className="pt-2 border-t border-[var(--m3-outline-variant)]">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] mb-1.5">
            {pick('Warna Kustom...', 'More Colors...')}
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              aria-label={pick('Pilih warna kustom', 'Choose custom color')}
              value={normalizeHexColor(customHexInput) || '#0B57D0'}
              onChange={(e) => setCustomHexInput(e.target.value.toUpperCase())}
              className="w-8 h-7 p-0.5 rounded-md border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] cursor-pointer shrink-0"
            />
            <input
              type="text"
              aria-label={pick('Kode HEX warna kustom', 'Custom color HEX code')}
              value={customHexInput}
              onChange={(e) => setCustomHexInput(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const valid = normalizeHexColor(customHexInput);
                  if (valid) applyFontColor(valid);
                }
              }}
              placeholder="#0B57D0"
              maxLength={7}
              className="flex-1 min-w-0 h-7 rounded-md border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2 font-mono text-[11px] font-semibold text-[var(--m3-on-surface)]"
            />
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                const valid = normalizeHexColor(customHexInput);
                if (valid) applyFontColor(valid);
              }}
              className="m3-tactile h-7 px-2.5 rounded-md bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-[11px] font-semibold cursor-pointer shrink-0"
            >
              {pick('Pakai', 'Apply')}
            </button>
          </div>
        </div>
      </RibbonPortalPopover>

      {/* MS Word 15-Color Highlight Palette (5x3 Grid) + No Color */}
      <RibbonPortalPopover open={openPopover === 'highlight'} anchorEl={popoverAnchor} widthPx={228} role="dialog" ariaLabel={pick('Palet Warna Sorot', 'Highlight Color Palette')} className="p-3 space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
          {pick('Warna Sorot (Highlight)', 'Text Highlight Color')}
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {HIGHLIGHT_SWATCHES.map((swatch) => {
            const isActive = activeHighlightColor.toUpperCase() === swatch.hex.toUpperCase();
            const swatchLabel = pick(swatch.label, swatch.labelEn);
            return (
              <button
                key={swatch.hex}
                type="button"
                title={swatchLabel}
                aria-label={pick(`Sorot ${swatch.label}`, `Highlight ${swatch.labelEn}`)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyHighlightColor(swatch.hex)}
                className={`h-7 w-full rounded-md border cursor-pointer transition-transform hover:scale-105 ${
                  isActive
                    ? 'ring-2 ring-[var(--m3-primary)] ring-offset-1 border-black/40'
                    : 'border-black/20'
                }`}
                style={{ backgroundColor: swatch.hex }}
              />
            );
          })}
        </div>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => applyHighlightColor('transparent')}
          className="m3-tactile w-full h-8 px-2.5 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer"
        >
          <X className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)]" />
          <span>{pick('Tanpa Warna (No Color)', 'No Color')}</span>
        </button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'numberingStyle'} anchorEl={popoverAnchor} widthPx={196} ariaLabel={pick('Gaya Penomoran', 'Numbering Styles')} className="p-1.5 space-y-0.5">
        {([
          ['decimal', pick('1. 2. 3. (Angka)', '1. 2. 3. (Numbers)')],
          ['lower-alpha', pick('a. b. c. (Huruf Kecil)', 'a. b. c. (Lowercase)')],
          ['upper-alpha', pick('A. B. C. (Huruf Besar)', 'A. B. C. (Uppercase)')],
          ['upper-roman', pick('I. II. III. (Romawi Besar)', 'I. II. III. (Upper Roman)')],
          ['lower-roman', pick('i. ii. iii. (Romawi Kecil)', 'i. ii. iii. (Lower Roman)')],
        ] as const).map(([lt, lbl]) => (
          <button key={lt} type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { if (onInsertNumberingStyle) onInsertNumberingStyle(lt); else onExecCommand('insertOrderedList'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'sortMenu'} anchorEl={popoverAnchor} widthPx={186} ariaLabel={pick('Urutkan Paragraf', 'Sort Paragraphs')} className="p-1.5 space-y-0.5">
        <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onSortText('asc'); closePopover(); }} className="m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          <ArrowDownAZ className="w-3.5 h-3.5 text-[var(--m3-primary)]" /> {pick('Urutkan A-Z', 'Sort A-Z')}
        </button>
        <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onSortText('desc'); closePopover(); }} className="m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          <ArrowUpZA className="w-3.5 h-3.5 text-[var(--m3-primary)]" /> {pick('Urutkan Z-A', 'Sort Z-A')}
        </button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'lineSpacing'} anchorEl={popoverAnchor} widthPx={176} role="listbox" ariaLabel={pick('Spasi Baris', 'Line Spacing')} className="p-1.5 space-y-0.5">
        {LINE_SPACINGS.map((sp) => {
          const selected = Math.abs(pageSetup.defaultLineSpacing - sp.value) < 0.05;
          return (
            <button key={sp.value} type="button" role="option" aria-selected={selected} onMouseDown={(e) => e.preventDefault()} onClick={() => { onChangeLineSpacing(sp.value); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs cursor-pointer ${selected ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] font-bold' : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] font-medium'}`}>
              <span><span className="font-mono mr-1.5">{sp.label}</span><span className="text-[11px] opacity-80">{pick(sp.desc, sp.descEn)}</span></span>
              {selected && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            </button>
          );
        })}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'shading'} anchorEl={popoverAnchor} widthPx={200} ariaLabel={pick('Shading Paragraf', 'Paragraph Shading')} className="p-2 space-y-1.5">
        <div className="text-[10.5px] font-bold uppercase text-[var(--m3-on-surface-variant)] px-1">{pick('Shading Paragraf', 'Paragraph Shading')}</div>
        <div className="grid grid-cols-6 gap-1.5 px-1">
          {SHADING_COLORS.map((sw) => {
            const swLabel = pick(sw.label, sw.labelEn);
            return (
              <button key={sw.value} type="button" title={swLabel} aria-label={pick(`Shading ${sw.label}`, `Shading ${sw.labelEn}`)} onMouseDown={(e) => e.preventDefault()} onClick={() => { onApplyParagraphShading(sw.value); closePopover(); }} className="w-6 h-6 rounded-full border border-black/20 cursor-pointer flex items-center justify-center text-[9px] font-bold text-slate-600" style={{ backgroundColor: sw.value === 'transparent' ? '#FFFFFF' : sw.value }}>
                {sw.value === 'transparent' ? '×' : ''}
              </button>
            );
          })}
        </div>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'borders'} anchorEl={popoverAnchor} widthPx={196} ariaLabel={pick('Garis Batas Paragraf', 'Paragraph Borders')} className="p-1.5 space-y-0.5">
        {BORDER_OPTIONS.map((opt) => (
          <button key={opt.id} type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onApplyParagraphBorder(opt.id); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{pick(opt.label, opt.labelEn)}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'stylesGallery'} anchorEl={popoverAnchor} widthPx={330} align="right" role="dialog" ariaLabel={pick('Galeri Styles Penuh', 'Full Styles Gallery')} className="p-2.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1 mb-2">
          {pick('Galeri Styles Visual (9 Gaya)', 'Visual Styles Gallery (9 Styles)')}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {VISUAL_STYLES.map((st) => {
            const isSelected = activeVisualStyle === st.id;
            return (
              <button key={st.id} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { onApplyVisualStyle(st.id); closePopover(); }} className={`m3-tactile p-2 rounded-xl border text-left cursor-pointer ${isSelected ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)]' : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)]/70 hover:border-[var(--m3-primary)]'}`}>
                <div className={st.previewClass}>{pick(st.preview, st.previewEn)}</div>
                <div className="text-[10px] font-semibold text-[var(--m3-on-surface-variant)] mt-1 truncate">{pick(st.label, st.labelEn)}</div>
              </button>
            );
          })}
        </div>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'selectMenu'} anchorEl={popoverAnchor} widthPx={208} align="right" ariaLabel={pick('Opsi Seleksi', 'Selection Options')} className="p-1.5 space-y-0.5">
        <button type="button" role="menuitem" onClick={() => { onSelectAllEditor(); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          {pick('Pilih Semua (Ctrl+A)', 'Select All (Ctrl+A)')}
        </button>
        <button type="button" role="menuitem" onClick={() => { onSelectObjects?.(); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          {pick('Pilih Objek (Panel Seleksi)', 'Select Objects (Selection Pane)')}
        </button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'coverGallery'} anchorEl={popoverAnchor} widthPx={236} ariaLabel={pick('Galeri Halaman Sampul', 'Cover Page Gallery')} className="p-1.5 space-y-0.5">
        <button type="button" role="menuitem" onClick={() => { onJumpToSectionKind('cover'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          {pick('Buka Halaman Cover Aktif', 'Go to Active Cover Page')}
        </button>
        <div className="my-1 border-t border-[var(--m3-outline-variant)]" />
        {([
          ['skripsi', pick('Cover Skripsi / Tugas Akhir', 'Thesis / Final Project Cover')],
          ['makalah', pick('Cover Makalah Kelompok', 'Group Paper Cover')],
          ['laporan', pick('Cover Laporan Praktikum', 'Lab Report Cover')],
          ['modern', pick('Cover Modern Minimalis', 'Modern Minimalist Cover')],
        ] as const).map(([preset, lbl]) => (
          <button key={preset} type="button" role="menuitem" onClick={() => { onApplyCoverPreset?.(preset); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'tableGrid'} anchorEl={popoverAnchor} widthPx={292} role="dialog" ariaLabel={pick('Pilih Ukuran Grid Tabel 10x8', 'Choose 10x8 Table Grid Size')} className="p-3">
        <div className="flex items-center justify-between text-xs font-semibold mb-2">
          <span>{pick('Sisipkan Tabel', 'Insert Table')}</span>
          <span className="font-mono text-[var(--m3-primary)]">{gridHover.rows} × {gridHover.cols}</span>
        </div>
        <div className="grid grid-cols-10 gap-1 mb-2.5">
          {Array.from({ length: 80 }, (_, idx) => {
            const r = Math.floor(idx / 10) + 1;
            const c = (idx % 10) + 1;
            const highlighted = r <= gridHover.rows && c <= gridHover.cols;
            return (
              <button key={`${r}-${c}`} type="button" aria-label={pick(`Sisipkan tabel ${r} baris ${c} kolom`, `Insert ${r} by ${c} table`)} onMouseEnter={() => setGridHover({ rows: r, cols: c })} onClick={() => { onQuickInsertTable(r, c); closePopover(); }} className={`h-5 w-full rounded border cursor-pointer ${highlighted ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)]' : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)]'}`} />
            );
          })}
        </div>
        <button type="button" onClick={() => { closePopover(); onOpenInsertTable(); }} className="m3-tactile w-full h-8 rounded-lg bg-[var(--m3-surface-container)] hover:bg-[var(--m3-secondary-container)] text-[11px] font-semibold cursor-pointer">
          {pick('Opsi Tabel & Judul Kustom...', 'Insert Table & Custom Caption...')}
        </button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'shapes'} anchorEl={popoverAnchor} widthPx={340} role="dialog" ariaLabel={pick('Galeri Bentuk SVG (8 Kategori)', 'SVG Shapes Gallery (8 Categories)')} className="p-0 overflow-hidden">
        {openPopover === 'shapes' && (
          <React.Suspense fallback={<div className="p-4 text-xs text-[var(--m3-on-surface-variant)]">{pick('Memuat galeri bentuk...', 'Loading shapes gallery...')}</div>}>
            <LazyShapesGalleryPopoverContent
              onSelectShape={(id) => {
                onInsertShape(id);
                closePopover();
              }}
              onOpenDrawingCanvas={() => {
                closePopover();
                onOpenDrawingCanvas?.();
              }}
              onOpenFreeform={() => {
                closePopover();
                onOpenFreeformDraw?.();
              }}
            />
          </React.Suspense>
        )}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'pageNum'} anchorEl={popoverAnchor} widthPx={240} ariaLabel={pick('Format dan Posisi Nomor Halaman', 'Page Number Format and Position')} className="p-2 space-y-1">
        <div className="px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)]">{pick('Format Penomoran', 'Numbering Format')}</div>
        {([
          ['academic', pick('Campuran (i, ii & 1, 2)', 'Mixed (i, ii & 1, 2)')],
          ['arabic', pick('Semua Angka (1, 2, 3)', 'All Arabic (1, 2, 3)')],
          ['roman', pick('Semua Romawi (i, ii, iii)', 'All Roman (i, ii, iii)')],
        ] as const).map(([val, label]) => (
          <button key={val} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ pageNumberingScheme: val as PageNumberingScheme }); closePopover(); }} className={`m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${pageSetup.pageNumberingScheme === val ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>{label}</button>
        ))}
        <div className="px-2 pt-1.5 border-t border-[var(--m3-outline-variant)] text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)]">{pick('Posisi Nomor Halaman', 'Page Number Position')}</div>
        {([
          ['bottom-center', pick('Bawah Tengah', 'Bottom Center')],
          ['bottom-right', pick('Bawah Kanan', 'Bottom Right')],
          ['top-right', pick('Atas Kanan', 'Top Right')],
          ['top-center', pick('Atas Tengah', 'Top Center')],
        ] as const).map(([pos, lbl]) => (
          <button key={pos} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ pageNumberPosition: pos as PageNumberPosition }); closePopover(); }} className={`m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${(pageSetup.pageNumberPosition || 'bottom-center') === pos ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>{lbl}</button>
        ))}
        <label className="flex items-center gap-2 px-2 pt-1.5 border-t border-[var(--m3-outline-variant)] text-xs cursor-pointer">
          <input type="checkbox" checked={pageSetup.differentFirstPage !== false} onChange={(e) => onUpdatePageSetup({ differentFirstPage: e.target.checked })} />
          <span>{pick('Halaman Pertama Berbeda (Cover)', 'Different First Page (Cover)')}</span>
        </label>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'quickParts'} anchorEl={popoverAnchor} widthPx={256} ariaLabel={pick('Blok Quick Parts Akademik', 'Academic Quick Parts Blocks')} className="p-1.5 space-y-0.5">
        {([
          ['keaslian', pick('Pernyataan Keaslian Karya', 'Statement of Originality'), pick('Blok pernyataan orisinalitas + tanda tangan', 'Originality declaration block + signature')],
          ['pengesahan', pick('Pengesahan Pembimbing & Penguji', 'Advisor & Examiner Approval'), pick('Tabel 4 kolom tanda tangan dosen', '4-column lecturer signature table')],
          ['abstrak_box', pick('Kotak Abstrak & Kata Kunci', 'Abstract & Keywords Box'), pick('Bingkai ringkasan penelitian siap isi', 'Ready-to-fill research summary frame')],
          ['kop_surat', pick('Kop Surat Resmi', 'Official Letterhead'), pick('Header instansi bergaris bawah ganda', 'Institution header with double underline')],
        ] as const).map(([id, title, desc]) => (
          <button key={id} type="button" role="menuitem" onClick={() => { onInsertQuickPart(id); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-2 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
            <div className="text-xs font-semibold">{title}</div>
            <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">{desc}</div>
          </button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'wordArt'} anchorEl={popoverAnchor} widthPx={290} align="right" role="dialog" ariaLabel={pick('Pilih Gaya WordArt', 'Choose WordArt Style')} className="p-2.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1 mb-2">
          {pick('Gaya Tipografi WordArt', 'WordArt Typography Styles')}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {WORDART_STYLES.map((ws) => (
            <button key={ws.id} type="button" onClick={() => { onInsertWordArt(ws.id); closePopover(); }} className="m3-tactile p-2 rounded-xl border border-[var(--m3-outline-variant)] bg-white hover:border-[var(--m3-primary)] text-center cursor-pointer">
              <div className="text-base leading-tight" style={ws.previewStyle}>Aa</div>
              <div className="text-[10px] font-semibold text-slate-700 mt-1 truncate">{pick(ws.label, WORDART_LABEL_EN[ws.id])}</div>
            </button>
          ))}
        </div>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'symbol'} anchorEl={popoverAnchor} widthPx={268} align="right" role="dialog" ariaLabel={pick('Palet Simbol Khusus', 'Special Symbols Palette')} className="p-2.5">
        <div className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mb-2 px-0.5">
          {pick('Simbol Ilmiah & Transliterasi Arab', 'Scientific Symbols & Arabic Transliteration')}
        </div>
        <div className="grid grid-cols-5 gap-1">
          {SPECIAL_SYMBOLS.map((sym) => (
            <button key={sym} type="button" aria-label={pick(`Sisipkan simbol ${sym}`, `Insert symbol ${sym}`)} onMouseDown={(e) => e.preventDefault()} onClick={() => { onInsertSymbol(sym); closePopover(); }} className="m3-tactile h-8 rounded-lg bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] border border-[var(--m3-outline-variant)]/70 font-serif text-sm cursor-pointer">{sym}</button>
          ))}
        </div>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'shapeEffects'} anchorEl={popoverAnchor} widthPx={190} ariaLabel={pick('Efek Visual Shapes', 'Shape Visual Effects')} className="p-1.5 space-y-0.5">
        {([
          ['clean', pick('Datar (Clean)', 'Flat (Clean)')],
          ['soft-shadow', pick('Bayangan Halus', 'Soft Shadow')],
          ['crisp-outline', pick('Bayangan Tegas', 'Crisp Shadow')],
        ] as const).map(([fx, lbl]) => (
          <button key={fx} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ shapeEffectPreset: fx as ShapeEffectPreset }); closePopover(); }} className={`m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${(pageSetup.shapeEffectPreset || 'clean') === fx ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'watermark'} anchorEl={popoverAnchor} widthPx={280} align="right" role="dialog" ariaLabel={pick('Watermark Halaman', 'Page Watermark')} className="p-3 space-y-2.5">
        <div className="text-[11px] font-bold uppercase text-[var(--m3-on-surface-variant)]">{pick('Preset Watermark', 'Watermark Presets')}</div>
        <div className="grid grid-cols-2 gap-1.5">
          {WATERMARK_PRESETS.map((preset) => {
            const presetVal = pick(preset.value, preset.valueEn);
            const presetLbl = pick(preset.label, preset.labelEn);
            return (
              <button key={preset.label} type="button" onClick={() => { onUpdatePageSetup({ watermarkText: presetVal, watermarkImageUrl: '' }); setCustomWatermark(presetVal); closePopover(); }} className={`m3-tactile h-8 px-2 rounded-lg text-[11px] font-semibold cursor-pointer border truncate ${(pageSetup.watermarkText || '') === presetVal && !pageSetup.watermarkImageUrl ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] border-[var(--m3-primary)]' : 'bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] border-[var(--m3-outline-variant)]'}`}>{presetLbl}</button>
            );
          })}
        </div>
        <div className="pt-2 border-t border-[var(--m3-outline-variant)] flex items-center gap-1.5">
          <input type="text" value={customWatermark} onChange={(e) => setCustomWatermark(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { onUpdatePageSetup({ watermarkText: customWatermark.trim(), watermarkImageUrl: '' }); closePopover(); } }} placeholder={pick('Teks watermark kustom...', 'Custom watermark text...')} className="flex-1 min-w-0 h-8 rounded-lg bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] border border-[var(--m3-outline-variant)] px-2 text-xs" />
          <button type="button" onClick={() => { onUpdatePageSetup({ watermarkText: customWatermark.trim(), watermarkImageUrl: '' }); closePopover(); }} className="m3-tactile h-8 px-2.5 rounded-lg bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-[11px] font-semibold cursor-pointer">
            {pick('Terapkan', 'Apply')}
          </button>
        </div>
        <div className="pt-2 border-t border-[var(--m3-outline-variant)] flex items-center justify-between gap-2">
          <label className="m3-tactile h-7 px-2.5 rounded-lg bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] border border-[var(--m3-outline-variant)] text-[11px] font-semibold cursor-pointer inline-flex items-center">
            <span>{pick('Gambar Watermark...', 'Picture Watermark...')}</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (!f) return;
                const reader = new FileReader();
                reader.onload = () => {
                  onUpdatePageSetup({ watermarkImageUrl: String(reader.result || ''), watermarkText: '' });
                  closePopover();
                };
                reader.readAsDataURL(f);
              }}
            />
          </label>
          {(pageSetup.watermarkText || pageSetup.watermarkImageUrl) && (
            <button type="button" onClick={() => { onUpdatePageSetup({ watermarkText: '', watermarkImageUrl: '' }); setCustomWatermark(''); closePopover(); }} className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer">
              {pick('Hapus Watermark', 'Remove Watermark')}
            </button>
          )}
        </div>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'pageColor'} anchorEl={popoverAnchor} widthPx={224} align="right" ariaLabel={pick('Warna Halaman', 'Page Color')} className="p-2 space-y-1">
        {(Object.keys(PAGE_COLOR_HEX) as PageColorKind[]).map((key) => {
          const item = PAGE_COLOR_HEX[key];
          const isSelected = !pageSetup.pageColorCustomHex && (pageSetup.pageColor || 'white') === key;
          return (
            <button key={key} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ pageColor: key, pageColorCustomHex: '' }); closePopover(); }} className={`m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${isSelected ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'}`}>
              <span className="w-4 h-4 rounded-full border border-black/20 shrink-0" style={{ backgroundColor: item.bg }} />
              <span>{pick(item.label, PAGE_COLOR_LABEL_EN[key])}</span>
            </button>
          );
        })}
        <div className="pt-1.5 mt-1 border-t border-[var(--m3-outline-variant)] px-1 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)]">{pick('Warna Kustom', 'Custom Color')}</span>
            <input
              type="color"
              aria-label={pick('Pilih warna halaman kustom', 'Choose custom page color')}
              value={pageSetup.pageColorCustomHex || '#FFFFFF'}
              onChange={(e) => onUpdatePageSetup({ pageColorCustomHex: e.target.value })}
              className="w-8 h-6 rounded border border-[var(--m3-outline-variant)] bg-transparent cursor-pointer"
            />
          </div>
          <button type="button" onClick={() => { onUpdatePageSetup({ pageColor: 'white', pageColorCustomHex: '' }); closePopover(); }} className="m3-tactile w-full h-7 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] text-[11px] font-semibold cursor-pointer">
            {pick('Tanpa Warna (Reset Putih)', 'No Color (Reset White)')}
          </button>
        </div>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'pageBorder'} anchorEl={popoverAnchor} widthPx={216} align="right" ariaLabel={pick('Batas Halaman', 'Page Borders')} className="p-1.5 space-y-0.5">
        {([
          ['none', pick('Tanpa Bingkai', 'None')],
          ['single', pick('Garis Tunggal', 'Single Border')],
          ['double', pick('Garis Ganda', 'Double Border')],
          ['dashed', pick('Garis Putus-putus', 'Dashed Border')],
        ] as const).map(([val, label]) => (
          <button key={val} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ pageBorder: val as PageBorderStyle, pageBorderConfig: undefined }); closePopover(); }} className={`m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${(pageSetup.pageBorder || 'none') === val && !pageSetup.pageBorderConfig ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'}`}>{label}</button>
        ))}
        <div className="my-1 border-t border-[var(--m3-outline-variant)]" />
        <button type="button" role="menuitem" onClick={() => { closePopover(); onOpenPageBordersModal?.(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          {pick('Batas & Bayangan Kustom...', 'Borders and Shading...')}
        </button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'quickJump'} anchorEl={popoverAnchor} widthPx={200} align="right" ariaLabel={pick('Lompat Cepat', 'Quick Jump')} className="p-1.5 space-y-0.5">
        {([
          { kind: 'cover', label: pick('Halaman Cover', 'Cover Page') },
          { kind: 'pengesahan', label: pick('Lembar Pengesahan', 'Approval Page') },
          { kind: 'abstrak', label: pick('Abstrak', 'Abstract') },
          { kind: 'daftar_isi', label: pick('Daftar Isi Otomatis', 'Table of Contents') },
          { kind: 'daftar_gambar', label: pick('Daftar Gambar', 'List of Figures') },
          { kind: 'daftar_tabel', label: pick('Daftar Tabel', 'List of Tables') },
          { kind: 'daftar_pustaka', label: pick('Daftar Pustaka', 'Bibliography') },
        ] as const).map((shortcut) => (
          <button key={shortcut.kind} type="button" role="menuitem" onClick={() => { onJumpToSectionKind(shortcut.kind); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] cursor-pointer">{shortcut.label}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'margins'} anchorEl={popoverAnchor} widthPx={228} ariaLabel={pick('Preset Margin', 'Margin Presets')} className="p-1.5 space-y-0.5">
        {MARGIN_PRESETS.map((preset) => (
          <button key={preset.label} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ margins: preset.margins }); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${isMarginEqual(pageSetup.margins, preset.margins) ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'}`}>
            <span>{pick(preset.label, preset.labelEn)}</span>
            <span className="text-[10.5px] opacity-75">{pick(preset.desc, preset.descEn)}</span>
          </button>
        ))}
        <div className="my-1 border-t border-[var(--m3-outline-variant)]" />
        <button type="button" role="menuitem" onClick={() => { closePopover(); onOpenPageSetupModal(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          {pick('Margin Kustom...', 'Custom Margins...')}
        </button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'breaks'} anchorEl={popoverAnchor} widthPx={268} ariaLabel={pick('Jenis Pemisah (Breaks)', 'Breaks')} className="p-1.5 space-y-0.5">
        <div className="px-2 py-1 text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)]">{pick('Pemisah Halaman & Kolom', 'Page & Column Breaks')}</div>
        <button type="button" role="menuitem" onClick={() => { onInsertBreak('page'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          <div className="text-xs font-semibold">{pick('Page Break', 'Page Break')}</div>
          <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">{pick('Mulai teks di halaman baru berikutnya', 'Start text on the next new page')}</div>
        </button>
        <button type="button" role="menuitem" onClick={() => { onInsertBreak('column'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          <div className="text-xs font-semibold">{pick('Column Break', 'Column Break')}</div>
          <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">{pick('Pindah ke kolom berikutnya', 'Continue text in the next column')}</div>
        </button>
        <div className="px-2 pt-2 pb-1 text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)] border-t border-[var(--m3-outline-variant)] mt-1">{pick('Pemisah Bagian (Section Breaks)', 'Section Breaks')}</div>
        <button type="button" role="menuitem" onClick={() => { onInsertBreak('section-next'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          <div className="text-xs font-semibold">{pick('Section Break (Halaman Berikutnya)', 'Section Break (Next Page)')}</div>
          <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">{pick('Bagian baru mulai di halaman baru', 'Start new section on the next page')}</div>
        </button>
        <button type="button" role="menuitem" onClick={() => { onInsertBreak('section-continuous'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          <div className="text-xs font-semibold">{pick('Section Break (Berkelanjutan)', 'Section Break (Continuous)')}</div>
          <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">{pick('Bagian baru di halaman yang sama', 'Start new section on the same page')}</div>
        </button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'arrangeMenu'} anchorEl={popoverAnchor} widthPx={232} align="right" ariaLabel={pick('Menu Susun Objek', 'Arrange Objects Menu')} className="p-1.5 space-y-0.5">
        {([
          ['wrap-inline', pick('Bungkus: Sejajar Teks', 'Wrap: In Line with Text')],
          ['wrap-square', pick('Bungkus: Kotak (Square)', 'Wrap: Square')],
          ['wrap-infront', pick('Bungkus: Di Depan Teks', 'Wrap: In Front of Text')],
          ['wrap-behind', pick('Bungkus: Di Belakang Teks', 'Wrap: Behind Text')],
          ['front', pick('Bawa ke Depan', 'Bring to Front')],
          ['back', pick('Kirim ke Belakang', 'Send to Back')],
          ['align-left', pick('Rata Kiri', 'Align Left')],
          ['align-center', pick('Rata Tengah', 'Align Center')],
          ['align-right', pick('Rata Kanan', 'Align Right')],
          ['rotate-90r', pick('Putar Kanan 90°', 'Rotate Right 90°')],
          ['rotate-90l', pick('Putar Kiri 90°', 'Rotate Left 90°')],
          ['flip-h', pick('Balik Horizontal', 'Flip Horizontal')],
          ['flip-v', pick('Balik Vertikal', 'Flip Vertical')],
        ] as const).map(([act, lbl]) => (
          <button key={act} type="button" role="menuitem" onClick={() => { onArrangeMedia?.(act); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'addTocLevel'} anchorEl={popoverAnchor} widthPx={204} ariaLabel={pick('Atur Level Daftar Isi', 'Set Table of Contents Level')} className="p-1.5 space-y-0.5">
        {([
          [0, pick('Jangan Tampilkan di Daftar Isi', 'Do Not Show in Table of Contents')],
          [1, 'Level 1 (Heading 1)'],
          [2, 'Level 2 (Heading 2)'],
          [3, 'Level 3 (Heading 3)'],
        ] as const).map(([lvl, lbl]) => (
          <button key={lvl} type="button" role="menuitem" onClick={() => { onAddTextTocLevel?.(lvl); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'mergeField'} anchorEl={popoverAnchor} widthPx={196} ariaLabel={pick('Pilih Bidang Mail Merge', 'Choose Mail Merge Field')} className="p-1.5 space-y-0.5">
        {['{{Nama}}', '{{NIM}}', '{{Prodi}}', '{{Keterangan}}'].map((tag) => (
          <button key={tag} type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onInsertMailMergeField(tag); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-mono font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] cursor-pointer">{tag}</button>
        ))}
      </RibbonPortalPopover>

      {/* ================= NEW 5-TAB 1:1 DESKTOP PARITY POPOVERS ================= */}

      {/* DESIGN: Document Themes */}
      <RibbonPortalPopover open={openPopover === 'docThemes'} anchorEl={popoverAnchor} widthPx={268} ariaLabel={pick('Tema Dokumen', 'Document Themes')} className="p-2 space-y-1">
        <div className="px-2 py-0.5 text-[10.5px] font-bold uppercase text-[var(--m3-on-surface-variant)]">{pick('Tema Dokumen Terpadu', 'Built-in Document Themes')}</div>
        {DOCUMENT_THEMES.map((theme) => {
          const active = pageSetup.documentThemeId === theme.id;
          return (
            <button key={theme.id} type="button" role="menuitem" onClick={() => { onApplyDocumentTheme?.(theme); closePopover(); }} className={`m3-tactile w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left cursor-pointer ${active ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>
              <span className="w-5 h-5 rounded-lg border border-black/15 shrink-0" style={{ backgroundColor: theme.accentHex }} />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold truncate">{pick(theme.label, theme.labelEn)}</div>
                <div className="text-[10.5px] text-[var(--m3-on-surface-variant)] truncate">{pick(theme.desc, theme.descEn)}</div>
              </div>
              {active && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" />}
            </button>
          );
        })}
      </RibbonPortalPopover>

      {/* DESIGN: Expanded Style Sets */}
      <RibbonPortalPopover open={openPopover === 'docStyleSets'} anchorEl={popoverAnchor} widthPx={310} role="dialog" ariaLabel={pick('Galeri Style Set Penuh', 'Full Style Set Gallery')} className="p-2.5 space-y-2">
        <div className="text-[10.5px] font-bold uppercase text-[var(--m3-on-surface-variant)] px-1">{pick('Galeri Style Set Dokumen', 'Document Style Set Gallery')}</div>
        <div className="grid grid-cols-2 gap-2">
          {STYLE_SETS.map((set) => (
            <button key={set.id} type="button" onClick={() => { onApplyStyleSet(set.id); closePopover(); }} className="m3-tactile p-2.5 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] text-left cursor-pointer">
              <div style={{ fontFamily: set.fontFamily }}>
                <div className="text-xs font-bold" style={{ color: set.accentHex }}>Title</div>
                <div className="text-[10.5px] font-semibold text-[var(--m3-on-surface)]">Heading 1</div>
                <div className="text-[9.5px] text-[var(--m3-on-surface-variant)]">{pick('Paragraf isi standar...', 'Standard body text...')}</div>
              </div>
              <div className="mt-1.5 pt-1 border-t border-[var(--m3-outline-variant)]/70 text-[10.5px] font-bold text-[var(--m3-on-surface)]">{pick(set.label, set.labelEn)}</div>
              <div className="text-[9.5px] text-[var(--m3-on-surface-variant)]">{pick(set.desc, set.descEn)}</div>
            </button>
          ))}
        </div>
      </RibbonPortalPopover>

      {/* DESIGN: Document Accent Colors */}
      <RibbonPortalPopover open={openPopover === 'docColors'} anchorEl={popoverAnchor} widthPx={220} ariaLabel={pick('Palet Warna Tema', 'Theme Color Palette')} className="p-1.5 space-y-0.5">
        <div className="px-2 py-1 text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)]">{pick('Warna Aksen Dokumen', 'Document Accent Colors')}</div>
        {(Object.keys(DOC_ACCENT_HEX) as DocAccentColor[]).map((key) => {
          const item = DOC_ACCENT_HEX[key];
          const active = (pageSetup.docAccentColor || 'ocean') === key;
          return (
            <button key={key} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ docAccentColor: key }); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${active ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full border border-black/20 shrink-0" style={{ backgroundColor: item.primary }} />
                <span>{pick(item.label, DOC_ACCENT_LABEL_EN[key])}</span>
              </span>
              {active && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            </button>
          );
        })}
      </RibbonPortalPopover>

      {/* DESIGN: Document Font Pairings */}
      <RibbonPortalPopover open={openPopover === 'docFonts'} anchorEl={popoverAnchor} widthPx={252} ariaLabel={pick('Pasangan Font Dokumen', 'Document Font Pairings')} className="p-1.5 space-y-0.5">
        <div className="px-2 py-1 text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)]">{pick('Pasangan Font Judul & Isi', 'Heading & Body Font Pairings')}</div>
        {DOCUMENT_FONT_PAIRINGS.map((pair) => {
          const active = pageSetup.defaultFontFamily === pair.body;
          return (
            <button key={pair.id} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ defaultFontFamily: pair.body, headingFontFamily: pair.heading }); closePopover(); }} className={`m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl cursor-pointer ${active ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>
              <div className="text-xs font-bold">{pick(pair.label, pair.labelEn)}</div>
              <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">
                {pick(`Judul: ${pair.heading} · Isi: ${pair.body}`, `Headings: ${pair.heading} · Body: ${pair.body}`)}
              </div>
            </button>
          );
        })}
      </RibbonPortalPopover>

      {/* DESIGN: Paragraph Spacing Presets */}
      <RibbonPortalPopover open={openPopover === 'docParagraphSpacing'} anchorEl={popoverAnchor} widthPx={248} ariaLabel={pick('Spasi Paragraf', 'Paragraph Spacing')} className="p-1.5 space-y-0.5">
        {PARAGRAPH_SPACING_PRESETS.map((sp) => (
          <button key={sp.id} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ defaultLineSpacing: sp.lineSpacing, paragraphSpacingBeforePt: sp.beforePt, paragraphSpacingAfterPt: sp.afterPt }); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
            <div className="text-xs font-bold">{pick(sp.label, sp.labelEn)}</div>
            <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">{pick(sp.desc, sp.descEn)}</div>
          </button>
        ))}
      </RibbonPortalPopover>

      {/* LAYOUT: Page Orientation */}
      <RibbonPortalPopover open={openPopover === 'pageOrientation'} anchorEl={popoverAnchor} widthPx={196} ariaLabel={pick('Orientasi Halaman', 'Page Orientation')} className="p-1.5 space-y-0.5">
        {([
          ['portrait', pick('Portrait (Tegak)', 'Portrait')],
          ['landscape', pick('Landscape (Mendatar)', 'Landscape')],
        ] as const).map(([ori, lbl]) => (
          <button key={ori} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ orientation: ori }); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${(pageSetup.orientation || 'portrait') === ori ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>
            <span>{lbl}</span>
            {(pageSetup.orientation || 'portrait') === ori && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
          </button>
        ))}
      </RibbonPortalPopover>

      {/* LAYOUT: Paper Size */}
      <RibbonPortalPopover open={openPopover === 'pageSize'} anchorEl={popoverAnchor} widthPx={236} ariaLabel={pick('Ukuran Kertas', 'Paper Size')} className="p-1.5 space-y-0.5">
        {(['A4', 'F4', 'Letter', 'Legal', 'B5'] as PaperSizeKind[]).map((sz) => {
          const dim = PAPER_SIZES_MM[sz];
          const active = pageSetup.paperSize === sz;
          return (
            <button key={sz} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ paperSize: sz }); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${active ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>
              <span>{pick(dim.label, PAPER_SIZE_LABEL_EN[sz])}</span>
              {active && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            </button>
          );
        })}
        <div className="my-1 border-t border-[var(--m3-outline-variant)]" />
        <button type="button" role="menuitem" onClick={() => { closePopover(); onOpenPageSetupModal(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          {pick('Pengaturan Kertas Kustom...', 'More Paper Sizes...')}
        </button>
      </RibbonPortalPopover>

      {/* LAYOUT: Columns (1, 2, 3, Left 1:2, Right 2:1) */}
      <RibbonPortalPopover open={openPopover === 'pageColumns'} anchorEl={popoverAnchor} widthPx={228} ariaLabel={pick('Pilihan Kolom', 'Columns')} className="p-1.5 space-y-0.5">
        {([
          ['1', 1, pick('1 Kolom (Penuh)', 'One (Full Width)')],
          ['2', 2, pick('2 Kolom (Seimbang)', 'Two (Equal)')],
          ['3', 3, pick('3 Kolom (Seimbang)', 'Three (Equal)')],
          ['left', 2, pick('Kiri (Asimetris 1:2)', 'Left (1:2 Split)')],
          ['right', 2, pick('Kanan (Asimetris 2:1)', 'Right (2:1 Split)')],
        ] as Array<[ColumnPresetKind, 1 | 2 | 3, string]>).map(([preset, cols, lbl]) => {
          const active = (pageSetup.columnPreset || String(pageSetup.columns || 1)) === preset;
          return (
            <button key={preset} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ columns: cols, columnPreset: preset }); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${active ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>
              <span>{lbl}</span>
              {active && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            </button>
          );
        })}
      </RibbonPortalPopover>

      {/* LAYOUT: Line Numbers */}
      <RibbonPortalPopover open={openPopover === 'lineNumbers'} anchorEl={popoverAnchor} widthPx={224} ariaLabel={pick('Nomor Baris', 'Line Numbers')} className="p-1.5 space-y-0.5">
        {([
          ['none', pick('Tidak Ada (None)', 'None')],
          ['continuous', pick('Berkelanjutan (Continuous)', 'Continuous')],
          ['restart-page', pick('Ulangi Tiap Halaman', 'Restart Each Page')],
        ] as Array<[LineNumberMode, string]>).map(([mode, lbl]) => {
          const current: LineNumberMode = !pageSetup.showLineNumbers ? 'none' : pageSetup.lineNumberMode || 'restart-page';
          return (
            <button key={mode} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ showLineNumbers: mode !== 'none', lineNumberMode: mode }); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${current === mode ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>
              <span>{lbl}</span>
              {current === mode && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            </button>
          );
        })}
      </RibbonPortalPopover>

      {/* LAYOUT: Hyphenation */}
      <RibbonPortalPopover open={openPopover === 'hyphenationMenu'} anchorEl={popoverAnchor} widthPx={204} ariaLabel={pick('Pemenggalan Kata', 'Hyphenation')} className="p-1.5 space-y-0.5">
        {([
          [false, pick('Tidak Ada (None)', 'None')],
          [true, pick('Otomatis (Automatic)', 'Automatic')],
        ] as const).map(([val, lbl]) => (
          <button key={String(val)} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ hyphenation: val }); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${Boolean(pageSetup.hyphenation) === val ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>
            <span>{lbl}</span>
            {Boolean(pageSetup.hyphenation) === val && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
          </button>
        ))}
      </RibbonPortalPopover>

      {/* LAYOUT: Object Position (9-Grid + Inline) */}
      <RibbonPortalPopover open={openPopover === 'objPosition'} anchorEl={popoverAnchor} widthPx={228} align="right" role="dialog" ariaLabel={pick('Posisi Objek di Halaman', 'Object Position on Page')} className="p-2.5 space-y-2">
        <button type="button" onClick={() => { onArrangeMedia?.('wrap-inline'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          {pick('Sejajar dengan Teks (In Line)', 'In Line with Text')}
        </button>
        <div className="text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)] px-0.5">
          {pick('Dengan Bungkus Teks (9 Posisi)', 'With Text Wrapping (9 Positions)')}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {([
            ['pos-top-left', pick('Atas Kiri', 'Top Left')],
            ['pos-top-center', pick('Atas Tgh', 'Top Center')],
            ['pos-top-right', pick('Atas Kanan', 'Top Right')],
            ['pos-mid-left', pick('Tgh Kiri', 'Mid Left')],
            ['pos-mid-center', pick('Tengah', 'Center')],
            ['pos-mid-right', pick('Tgh Kanan', 'Mid Right')],
            ['pos-bot-left', pick('Bwh Kiri', 'Bot Left')],
            ['pos-bot-center', pick('Bwh Tgh', 'Bot Center')],
            ['pos-bot-right', pick('Bwh Kanan', 'Bot Right')],
          ] as const).map(([act, lbl]) => (
            <button key={act} type="button" onClick={() => { onArrangeMedia?.(act); closePopover(); }} className="m3-tactile h-10 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] text-[10px] font-semibold cursor-pointer px-1 text-center leading-tight">
              {lbl}
            </button>
          ))}
        </div>
      </RibbonPortalPopover>

      {/* LAYOUT: Wrap Text */}
      <RibbonPortalPopover open={openPopover === 'objWrap'} anchorEl={popoverAnchor} widthPx={216} align="right" ariaLabel={pick('Bungkus Teks Objek', 'Wrap Text')} className="p-1.5 space-y-0.5">
        {([
          ['wrap-inline', pick('Sejajar dengan Teks (In Line)', 'In Line with Text')],
          ['wrap-square', pick('Kotak (Square)', 'Square')],
          ['wrap-tight', pick('Rapat (Tight)', 'Tight')],
          ['wrap-behind', pick('Di Belakang Teks (Behind)', 'Behind Text')],
          ['wrap-infront', pick('Di Depan Teks (In Front)', 'In Front of Text')],
        ] as const).map(([act, lbl]) => (
          <button key={act} type="button" role="menuitem" onClick={() => { onArrangeMedia?.(act); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      {/* LAYOUT: Align Object */}
      <RibbonPortalPopover open={openPopover === 'objAlign'} anchorEl={popoverAnchor} widthPx={204} align="right" ariaLabel={pick('Ratakan Objek', 'Align Objects')} className="p-1.5 space-y-0.5">
        {([
          ['align-left', pick('Rata Kiri', 'Align Left')],
          ['align-center', pick('Rata Tengah', 'Align Center')],
          ['align-right', pick('Rata Kanan', 'Align Right')],
          ['align-top', pick('Rata Atas', 'Align Top')],
          ['align-middle', pick('Tengah Vertikal', 'Align Middle')],
          ['align-bottom', pick('Rata Bawah', 'Align Bottom')],
        ] as const).map(([act, lbl]) => (
          <button key={act} type="button" role="menuitem" onClick={() => { onArrangeMedia?.(act); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      {/* LAYOUT: Group / Ungroup */}
      <RibbonPortalPopover open={openPopover === 'objGroup'} anchorEl={popoverAnchor} widthPx={196} align="right" ariaLabel={pick('Grup Objek', 'Group Objects')} className="p-1.5 space-y-0.5">
        <button type="button" role="menuitem" onClick={() => { onArrangeMedia?.('group'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          {pick('Kelompokkan (Group)', 'Group')}
        </button>
        <button type="button" role="menuitem" onClick={() => { onArrangeMedia?.('ungroup'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          {pick('Pisahkan Grup (Ungroup)', 'Ungroup')}
        </button>
      </RibbonPortalPopover>

      {/* LAYOUT: Rotate Object */}
      <RibbonPortalPopover open={openPopover === 'objRotate'} anchorEl={popoverAnchor} widthPx={208} align="right" ariaLabel={pick('Putar Objek', 'Rotate Objects')} className="p-1.5 space-y-0.5">
        {([
          ['rotate-90r', pick('Putar Kanan 90°', 'Rotate Right 90°')],
          ['rotate-90l', pick('Putar Kiri 90°', 'Rotate Left 90°')],
          ['flip-v', pick('Balik Vertikal', 'Flip Vertical')],
          ['flip-h', pick('Balik Horizontal', 'Flip Horizontal')],
        ] as const).map(([act, lbl]) => (
          <button key={act} type="button" role="menuitem" onClick={() => { onArrangeMedia?.(act); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      {/* REFERENCES: Table of Contents Dropdown */}
      <RibbonPortalPopover open={openPopover === 'tocMenu'} anchorEl={popoverAnchor} widthPx={248} ariaLabel={pick('Pilihan Daftar Isi', 'Table of Contents Options')} className="p-1.5 space-y-0.5">
        <button type="button" role="menuitem" onClick={() => { onApplyTocPreset ? onApplyTocPreset('classic') : onJumpToSectionKind('daftar_isi'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-2 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          <div className="text-xs font-bold">{pick('Daftar Isi Otomatis 1 (Klasik)', 'Automatic Table 1 (Classic)')}</div>
          <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">{pick('Titik pemimpin rapi dengan nomor halaman', 'Clean dot leaders with page numbers')}</div>
        </button>
        <button type="button" role="menuitem" onClick={() => { onApplyTocPreset ? onApplyTocPreset('modern') : onJumpToSectionKind('daftar_isi'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-2 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          <div className="text-xs font-bold">{pick('Daftar Isi Otomatis 2 (Modern)', 'Automatic Table 2 (Modern)')}</div>
          <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">{pick('Sisipkan blok daftar isi ke bagian aktif', 'Insert TOC block into active section')}</div>
        </button>
        <div className="my-1 border-t border-[var(--m3-outline-variant)]" />
        <button type="button" role="menuitem" onClick={() => { onRemoveToc?.(); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer">
          {pick('Hapus Daftar Isi', 'Remove Table of Contents')}
        </button>
      </RibbonPortalPopover>

      {/* REFERENCES: Next/Prev Footnote & Endnote */}
      <RibbonPortalPopover open={openPopover === 'nextFootnoteMenu'} anchorEl={popoverAnchor} widthPx={220} ariaLabel={pick('Navigasi Catatan', 'Footnote Navigation')} className="p-1.5 space-y-0.5">
        {([
          ['next-fn', pick('Catatan Kaki Berikutnya', 'Next Footnote')],
          ['prev-fn', pick('Catatan Kaki Sebelumnya', 'Previous Footnote')],
          ['next-en', pick('Catatan Akhir Berikutnya', 'Next Endnote')],
          ['prev-en', pick('Catatan Akhir Sebelumnya', 'Previous Endnote')],
        ] as const).map(([dir, lbl]) => (
          <button key={dir} type="button" role="menuitem" onClick={() => { onNavigateFootnote?.(dir); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      {/* REFERENCES: List of Figures / Tables */}
      <RibbonPortalPopover open={openPopover === 'listFigTableMenu'} anchorEl={popoverAnchor} widthPx={228} ariaLabel={pick('Daftar Gambar dan Tabel', 'List of Figures and Tables')} className="p-1.5 space-y-0.5">
        <button type="button" role="menuitem" onClick={() => { onJumpToSectionKind('daftar_gambar'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          {pick('Sisipkan / Buka Daftar Gambar', 'Insert / Open List of Figures')}
        </button>
        <button type="button" role="menuitem" onClick={() => { onJumpToSectionKind('daftar_tabel'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          {pick('Sisipkan / Buka Daftar Tabel', 'Insert / Open List of Tables')}
        </button>
      </RibbonPortalPopover>

      {/* MAILINGS: Start Mail Merge */}
      <RibbonPortalPopover open={openPopover === 'startMailMerge'} anchorEl={popoverAnchor} widthPx={216} ariaLabel={pick('Jenis Dokumen Mail Merge', 'Mail Merge Document Type')} className="p-1.5 space-y-0.5">
        {([
          ['surat', pick('Surat (Letters)', 'Letters')],
          ['amplop', pick('Amplop (Envelopes)', 'Envelopes')],
          ['label', pick('Label (Labels)', 'Labels')],
          ['direktori', pick('Direktori (Directory)', 'Directory')],
        ] as Array<[MailMergeDocType, string]>).map(([kind, lbl]) => (
          <button key={kind} type="button" role="menuitem" onClick={() => { onSelectMailMergeDocType?.(kind); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${mailMergeDocType === kind ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>
            <span>{lbl}</span>
            {mailMergeDocType === kind && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
          </button>
        ))}
      </RibbonPortalPopover>

      {/* MAILINGS: Select Recipients */}
      <RibbonPortalPopover open={openPopover === 'selectRecipients'} anchorEl={popoverAnchor} widthPx={228} ariaLabel={pick('Pilih Penerima Mail Merge', 'Select Mail Merge Recipients')} className="p-1.5 space-y-0.5">
        <button type="button" role="menuitem" onClick={() => { closePopover(); onOpenMailMergeModal(); }} className="m3-tactile w-full text-left px-2.5 py-2 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          <div className="text-xs font-bold">{pick('Ketik Daftar Baru...', 'Type a New List...')}</div>
          <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">{pick('Buat atau sunting tabel penerima langsung', 'Create or edit recipient table directly')}</div>
        </button>
        <button type="button" role="menuitem" onClick={() => { closePopover(); onImportMailMergeCsv?.(); }} className="m3-tactile w-full text-left px-2.5 py-2 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          <div className="text-xs font-bold">{pick('Impor Berkas .CSV / .JSON...', 'Import .CSV / .JSON File...')}</div>
          <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">{pick('Muat data penerima dari spreadsheet', 'Load recipient data from a spreadsheet')}</div>
        </button>
      </RibbonPortalPopover>

      {/* MAILINGS: Finish & Merge */}
      <RibbonPortalPopover open={openPopover === 'finishMerge'} anchorEl={popoverAnchor} widthPx={248} align="right" ariaLabel={pick('Selesai dan Gabungkan', 'Finish and Merge')} className="p-1.5 space-y-0.5">
        <button type="button" role="menuitem" onClick={() => { closePopover(); onGenerateAllMailMergePages?.(); }} className="m3-tactile w-full text-left px-2.5 py-2 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          <div className="text-xs font-bold">{pick('Generate Semua Halaman Dokumen', 'Generate All Merged Pages')}</div>
          <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">{pick('Gabungkan seluruh penerima ke halaman naskah', 'Merge all recipients into document pages')}</div>
        </button>
        <button type="button" role="menuitem" onClick={() => { closePopover(); onPrintAllMailMerge(); }} className="m3-tactile w-full text-left px-2.5 py-2 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          <div className="text-xs font-bold">{pick('Cetak / Simpan PDF Massal', 'Batch Print / Save as PDF')}</div>
          <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">{pick('Buka dialog cetak untuk semua penerima', 'Open print dialog for all recipients')}</div>
        </button>
        <button type="button" role="menuitem" onClick={() => { closePopover(); onExportMailMergeDocx?.(); }} className="m3-tactile w-full text-left px-2.5 py-2 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          <div className="text-xs font-bold text-[var(--m3-primary)]">{pick('Ekspor .DOCX Massal', 'Batch Export .DOCX')}</div>
          <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">{pick('Unduh 1 berkas Word berisi semua penerima', 'Download 1 Word file containing all recipients')}</div>
        </button>
      </RibbonPortalPopover>

      {/* REVIEW: Read Aloud Speed */}
      <RibbonPortalPopover open={openPopover === 'readAloudSpeed'} anchorEl={popoverAnchor} widthPx={180} ariaLabel={pick('Kecepatan Baca Keras', 'Read Aloud Speed')} className="p-1.5 space-y-0.5">
        {[0.75, 1.0, 1.25, 1.5].map((rate) => (
          <button key={rate} type="button" role="menuitem" onClick={() => { onChangeReadAloudRate?.(rate); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${Math.abs(readAloudRate - rate) < 0.05 ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>
            <span>
              {rate}x {rate === 1 ? '(Normal)' : rate < 1 ? pick('(Lambat)', '(Slow)') : pick('(Cepat)', '(Fast)')}
            </span>
            {Math.abs(readAloudRate - rate) < 0.05 && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
          </button>
        ))}
      </RibbonPortalPopover>

      {/* REVIEW: Display Language (UI) + Proofing Language */}
      <RibbonPortalPopover open={openPopover === 'languageMenu'} anchorEl={popoverAnchor} widthPx={240} ariaLabel={t('ribbon.lang.popoverAria')} className="p-1.5 space-y-0.5">
        <div className="px-2 py-1 text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)]">
          {t('ribbon.lang.uiSection')}
        </div>
        {([
          ['id', t('ribbon.lang.uiId')],
          ['en', t('ribbon.lang.uiEn')],
        ] as const).map(([uiCode, lbl]) => (
          <button
            key={uiCode}
            type="button"
            role="menuitem"
            onClick={() => {
              setLang(uiCode);
              closePopover();
            }}
            className={`m3-tactile w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              lang === uiCode
                ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                : 'hover:bg-[var(--m3-surface-container)]'
            }`}
          >
            <span>{lbl}</span>
            {lang === uiCode && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
          </button>
        ))}
        <div className="my-1 border-t border-[var(--m3-outline-variant)]" />
        <div className="px-2 py-1 text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)]">
          {t('ribbon.lang.proofingSection')}
        </div>
        {([
          ['id', t('ribbon.lang.proofingId')],
          ['en', t('ribbon.lang.proofingEn')],
        ] as const).map(([proofCode, lbl]) => (
          <button
            key={proofCode}
            type="button"
            role="menuitem"
            onClick={() => {
              onChangeProofingLanguage?.(proofCode);
              closePopover();
            }}
            className={`m3-tactile w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              proofingLanguage === proofCode
                ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                : 'hover:bg-[var(--m3-surface-container)]'
            }`}
          >
            <span>{lbl}</span>
            {proofingLanguage === proofCode && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
          </button>
        ))}
        <div className="my-1 border-t border-[var(--m3-outline-variant)]" />
        <button type="button" role="menuitem" onClick={() => { closePopover(); onOpenTranslate?.(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] cursor-pointer">
          {t('ribbon.lang.translateSelection')}
        </button>
      </RibbonPortalPopover>

      {/* REVIEW: Markup Display Mode */}
      <RibbonPortalPopover open={openPopover === 'markupView'} anchorEl={popoverAnchor} widthPx={220} ariaLabel={pick('Tampilan Markup', 'Display for Review')} className="p-1.5 space-y-0.5">
        {([
          ['all', pick('Semua Markup (All Markup)', 'All Markup')],
          ['simple', 'Simple Markup'],
          ['none', pick('Tanpa Markup (No Markup)', 'No Markup')],
          ['original', pick('Dokumen Asli (Original)', 'Original')],
        ] as Array<[MarkupViewMode, string]>).map(([mode, lbl]) => (
          <button key={mode} type="button" role="menuitem" onClick={() => { onChangeMarkupView?.(mode); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${markupView === mode ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>
            <span>{lbl}</span>
            {markupView === mode && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
          </button>
        ))}
      </RibbonPortalPopover>

      {/* REVIEW: Show Markup Filter Checkboxes */}
      <RibbonPortalPopover open={openPopover === 'showMarkup'} anchorEl={popoverAnchor} widthPx={216} ariaLabel={pick('Filter Elemen Markup', 'Show Markup Filters')} className="p-2 space-y-1">
        <div className="px-1 text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)]">{pick('Tampilkan Markup', 'Show Markup')}</div>
        {([
          ['comments', pick('Komentar', 'Comments')],
          ['insertions', pick('Sisipan & Penghapusan', 'Insertions and Deletions')],
          ['formatting', pick('Pemformatan', 'Formatting')],
        ] as const).map(([key, lbl]) => (
          <label key={key} className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-[var(--m3-surface-container)] text-xs font-semibold cursor-pointer">
            <input type="checkbox" checked={Boolean(markupFilters[key])} onChange={() => onToggleMarkupFilter?.(key)} />
            <span>{lbl}</span>
          </label>
        ))}
      </RibbonPortalPopover>
    </>
  );
};
