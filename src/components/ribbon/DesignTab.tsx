import React from 'react';
import {
  BookOpenCheck,
  Check,
  FolderOpen,
  PaintBucket,
  Shapes,
  Sparkles,
  SquareSquare,
  Stamp,
  Wand2,
} from 'lucide-react';
import { DOC_ACCENT_HEX } from '../../utils/documentLogic';
import type { DocAccentColor } from '../../types/document';
import {
  RibbonTabRuntimeProps,
  RibbonGroup,
  BigBtn,
  StackBtn,
  SimpleBtn,
  SimpleDivider,
  STYLE_SETS,
} from './RibbonControls';

export const DesignTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
  openPopover,
  togglePopover,
}) => {
  const {
    pageSetup,
    templatePanelOpen,
    onToggleTemplatePanel,
    onOpenTemplates,
    onApplyStyleSet,
    onUpdatePageSetup,
    onSaveDesignDefault,
  } = ribbonProps;

  if (isClassic) {
    return (
                <>
                  <RibbonGroup label="Format Dokumen">
                    <div className="flex items-center gap-1">
                      {STYLE_SETS.map((set) => {
                        const isActiveStyle =
                          (set.id === 'academic-classic' && pageSetup.defaultFontFamily === 'Times New Roman') ||
                          (set.id === 'modern-clean' && pageSetup.defaultFontFamily === 'Calibri') ||
                          (set.id === 'journal-garamond' && pageSetup.defaultFontFamily === 'Garamond') ||
                          (set.id === 'tech-report' && pageSetup.defaultFontFamily === 'Arial');
                        return (
                          <button
                            key={set.id}
                            type="button"
                            title={`${set.label}: ${set.desc}`}
                            aria-pressed={isActiveStyle}
                            onClick={() => onApplyStyleSet(set.id)}
                            className={`m3-tactile w-20 h-[62px] rounded-xl overflow-hidden flex flex-col border cursor-pointer shrink-0 box-border ${
                              isActiveStyle
                                ? 'border-[var(--m3-primary)] ring-2 ring-[var(--m3-primary)]/25'
                                : 'border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)]/70'
                            }`}
                          >
                            <div style={{ fontFamily: set.fontFamily }} className="flex-1 w-full bg-white px-1.5 pt-1 flex flex-col overflow-hidden border-b border-slate-200">
                              <div className={`text-[8px] font-bold leading-none text-slate-900 truncate ${set.titleAlign === 'center' ? 'text-center' : 'text-left'}`}>JUDUL</div>
                              <div style={{ color: set.accentHex }} className="text-[6.5px] font-bold leading-tight mt-0.5 truncate">1.1 Sub-bab</div>
                              <div className={`mt-1 flex flex-col ${set.lineGapClass}`}>
                                <span className="block h-[2px] w-full rounded-full bg-slate-300" />
                                <span className="block h-[2px] w-[75%] rounded-full bg-slate-200" />
                              </div>
                            </div>
                            <div className={`h-[16px] w-full px-1 flex items-center justify-center text-[9px] font-semibold truncate ${isActiveStyle ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'bg-[var(--m3-surface)]'}`}>
                              {set.shortLabel}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Warna & Spasi">
                    <div className="flex flex-col justify-center gap-1.5">
                      <div className="flex items-center gap-1">
                        {(Object.keys(DOC_ACCENT_HEX) as DocAccentColor[]).map((key) => {
                          const info = DOC_ACCENT_HEX[key];
                          const active = (pageSetup.docAccentColor || 'ocean') === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              title={`Warna Aksen: ${info.label}`}
                              aria-label={`Warna Aksen ${info.label}`}
                              onClick={() => onUpdatePageSetup({ docAccentColor: key })}
                              className={`w-4 h-4 rounded-full border-2 cursor-pointer ${active ? 'border-[var(--m3-on-surface)] scale-110' : 'border-black/15'}`}
                              style={{ backgroundColor: info.primary }}
                            />
                          );
                        })}
                      </div>
                      <div className="inline-flex items-center rounded-md border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] overflow-hidden h-[22px]">
                        {(
                          [
                            { label: 'No', line: 1.0, after: 0 },
                            { label: '1.15', line: 1.15, after: 4 },
                            { label: '1.5', line: 1.5, after: 6 },
                            { label: '2.0', line: 2.0, after: 10 },
                          ] as const
                        ).map((preset, idx) => {
                          const active = Math.abs(pageSetup.defaultLineSpacing - preset.line) < 0.04;
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => onUpdatePageSetup({ defaultLineSpacing: preset.line, paragraphSpacingAfterPt: preset.after })}
                              className={`h-full px-1.5 text-[10px] font-semibold cursor-pointer ${idx > 0 ? 'border-l border-[var(--m3-outline-variant)]' : ''} ${active ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container-high)]'}`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="flex flex-col justify-center gap-1">
                      <StackBtn title="Efek Visual Shapes & SmartArt" label="Effects" hasChevron active={openPopover === 'shapeEffects'} icon={<Sparkles className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('shapeEffects', e.currentTarget)} />
                      {onSaveDesignDefault && (
                        <StackBtn title="Simpan sebagai Desain Default" label="Set Default" icon={<Check className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onSaveDesignDefault} />
                      )}
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Latar Halaman">
                    <BigBtn title="Watermark Halaman" label="Watermark" hasChevron active={Boolean(pageSetup.watermarkText) || openPopover === 'watermark'} icon={<Stamp className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('watermark', e.currentTarget)} />
                    <BigBtn title="Warna Halaman" label="Warna Hal." hasChevron active={(pageSetup.pageColor && pageSetup.pageColor !== 'white') || openPopover === 'pageColor'} icon={<PaintBucket className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('pageColor', e.currentTarget)} />
                    <BigBtn title="Batas Halaman (Page Borders)" label="Batas Hal." hasChevron active={(pageSetup.pageBorder && pageSetup.pageBorder !== 'none') || openPopover === 'pageBorder'} icon={<SquareSquare className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('pageBorder', e.currentTarget)} />
                  </RibbonGroup>

                  <RibbonGroup label="Template & Metadata">
                    <BigBtn title="Form Metadata Otomatis" label="Metadata" primary={templatePanelOpen} icon={<Wand2 className={`w-5 h-5 ${templatePanelOpen ? '' : 'text-[var(--m3-primary)]'}`} />} onClick={onToggleTemplatePanel} />
                    <BigBtn title="Galeri Preset Dokumen" label="Preset" icon={<FolderOpen className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenTemplates} />
                    <BigBtn title="Lompat Cepat Bagian Akademik" label="Lompat" hasChevron active={openPopover === 'quickJump'} icon={<BookOpenCheck className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('quickJump', e.currentTarget)} />
                  </RibbonGroup>
                </>
    );
  }

  return (
                <>
                  {STYLE_SETS.map((set) => (
                    <SimpleBtn key={set.id} title={set.desc} onClick={() => onApplyStyleSet(set.id)}><span>{set.shortLabel}</span></SimpleBtn>
                  ))}
                  <SimpleDivider />
                  <SimpleBtn title="Effects" active={openPopover === 'shapeEffects'} onClick={(e) => togglePopover('shapeEffects', e.currentTarget)}><Sparkles className="w-3.5 h-3.5" /><span>Effects</span></SimpleBtn>
                  <SimpleBtn title="Watermark" active={openPopover === 'watermark'} onClick={(e) => togglePopover('watermark', e.currentTarget)}><Stamp className="w-3.5 h-3.5" /><span>Watermark</span></SimpleBtn>
                  <SimpleBtn title="Warna Halaman" active={openPopover === 'pageColor'} onClick={(e) => togglePopover('pageColor', e.currentTarget)}><PaintBucket className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Batas Halaman" active={openPopover === 'pageBorder'} onClick={(e) => togglePopover('pageBorder', e.currentTarget)}><SquareSquare className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleDivider />
                  <SimpleBtn title="Form Metadata" active={templatePanelOpen} onClick={onToggleTemplatePanel}><Wand2 className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Metadata</span></SimpleBtn>
                  <SimpleBtn title="Galeri Preset" onClick={onOpenTemplates}><FolderOpen className="w-3.5 h-3.5" /><span>Preset</span></SimpleBtn>
                  <SimpleBtn title="Lompat Cepat" active={openPopover === 'quickJump'} onClick={(e) => togglePopover('quickJump', e.currentTarget)}><BookOpenCheck className="w-3.5 h-3.5" /></SimpleBtn>
                </>
  );
};
