import React from 'react';
import {
  BookOpen,
  BookOpenCheck,
  Columns2,
  FileText,
  Focus,
  Grid3x3,
  Info,
  Maximize2,
  Play,
  Ruler,
  SplitSquareVertical,
  ZoomIn,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import {
  RibbonTabRuntimeProps,
  RibbonGroup,
  BigBtn,
  StackBtn,
  SimpleBtn,
} from './RibbonControls';

export const ViewTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
}) => {
  const { t } = useI18n();
  const {
    onChangeViewMode,
    readMode,
    onToggleReadMode,
    focusMode,
    onToggleFocusMode,
    showRulers,
    onToggleRulers,
    showGridlines,
    onToggleGridlines,
    showEditorFocusRing = false,
    onToggleEditorFocusRing,
    showColumnRule = true,
    onToggleColumnRule,
    drawerOpen,
    onToggleDrawer,
    onZoomReset100,
    onZoomPageWidth,
    documentViewMode = 'print',
    onChangeDocumentViewMode,
    pageMovement = 'vertical',
    onChangePageMovement,
    onOpenImmersiveReader,
    onOpenZoomModal,
    onZoomOnePage,
    onZoomMultiplePages,
    splitView = false,
    onToggleSplitView,
    onOpenNewWindow,
    onOpenMacros,
    onOpenDocProperties,
  } = ribbonProps;

  if (isClassic) {
    return (
      <>
        <RibbonGroup label={t('ribbon.group.views')}>
          <BigBtn title={t('ribbon.view.readModeTitle')} label={t('ribbon.view.readMode')} active={readMode || documentViewMode === 'read'} icon={<BookOpen className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onToggleReadMode} />
          <BigBtn title={t('ribbon.view.printLayoutTitle')} label={t('ribbon.view.printLayout')} active={!readMode && documentViewMode === 'print'} icon={<FileText className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={() => { if (readMode) onToggleReadMode(); onChangeDocumentViewMode?.('print'); }} />
          <div className="flex flex-col justify-between h-[62px]">
            <StackBtn title={t('ribbon.view.webLayoutTitle')} label={t('ribbon.view.webLayout')} active={!readMode && documentViewMode === 'web'} onClick={() => { if (readMode) onToggleReadMode(); onChangeDocumentViewMode?.('web'); }} />
            <StackBtn title={t('ribbon.view.outlineTitle')} label={t('ribbon.view.outline')} active={!readMode && documentViewMode === 'outline'} onClick={() => { if (readMode) onToggleReadMode(); onChangeDocumentViewMode?.('outline'); }} />
            <StackBtn title={t('ribbon.view.draftTitle')} label={t('ribbon.view.draft')} active={!readMode && documentViewMode === 'draft'} onClick={() => { if (readMode) onToggleReadMode(); onChangeDocumentViewMode?.('draft'); }} />
          </div>
        </RibbonGroup>

        <RibbonGroup label={t('ribbon.group.immersiveMovement')}>
          <BigBtn title={t('ribbon.view.focusTitle')} label={t('ribbon.view.focus')} active={focusMode} icon={<Maximize2 className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onToggleFocusMode} />
          {onOpenImmersiveReader && (
            <BigBtn title={t('ribbon.view.immersiveTitle')} label={t('ribbon.view.immersive')} icon={<BookOpenCheck className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenImmersiveReader} />
          )}
          {onChangePageMovement && (
            <div className="flex flex-col justify-center gap-1 h-[62px]">
              <StackBtn title={t('ribbon.view.verticalTitle')} label={t('ribbon.view.vertical')} active={pageMovement === 'vertical'} onClick={() => onChangePageMovement('vertical')} />
              <StackBtn title={t('ribbon.view.sideToSideTitle')} label={t('ribbon.view.sideToSide')} active={pageMovement === 'side-by-side'} onClick={() => { onChangePageMovement('side-by-side'); onChangeViewMode('all'); }} />
            </div>
          )}
        </RibbonGroup>

        <RibbonGroup label={t('ribbon.group.show')}>
          <div className="flex items-start gap-3 h-[62px] py-0.5 text-[11px] font-medium">
            <div className="flex flex-col justify-between h-full">
              <label className="inline-flex items-center gap-1.5 h-[19px] cursor-pointer select-none whitespace-nowrap">
                <input type="checkbox" checked={showRulers} onChange={onToggleRulers} style={{ accentColor: 'var(--m3-primary)' }} />
                <span>{t('ribbon.view.ruler')}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 h-[19px] cursor-pointer select-none whitespace-nowrap">
                <input type="checkbox" checked={showGridlines} onChange={onToggleGridlines} style={{ accentColor: 'var(--m3-primary)' }} />
                <span>{t('ribbon.view.gridlines')}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 h-[19px] cursor-pointer select-none whitespace-nowrap">
                <input type="checkbox" checked={drawerOpen} onChange={onToggleDrawer} style={{ accentColor: 'var(--m3-primary)' }} />
                <span>{t('ribbon.view.navigation')}</span>
              </label>
            </div>
            {(onToggleEditorFocusRing || onToggleColumnRule) && (
              <div className="flex flex-col justify-start gap-1 h-full border-l border-[var(--m3-outline-variant)]/60 pl-2.5">
                {onToggleEditorFocusRing && (
                  <label
                    title={t('ribbon.view.focusRingTitle')}
                    className="inline-flex items-center gap-1.5 h-[19px] cursor-pointer select-none whitespace-nowrap"
                  >
                    <input
                      type="checkbox"
                      checked={showEditorFocusRing}
                      onChange={onToggleEditorFocusRing}
                      style={{ accentColor: 'var(--m3-primary)' }}
                    />
                    <span>{t('ribbon.view.focusRing')}</span>
                  </label>
                )}
                {onToggleColumnRule && (
                  <label
                    title={t('ribbon.view.columnRuleTitle')}
                    className="inline-flex items-center gap-1.5 h-[19px] cursor-pointer select-none whitespace-nowrap"
                  >
                    <input
                      type="checkbox"
                      checked={showColumnRule}
                      onChange={onToggleColumnRule}
                      style={{ accentColor: 'var(--m3-primary)' }}
                    />
                    <span>{t('ribbon.view.columnRule')}</span>
                  </label>
                )}
              </div>
            )}
          </div>
        </RibbonGroup>

        <RibbonGroup label={t('ribbon.group.zoom')}>
          {onOpenZoomModal && (
            <BigBtn title={t('ribbon.view.zoomTitle')} label={t('ribbon.view.zoom')} icon={<ZoomIn className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenZoomModal} />
          )}
          <BigBtn title={t('ribbon.view.zoom100Title')} label="100%" icon={<span className="text-xs font-mono font-bold text-[var(--m3-primary)]">100%</span>} onClick={onZoomReset100} />
          <div className="flex flex-col justify-between h-[62px]">
            {onZoomOnePage && <StackBtn title={t('ribbon.view.onePageTitle')} label={t('ribbon.view.onePage')} onClick={onZoomOnePage} />}
            {onZoomMultiplePages && <StackBtn title={t('ribbon.view.multiplePagesTitle')} label={t('ribbon.view.multiplePages')} onClick={onZoomMultiplePages} />}
            <StackBtn title={t('ribbon.view.pageWidthTitle')} label={t('ribbon.view.pageWidth')} onClick={onZoomPageWidth} />
          </div>
        </RibbonGroup>

        <RibbonGroup label={t('ribbon.group.windowMacros')}>
          {onToggleSplitView && (
            <BigBtn title={t('ribbon.view.splitTitle')} label={t('ribbon.view.split')} active={splitView} icon={<SplitSquareVertical className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onToggleSplitView} />
          )}
          <div className="flex flex-col justify-between h-[62px]">
            {onOpenNewWindow && <StackBtn title={t('ribbon.view.newWindowTitle')} label={t('ribbon.view.newWindow')} onClick={onOpenNewWindow} />}
            {onOpenMacros && <StackBtn title={t('ribbon.view.macrosTitle')} label={t('ribbon.view.macros')} icon={<Play className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenMacros} />}
            {onOpenDocProperties && <StackBtn title={t('ribbon.view.propertiesTitle')} label={t('ribbon.view.properties')} icon={<Info className="w-3 h-3" />} onClick={onOpenDocProperties} />}
          </div>
        </RibbonGroup>
      </>
    );
  }

  return (
    <>
      <SimpleBtn title={t('ribbon.view.readModeTitle')} active={readMode} onClick={onToggleReadMode}><BookOpen className="w-3.5 h-3.5" /><span>{t('ribbon.view.readModeShort')}</span></SimpleBtn>
      <SimpleBtn title={t('ribbon.view.printLayoutTitle')} active={!readMode && documentViewMode === 'print'} onClick={() => { if (readMode) onToggleReadMode(); onChangeDocumentViewMode?.('print'); }}><span>{t('ribbon.view.printLayout')}</span></SimpleBtn>
      <SimpleBtn title={t('ribbon.view.webLayoutTitle')} active={!readMode && documentViewMode === 'web'} onClick={() => { if (readMode) onToggleReadMode(); onChangeDocumentViewMode?.('web'); }}><span>{t('ribbon.view.webShort')}</span></SimpleBtn>
      <SimpleBtn title={t('ribbon.view.focusTitle')} active={focusMode} onClick={onToggleFocusMode}><Maximize2 className="w-3.5 h-3.5" /></SimpleBtn>
      {onOpenImmersiveReader && <SimpleBtn title={t('ribbon.view.immersiveTitle')} onClick={onOpenImmersiveReader}><BookOpenCheck className="w-3.5 h-3.5" /></SimpleBtn>}
      <SimpleBtn title={t('ribbon.view.ruler')} active={showRulers} onClick={onToggleRulers}><Ruler className="w-3.5 h-3.5" /></SimpleBtn>
      <SimpleBtn title={t('ribbon.view.gridlines')} active={showGridlines} onClick={onToggleGridlines}><Grid3x3 className="w-3.5 h-3.5" /></SimpleBtn>
      {onToggleEditorFocusRing && <SimpleBtn title={t('ribbon.view.focusRingTitle')} active={showEditorFocusRing} onClick={onToggleEditorFocusRing}><Focus className="w-3.5 h-3.5" /></SimpleBtn>}
      {onToggleColumnRule && <SimpleBtn title={t('ribbon.view.columnRuleTitle')} active={showColumnRule} onClick={onToggleColumnRule}><Columns2 className="w-3.5 h-3.5" /></SimpleBtn>}
      <SimpleBtn title={t('ribbon.view.zoom100Title')} onClick={onZoomReset100}><ZoomIn className="w-3.5 h-3.5" /><span>100%</span></SimpleBtn>
      {onToggleSplitView && <SimpleBtn title={t('ribbon.view.splitTitle')} active={splitView} onClick={onToggleSplitView}><SplitSquareVertical className="w-3.5 h-3.5" /></SimpleBtn>}
      {onOpenMacros && <SimpleBtn title={t('ribbon.view.macrosTitle')} onClick={onOpenMacros}><Play className="w-3.5 h-3.5" /></SimpleBtn>}
    </>
  );
};
