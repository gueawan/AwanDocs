import React from 'react';
import {
  ArrowDownAZ, ArrowUpZA, Check, Mail, RemoveFormatting, Shapes, SlidersHorizontal, Square, X
} from 'lucide-react';
import type {
  PageBorderStyle,
  PageColorKind,
  PageNumberingScheme,
  PageNumberPosition,
  ShapeEffectPreset,
} from '../../types/document';
import { PAGE_COLOR_HEX, WORD_FONT_OPTIONS } from '../../utils/documentLogic';
import { WORDART_STYLES } from '../../data/wordArtPresets';
import {
  BORDER_OPTIONS, CASE_OPTIONS, HIGHLIGHT_SWATCHES, isMarginEqual, LINE_SPACINGS, MARGIN_PRESETS, normalizeHexColor, PopoverKind, RIBBON_FONT_SIZES, RibbonPortalPopover, SHADING_COLORS, SPECIAL_SYMBOLS, STANDARD_COLORS, TEXT_EFFECT_PRESETS, THEME_COLOR_ROWS, VISUAL_STYLES, WATERMARK_PRESETS, WordRibbonProps
} from './RibbonControls';

const LazyShapesGalleryPopoverContent = React.lazy(() =>
  import('../modals/WordShapesCatalog').then((m) => ({ default: m.ShapesGalleryPopoverContent }))
);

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
  } = ribbonProps;

  return (
    <>
      {/* ================= SHARED PORTAL POPOVERS (Zero Duplication, Zero Clipping) ================= */}
      <RibbonPortalPopover open={openPopover === 'pasteMode'} anchorEl={popoverAnchor} widthPx={244} ariaLabel="Opsi Tempel" className="p-1.5 space-y-0.5">
        {([['keep', 'Tempel Rapi (Smart Sanitize)'], ['merge', 'Gabungkan Format (Merge)'], ['plain', 'Tempel Tanpa Format (Ctrl+Shift+V)']] as const).map(([m, lbl]) => (
          <button key={m} type="button" role="menuitem" onClick={() => { (onPasteWithMode ? () => onPasteWithMode(m) : onClipboardPaste)(); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'fontFamily'} anchorEl={popoverAnchor} widthPx={256} role="listbox" ariaLabel="Pilih Jenis Huruf" className="p-1.5 space-y-0.5">
        <div className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">Pilih Jenis Huruf (16 Font)</div>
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

      <RibbonPortalPopover open={openPopover === 'fontSize'} anchorEl={popoverAnchor} widthPx={116} role="listbox" ariaLabel="Pilih Ukuran Huruf" className="p-1.5 space-y-0.5">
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

      <RibbonPortalPopover open={openPopover === 'caseMenu'} anchorEl={popoverAnchor} widthPx={224} ariaLabel="Ubah Kapitalisasi" className="p-1.5 space-y-0.5">
        {CASE_OPTIONS.map((opt) => (
          <button key={opt.mode} type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onTransformCase(opt.mode); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
            <div className="text-xs font-semibold">{opt.label}</div>
            <div className="text-[10px] text-[var(--m3-on-surface-variant)]">{opt.example}</div>
          </button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'underlineStyle'} anchorEl={popoverAnchor} widthPx={204} ariaLabel="Gaya Garis Bawah" className="p-1.5 space-y-0.5">
        <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onExecCommand('underline'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">Garis Bawah Tunggal (Ctrl+U)</button>
        <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onApplyUnderlineStyle?.('double'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">Garis Bawah Ganda (Double)</button>
        <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onApplyUnderlineStyle?.('dashed'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">Garis Bawah Putus-putus</button>
      </RibbonPortalPopover>

      {/* 15-Card Visual Text Effects & Typography Gallery */}
      <RibbonPortalPopover open={openPopover === 'textEffects'} anchorEl={popoverAnchor} widthPx={270} role="dialog" ariaLabel="Galeri Efek Teks dan Tipografi" className="p-2.5">
        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-0.5 mb-2">
          Efek Teks &amp; Tipografi (15 Gaya)
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {TEXT_EFFECT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              title={preset.label}
              aria-label={`Efek Teks: ${preset.label}`}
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
          ))}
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
            <span>Hapus Efek Teks</span>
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
              <span>Dialog Font Detail...</span>
            </button>
          )}
        </div>
      </RibbonPortalPopover>

      {/* MS Word Full Font Color Picker: Automatic + 10x6 Theme Colors + 10 Standard Colors + Custom HEX */}
      <RibbonPortalPopover open={openPopover === 'textColor'} anchorEl={popoverAnchor} widthPx={252} role="dialog" ariaLabel="Palet Warna Huruf" className="p-3 space-y-2.5">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => applyFontColor('#000000')}
          className="m3-tactile w-full h-8 px-2.5 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] flex items-center gap-2 text-xs font-semibold cursor-pointer"
        >
          <span className="w-4 h-4 rounded-xs bg-[#000000] border border-black/25 shrink-0" />
          <span>Otomatis (Hitam)</span>
        </button>

        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] mb-1.5">
            Warna Tema
          </div>
          <div className="space-y-1">
            {THEME_COLOR_ROWS.map((row, rowIdx) => (
              <div
                key={rowIdx}
                className={`grid grid-cols-10 gap-1 ${rowIdx === 0 ? 'pb-1 mb-1 border-b border-[var(--m3-outline-variant)]/60' : ''}`}
              >
                {row.map((swatch, colIdx) => {
                  const isActive = activeFontColor.toUpperCase() === swatch.hex.toUpperCase();
                  return (
                    <button
                      key={`${rowIdx}-${colIdx}`}
                      type="button"
                      title={`${swatch.label} (${swatch.hex})`}
                      aria-label={`Warna tema ${swatch.label}`}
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
            Warna Standar
          </div>
          <div className="grid grid-cols-10 gap-1">
            {STANDARD_COLORS.map((swatch) => {
              const isActive = activeFontColor.toUpperCase() === swatch.hex.toUpperCase();
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  title={`${swatch.label} (${swatch.hex})`}
                  aria-label={`Warna standar ${swatch.label}`}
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
            Warna Kustom...
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              aria-label="Pilih warna kustom"
              value={normalizeHexColor(customHexInput) || '#0B57D0'}
              onChange={(e) => setCustomHexInput(e.target.value.toUpperCase())}
              className="w-8 h-7 p-0.5 rounded-md border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] cursor-pointer shrink-0"
            />
            <input
              type="text"
              aria-label="Kode HEX warna kustom"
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
              Pakai
            </button>
          </div>
        </div>
      </RibbonPortalPopover>

      {/* MS Word 15-Color Highlight Palette (5x3 Grid) + No Color */}
      <RibbonPortalPopover open={openPopover === 'highlight'} anchorEl={popoverAnchor} widthPx={228} role="dialog" ariaLabel="Palet Warna Sorot" className="p-3 space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
          Warna Sorot (Highlight)
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {HIGHLIGHT_SWATCHES.map((swatch) => {
            const isActive = activeHighlightColor.toUpperCase() === swatch.hex.toUpperCase();
            return (
              <button
                key={swatch.hex}
                type="button"
                title={swatch.label}
                aria-label={`Sorot ${swatch.label}`}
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
          <span>Tanpa Warna (No Color)</span>
        </button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'numberingStyle'} anchorEl={popoverAnchor} widthPx={196} ariaLabel="Gaya Penomoran" className="p-1.5 space-y-0.5">
        {([['decimal', '1. 2. 3. (Angka)'], ['lower-alpha', 'a. b. c. (Huruf Kecil)'], ['upper-alpha', 'A. B. C. (Huruf Besar)'], ['upper-roman', 'I. II. III. (Romawi Besar)'], ['lower-roman', 'i. ii. iii. (Romawi Kecil)']] as const).map(([lt, lbl]) => (
          <button key={lt} type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { if (onInsertNumberingStyle) onInsertNumberingStyle(lt); else onExecCommand('insertOrderedList'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'sortMenu'} anchorEl={popoverAnchor} widthPx={186} ariaLabel="Urutkan Paragraf" className="p-1.5 space-y-0.5">
        <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onSortText('asc'); closePopover(); }} className="m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer"><ArrowDownAZ className="w-3.5 h-3.5 text-[var(--m3-primary)]" /> Urutkan A-Z</button>
        <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onSortText('desc'); closePopover(); }} className="m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer"><ArrowUpZA className="w-3.5 h-3.5 text-[var(--m3-primary)]" /> Urutkan Z-A</button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'lineSpacing'} anchorEl={popoverAnchor} widthPx={176} role="listbox" ariaLabel="Spasi Baris" className="p-1.5 space-y-0.5">
        {LINE_SPACINGS.map((sp) => {
          const selected = Math.abs(pageSetup.defaultLineSpacing - sp.value) < 0.05;
          return (
            <button key={sp.value} type="button" role="option" aria-selected={selected} onMouseDown={(e) => e.preventDefault()} onClick={() => { onChangeLineSpacing(sp.value); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs cursor-pointer ${selected ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] font-bold' : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] font-medium'}`}>
              <span><span className="font-mono mr-1.5">{sp.label}</span><span className="text-[11px] opacity-80">{sp.desc}</span></span>
              {selected && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            </button>
          );
        })}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'shading'} anchorEl={popoverAnchor} widthPx={200} ariaLabel="Shading Paragraf" className="p-2 space-y-1.5">
        <div className="text-[10.5px] font-bold uppercase text-[var(--m3-on-surface-variant)] px-1">Shading Paragraf</div>
        <div className="grid grid-cols-6 gap-1.5 px-1">
          {SHADING_COLORS.map((sw) => (
            <button key={sw.value} type="button" title={sw.label} aria-label={`Shading ${sw.label}`} onMouseDown={(e) => e.preventDefault()} onClick={() => { onApplyParagraphShading(sw.value); closePopover(); }} className="w-6 h-6 rounded-full border border-black/20 cursor-pointer flex items-center justify-center text-[9px] font-bold text-slate-600" style={{ backgroundColor: sw.value === 'transparent' ? '#FFFFFF' : sw.value }}>
              {sw.value === 'transparent' ? '×' : ''}
            </button>
          ))}
        </div>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'borders'} anchorEl={popoverAnchor} widthPx={196} ariaLabel="Garis Batas Paragraf" className="p-1.5 space-y-0.5">
        {BORDER_OPTIONS.map((opt) => (
          <button key={opt.id} type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onApplyParagraphBorder(opt.id); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{opt.label}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'stylesGallery'} anchorEl={popoverAnchor} widthPx={330} align="right" role="dialog" ariaLabel="Galeri Styles Penuh" className="p-2.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1 mb-2">Galeri Styles Visual (9 Gaya)</div>
        <div className="grid grid-cols-3 gap-1.5">
          {VISUAL_STYLES.map((st) => {
            const isSelected = activeVisualStyle === st.id;
            return (
              <button key={st.id} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { onApplyVisualStyle(st.id); closePopover(); }} className={`m3-tactile p-2 rounded-xl border text-left cursor-pointer ${isSelected ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)]' : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)]/70 hover:border-[var(--m3-primary)]'}`}>
                <div className={st.previewClass}>{st.preview}</div>
                <div className="text-[10px] font-semibold text-[var(--m3-on-surface-variant)] mt-1 truncate">{st.label}</div>
              </button>
            );
          })}
        </div>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'selectMenu'} anchorEl={popoverAnchor} widthPx={208} align="right" ariaLabel="Opsi Seleksi" className="p-1.5 space-y-0.5">
        <button type="button" role="menuitem" onClick={() => { onSelectAllEditor(); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">Select All (Ctrl+A)</button>
        <button type="button" role="menuitem" onClick={() => { onSelectObjects?.(); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">Select Objects (Selection Pane)</button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'coverGallery'} anchorEl={popoverAnchor} widthPx={236} ariaLabel="Galeri Halaman Sampul" className="p-1.5 space-y-0.5">
        <button type="button" role="menuitem" onClick={() => { onJumpToSectionKind('cover'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] cursor-pointer">Buka Halaman Cover Aktif</button>
        <div className="my-1 border-t border-[var(--m3-outline-variant)]" />
        {([['skripsi', 'Cover Skripsi / Tugas Akhir'], ['makalah', 'Cover Makalah Kelompok'], ['laporan', 'Cover Laporan Praktikum'], ['modern', 'Cover Modern Minimalis']] as const).map(([preset, lbl]) => (
          <button key={preset} type="button" role="menuitem" onClick={() => { onApplyCoverPreset?.(preset); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'tableGrid'} anchorEl={popoverAnchor} widthPx={292} role="dialog" ariaLabel="Pilih Ukuran Grid Tabel 10x8" className="p-3">
        <div className="flex items-center justify-between text-xs font-semibold mb-2">
          <span>Sisipkan Tabel</span>
          <span className="font-mono text-[var(--m3-primary)]">{gridHover.rows} × {gridHover.cols}</span>
        </div>
        <div className="grid grid-cols-10 gap-1 mb-2.5">
          {Array.from({ length: 80 }, (_, idx) => {
            const r = Math.floor(idx / 10) + 1;
            const c = (idx % 10) + 1;
            const highlighted = r <= gridHover.rows && c <= gridHover.cols;
            return (
              <button key={`${r}-${c}`} type="button" aria-label={`Sisipkan tabel ${r} baris ${c} kolom`} onMouseEnter={() => setGridHover({ rows: r, cols: c })} onClick={() => { onQuickInsertTable(r, c); closePopover(); }} className={`h-5 w-full rounded border cursor-pointer ${highlighted ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)]' : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)]'}`} />
            );
          })}
        </div>
        <button type="button" onClick={() => { closePopover(); onOpenInsertTable(); }} className="m3-tactile w-full h-8 rounded-lg bg-[var(--m3-surface-container)] hover:bg-[var(--m3-secondary-container)] text-[11px] font-semibold cursor-pointer">Opsi Tabel &amp; Judul Kustom...</button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'shapes'} anchorEl={popoverAnchor} widthPx={340} role="dialog" ariaLabel="Galeri Bentuk SVG (8 Kategori)" className="p-0 overflow-hidden">
        {openPopover === 'shapes' && (
          <React.Suspense fallback={<div className="p-4 text-xs text-[var(--m3-on-surface-variant)]">Memuat galeri bentuk...</div>}>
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

      <RibbonPortalPopover open={openPopover === 'pageNum'} anchorEl={popoverAnchor} widthPx={240} ariaLabel="Format dan Posisi Nomor Halaman" className="p-2 space-y-1">
        <div className="px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)]">Format Penomoran</div>
        {([['academic', 'Campuran (i, ii & 1, 2)'], ['arabic', 'Semua Angka (1, 2, 3)'], ['roman', 'Semua Romawi (i, ii, iii)']] as const).map(([val, label]) => (
          <button key={val} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ pageNumberingScheme: val as PageNumberingScheme }); closePopover(); }} className={`m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${pageSetup.pageNumberingScheme === val ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>{label}</button>
        ))}
        <div className="px-2 pt-1.5 border-t border-[var(--m3-outline-variant)] text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)]">Posisi Nomor Halaman</div>
        {([['bottom-center', 'Bawah Tengah'], ['bottom-right', 'Bawah Kanan'], ['top-right', 'Atas Kanan'], ['top-center', 'Atas Tengah']] as const).map(([pos, lbl]) => (
          <button key={pos} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ pageNumberPosition: pos as PageNumberPosition }); closePopover(); }} className={`m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${(pageSetup.pageNumberPosition || 'bottom-center') === pos ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>{lbl}</button>
        ))}
        <label className="flex items-center gap-2 px-2 pt-1.5 border-t border-[var(--m3-outline-variant)] text-xs cursor-pointer">
          <input type="checkbox" checked={pageSetup.differentFirstPage !== false} onChange={(e) => onUpdatePageSetup({ differentFirstPage: e.target.checked })} />
          <span>Different First Page (Cover)</span>
        </label>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'quickParts'} anchorEl={popoverAnchor} widthPx={256} ariaLabel="Blok Quick Parts Akademik" className="p-1.5 space-y-0.5">
        {([['keaslian', 'Pernyataan Keaslian Karya', 'Blok pernyataan orisinalitas + tanda tangan'], ['pengesahan', 'Pengesahan Pembimbing & Penguji', 'Tabel 4 kolom tanda tangan dosen'], ['abstrak_box', 'Kotak Abstrak & Kata Kunci', 'Bingkai ringkasan penelitian siap isi'], ['kop_surat', 'Kop Surat Resmi', 'Header instansi bergaris bawah ganda']] as const).map(([id, title, desc]) => (
          <button key={id} type="button" role="menuitem" onClick={() => { onInsertQuickPart(id); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-2 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
            <div className="text-xs font-semibold">{title}</div>
            <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">{desc}</div>
          </button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'wordArt'} anchorEl={popoverAnchor} widthPx={290} align="right" role="dialog" ariaLabel="Pilih Gaya WordArt" className="p-2.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1 mb-2">Gaya Tipografi WordArt</div>
        <div className="grid grid-cols-2 gap-1.5">
          {WORDART_STYLES.map((ws) => (
            <button key={ws.id} type="button" onClick={() => { onInsertWordArt(ws.id); closePopover(); }} className="m3-tactile p-2 rounded-xl border border-[var(--m3-outline-variant)] bg-white hover:border-[var(--m3-primary)] text-center cursor-pointer">
              <div className="text-base leading-tight" style={ws.previewStyle}>Aa</div>
              <div className="text-[10px] font-semibold text-slate-700 mt-1 truncate">{ws.label}</div>
            </button>
          ))}
        </div>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'symbol'} anchorEl={popoverAnchor} widthPx={268} align="right" role="dialog" ariaLabel="Palet Simbol Khusus" className="p-2.5">
        <div className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mb-2 px-0.5">Simbol Ilmiah &amp; Transliterasi Arab</div>
        <div className="grid grid-cols-5 gap-1">
          {SPECIAL_SYMBOLS.map((sym) => (
            <button key={sym} type="button" aria-label={`Sisipkan simbol ${sym}`} onMouseDown={(e) => e.preventDefault()} onClick={() => { onInsertSymbol(sym); closePopover(); }} className="m3-tactile h-8 rounded-lg bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] border border-[var(--m3-outline-variant)]/70 font-serif text-sm cursor-pointer">{sym}</button>
          ))}
        </div>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'shapeEffects'} anchorEl={popoverAnchor} widthPx={190} ariaLabel="Efek Visual Shapes" className="p-1.5 space-y-0.5">
        {([['clean', 'Datar (Clean)'], ['soft-shadow', 'Bayangan Halus'], ['crisp-outline', 'Bayangan Tegas']] as const).map(([fx, lbl]) => (
          <button key={fx} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ shapeEffectPreset: fx as ShapeEffectPreset }); closePopover(); }} className={`m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${(pageSetup.shapeEffectPreset || 'clean') === fx ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'watermark'} anchorEl={popoverAnchor} widthPx={260} align="right" role="dialog" ariaLabel="Watermark Halaman" className="p-3 space-y-2.5">
        <div className="text-[11px] font-bold uppercase text-[var(--m3-on-surface-variant)]">Preset Watermark</div>
        <div className="grid grid-cols-2 gap-1.5">
          {WATERMARK_PRESETS.map((preset) => (
            <button key={preset.label} type="button" onClick={() => { onUpdatePageSetup({ watermarkText: preset.value }); setCustomWatermark(preset.value); closePopover(); }} className={`m3-tactile h-8 px-2 rounded-lg text-[11px] font-semibold cursor-pointer border truncate ${(pageSetup.watermarkText || '') === preset.value ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] border-[var(--m3-primary)]' : 'bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] border-[var(--m3-outline-variant)]'}`}>{preset.label}</button>
          ))}
        </div>
        <div className="pt-2 border-t border-[var(--m3-outline-variant)] flex items-center gap-1.5">
          <input type="text" value={customWatermark} onChange={(e) => setCustomWatermark(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { onUpdatePageSetup({ watermarkText: customWatermark.trim() }); closePopover(); } }} placeholder="Teks watermark kustom..." className="flex-1 min-w-0 h-8 rounded-lg bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] border border-[var(--m3-outline-variant)] px-2 text-xs" />
          <button type="button" onClick={() => { onUpdatePageSetup({ watermarkText: customWatermark.trim() }); closePopover(); }} className="m3-tactile h-8 px-2.5 rounded-lg bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-[11px] font-semibold cursor-pointer">Terapkan</button>
        </div>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'pageColor'} anchorEl={popoverAnchor} widthPx={196} align="right" ariaLabel="Warna Halaman" className="p-1.5 space-y-0.5">
        {(Object.keys(PAGE_COLOR_HEX) as PageColorKind[]).map((key) => {
          const item = PAGE_COLOR_HEX[key];
          return (
            <button key={key} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ pageColor: key }); closePopover(); }} className={`m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${(pageSetup.pageColor || 'white') === key ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'}`}>
              <span className="w-4 h-4 rounded-full border border-black/20 shrink-0" style={{ backgroundColor: item.bg }} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'pageBorder'} anchorEl={popoverAnchor} widthPx={184} align="right" ariaLabel="Batas Halaman" className="p-1.5 space-y-0.5">
        {([['none', 'Tanpa Bingkai'], ['single', 'Garis Tunggal'], ['double', 'Garis Ganda'], ['dashed', 'Garis Putus-putus']] as const).map(([val, label]) => (
          <button key={val} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ pageBorder: val as PageBorderStyle }); closePopover(); }} className={`m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${(pageSetup.pageBorder || 'none') === val ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'}`}>{label}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'quickJump'} anchorEl={popoverAnchor} widthPx={200} align="right" ariaLabel="Lompat Cepat" className="p-1.5 space-y-0.5">
        {([{ kind: 'cover', label: 'Halaman Cover' }, { kind: 'pengesahan', label: 'Lembar Pengesahan' }, { kind: 'abstrak', label: 'Abstrak' }, { kind: 'daftar_isi', label: 'Daftar Isi Otomatis' }, { kind: 'daftar_gambar', label: 'Daftar Gambar' }, { kind: 'daftar_tabel', label: 'Daftar Tabel' }, { kind: 'daftar_pustaka', label: 'Daftar Pustaka' }] as const).map((shortcut) => (
          <button key={shortcut.kind} type="button" role="menuitem" onClick={() => { onJumpToSectionKind(shortcut.kind); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] cursor-pointer">{shortcut.label}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'margins'} anchorEl={popoverAnchor} widthPx={228} ariaLabel="Preset Margin" className="p-1.5 space-y-0.5">
        {MARGIN_PRESETS.map((preset) => (
          <button key={preset.label} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ margins: preset.margins }); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${isMarginEqual(pageSetup.margins, preset.margins) ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'}`}>
            <span>{preset.label}</span>
            <span className="text-[10.5px] opacity-75">{preset.desc}</span>
          </button>
        ))}
        <div className="my-1 border-t border-[var(--m3-outline-variant)]" />
        <button type="button" role="menuitem" onClick={() => { closePopover(); onOpenPageSetupModal(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] cursor-pointer">Margin Kustom...</button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'breaks'} anchorEl={popoverAnchor} widthPx={268} ariaLabel="Jenis Pemisah (Breaks)" className="p-1.5 space-y-0.5">
        <div className="px-2 py-1 text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)]">Page &amp; Column Breaks</div>
        <button type="button" role="menuitem" onClick={() => { onInsertBreak('page'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer"><div className="text-xs font-semibold">Page Break</div><div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">Mulai teks di halaman baru berikutnya</div></button>
        <button type="button" role="menuitem" onClick={() => { onInsertBreak('column'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer"><div className="text-xs font-semibold">Column Break</div><div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">Pindah ke kolom berikutnya</div></button>
        <div className="px-2 pt-2 pb-1 text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)] border-t border-[var(--m3-outline-variant)] mt-1">Section Breaks</div>
        <button type="button" role="menuitem" onClick={() => { onInsertBreak('section-next'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer"><div className="text-xs font-semibold">Section Break (Next Page)</div><div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">Bagian baru mulai di halaman baru</div></button>
        <button type="button" role="menuitem" onClick={() => { onInsertBreak('section-continuous'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer"><div className="text-xs font-semibold">Section Break (Continuous)</div><div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">Bagian baru di halaman yang sama</div></button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'arrangeMenu'} anchorEl={popoverAnchor} widthPx={232} align="right" ariaLabel="Menu Susun Objek" className="p-1.5 space-y-0.5">
        {([['wrap-inline', 'Wrap: In Line with Text'], ['wrap-square', 'Wrap: Square'], ['wrap-infront', 'Wrap: In Front of Text'], ['wrap-behind', 'Wrap: Behind Text'], ['front', 'Bring to Front'], ['back', 'Send to Back'], ['align-left', 'Align Left'], ['align-center', 'Align Center'], ['align-right', 'Align Right'], ['rotate-90r', 'Rotate Right 90°'], ['rotate-90l', 'Rotate Left 90°'], ['flip-h', 'Flip Horizontal'], ['flip-v', 'Flip Vertical']] as const).map(([act, lbl]) => (
          <button key={act} type="button" role="menuitem" onClick={() => { onArrangeMedia?.(act); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'addTocLevel'} anchorEl={popoverAnchor} widthPx={204} ariaLabel="Atur Level Daftar Isi" className="p-1.5 space-y-0.5">
        {([[0, 'Do Not Show in TOC'], [1, 'Level 1 (Heading 1)'], [2, 'Level 2 (Heading 2)'], [3, 'Level 3 (Heading 3)']] as const).map(([lvl, lbl]) => (
          <button key={lvl} type="button" role="menuitem" onClick={() => { onAddTextTocLevel?.(lvl); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'mergeField'} anchorEl={popoverAnchor} widthPx={196} ariaLabel="Pilih Field Mail Merge" className="p-1.5 space-y-0.5">
        {['{{Nama}}', '{{NIM}}', '{{Prodi}}', '{{Keterangan}}'].map((tag) => (
          <button key={tag} type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onInsertMailMergeField(tag); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-mono font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] cursor-pointer">{tag}</button>
        ))}
      </RibbonPortalPopover>

    </>
  );
};
