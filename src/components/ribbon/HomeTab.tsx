import React from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  Bold,
  CaseSensitive,
  CheckCheck,
  ChevronDown,
  Clipboard,
  Copy,
  GraduationCap,
  Highlighter,
  IndentDecrease,
  IndentIncrease,
  Italic,
  List,
  ListOrdered,
  ListTree,
  PaintBucket,
  Paintbrush,
  Pilcrow,
  RemoveFormatting,
  Replace,
  Scissors,
  Search,
  SquareDashedBottom,
  Strikethrough,
  Subscript,
  Superscript,
  Underline,
} from 'lucide-react';
import {
  RibbonTabRuntimeProps,
  RibbonGroup,
  BigBtn,
  MiniBtn,
  StackBtn,
  SimpleBtn,
  SimpleDivider,
  VISUAL_STYLES,
} from './RibbonControls';

export const HomeTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
  openPopover,
  togglePopover,
  activeFontColor,
  activeHighlightColor,
}) => {
  const {
    disabledFormatting = false,
    pageSetup,
    activeFormats,
    formatPainterActive,
    formatPainterLocked = false,
    onToggleFormatPainter,
    onLockFormatPainter,
    onClipboardCut,
    onClipboardCopy,
    onExecCommand,
    onApplyVisualStyle,
    activeVisualStyle,
    onStepFontSize,
    onInsertMultilevelList,
    onToggleFirstLineIndent,
    showPilcrow,
    onTogglePilcrow,
    onClearFormatting,
    onToggleFindReplace,
    onOpenAcademicTools,
  } = ribbonProps;
  const activeStyleMeta = VISUAL_STYLES.find((s) => s.id === activeVisualStyle) || VISUAL_STYLES[0];

  if (isClassic) {
    return (
                <>
                  {/* Clipboard: Big Paste + 3 stacked Cut/Copy/Format Painter */}
                  <RibbonGroup label="Clipboard">
                    <BigBtn
                      title="Tempel (Paste / Opsi Tempel)"
                      label="Tempel"
                      hasChevron
                      disabled={disabledFormatting}
                      active={openPopover === 'pasteMode'}
                      icon={<Clipboard className="w-5 h-5 text-[var(--m3-primary)]" />}
                      onClick={(e) => togglePopover('pasteMode', e.currentTarget)}
                    />
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Potong (Ctrl+X)" label="Potong" disabled={disabledFormatting} icon={<Scissors className="w-3 h-3" />} onClick={onClipboardCut} />
                      <StackBtn title="Salin (Ctrl+C)" label="Salin" disabled={disabledFormatting} icon={<Copy className="w-3 h-3" />} onClick={onClipboardCopy} />
                      <StackBtn
                        title={
                          formatPainterLocked
                            ? 'Format Painter TERKUNCI (terapkan berkali-kali, tekan Esc untuk selesai)'
                            : 'Format Painter (1x klik: sekali pakai · klik ganda: kunci terus-menerus)'
                        }
                        label={formatPainterLocked ? 'Painter (Kunci)' : 'Painter'}
                        disabled={disabledFormatting}
                        active={formatPainterActive}
                        icon={<Paintbrush className="w-3 h-3 text-[var(--m3-primary)]" />}
                        onClick={onToggleFormatPainter}
                        onDoubleClick={onLockFormatPainter}
                      />
                    </div>
                  </RibbonGroup>

                  {/* Font: 2 Symmetrical Stacked Rows (Locked h-7 controls, flush left & right alignment) */}
                  <RibbonGroup label="Font">
                    <div className="flex flex-col justify-between h-[62px]">
                      {/* Row 1: Font Family (144px), Size (54px), A▲, A▼, Aa▼, Clear Formatting */}
                      <div className="flex items-center gap-1 h-7">
                        <button
                          type="button"
                          aria-label="Jenis Huruf"
                          aria-haspopup="listbox"
                          aria-expanded={openPopover === 'fontFamily'}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(e) => togglePopover('fontFamily', e.currentTarget)}
                          className={`m3-tactile h-7 w-[144px] px-2 rounded-md border flex items-center justify-between gap-1 text-[11px] font-semibold cursor-pointer box-border ${
                            openPopover === 'fontFamily'
                              ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] border-[var(--m3-primary)]'
                              : 'bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border-[var(--m3-outline-variant)] hover:bg-[var(--m3-surface-container-high)]'
                          }`}
                        >
                          <span className="truncate">{pageSetup.defaultFontFamily}</span>
                          <ChevronDown className="w-3 h-3 opacity-75 shrink-0" />
                        </button>
                        <button
                          type="button"
                          aria-label="Ukuran Huruf"
                          aria-haspopup="listbox"
                          aria-expanded={openPopover === 'fontSize'}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(e) => togglePopover('fontSize', e.currentTarget)}
                          className={`m3-tactile h-7 w-[54px] px-1.5 rounded-md border flex items-center justify-between gap-0.5 text-[11px] font-mono tabular-nums font-semibold cursor-pointer box-border ${
                            openPopover === 'fontSize'
                              ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] border-[var(--m3-primary)]'
                              : 'bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border-[var(--m3-outline-variant)] hover:bg-[var(--m3-surface-container-high)]'
                          }`}
                        >
                          <span>{pageSetup.defaultFontSizePt}</span>
                          <ChevronDown className="w-2.5 h-2.5 opacity-75 shrink-0" />
                        </button>
                        <MiniBtn title="Perbesar Font (+1pt)" className="w-7 px-0" onClick={() => onStepFontSize('up')}>
                          <span className="font-serif font-bold text-[12px] leading-none">
                            A<sup className="text-[7px] text-[var(--m3-primary)]">▲</sup>
                          </span>
                        </MiniBtn>
                        <MiniBtn title="Perkecil Font (-1pt)" className="w-7 px-0" onClick={() => onStepFontSize('down')}>
                          <span className="font-serif font-bold text-[10.5px] leading-none">
                            A<sup className="text-[7px] text-[var(--m3-primary)]">▼</sup>
                          </span>
                        </MiniBtn>
                        <MiniBtn title="Ubah Kapitalisasi (Aa)" className="w-9 px-1" disabled={disabledFormatting} active={openPopover === 'caseMenu'} onClick={(e) => togglePopover('caseMenu', e.currentTarget)}>
                          <CaseSensitive className="w-3.5 h-3.5" />
                          <ChevronDown className="w-2.5 h-2.5 opacity-70" />
                        </MiniBtn>
                        <MiniBtn title="Hapus Semua Format (Clear Formatting)" className="w-7 px-0" disabled={disabledFormatting} onClick={onClearFormatting}>
                          <RemoveFormatting className="w-3.5 h-3.5" />
                        </MiniBtn>
                      </div>

                      {/* Row 2: B, I, U▼, S, x₂, x², Efek Teks▼, Highlight▼, Warna Huruf▼ (flush with Row 1 width) */}
                      <div className="flex items-center justify-between gap-1 h-7 w-full">
                        <MiniBtn title="Tebal (Ctrl+B)" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.bold} onClick={() => onExecCommand('bold')}>
                          <Bold className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Miring (Ctrl+I)" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.italic} onClick={() => onExecCommand('italic')}>
                          <Italic className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Garis Bawah & Gaya Garis Bawah" className="w-9 px-1" disabled={disabledFormatting} active={activeFormats.underline || openPopover === 'underlineStyle'} onClick={(e) => togglePopover('underlineStyle', e.currentTarget)}>
                          <Underline className="w-3.5 h-3.5" />
                          <ChevronDown className="w-2.5 h-2.5 opacity-70" />
                        </MiniBtn>
                        <MiniBtn title="Coret (Strikethrough)" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.strikeThrough} onClick={() => onExecCommand('strikeThrough')}>
                          <Strikethrough className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Subscript (x₂)" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.subscript} onClick={() => onExecCommand('subscript')}>
                          <Subscript className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Superscript (x²)" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.superscript} onClick={() => onExecCommand('superscript')}>
                          <Superscript className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Efek Teks & Tipografi (15 Gaya)" className="w-9 px-1" disabled={disabledFormatting} active={openPopover === 'textEffects'} onClick={(e) => togglePopover('textEffects', e.currentTarget)}>
                          <span
                            aria-hidden="true"
                            className="font-serif font-extrabold text-[14px] leading-none"
                            style={{
                              color: '#FFFFFF',
                              WebkitTextStroke: '1px var(--m3-primary)',
                              textShadow: '0 0 4px rgba(11, 87, 208, 0.35)',
                            }}
                          >
                            A
                          </span>
                          <ChevronDown className="w-2.5 h-2.5 opacity-70" />
                        </MiniBtn>
                        <MiniBtn title="Warna Sorot (Highlight)" className="w-10 px-1" disabled={disabledFormatting} active={openPopover === 'highlight'} onClick={(e) => togglePopover('highlight', e.currentTarget)}>
                          <span className="flex flex-col items-center justify-center leading-none">
                            <Highlighter className="w-3.5 h-3.5 text-[var(--m3-on-surface)]" />
                            <span
                              aria-hidden="true"
                              className="w-3.5 h-[3px] rounded-xs mt-[1px] border border-black/15"
                              style={{
                                backgroundColor:
                                  activeHighlightColor === 'transparent' ? '#FFFFFF' : activeHighlightColor,
                              }}
                            />
                          </span>
                          <ChevronDown className="w-2.5 h-2.5 opacity-70" />
                        </MiniBtn>
                        <MiniBtn title={`Warna Huruf (${activeFontColor})`} className="w-10 px-1" disabled={disabledFormatting} active={openPopover === 'textColor'} onClick={(e) => togglePopover('textColor', e.currentTarget)}>
                          <span className="flex flex-col items-center justify-center leading-none">
                            <span className="font-serif font-extrabold text-[13px] leading-[12px] text-[var(--m3-on-surface)]">
                              A
                            </span>
                            <span
                              aria-hidden="true"
                              className="w-3.5 h-[3.5px] rounded-xs mt-[1.5px] border border-black/15"
                              style={{ backgroundColor: activeFontColor }}
                            />
                          </span>
                          <ChevronDown className="w-2.5 h-2.5 opacity-70" />
                        </MiniBtn>
                      </div>
                    </div>
                  </RibbonGroup>

                  {/* Paragraf: 2 Symmetrical Stacked Rows (Locked h-7 controls, flush left & right alignment) */}
                  <RibbonGroup label="Paragraf">
                    <div className="flex flex-col justify-between h-[62px]">
                      {/* Row 1: Bullets, Numbering▼, Multilevel, Decrease/Increase Indent, 1.27, Sort A-Z▼, ¶ */}
                      <div className="flex items-center justify-between gap-1 h-7 w-full">
                        <MiniBtn title="Daftar Poin (Bullets)" className="w-7 px-0" disabled={disabledFormatting} onClick={() => onExecCommand('insertUnorderedList')}>
                          <List className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Daftar Bernomor (1., a., A., I., i.)" className="w-9 px-1" disabled={disabledFormatting} active={openPopover === 'numberingStyle'} onClick={(e) => togglePopover('numberingStyle', e.currentTarget)}>
                          <ListOrdered className="w-3.5 h-3.5" />
                          <ChevronDown className="w-2.5 h-2.5 opacity-70" />
                        </MiniBtn>
                        <MiniBtn title="Daftar Bertingkat (Multilevel 1., 1.1)" className="w-7 px-0" disabled={disabledFormatting} onClick={onInsertMultilevelList}>
                          <ListTree className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Kurangi Indentasi" className="w-7 px-0" disabled={disabledFormatting} onClick={() => onExecCommand('outdent')}>
                          <IndentDecrease className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Tambah Indentasi" className="w-7 px-0" disabled={disabledFormatting} onClick={() => onExecCommand('indent')}>
                          <IndentIncrease className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="First-Line Indent 1,27 cm" className="w-9 px-1" disabled={disabledFormatting} onClick={onToggleFirstLineIndent}>
                          <span className="font-mono text-[9.5px] font-bold text-[var(--m3-primary)]">1,27</span>
                        </MiniBtn>
                        <MiniBtn title="Urutkan Paragraf (Sort A-Z / Z-A)" className="w-7 px-0" disabled={disabledFormatting} active={openPopover === 'sortMenu'} onClick={(e) => togglePopover('sortMenu', e.currentTarget)}>
                          <ArrowDownAZ className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Tampilkan / Sembunyikan Tanda Paragraf (¶)" className="w-7 px-0" active={showPilcrow} onClick={onTogglePilcrow}>
                          <Pilcrow className="w-3.5 h-3.5" />
                        </MiniBtn>
                      </div>

                      {/* Row 2: Left, Center, Right, Justify, Line Spacing▼, Shading▼, Borders▼ */}
                      <div className="flex items-center justify-between gap-1 h-7 w-full">
                        <MiniBtn title="Rata Kiri" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.align === 'left'} onClick={() => onExecCommand('justifyLeft')}>
                          <AlignLeft className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Rata Tengah" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.align === 'center'} onClick={() => onExecCommand('justifyCenter')}>
                          <AlignCenter className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Rata Kanan" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.align === 'right'} onClick={() => onExecCommand('justifyRight')}>
                          <AlignRight className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Rata Kiri-Kanan (Justify)" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.align === 'justify'} onClick={() => onExecCommand('justifyFull')}>
                          <AlignJustify className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Spasi Baris" className="min-w-[44px] px-1.5" active={openPopover === 'lineSpacing'} onClick={(e) => togglePopover('lineSpacing', e.currentTarget)}>
                          <span className="font-mono text-[10.5px]">{pageSetup.defaultLineSpacing}</span>
                          <ChevronDown className="w-2.5 h-2.5 opacity-70" />
                        </MiniBtn>
                        <MiniBtn title="Shading Latar Paragraf" className="w-9 px-1" disabled={disabledFormatting} active={openPopover === 'shading'} onClick={(e) => togglePopover('shading', e.currentTarget)}>
                          <PaintBucket className="w-3.5 h-3.5" />
                          <ChevronDown className="w-2.5 h-2.5 opacity-70" />
                        </MiniBtn>
                        <MiniBtn title="Garis Batas Paragraf (Borders)" className="w-9 px-1" disabled={disabledFormatting} active={openPopover === 'borders'} onClick={(e) => togglePopover('borders', e.currentTarget)}>
                          <SquareDashedBottom className="w-3.5 h-3.5" />
                          <ChevronDown className="w-2.5 h-2.5 opacity-70" />
                        </MiniBtn>
                      </div>
                    </div>
                  </RibbonGroup>

                  {/* Styles: Compact Inline 3-Card Visual Gallery + Expand Dropdown */}
                  <RibbonGroup label="Styles">
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] h-[62px] box-border">
                      {VISUAL_STYLES.slice(0, 3).map((st) => {
                        const isSelected = activeVisualStyle === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            disabled={disabledFormatting}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => onApplyVisualStyle(st.id)}
                            className={`m3-tactile w-[68px] h-full px-1.5 py-1 rounded-lg border flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)]'
                                : 'bg-[var(--m3-surface-container-low)] border-transparent hover:border-[var(--m3-outline-variant)]'
                            }`}
                          >
                            <div className={`${st.previewClass} truncate w-full`}>{st.preview}</div>
                            <div className="text-[9.5px] font-medium text-[var(--m3-on-surface-variant)] truncate w-full mt-0.5">
                              {st.label}
                            </div>
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        title="Lihat Semua Styles (9 Gaya)"
                        aria-label="Ekspansi Galeri Styles Penuh"
                        aria-expanded={openPopover === 'stylesGallery'}
                        disabled={disabledFormatting}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => togglePopover('stylesGallery', e.currentTarget)}
                        className="m3-tactile h-full w-6 rounded-lg hover:bg-[var(--m3-surface-container-high)] flex items-center justify-center cursor-pointer text-[var(--m3-on-surface-variant)]"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </RibbonGroup>

                  {/* Sunting (Editing): 3-Row Vertical Stack (Cari, Ganti, Pilih▼) */}
                  <RibbonGroup label="Sunting">
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Cari Teks (Ctrl+F)" label="Cari" icon={<Search className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onToggleFindReplace} />
                      <StackBtn title="Cari & Ganti (Ctrl+H)" label="Ganti" icon={<Replace className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onToggleFindReplace} />
                      <StackBtn title="Pilih (Select All / Objects)" label="Pilih" hasChevron disabled={disabledFormatting} active={openPopover === 'selectMenu'} icon={<CheckCheck className="w-3 h-3" />} onClick={(e) => togglePopover('selectMenu', e.currentTarget)} />
                    </div>
                  </RibbonGroup>

                  {/* Alat Akademik */}
                  {onOpenAcademicTools && (
                    <RibbonGroup label="Akademik">
                      <BigBtn
                        title="Alat Akademik (Validator 4-4-3-3, Outline Otomatis, Terbilang & Romawi)"
                        label="Akademik"
                        icon={<GraduationCap className="w-5 h-5 text-[var(--m3-primary)]" />}
                        onClick={onOpenAcademicTools}
                      />
                    </RibbonGroup>
                  )}
                </>
    );
  }

  return (
                <>
                  <SimpleBtn title="Tempel (Paste Options)" disabled={disabledFormatting} active={openPopover === 'pasteMode'} onClick={(e) => togglePopover('pasteMode', e.currentTarget)}><Clipboard className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
                  <SimpleBtn title="Potong" disabled={disabledFormatting} onClick={onClipboardCut}><Scissors className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Salin" disabled={disabledFormatting} onClick={onClipboardCopy}><Copy className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn
                    title={
                      formatPainterLocked
                        ? 'Format Painter TERKUNCI (tekan Esc untuk selesai)'
                        : 'Format Painter (klik ganda untuk mengunci)'
                    }
                    disabled={disabledFormatting}
                    active={formatPainterActive}
                    onClick={onToggleFormatPainter}
                    onDoubleClick={onLockFormatPainter}
                  >
                    <Paintbrush className="w-3.5 h-3.5" />
                  </SimpleBtn>
                  <SimpleDivider />
                  <SimpleBtn title="Jenis Huruf" active={openPopover === 'fontFamily'} onClick={(e) => togglePopover('fontFamily', e.currentTarget)}><span className="max-w-[96px] truncate">{pageSetup.defaultFontFamily}</span><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
                  <SimpleBtn title="Ukuran Huruf" active={openPopover === 'fontSize'} onClick={(e) => togglePopover('fontSize', e.currentTarget)}><span className="font-mono">{pageSetup.defaultFontSizePt}pt</span><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
                  <SimpleBtn title="Tebal" disabled={disabledFormatting} active={activeFormats.bold} onClick={() => onExecCommand('bold')}><Bold className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Miring" disabled={disabledFormatting} active={activeFormats.italic} onClick={() => onExecCommand('italic')}><Italic className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Garis Bawah" disabled={disabledFormatting} active={activeFormats.underline} onClick={(e) => togglePopover('underlineStyle', e.currentTarget)}><Underline className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Efek Teks & Tipografi" disabled={disabledFormatting} active={openPopover === 'textEffects'} onClick={(e) => togglePopover('textEffects', e.currentTarget)}>
                    <span className="font-serif font-extrabold text-[13px] leading-none" style={{ color: '#FFFFFF', WebkitTextStroke: '1px var(--m3-primary)' }}>A</span>
                  </SimpleBtn>
                  <SimpleBtn title="Highlight" disabled={disabledFormatting} active={openPopover === 'highlight'} onClick={(e) => togglePopover('highlight', e.currentTarget)}>
                    <span className="flex flex-col items-center leading-none">
                      <Highlighter className="w-3.5 h-3.5" />
                      <span className="w-3.5 h-[2.5px] mt-[1px]" style={{ backgroundColor: activeHighlightColor === 'transparent' ? '#FFFFFF' : activeHighlightColor }} />
                    </span>
                  </SimpleBtn>
                  <SimpleBtn title={`Warna Huruf (${activeFontColor})`} disabled={disabledFormatting} active={openPopover === 'textColor'} onClick={(e) => togglePopover('textColor', e.currentTarget)}>
                    <span className="flex flex-col items-center leading-none">
                      <span className="font-serif font-extrabold text-[12.5px] leading-[11px]">A</span>
                      <span className="w-3.5 h-[3px] mt-[1px]" style={{ backgroundColor: activeFontColor }} />
                    </span>
                  </SimpleBtn>
                  <SimpleBtn title="Hapus Format" disabled={disabledFormatting} onClick={onClearFormatting}><RemoveFormatting className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleDivider />
                  <SimpleBtn title="Rata Kiri" disabled={disabledFormatting} active={activeFormats.align === 'left'} onClick={() => onExecCommand('justifyLeft')}><AlignLeft className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Rata Tengah" disabled={disabledFormatting} active={activeFormats.align === 'center'} onClick={() => onExecCommand('justifyCenter')}><AlignCenter className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Rata Kanan" disabled={disabledFormatting} active={activeFormats.align === 'right'} onClick={() => onExecCommand('justifyRight')}><AlignRight className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Justify" disabled={disabledFormatting} active={activeFormats.align === 'justify'} onClick={() => onExecCommand('justifyFull')}><AlignJustify className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Spasi Baris" active={openPopover === 'lineSpacing'} onClick={(e) => togglePopover('lineSpacing', e.currentTarget)}><span className="font-mono">{pageSetup.defaultLineSpacing}</span><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
                  <SimpleBtn title="Bullets" disabled={disabledFormatting} onClick={() => onExecCommand('insertUnorderedList')}><List className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Numbering" disabled={disabledFormatting} active={openPopover === 'numberingStyle'} onClick={(e) => togglePopover('numberingStyle', e.currentTarget)}><ListOrdered className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Styles" disabled={disabledFormatting} active={openPopover === 'stylesGallery'} onClick={(e) => togglePopover('stylesGallery', e.currentTarget)}><span>{activeStyleMeta.label}</span><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
                  <SimpleDivider />
                  <SimpleBtn title="Cari & Ganti" onClick={onToggleFindReplace}><Search className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Pilih" disabled={disabledFormatting} active={openPopover === 'selectMenu'} onClick={(e) => togglePopover('selectMenu', e.currentTarget)}><CheckCheck className="w-3.5 h-3.5" /></SimpleBtn>
                  {onOpenAcademicTools && <SimpleBtn title="Alat Akademik" onClick={onOpenAcademicTools}><GraduationCap className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Akademik</span></SimpleBtn>}
                </>
  );
};
