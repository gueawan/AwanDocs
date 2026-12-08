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
import { useI18n } from '../../i18n';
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
  const { t, pick } = useI18n();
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
        <RibbonGroup label={t('ribbon.group.clipboard')}>
          <BigBtn
            title={t('ribbon.home.pasteTitle')}
            label={t('ribbon.home.paste')}
            hasChevron
            disabled={disabledFormatting}
            active={openPopover === 'pasteMode'}
            icon={<Clipboard className="w-5 h-5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('pasteMode', e.currentTarget)}
          />
          <div className="flex flex-col justify-between h-[62px]">
            <StackBtn title={t('ribbon.home.cutTitle')} label={t('ribbon.home.cut')} disabled={disabledFormatting} icon={<Scissors className="w-3 h-3" />} onClick={onClipboardCut} />
            <StackBtn title={t('ribbon.home.copyTitle')} label={t('ribbon.home.copy')} disabled={disabledFormatting} icon={<Copy className="w-3 h-3" />} onClick={onClipboardCopy} />
            <StackBtn
              title={
                formatPainterLocked
                  ? t('ribbon.home.painterLockedTitle')
                  : t('ribbon.home.painterTitle')
              }
              label={formatPainterLocked ? t('ribbon.home.painterLocked') : t('ribbon.home.painter')}
              disabled={disabledFormatting}
              active={formatPainterActive}
              icon={<Paintbrush className="w-3 h-3 text-[var(--m3-primary)]" />}
              onClick={onToggleFormatPainter}
              onDoubleClick={onLockFormatPainter}
            />
          </div>
        </RibbonGroup>

        {/* Font: 2 Symmetrical Stacked Rows (Locked h-7 controls, flush left & right alignment) */}
        <RibbonGroup label={t('ribbon.group.font')}>
          <div className="flex flex-col justify-between h-[62px]">
            {/* Row 1: Font Family (144px), Size (54px), A▲, A▼, Aa▼, Clear Formatting */}
            <div className="flex items-center gap-1 h-7">
              <button
                type="button"
                aria-label={t('ribbon.home.fontFamily')}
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
                aria-label={t('ribbon.home.fontSize')}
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
              <MiniBtn title={t('ribbon.home.increaseFont')} className="w-7 px-0" onClick={() => onStepFontSize('up')}>
                <span className="font-serif font-bold text-[12px] leading-none">
                  A<sup className="text-[7px] text-[var(--m3-primary)]">▲</sup>
                </span>
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.decreaseFont')} className="w-7 px-0" onClick={() => onStepFontSize('down')}>
                <span className="font-serif font-bold text-[10.5px] leading-none">
                  A<sup className="text-[7px] text-[var(--m3-primary)]">▼</sup>
                </span>
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.changeCase')} className="w-9 px-1" disabled={disabledFormatting} active={openPopover === 'caseMenu'} onClick={(e) => togglePopover('caseMenu', e.currentTarget)}>
                <CaseSensitive className="w-3.5 h-3.5" />
                <ChevronDown className="w-2.5 h-2.5 opacity-70" />
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.clearFormatting')} className="w-7 px-0" disabled={disabledFormatting} onClick={onClearFormatting}>
                <RemoveFormatting className="w-3.5 h-3.5" />
              </MiniBtn>
            </div>

            {/* Row 2: B, I, U▼, S, x₂, x², Text Effects▼, Highlight▼, Font Color▼ */}
            <div className="flex items-center justify-between gap-1 h-7 w-full">
              <MiniBtn title={t('ribbon.home.bold')} className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.bold} onClick={() => onExecCommand('bold')}>
                <Bold className="w-3.5 h-3.5" />
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.italic')} className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.italic} onClick={() => onExecCommand('italic')}>
                <Italic className="w-3.5 h-3.5" />
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.underline')} className="w-9 px-1" disabled={disabledFormatting} active={activeFormats.underline || openPopover === 'underlineStyle'} onClick={(e) => togglePopover('underlineStyle', e.currentTarget)}>
                <Underline className="w-3.5 h-3.5" />
                <ChevronDown className="w-2.5 h-2.5 opacity-70" />
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.strikethrough')} className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.strikeThrough} onClick={() => onExecCommand('strikeThrough')}>
                <Strikethrough className="w-3.5 h-3.5" />
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.subscript')} className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.subscript} onClick={() => onExecCommand('subscript')}>
                <Subscript className="w-3.5 h-3.5" />
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.superscript')} className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.superscript} onClick={() => onExecCommand('superscript')}>
                <Superscript className="w-3.5 h-3.5" />
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.textEffects')} className="w-9 px-1" disabled={disabledFormatting} active={openPopover === 'textEffects'} onClick={(e) => togglePopover('textEffects', e.currentTarget)}>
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
              <MiniBtn title={t('ribbon.home.highlight')} className="w-10 px-1" disabled={disabledFormatting} active={openPopover === 'highlight'} onClick={(e) => togglePopover('highlight', e.currentTarget)}>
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
              <MiniBtn title={t('ribbon.home.fontColor', { color: activeFontColor })} className="w-10 px-1" disabled={disabledFormatting} active={openPopover === 'textColor'} onClick={(e) => togglePopover('textColor', e.currentTarget)}>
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

        {/* Paragraph: 2 Symmetrical Stacked Rows */}
        <RibbonGroup label={t('ribbon.group.paragraph')}>
          <div className="flex flex-col justify-between h-[62px]">
            {/* Row 1: Bullets split▼, Numbering split▼, Multilevel split▼, Decrease/Increase Indent, 1.27, Sort A-Z▼, ¶ */}
            <div className="flex items-center justify-between gap-1 h-7 w-full">
              {/* Split Button: Bullets */}
              <div
                className={`inline-flex items-center h-7 rounded-md overflow-hidden border transition-colors ${
                  openPopover === 'bulletLibrary'
                    ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                    : 'border-transparent hover:border-[var(--m3-outline-variant)]'
                }`}
              >
                <button
                  type="button"
                  title={t('ribbon.home.bullets')}
                  aria-label={t('ribbon.home.bullets')}
                  disabled={disabledFormatting}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onExecCommand('insertUnorderedList')}
                  className="m3-tactile h-full w-6 flex items-center justify-center hover:bg-[var(--m3-surface-container-high)] disabled:opacity-40 cursor-pointer"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title={t('ribbon.home.bulletsMenuTitle')}
                  aria-label={t('ribbon.home.bulletsMenuTitle')}
                  aria-expanded={openPopover === 'bulletLibrary'}
                  disabled={disabledFormatting}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => togglePopover('bulletLibrary', e.currentTarget.parentElement || e.currentTarget)}
                  className="m3-tactile h-full w-3.5 flex items-center justify-center hover:bg-[var(--m3-surface-container-high)] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronDown className="w-2.5 h-2.5 opacity-75" />
                </button>
              </div>

              {/* Split Button: Numbering */}
              <div
                className={`inline-flex items-center h-7 rounded-md overflow-hidden border transition-colors ${
                  openPopover === 'numberingStyle'
                    ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                    : 'border-transparent hover:border-[var(--m3-outline-variant)]'
                }`}
              >
                <button
                  type="button"
                  title={t('ribbon.home.numbering')}
                  aria-label={t('ribbon.home.numbering')}
                  disabled={disabledFormatting}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onExecCommand('insertOrderedList')}
                  className="m3-tactile h-full w-6 flex items-center justify-center hover:bg-[var(--m3-surface-container-high)] disabled:opacity-40 cursor-pointer"
                >
                  <ListOrdered className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title={t('ribbon.home.numberingMenuTitle')}
                  aria-label={t('ribbon.home.numberingMenuTitle')}
                  aria-expanded={openPopover === 'numberingStyle'}
                  disabled={disabledFormatting}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => togglePopover('numberingStyle', e.currentTarget.parentElement || e.currentTarget)}
                  className="m3-tactile h-full w-3.5 flex items-center justify-center hover:bg-[var(--m3-surface-container-high)] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronDown className="w-2.5 h-2.5 opacity-75" />
                </button>
              </div>

              {/* Split Button: Multilevel List */}
              <div
                className={`inline-flex items-center h-7 rounded-md overflow-hidden border transition-colors ${
                  openPopover === 'multilevelLibrary'
                    ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                    : 'border-transparent hover:border-[var(--m3-outline-variant)]'
                }`}
              >
                <button
                  type="button"
                  title={t('ribbon.home.multilevel')}
                  aria-label={t('ribbon.home.multilevel')}
                  disabled={disabledFormatting}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={onInsertMultilevelList}
                  className="m3-tactile h-full w-6 flex items-center justify-center hover:bg-[var(--m3-surface-container-high)] disabled:opacity-40 cursor-pointer"
                >
                  <ListTree className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title={t('ribbon.home.multilevelMenuTitle')}
                  aria-label={t('ribbon.home.multilevelMenuTitle')}
                  aria-expanded={openPopover === 'multilevelLibrary'}
                  disabled={disabledFormatting}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => togglePopover('multilevelLibrary', e.currentTarget.parentElement || e.currentTarget)}
                  className="m3-tactile h-full w-3.5 flex items-center justify-center hover:bg-[var(--m3-surface-container-high)] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronDown className="w-2.5 h-2.5 opacity-75" />
                </button>
              </div>

              <MiniBtn title={t('ribbon.home.decreaseIndent')} className="w-7 px-0" disabled={disabledFormatting} onClick={() => onExecCommand('outdent')}>
                <IndentDecrease className="w-3.5 h-3.5" />
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.increaseIndent')} className="w-7 px-0" disabled={disabledFormatting} onClick={() => onExecCommand('indent')}>
                <IndentIncrease className="w-3.5 h-3.5" />
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.firstLineIndent')} className="w-9 px-1" disabled={disabledFormatting} onClick={onToggleFirstLineIndent}>
                <span className="font-mono text-[9.5px] font-bold text-[var(--m3-primary)]">{pick('1,27', '1.27')}</span>
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.sort')} className="w-7 px-0" disabled={disabledFormatting} active={openPopover === 'sortMenu'} onClick={(e) => togglePopover('sortMenu', e.currentTarget)}>
                <ArrowDownAZ className="w-3.5 h-3.5" />
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.pilcrow')} className="w-7 px-0" active={showPilcrow} onClick={onTogglePilcrow}>
                <Pilcrow className="w-3.5 h-3.5" />
              </MiniBtn>
            </div>

            {/* Row 2: Left, Center, Right, Justify, Line Spacing▼, Shading▼, Borders▼ */}
            <div className="flex items-center justify-between gap-1 h-7 w-full">
              <MiniBtn title={t('ribbon.home.alignLeft')} className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.align === 'left'} onClick={() => onExecCommand('justifyLeft')}>
                <AlignLeft className="w-3.5 h-3.5" />
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.alignCenter')} className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.align === 'center'} onClick={() => onExecCommand('justifyCenter')}>
                <AlignCenter className="w-3.5 h-3.5" />
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.alignRight')} className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.align === 'right'} onClick={() => onExecCommand('justifyRight')}>
                <AlignRight className="w-3.5 h-3.5" />
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.alignJustify')} className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.align === 'justify'} onClick={() => onExecCommand('justifyFull')}>
                <AlignJustify className="w-3.5 h-3.5" />
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.lineSpacing')} className="min-w-[44px] px-1.5" active={openPopover === 'lineSpacing'} onClick={(e) => togglePopover('lineSpacing', e.currentTarget)}>
                <span className="font-mono text-[10.5px]">{pageSetup.defaultLineSpacing}</span>
                <ChevronDown className="w-2.5 h-2.5 opacity-70" />
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.shading')} className="w-9 px-1" disabled={disabledFormatting} active={openPopover === 'shading'} onClick={(e) => togglePopover('shading', e.currentTarget)}>
                <PaintBucket className="w-3.5 h-3.5" />
                <ChevronDown className="w-2.5 h-2.5 opacity-70" />
              </MiniBtn>
              <MiniBtn title={t('ribbon.home.borders')} className="w-9 px-1" disabled={disabledFormatting} active={openPopover === 'borders'} onClick={(e) => togglePopover('borders', e.currentTarget)}>
                <SquareDashedBottom className="w-3.5 h-3.5" />
                <ChevronDown className="w-2.5 h-2.5 opacity-70" />
              </MiniBtn>
            </div>
          </div>
        </RibbonGroup>

        {/* Styles: Compact Inline 3-Card Visual Gallery + Expand Dropdown */}
        <RibbonGroup label={t('ribbon.group.styles')}>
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
                  <div className={`${st.previewClass} truncate w-full`}>{pick(st.preview, st.previewEn)}</div>
                  <div className="text-[9.5px] font-medium text-[var(--m3-on-surface-variant)] truncate w-full mt-0.5">
                    {pick(st.label, st.labelEn)}
                  </div>
                </button>
              );
            })}
            <button
              type="button"
              title={t('ribbon.home.expandStyles')}
              aria-label={t('ribbon.home.expandStylesAria')}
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

        {/* Editing: 3-Row Vertical Stack (Find, Replace, Select▼) */}
        <RibbonGroup label={t('ribbon.group.editing')}>
          <div className="flex flex-col justify-between h-[62px]">
            <StackBtn title={t('ribbon.home.findTitle')} label={t('ribbon.home.find')} icon={<Search className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onToggleFindReplace} />
            <StackBtn title={t('ribbon.home.replaceTitle')} label={t('ribbon.home.replace')} icon={<Replace className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onToggleFindReplace} />
            <StackBtn title={t('ribbon.home.selectTitle')} label={t('ribbon.home.select')} hasChevron disabled={disabledFormatting} active={openPopover === 'selectMenu'} icon={<CheckCheck className="w-3 h-3" />} onClick={(e) => togglePopover('selectMenu', e.currentTarget)} />
          </div>
        </RibbonGroup>

        {/* Academic Tools */}
        {onOpenAcademicTools && (
          <RibbonGroup label={t('ribbon.group.academic')}>
            <BigBtn
              title={t('ribbon.home.academicTitle')}
              label={t('ribbon.home.academic')}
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
      <SimpleBtn title={t('ribbon.home.pasteTitle')} disabled={disabledFormatting} active={openPopover === 'pasteMode'} onClick={(e) => togglePopover('pasteMode', e.currentTarget)}><Clipboard className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.home.cut')} disabled={disabledFormatting} onClick={onClipboardCut}><Scissors className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.home.copy')} disabled={disabledFormatting} onClick={onClipboardCopy}><Copy className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn
        title={
          formatPainterLocked
            ? t('ribbon.home.painterLockedTitle')
            : t('ribbon.home.painterTitle')
        }
        disabled={disabledFormatting}
        active={formatPainterActive}
        onClick={onToggleFormatPainter}
        onDoubleClick={onLockFormatPainter}
      >
        <Paintbrush className="w-3.5 h-3.5" />
      </SimpleBtn>
      <SimpleDivider />
      <SimpleBtn title={t('ribbon.home.fontFamily')} active={openPopover === 'fontFamily'} onClick={(e) => togglePopover('fontFamily', e.currentTarget)}><span className="max-w-[96px] truncate">{pageSetup.defaultFontFamily}</span><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.home.fontSize')} active={openPopover === 'fontSize'} onClick={(e) => togglePopover('fontSize', e.currentTarget)}><span className="font-mono">{pageSetup.defaultFontSizePt}pt</span><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.home.boldShort')} disabled={disabledFormatting} active={activeFormats.bold} onClick={() => onExecCommand('bold')}><Bold className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.home.italicShort')} disabled={disabledFormatting} active={activeFormats.italic} onClick={() => onExecCommand('italic')}><Italic className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.home.underlineShort')} disabled={disabledFormatting} active={activeFormats.underline} onClick={(e) => togglePopover('underlineStyle', e.currentTarget)}><Underline className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.home.textEffectsShort')} disabled={disabledFormatting} active={openPopover === 'textEffects'} onClick={(e) => togglePopover('textEffects', e.currentTarget)}>
        <span className="font-serif font-extrabold text-[13px] leading-none" style={{ color: '#FFFFFF', WebkitTextStroke: '1px var(--m3-primary)' }}>A</span>
      </SimpleBtn>
      <SimpleBtn title={t('ribbon.home.highlightShort')} disabled={disabledFormatting} active={openPopover === 'highlight'} onClick={(e) => togglePopover('highlight', e.currentTarget)}>
        <span className="flex flex-col items-center leading-none">
          <Highlighter className="w-3.5 h-3.5" />
          <span className="w-3.5 h-[2.5px] mt-[1px]" style={{ backgroundColor: activeHighlightColor === 'transparent' ? '#FFFFFF' : activeHighlightColor }} />
        </span>
      </SimpleBtn>
      <SimpleBtn title={t('ribbon.home.fontColor', { color: activeFontColor })} disabled={disabledFormatting} active={openPopover === 'textColor'} onClick={(e) => togglePopover('textColor', e.currentTarget)}>
        <span className="flex flex-col items-center leading-none">
          <span className="font-serif font-extrabold text-[12.5px] leading-[11px]">A</span>
          <span className="w-3.5 h-[3px] mt-[1px]" style={{ backgroundColor: activeFontColor }} />
        </span>
      </SimpleBtn>
      <SimpleBtn title={t('ribbon.home.clearFormattingShort')} disabled={disabledFormatting} onClick={onClearFormatting}><RemoveFormatting className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleDivider />
      <SimpleBtn title={t('ribbon.home.alignLeft')} disabled={disabledFormatting} active={activeFormats.align === 'left'} onClick={() => onExecCommand('justifyLeft')}><AlignLeft className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.home.alignCenter')} disabled={disabledFormatting} active={activeFormats.align === 'center'} onClick={() => onExecCommand('justifyCenter')}><AlignCenter className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.home.alignRight')} disabled={disabledFormatting} active={activeFormats.align === 'right'} onClick={() => onExecCommand('justifyRight')}><AlignRight className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.home.alignJustify')} disabled={disabledFormatting} active={activeFormats.align === 'justify'} onClick={() => onExecCommand('justifyFull')}><AlignJustify className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.home.lineSpacing')} active={openPopover === 'lineSpacing'} onClick={(e) => togglePopover('lineSpacing', e.currentTarget)}><span className="font-mono">{pageSetup.defaultLineSpacing}</span><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.home.bulletsMenuTitle')} disabled={disabledFormatting} active={openPopover === 'bulletLibrary'} onClick={(e) => togglePopover('bulletLibrary', e.currentTarget)}><List className="w-3.5 h-3.5" /><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.home.numberingMenuTitle')} disabled={disabledFormatting} active={openPopover === 'numberingStyle'} onClick={(e) => togglePopover('numberingStyle', e.currentTarget)}><ListOrdered className="w-3.5 h-3.5" /><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.home.multilevelMenuTitle')} disabled={disabledFormatting} active={openPopover === 'multilevelLibrary'} onClick={(e) => togglePopover('multilevelLibrary', e.currentTarget)}><ListTree className="w-3.5 h-3.5" /><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.home.borders')} disabled={disabledFormatting} active={openPopover === 'borders'} onClick={(e) => togglePopover('borders', e.currentTarget)}><SquareDashedBottom className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.group.styles')} disabled={disabledFormatting} active={openPopover === 'stylesGallery'} onClick={(e) => togglePopover('stylesGallery', e.currentTarget)}><span>{pick(activeStyleMeta.label, activeStyleMeta.labelEn)}</span><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
      <SimpleDivider />
      <SimpleBtn title={t('ribbon.home.replaceTitle')} onClick={onToggleFindReplace}><Search className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.home.select')} disabled={disabledFormatting} active={openPopover === 'selectMenu'} onClick={(e) => togglePopover('selectMenu', e.currentTarget)}><CheckCheck className="w-3.5 h-3.5" /></SimpleBtn>
      {onOpenAcademicTools && <SimpleBtn title={t('ribbon.home.academicShort')} onClick={onOpenAcademicTools}><GraduationCap className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>{t('ribbon.home.academic')}</span></SimpleBtn>}
    </>
  );
};
