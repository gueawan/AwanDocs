import React from 'react';
import {
  Columns2,
  Columns3,
  Hash,
  Layers,
  RectangleHorizontal,
  RectangleVertical,
  RotateCw,
  SeparatorHorizontal,
  SlidersHorizontal,
  Square,
} from 'lucide-react';
import type { ColumnLayout, PaperSizeKind } from '../../types/document';
import {
  RibbonTabRuntimeProps,
  RibbonGroup,
  BigBtn,
  MiniBtn,
  StackBtn,
  SimpleBtn,
  clampNum,
} from './RibbonControls';

export const LayoutTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
  openPopover,
  togglePopover,
}) => {
  const {
    disabledFormatting = false,
    pageSetup,
    onUpdatePageSetup,
    onOpenPageSetupModal,
    selectionPaneOpen = false,
    onToggleSelectionPane,
  } = ribbonProps;

  if (isClassic) {
    return (
                <>
                  <RibbonGroup label="Penataan Halaman">
                    <BigBtn title="Pilih Preset atau Kustomisasi Margin" label="Margin" hasChevron active={openPopover === 'margins'} icon={<SlidersHorizontal className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('margins', e.currentTarget)} />
                    <div className="flex flex-col justify-between h-[62px]">
                      <div className="flex items-center gap-1 h-7">
                        <MiniBtn title="Orientasi Portrait" className="w-7 px-0" active={pageSetup.orientation === 'portrait'} onClick={() => onUpdatePageSetup({ orientation: 'portrait' })}>
                          <RectangleVertical className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Orientasi Landscape" className="w-7 px-0" active={pageSetup.orientation === 'landscape'} onClick={() => onUpdatePageSetup({ orientation: 'landscape' })}>
                          <RectangleHorizontal className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <select
                          aria-label="Ukuran Kertas"
                          value={pageSetup.paperSize}
                          onChange={(e) => onUpdatePageSetup({ paperSize: e.target.value as PaperSizeKind })}
                          className="h-7 rounded-md bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)] px-1.5 text-[11px] font-semibold cursor-pointer"
                        >
                          <option value="A4">A4</option>
                          <option value="F4">F4</option>
                          <option value="Letter">Letter</option>
                          <option value="Legal">Legal</option>
                        </select>
                      </div>
                      <div className="flex items-center justify-between gap-1 h-7 w-full">
                        {(
                          [
                            { id: 1 as ColumnLayout, label: '1K', Icon: Square },
                            { id: 2 as ColumnLayout, label: '2K', Icon: Columns2 },
                            { id: 3 as ColumnLayout, label: '3K', Icon: Columns3 },
                          ]
                        ).map(({ id, label, Icon }) => (
                          <MiniBtn key={id} title={`Layout ${id} Kolom`} className="flex-1" active={(pageSetup.columns || 1) === id} onClick={() => onUpdatePageSetup({ columns: id })}>
                            <Icon className="w-3 h-3" />
                            <span className="text-[10px]">{label}</span>
                          </MiniBtn>
                        ))}
                      </div>
                    </div>
                    <BigBtn title="Sisipkan Breaks (Page, Column, Section)" label="Breaks" hasChevron disabled={disabledFormatting} active={openPopover === 'breaks'} icon={<SeparatorHorizontal className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('breaks', e.currentTarget)} />
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Nomor Baris di Margin Kiri" label="No. Baris" active={Boolean(pageSetup.showLineNumbers)} icon={<Hash className="w-3 h-3" />} onClick={() => onUpdatePageSetup({ showLineNumbers: !pageSetup.showLineNumbers })} />
                      <StackBtn title="Pemenggalan Kata (Hyphenation)" label="Hyphenation" active={Boolean(pageSetup.hyphenation)} icon={<span className="font-mono text-[9.5px] font-bold">a-b</span>} onClick={() => onUpdatePageSetup({ hyphenation: !pageSetup.hyphenation })} />
                      <StackBtn title="Dialog Page Setup Lengkap" label="Kustom..." icon={<SlidersHorizontal className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenPageSetupModal} />
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Paragraf (Indent & Spasi)">
                    <div className="flex flex-col justify-center gap-1.5 py-0.5 text-[10.5px] font-semibold text-[var(--m3-on-surface-variant)]">
                      <div className="flex items-center gap-1">
                        <label htmlFor="c-ind-l" className="w-9">Kiri</label>
                        <input id="c-ind-l" type="number" min={0} max={6} step={0.5} value={pageSetup.paragraphIndentLeftCm ?? 0} onChange={(e) => onUpdatePageSetup({ paragraphIndentLeftCm: clampNum(e.target.value, 0, 6) })} className="w-12 h-[24px] rounded-md bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] px-1 font-mono text-[11px] text-[var(--m3-on-surface)]" />
                        <span className="text-[9.5px]">cm</span>
                        <label htmlFor="c-sp-b" className="w-9 ml-1">Sblm</label>
                        <input id="c-sp-b" type="number" min={0} max={48} step={2} value={pageSetup.paragraphSpacingBeforePt ?? 0} onChange={(e) => onUpdatePageSetup({ paragraphSpacingBeforePt: clampNum(e.target.value, 0, 48) })} className="w-12 h-[24px] rounded-md bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] px-1 font-mono text-[11px] text-[var(--m3-on-surface)]" />
                        <span className="text-[9.5px]">pt</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <label htmlFor="c-ind-r" className="w-9">Kanan</label>
                        <input id="c-ind-r" type="number" min={0} max={6} step={0.5} value={pageSetup.paragraphIndentRightCm ?? 0} onChange={(e) => onUpdatePageSetup({ paragraphIndentRightCm: clampNum(e.target.value, 0, 6) })} className="w-12 h-[24px] rounded-md bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] px-1 font-mono text-[11px] text-[var(--m3-on-surface)]" />
                        <span className="text-[9.5px]">cm</span>
                        <label htmlFor="c-sp-a" className="w-9 ml-1">Ssdh</label>
                        <input id="c-sp-a" type="number" min={0} max={48} step={2} value={pageSetup.paragraphSpacingAfterPt ?? 6} onChange={(e) => onUpdatePageSetup({ paragraphSpacingAfterPt: clampNum(e.target.value, 0, 48) })} className="w-12 h-[24px] rounded-md bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] px-1 font-mono text-[11px] text-[var(--m3-on-surface)]" />
                        <span className="text-[9.5px]">pt</span>
                      </div>
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Susun (Arrange)">
                    <BigBtn title="Susun Objek (Wrap, Layer, Align, Rotate)" label="Arrange" hasChevron active={openPopover === 'arrangeMenu'} icon={<RotateCw className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('arrangeMenu', e.currentTarget)} />
                    {onToggleSelectionPane && (
                      <BigBtn title="Selection Pane (Layer Objek Visual)" label="Selection" active={selectionPaneOpen} icon={<Layers className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onToggleSelectionPane} />
                    )}
                  </RibbonGroup>
                </>
    );
  }

  return (
                <>
                  <SimpleBtn title="Margin" active={openPopover === 'margins'} onClick={(e) => togglePopover('margins', e.currentTarget)}><SlidersHorizontal className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Margin</span></SimpleBtn>
                  <SimpleBtn title="Portrait" active={pageSetup.orientation === 'portrait'} onClick={() => onUpdatePageSetup({ orientation: 'portrait' })}><RectangleVertical className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Landscape" active={pageSetup.orientation === 'landscape'} onClick={() => onUpdatePageSetup({ orientation: 'landscape' })}><RectangleHorizontal className="w-3.5 h-3.5" /></SimpleBtn>
                  <select aria-label="Ukuran Kertas" value={pageSetup.paperSize} onChange={(e) => onUpdatePageSetup({ paperSize: e.target.value as PaperSizeKind })} className="h-7 rounded-lg bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)] px-1.5 text-[11px] font-semibold cursor-pointer">
                    <option value="A4">A4</option><option value="F4">F4</option><option value="Letter">Letter</option><option value="Legal">Legal</option>
                  </select>
                  {([1, 2, 3] as ColumnLayout[]).map((col) => (
                    <SimpleBtn key={col} title={`${col} Kolom`} active={(pageSetup.columns || 1) === col} onClick={() => onUpdatePageSetup({ columns: col })}><span>{col}K</span></SimpleBtn>
                  ))}
                  <SimpleBtn title="Breaks" disabled={disabledFormatting} active={openPopover === 'breaks'} onClick={(e) => togglePopover('breaks', e.currentTarget)}><SeparatorHorizontal className="w-3.5 h-3.5" /><span>Breaks</span></SimpleBtn>
                  <SimpleBtn title="Arrange" active={openPopover === 'arrangeMenu'} onClick={(e) => togglePopover('arrangeMenu', e.currentTarget)}><RotateCw className="w-3.5 h-3.5" /><span>Arrange</span></SimpleBtn>
                  {onToggleSelectionPane && <SimpleBtn title="Selection Pane" active={selectionPaneOpen} onClick={onToggleSelectionPane}><Layers className="w-3.5 h-3.5" /></SimpleBtn>}
                </>
  );
};
