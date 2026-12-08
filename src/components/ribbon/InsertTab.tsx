import React from 'react';
import {
  BarChart3,
  Bookmark,
  Boxes,
  CalendarDays,
  Camera,
  FileInput,
  FilePlus,
  FilePlus2,
  FileText,
  GitCompareArrows,
  Hash,
  ImagePlus,
  Link2,
  MessageSquarePlus,
  Network,
  Omega,
  PanelBottom,
  PanelTop,
  PenTool,
  SeparatorHorizontal,
  Shapes,
  Sigma,
  Sparkles,
  Table2,
  TextQuote,
  Type,
  UserCheck,
  Video,
  Wand2,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import {
  RibbonTabRuntimeProps,
  RibbonGroup,
  BigBtn,
  StackBtn,
  SimpleBtn,
  SimpleDivider,
} from './RibbonControls';

export const InsertTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
  openPopover,
  togglePopover,
}) => {
  const { t } = useI18n();
  const {
    disabledFormatting = false,
    onInsertPageBreak,
    onInsertBlankPage,
    onOpenInsertImage,
    onOpenInsertIcon,
    onOpenInsertSmartArt,
    onOpenInsertChart,
    onOpenInsertVideo,
    onInsertTextBox,
    onToggleDropCap,
    onOpenSignatureLine,
    onOpenESignature,
    onOpenInsertHyperlink,
    onOpenInsertBookmark,
    onOpenCrossReference,
    onOpenInsertEquation,
    onInsertCurrentDate,
    onFocusHeader,
    onFocusFooter,
    onOpenNewComment,
    onOpenIsometricAssets,
    onCaptureScreenshot,
    onInsertTextFromFile,
  } = ribbonProps;

  if (isClassic) {
    return (
      <>
        <RibbonGroup label={t('ribbon.group.pages')}>
          <BigBtn title={t('ribbon.insert.coverTitle')} label={t('ribbon.insert.cover')} hasChevron active={openPopover === 'coverGallery'} icon={<FileText className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('coverGallery', e.currentTarget)} />
          <div className="flex flex-col justify-center gap-0.5">
            <StackBtn title={t('ribbon.insert.blankPageTitle')} label={t('ribbon.insert.blankPage')} disabled={disabledFormatting} icon={<FilePlus className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onInsertBlankPage} />
            <StackBtn title={t('ribbon.insert.pageBreakTitle')} label={t('ribbon.insert.pageBreak')} disabled={disabledFormatting} icon={<SeparatorHorizontal className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onInsertPageBreak} />
          </div>
        </RibbonGroup>

        <RibbonGroup label={t('ribbon.group.tables')}>
          <BigBtn title={t('ribbon.insert.tableTitle')} label={t('ribbon.insert.table')} hasChevron disabled={disabledFormatting} active={openPopover === 'tableGrid'} icon={<Table2 className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('tableGrid', e.currentTarget)} />
        </RibbonGroup>

        <RibbonGroup label={t('ribbon.group.illustrations')}>
          <BigBtn title={t('ribbon.insert.pictureTitle')} label={t('ribbon.insert.picture')} disabled={disabledFormatting} icon={<ImagePlus className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenInsertImage} />
          <BigBtn title={t('ribbon.insert.shapesTitle')} label={t('ribbon.insert.shapes')} hasChevron disabled={disabledFormatting} active={openPopover === 'shapes'} icon={<Shapes className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('shapes', e.currentTarget)} />
          <div className="flex flex-col justify-between h-[62px]">
            <StackBtn title={t('ribbon.insert.iconsTitle')} label={t('ribbon.insert.icons')} disabled={disabledFormatting} icon={<Sparkles className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertIcon} />
            <StackBtn title={t('ribbon.insert.smartArtTitle')} label={t('ribbon.insert.smartArt')} disabled={disabledFormatting} icon={<Network className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertSmartArt} />
            <StackBtn title={t('ribbon.insert.chartTitle')} label={t('ribbon.insert.chart')} disabled={disabledFormatting} icon={<BarChart3 className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertChart} />
          </div>
          <div className="flex flex-col justify-between h-[62px]">
            {onOpenIsometricAssets && (
              <StackBtn title={t('ribbon.insert.assets3dTitle')} label={t('ribbon.insert.assets3d')} disabled={disabledFormatting} icon={<Boxes className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenIsometricAssets} />
            )}
            {onCaptureScreenshot && (
              <StackBtn title={t('ribbon.insert.screenshotTitle')} label={t('ribbon.insert.screenshot')} disabled={disabledFormatting} icon={<Camera className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onCaptureScreenshot} />
            )}
            <StackBtn title={t('ribbon.insert.videoTitle')} label={t('ribbon.insert.video')} disabled={disabledFormatting} icon={<Video className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertVideo} />
          </div>
        </RibbonGroup>

        <RibbonGroup label={t('ribbon.group.linksComments')}>
          <div className="flex flex-col justify-between h-[62px]">
            <StackBtn title={t('ribbon.insert.hyperlinkTitle')} label={t('ribbon.insert.hyperlink')} disabled={disabledFormatting} icon={<Link2 className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertHyperlink} />
            <StackBtn title={t('ribbon.insert.bookmarkTitle')} label={t('ribbon.insert.bookmark')} disabled={disabledFormatting} icon={<Bookmark className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertBookmark} />
            <StackBtn title={t('ribbon.insert.crossRefTitle')} label={t('ribbon.insert.crossRef')} disabled={disabledFormatting} icon={<GitCompareArrows className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenCrossReference} />
          </div>
          <BigBtn title={t('ribbon.insert.commentTitle')} label={t('ribbon.insert.comment')} icon={<MessageSquarePlus className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenNewComment} />
        </RibbonGroup>

        <RibbonGroup label={t('ribbon.group.headerFooter')}>
          <div className="flex flex-col justify-between h-[62px]">
            <StackBtn title={t('ribbon.insert.headerTitle')} label={t('ribbon.insert.header')} icon={<PanelTop className="w-3 h-3" />} onClick={onFocusHeader} />
            <StackBtn title={t('ribbon.insert.footerTitle')} label={t('ribbon.insert.footer')} icon={<PanelBottom className="w-3 h-3" />} onClick={onFocusFooter} />
            <StackBtn title={t('ribbon.insert.pageNumberTitle')} label={t('ribbon.insert.pageNumber')} hasChevron active={openPopover === 'pageNum'} icon={<Hash className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('pageNum', e.currentTarget)} />
          </div>
        </RibbonGroup>

        <RibbonGroup label={t('ribbon.group.textSignature')}>
          <BigBtn title={t('ribbon.insert.textBoxTitle')} label={t('ribbon.insert.textBox')} disabled={disabledFormatting} icon={<TextQuote className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onInsertTextBox} />
          <div className="flex flex-col justify-between h-[62px]">
            <StackBtn title={t('ribbon.insert.quickPartsTitle')} label={t('ribbon.insert.quickParts')} hasChevron disabled={disabledFormatting} active={openPopover === 'quickParts'} icon={<FilePlus2 className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('quickParts', e.currentTarget)} />
            <StackBtn title={t('ribbon.insert.wordArtTitle')} label={t('ribbon.insert.wordArt')} hasChevron disabled={disabledFormatting} active={openPopover === 'wordArt'} icon={<Wand2 className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('wordArt', e.currentTarget)} />
            <StackBtn title={t('ribbon.insert.dropCapTitle')} label={t('ribbon.insert.dropCap')} disabled={disabledFormatting} icon={<Type className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onToggleDropCap} />
          </div>
          <div className="flex flex-col justify-between h-[62px]">
            <StackBtn title={t('ribbon.insert.signatureLineTitle')} label={t('ribbon.insert.signatureLine')} disabled={disabledFormatting} icon={<UserCheck className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenSignatureLine} />
            <StackBtn title={t('ribbon.insert.eSignTitle')} label={t('ribbon.insert.eSign')} disabled={disabledFormatting} icon={<PenTool className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenESignature} />
            <div className="flex items-center gap-0.5">
              <StackBtn title={t('ribbon.insert.dateTitle')} label={t('ribbon.insert.date')} disabled={disabledFormatting} icon={<CalendarDays className="w-3 h-3" />} onClick={onInsertCurrentDate} />
              {onInsertTextFromFile && (
                <StackBtn title={t('ribbon.insert.objectTitle')} label={t('ribbon.insert.object')} disabled={disabledFormatting} icon={<FileInput className="w-3 h-3" />} onClick={onInsertTextFromFile} />
              )}
            </div>
          </div>
        </RibbonGroup>

        <RibbonGroup label={t('ribbon.group.symbols')}>
          <BigBtn title={t('ribbon.insert.equationTitle')} label={t('ribbon.insert.equation')} disabled={disabledFormatting} icon={<Sigma className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenInsertEquation} />
          <BigBtn title={t('ribbon.insert.symbolTitle')} label={t('ribbon.insert.symbol')} hasChevron disabled={disabledFormatting} active={openPopover === 'symbol'} icon={<Omega className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('symbol', e.currentTarget)} />
        </RibbonGroup>
      </>
    );
  }

  return (
    <>
      <SimpleBtn title={t('ribbon.insert.coverTitle')} active={openPopover === 'coverGallery'} onClick={(e) => togglePopover('coverGallery', e.currentTarget)}><FileText className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>{t('ribbon.insert.cover')}</span></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.blankPageTitle')} disabled={disabledFormatting} onClick={onInsertBlankPage}><FilePlus className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.pageBreakTitle')} disabled={disabledFormatting} onClick={onInsertPageBreak}><SeparatorHorizontal className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleDivider />
      <SimpleBtn title={t('ribbon.insert.tableTitle')} disabled={disabledFormatting} active={openPopover === 'tableGrid'} onClick={(e) => togglePopover('tableGrid', e.currentTarget)}><Table2 className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>{t('ribbon.insert.table')}</span></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.pictureTitle')} disabled={disabledFormatting} onClick={onOpenInsertImage}><ImagePlus className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>{t('ribbon.insert.picture')}</span></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.shapesTitle')} disabled={disabledFormatting} active={openPopover === 'shapes'} onClick={(e) => togglePopover('shapes', e.currentTarget)}><Shapes className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>{t('ribbon.insert.shapes')}</span></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.iconsTitle')} disabled={disabledFormatting} onClick={onOpenInsertIcon}><Sparkles className="w-3.5 h-3.5" /><span>{t('ribbon.insert.iconsShort')}</span></SimpleBtn>
      {onOpenIsometricAssets && <SimpleBtn title={t('ribbon.insert.assets3dTitle')} disabled={disabledFormatting} onClick={onOpenIsometricAssets}><Boxes className="w-3.5 h-3.5" /><span>3D</span></SimpleBtn>}
      <SimpleBtn title={t('ribbon.insert.smartArtTitle')} disabled={disabledFormatting} onClick={onOpenInsertSmartArt}><Network className="w-3.5 h-3.5" /><span>{t('ribbon.insert.smartArt')}</span></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.chartTitle')} disabled={disabledFormatting} onClick={onOpenInsertChart}><BarChart3 className="w-3.5 h-3.5" /><span>{t('ribbon.insert.chart')}</span></SimpleBtn>
      {onCaptureScreenshot && <SimpleBtn title={t('ribbon.insert.screenshotTitle')} disabled={disabledFormatting} onClick={onCaptureScreenshot}><Camera className="w-3.5 h-3.5" /></SimpleBtn>}
      <SimpleBtn title={t('ribbon.insert.videoTitle')} disabled={disabledFormatting} onClick={onOpenInsertVideo}><Video className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleDivider />
      <SimpleBtn title={t('ribbon.insert.hyperlinkTitle')} disabled={disabledFormatting} onClick={onOpenInsertHyperlink}><Link2 className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.bookmarkTitle')} disabled={disabledFormatting} onClick={onOpenInsertBookmark}><Bookmark className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.crossRefTitle')} disabled={disabledFormatting} onClick={onOpenCrossReference}><GitCompareArrows className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.commentTitle')} onClick={onOpenNewComment}><MessageSquarePlus className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleDivider />
      <SimpleBtn title={t('ribbon.insert.headerTitle')} onClick={onFocusHeader}><PanelTop className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.footerTitle')} onClick={onFocusFooter}><PanelBottom className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.pageNumberTitle')} active={openPopover === 'pageNum'} onClick={(e) => togglePopover('pageNum', e.currentTarget)}><Hash className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.textBoxTitle')} disabled={disabledFormatting} onClick={onInsertTextBox}><TextQuote className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.quickPartsTitle')} disabled={disabledFormatting} active={openPopover === 'quickParts'} onClick={(e) => togglePopover('quickParts', e.currentTarget)}><span>{t('ribbon.insert.quickParts')}</span></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.wordArtTitle')} disabled={disabledFormatting} active={openPopover === 'wordArt'} onClick={(e) => togglePopover('wordArt', e.currentTarget)}><span>{t('ribbon.insert.wordArt')}</span></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.signatureLineTitle')} disabled={disabledFormatting} onClick={onOpenSignatureLine}><UserCheck className="w-3.5 h-3.5" /><span>{t('ribbon.insert.signatureLineShort')}</span></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.eSignTitle')} disabled={disabledFormatting} onClick={onOpenESignature}><PenTool className="w-3.5 h-3.5" /><span>{t('ribbon.insert.eSignShort')}</span></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.equationTitle')} disabled={disabledFormatting} onClick={onOpenInsertEquation}><Sigma className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.insert.symbolTitle')} disabled={disabledFormatting} active={openPopover === 'symbol'} onClick={(e) => togglePopover('symbol', e.currentTarget)}><Omega className="w-3.5 h-3.5" /></SimpleBtn>
    </>
  );
};
