import React from 'react';
import {
  BookA,
  BookOpen,
  BookOpenCheck,
  ChevronRight,
  Footprints,
  GitCompareArrows,
  ListTree,
  RefreshCw,
  Tag,
  Users,
} from 'lucide-react';
import type { CitationStyle } from '../../types/document';
import {
  RibbonTabRuntimeProps,
  RibbonGroup,
  BigBtn,
  StackBtn,
  SimpleBtn,
} from './RibbonControls';

export const ReferencesTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
  openPopover,
  togglePopover,
}) => {
  const {
    disabledFormatting = false,
    citationStyle,
    onChangeCitationStyle,
    onJumpToSectionKind,
    onOpenCrossReference,
    onInsertFootnote,
    onInsertEndnote,
    onOpenInsertCitation,
    onOpenInsertCaption,
    onRefreshAutoIndexes,
    onNextFootnote,
    onOpenManageSources,
    onOpenIndexGlossary,
  } = ribbonProps;

  if (isClassic) {
    return (
                <>
                  <RibbonGroup label="Daftar Isi">
                    <BigBtn title="Buka Daftar Isi Otomatis" label="Daftar Isi" icon={<ListTree className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={() => onJumpToSectionKind('daftar_isi')} />
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Add Text ke Daftar Isi (Level 1-3)" label="Add Text" hasChevron disabled={disabledFormatting} active={openPopover === 'addTocLevel'} onClick={(e) => togglePopover('addTocLevel', e.currentTarget)} />
                      <StackBtn title="Perbarui Semua Indeks Otomatis" label="Perbarui" icon={<RefreshCw className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onRefreshAutoIndexes} />
                      <div className="flex gap-1">
                        <StackBtn title="Daftar Gambar" label="Gambar" onClick={() => onJumpToSectionKind('daftar_gambar')} />
                        <StackBtn title="Daftar Tabel" label="Tabel" onClick={() => onJumpToSectionKind('daftar_tabel')} />
                      </div>
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Catatan Kaki">
                    <BigBtn title="Sisipkan Footnote" label="Footnote" disabled={disabledFormatting} icon={<Footprints className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onInsertFootnote} />
                    <div className="flex flex-col justify-center gap-0.5">
                      <StackBtn title="Sisipkan Endnote" label="Endnote" disabled={disabledFormatting} icon={<BookOpen className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onInsertEndnote} />
                      {onNextFootnote && (
                        <StackBtn title="Lompat ke Catatan Kaki Berikutnya" label="Next Footnote" icon={<ChevronRight className="w-3 h-3" />} onClick={onNextFootnote} />
                      )}
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Sitasi & Bibliografi">
                    <BigBtn title="Sisipkan Sitasi" label="Sitasi" disabled={disabledFormatting} icon={<BookOpenCheck className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenInsertCitation} />
                    <div className="flex flex-col justify-center gap-1">
                      {onOpenManageSources && (
                        <StackBtn title="Kelola Sumber Pustaka" label="Manage Sources" icon={<Users className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenManageSources} />
                      )}
                      <select
                        aria-label="Gaya Sitasi"
                        value={citationStyle}
                        onChange={(e) => onChangeCitationStyle(e.target.value as CitationStyle)}
                        className="h-[22px] rounded-md bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)] px-1.5 text-[10.5px] font-semibold cursor-pointer"
                      >
                        <option value="APA">APA 7th</option>
                        <option value="IEEE">IEEE</option>
                        <option value="Chicago">Chicago</option>
                        <option value="Harvard">Harvard</option>
                        <option value="MLA">MLA</option>
                      </select>
                    </div>
                    <BigBtn title="Buka Daftar Pustaka" label="Pustaka" icon={<BookOpen className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={() => onJumpToSectionKind('daftar_pustaka')} />
                  </RibbonGroup>

                  <RibbonGroup label="Keterangan & Indeks">
                    <BigBtn title="Sisipkan Caption Gambar / Tabel" label="Caption" disabled={disabledFormatting} icon={<Tag className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenInsertCaption} />
                    <div className="flex flex-col justify-center gap-0.5">
                      <StackBtn title="Rujuk Silang (Cross-Reference)" label="Cross-ref" disabled={disabledFormatting} icon={<GitCompareArrows className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenCrossReference} />
                      {onOpenIndexGlossary && (
                        <StackBtn title="Indeks & Glosarium (Mark Entry)" label="Indeks & Glosarium" icon={<BookA className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenIndexGlossary} />
                      )}
                    </div>
                  </RibbonGroup>
                </>
    );
  }

  return (
                <>
                  <SimpleBtn title="Perbarui Indeks" onClick={onRefreshAutoIndexes}><RefreshCw className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Perbarui</span></SimpleBtn>
                  <SimpleBtn title="Daftar Isi" onClick={() => onJumpToSectionKind('daftar_isi')}><span>Daftar Isi</span></SimpleBtn>
                  <SimpleBtn title="Add Text TOC" active={openPopover === 'addTocLevel'} onClick={(e) => togglePopover('addTocLevel', e.currentTarget)}><span>Add Text</span></SimpleBtn>
                  <SimpleBtn title="Footnote" disabled={disabledFormatting} onClick={onInsertFootnote}><Footprints className="w-3.5 h-3.5" /><span>Footnote</span></SimpleBtn>
                  <SimpleBtn title="Endnote" disabled={disabledFormatting} onClick={onInsertEndnote}><BookOpen className="w-3.5 h-3.5" /><span>Endnote</span></SimpleBtn>
                  <SimpleBtn title="Sitasi" disabled={disabledFormatting} onClick={onOpenInsertCitation}><BookOpenCheck className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Sitasi</span></SimpleBtn>
                  {onOpenManageSources && <SimpleBtn title="Sources" onClick={onOpenManageSources}><Users className="w-3.5 h-3.5" /></SimpleBtn>}
                  <select aria-label="Gaya Sitasi" value={citationStyle} onChange={(e) => onChangeCitationStyle(e.target.value as CitationStyle)} className="h-7 rounded-lg bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)] px-1.5 text-[11px] font-semibold cursor-pointer">
                    <option value="APA">APA 7th</option><option value="IEEE">IEEE</option><option value="Chicago">Chicago</option><option value="Harvard">Harvard</option><option value="MLA">MLA</option>
                  </select>
                  <SimpleBtn title="Caption" disabled={disabledFormatting} onClick={onOpenInsertCaption}><Tag className="w-3.5 h-3.5" /><span>Caption</span></SimpleBtn>
                  {onOpenIndexGlossary && <SimpleBtn title="Indeks & Glosarium" onClick={onOpenIndexGlossary}><BookA className="w-3.5 h-3.5" /></SimpleBtn>}
                </>
  );
};
