import React from 'react';
import {
  AlignVerticalSpaceAround,
  BookOpen,
  ChevronDown,
  Droplets,
  Frame,
  LayoutTemplate,
  PaintBucket,
  Palette,
  Save,
  SlidersHorizontal,
  Sparkles,
  SwatchBook,
  Type,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import {
  BigBtn,
  RibbonGroup,
  RibbonTabRuntimeProps,
  SimpleBtn,
  SimpleDivider,
  STYLE_SETS,
  StackBtn,
} from './RibbonControls';

export const DesignTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
  openPopover,
  togglePopover,
}) => {
  const { t, pick } = useI18n();
  const {
    pageSetup,
    templatePanelOpen,
    onToggleTemplatePanel,
    onOpenTemplates,
    onApplyStyleSet,
    onSaveDesignDefault,
  } = ribbonProps;

  if (!isClassic) {
    return (
      <>
        <SimpleBtn
          title={t('ribbon.design.themesShortTitle')}
          active={openPopover === 'docThemes'}
          onClick={(e) => togglePopover('docThemes', e.currentTarget)}
        >
          <SwatchBook className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.design.themes')}</span>
          <ChevronDown className="w-3 h-3 opacity-70" />
        </SimpleBtn>
        <SimpleBtn
          title={t('ribbon.design.styleSetTitle')}
          active={openPopover === 'docStyleSets'}
          onClick={(e) => togglePopover('docStyleSets', e.currentTarget)}
        >
          <Sparkles className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.design.styleSet')}</span>
          <ChevronDown className="w-3 h-3 opacity-70" />
        </SimpleBtn>
        <SimpleBtn
          title={t('ribbon.design.colorsShortTitle')}
          active={openPopover === 'docColors'}
          onClick={(e) => togglePopover('docColors', e.currentTarget)}
        >
          <Palette className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.design.colors')}</span>
        </SimpleBtn>
        <SimpleBtn
          title={t('ribbon.design.fontsTitle')}
          active={openPopover === 'docFonts'}
          onClick={(e) => togglePopover('docFonts', e.currentTarget)}
        >
          <Type className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.design.fonts')}</span>
        </SimpleBtn>
        <SimpleBtn
          title={t('ribbon.design.paragraphSpacingTitle')}
          active={openPopover === 'docParagraphSpacing'}
          onClick={(e) => togglePopover('docParagraphSpacing', e.currentTarget)}
        >
          <AlignVerticalSpaceAround className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.design.paragraphSpacingShort')}</span>
        </SimpleBtn>
        <SimpleDivider />
        <SimpleBtn
          title={t('ribbon.design.watermarkTitle')}
          active={openPopover === 'watermark' || Boolean(pageSetup.watermarkText)}
          onClick={(e) => togglePopover('watermark', e.currentTarget)}
        >
          <Droplets className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.design.watermark')}</span>
        </SimpleBtn>
        <SimpleBtn
          title={t('ribbon.design.pageColorTitle')}
          active={openPopover === 'pageColor' || pageSetup.pageColor !== 'white' || Boolean(pageSetup.pageColorCustomHex)}
          onClick={(e) => togglePopover('pageColor', e.currentTarget)}
        >
          <PaintBucket className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.design.pageColor')}</span>
        </SimpleBtn>
        <SimpleBtn
          title={t('ribbon.design.pageBordersTitle')}
          active={openPopover === 'pageBorder' || pageSetup.pageBorder !== 'none'}
          onClick={(e) => togglePopover('pageBorder', e.currentTarget)}
        >
          <Frame className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.design.pageBorders')}</span>
        </SimpleBtn>
        <SimpleDivider />
        <SimpleBtn title={t('ribbon.design.metadataTitle')} active={templatePanelOpen} onClick={onToggleTemplatePanel}>
          <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.design.metadata')}</span>
        </SimpleBtn>
        <SimpleBtn title={t('ribbon.design.templatesTitle')} onClick={onOpenTemplates}>
          <LayoutTemplate className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.design.templates')}</span>
        </SimpleBtn>
      </>
    );
  }

  return (
    <>
      <RibbonGroup label={t('ribbon.group.docFormatting')}>
        <BigBtn
          title={t('ribbon.design.themesTitle')}
          label={t('ribbon.design.themes')}
          hasChevron
          active={openPopover === 'docThemes'}
          icon={<SwatchBook className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('docThemes', e.currentTarget)}
        />

        {/* Visual Mini Style Set Gallery + Expand Button */}
        <div className="flex items-stretch gap-1 p-1 rounded-xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)]/80 h-[62px] box-border">
          <div className="flex items-center gap-1">
            {STYLE_SETS.map((set) => {
              const isSelected =
                (pageSetup.docAccentColor || 'ocean') === set.accentColor &&
                (set.id === 'academic-classic'
                  ? pageSetup.defaultFontFamily === 'Times New Roman'
                  : set.id === 'modern-clean'
                    ? pageSetup.defaultFontFamily === 'Calibri'
                    : set.id === 'journal-garamond'
                      ? pageSetup.defaultFontFamily === 'Garamond' || pageSetup.defaultFontFamily === 'EB Garamond'
                      : pageSetup.defaultFontFamily === 'Arial');
              const setLabel = pick(set.label, set.labelEn);
              const setDesc = pick(set.desc, set.descEn);
              return (
                <button
                  key={set.id}
                  type="button"
                  title={`${setLabel}: ${setDesc}`}
                  aria-label={`Style Set ${setLabel}: ${setDesc}`}
                  onClick={() => onApplyStyleSet(set.id)}
                  className={`m3-tactile w-[68px] h-full px-1.5 py-1 rounded-lg border flex flex-col justify-between text-left cursor-pointer shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] ring-1 ring-inset ring-[var(--m3-primary)]/45'
                      : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)]/70 hover:border-[var(--m3-primary)]'
                  }`}
                >
                  <div
                    className={`w-full flex flex-col ${set.lineGapClass}`}
                    style={{ fontFamily: set.fontFamily }}
                  >
                    <span
                      className={`text-[9.5px] font-bold leading-none truncate ${
                        set.titleAlign === 'center' ? 'text-center' : 'text-left'
                      }`}
                      style={{ color: set.accentHex }}
                    >
                      Title
                    </span>
                    <span className="text-[7.5px] font-semibold leading-none text-[var(--m3-on-surface)] opacity-85 truncate">
                      Heading 1
                    </span>
                    <span className="text-[6.5px] leading-none text-[var(--m3-on-surface-variant)] truncate">
                      Body text...
                    </span>
                  </div>
                  <span className="text-[8.5px] font-semibold leading-none text-[var(--m3-on-surface)] truncate">
                    {pick(set.shortLabel, set.shortLabelEn)}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            title={t('ribbon.design.openStyleSets')}
            aria-label={t('ribbon.design.openStyleSets')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => togglePopover('docStyleSets', e.currentTarget)}
            className="m3-tactile w-5 h-full rounded-md bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-secondary-container)] flex items-center justify-center cursor-pointer shrink-0"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>

        <BigBtn
          title={t('ribbon.design.colorsTitle')}
          label={t('ribbon.design.colors')}
          hasChevron
          active={openPopover === 'docColors'}
          icon={<Palette className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('docColors', e.currentTarget)}
        />
        <BigBtn
          title={t('ribbon.design.fontsTitle')}
          label={t('ribbon.design.fonts')}
          hasChevron
          active={openPopover === 'docFonts'}
          icon={<Type className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('docFonts', e.currentTarget)}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title={t('ribbon.design.paragraphSpacingTitle')}
            label={t('ribbon.design.paragraphSpacing')}
            hasChevron
            active={openPopover === 'docParagraphSpacing'}
            icon={<AlignVerticalSpaceAround className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('docParagraphSpacing', e.currentTarget)}
          />
          <StackBtn
            title={t('ribbon.design.effectsTitle')}
            label={t('ribbon.design.effects')}
            hasChevron
            active={openPopover === 'shapeEffects'}
            icon={<Sparkles className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('shapeEffects', e.currentTarget)}
          />
          <StackBtn
            title={t('ribbon.design.setDefaultTitle')}
            label={t('ribbon.design.setDefault')}
            icon={<Save className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onSaveDesignDefault?.()}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.pageBackground')}>
        <BigBtn
          title={t('ribbon.design.watermarkTitle')}
          label={t('ribbon.design.watermark')}
          hasChevron
          active={openPopover === 'watermark' || Boolean(pageSetup.watermarkText || pageSetup.watermarkImageUrl)}
          icon={<Droplets className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('watermark', e.currentTarget)}
        />
        <BigBtn
          title={t('ribbon.design.pageColorTitle')}
          label={t('ribbon.design.pageColor')}
          hasChevron
          active={openPopover === 'pageColor' || pageSetup.pageColor !== 'white' || Boolean(pageSetup.pageColorCustomHex)}
          icon={<PaintBucket className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('pageColor', e.currentTarget)}
        />
        <BigBtn
          title={t('ribbon.design.pageBordersTitle')}
          label={t('ribbon.design.pageBorders')}
          hasChevron
          active={openPopover === 'pageBorder' || pageSetup.pageBorder !== 'none'}
          icon={<Frame className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('pageBorder', e.currentTarget)}
        />
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.templatesMetadata')}>
        <BigBtn
          title={t('ribbon.design.metadataTitle')}
          label={t('ribbon.design.metadata')}
          active={templatePanelOpen}
          icon={<SlidersHorizontal className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onToggleTemplatePanel}
        />
        <BigBtn
          title={t('ribbon.design.templatesTitle')}
          label={t('ribbon.design.templates')}
          icon={<LayoutTemplate className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onOpenTemplates}
        />
        <BigBtn
          title={t('ribbon.design.quickJumpTitle')}
          label={t('ribbon.design.quickJump')}
          hasChevron
          active={openPopover === 'quickJump'}
          icon={<BookOpen className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('quickJump', e.currentTarget)}
        />
      </RibbonGroup>
    </>
  );
};
