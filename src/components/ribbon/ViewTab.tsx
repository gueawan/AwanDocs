import React from 'react';
import {
  BookOpen,
  BookOpenCheck,
  FileText,
  Grid3x3,
  Info,
  Maximize2,
  Play,
  Ruler,
  SplitSquareVertical,
  ZoomIn,
} from 'lucide-react';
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
                  <RibbonGroup label="Tampilan">
                    <BigBtn title="Mode Baca (Read Mode)" label="Read Mode" active={readMode || documentViewMode === 'read'} icon={<BookOpen className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onToggleReadMode} />
                    <BigBtn title="Print Layout (A4/F4)" label="Print" active={!readMode && documentViewMode === 'print'} icon={<FileText className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={() => { if (readMode) onToggleReadMode(); onChangeDocumentViewMode?.('print'); }} />
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Web Layout" label="Web Layout" active={!readMode && documentViewMode === 'web'} onClick={() => { if (readMode) onToggleReadMode(); onChangeDocumentViewMode?.('web'); }} />
                      <StackBtn title="Outline View" label="Outline" active={!readMode && documentViewMode === 'outline'} onClick={() => { if (readMode) onToggleReadMode(); onChangeDocumentViewMode?.('outline'); }} />
                      <StackBtn title="Draft View" label="Draft" active={!readMode && documentViewMode === 'draft'} onClick={() => { if (readMode) onToggleReadMode(); onChangeDocumentViewMode?.('draft'); }} />
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Imersif & Gerakan">
                    <BigBtn title="Focus Mode Layar Penuh" label="Focus" active={focusMode} icon={<Maximize2 className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onToggleFocusMode} />
                    {onOpenImmersiveReader && (
                      <BigBtn title="Immersive Reader" label="Immersive" icon={<BookOpenCheck className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenImmersiveReader} />
                    )}
                    {onChangePageMovement && (
                      <div className="flex flex-col justify-center gap-1 h-[62px]">
                        <StackBtn title="Gulir Vertikal" label="Vertical" active={pageMovement === 'vertical'} onClick={() => onChangePageMovement('vertical')} />
                        <StackBtn title="Side to Side (2 Halaman)" label="Side to Side" active={pageMovement === 'side-by-side'} onClick={() => { onChangePageMovement('side-by-side'); onChangeViewMode('all'); }} />
                      </div>
                    )}
                  </RibbonGroup>

                  <RibbonGroup label="Tampilkan">
                    <div className="flex flex-col justify-between h-[62px] py-0.5 text-[11px] font-medium">
                      <label className="inline-flex items-center gap-1.5 h-[19px] cursor-pointer select-none">
                        <input type="checkbox" checked={showRulers} onChange={onToggleRulers} style={{ accentColor: 'var(--m3-primary)' }} />
                        <span>Penggaris</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 h-[19px] cursor-pointer select-none">
                        <input type="checkbox" checked={showGridlines} onChange={onToggleGridlines} style={{ accentColor: 'var(--m3-primary)' }} />
                        <span>Garis Kisi</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 h-[19px] cursor-pointer select-none">
                        <input type="checkbox" checked={drawerOpen} onChange={onToggleDrawer} style={{ accentColor: 'var(--m3-primary)' }} />
                        <span>Navigasi</span>
                      </label>
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Zoom">
                    {onOpenZoomModal && (
                      <BigBtn title="Dialog Zoom Kustom" label="Zoom" icon={<ZoomIn className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenZoomModal} />
                    )}
                    <BigBtn title="Reset Zoom 100%" label="100%" icon={<span className="text-xs font-mono font-bold text-[var(--m3-primary)]">100%</span>} onClick={onZoomReset100} />
                    <div className="flex flex-col justify-between h-[62px]">
                      {onZoomOnePage && <StackBtn title="Satu Halaman Penuh" label="One Page" onClick={onZoomOnePage} />}
                      {onZoomMultiplePages && <StackBtn title="Banyak Halaman" label="Multiple Pages" onClick={onZoomMultiplePages} />}
                      <StackBtn title="Sesuaikan Lebar Halaman" label="Page Width" onClick={onZoomPageWidth} />
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Jendela & Makro">
                    {onToggleSplitView && (
                      <BigBtn title="Split Screen Atas/Bawah" label="Split" active={splitView} icon={<SplitSquareVertical className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onToggleSplitView} />
                    )}
                    <div className="flex flex-col justify-between h-[62px]">
                      {onOpenNewWindow && <StackBtn title="Buka di Jendela Baru" label="New Window" onClick={onOpenNewWindow} />}
                      {onOpenMacros && <StackBtn title="Makro Pemformatan Otomatis" label="Macros" icon={<Play className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenMacros} />}
                      {onOpenDocProperties && <StackBtn title="Properti Dokumen" label="Properties" icon={<Info className="w-3 h-3" />} onClick={onOpenDocProperties} />}
                    </div>
                  </RibbonGroup>
                </>
    );
  }

  return (
                <>
                  <SimpleBtn title="Mode Baca" active={readMode} onClick={onToggleReadMode}><BookOpen className="w-3.5 h-3.5" /><span>Read</span></SimpleBtn>
                  <SimpleBtn title="Print" active={!readMode && documentViewMode === 'print'} onClick={() => { if (readMode) onToggleReadMode(); onChangeDocumentViewMode?.('print'); }}><span>Print</span></SimpleBtn>
                  <SimpleBtn title="Web" active={!readMode && documentViewMode === 'web'} onClick={() => { if (readMode) onToggleReadMode(); onChangeDocumentViewMode?.('web'); }}><span>Web</span></SimpleBtn>
                  <SimpleBtn title="Focus" active={focusMode} onClick={onToggleFocusMode}><Maximize2 className="w-3.5 h-3.5" /></SimpleBtn>
                  {onOpenImmersiveReader && <SimpleBtn title="Immersive" onClick={onOpenImmersiveReader}><BookOpenCheck className="w-3.5 h-3.5" /></SimpleBtn>}
                  <SimpleBtn title="Ruler" active={showRulers} onClick={onToggleRulers}><Ruler className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Gridlines" active={showGridlines} onClick={onToggleGridlines}><Grid3x3 className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Zoom 100%" onClick={onZoomReset100}><ZoomIn className="w-3.5 h-3.5" /><span>100%</span></SimpleBtn>
                  {onToggleSplitView && <SimpleBtn title="Split" active={splitView} onClick={onToggleSplitView}><SplitSquareVertical className="w-3.5 h-3.5" /></SimpleBtn>}
                  {onOpenMacros && <SimpleBtn title="Macros" onClick={onOpenMacros}><Play className="w-3.5 h-3.5" /></SimpleBtn>}
                </>
  );
};
