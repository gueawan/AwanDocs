import React from 'react';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  ChevronDown,
  Eye,
  FileUp,
  ListChecks,
  ListOrdered,
  ListTree,
  Plus,
  Quote,
  RefreshCw,
  Scale,
  StickyNote,
  Tag,
} from 'lucide-react';
import type { CitationStyle } from '../../types/document';
import {
  BigBtn,
  RibbonGroup,
  RibbonTabRuntimeProps,
  SimpleBtn,
  SimpleDivider,
  StackBtn,
} from './RibbonControls';

export const ReferencesTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
  openPopover,
  togglePopover,
}) => {
  const {
    citationStyle,
    onChangeCitationStyle,
    onJumpToSectionKind,
    onRefreshAutoIndexes,
    onInsertFootnote,
    onInsertEndnote,
    onShowNotes,
    onOpenInsertCitation,
    onOpenManageSources,
    onOpenBibTexImport,
    onOpenInsertCaption,
    onOpenCrossReference,
    onMarkIndexEntry,
    onInsertIndexBlock,
    onOpenIndexGlossary,
    onOpenTableOfAuthorities,
    onMarkAuthorityCitation,
  } = ribbonProps;

  if (!isClassic) {
    return (
      <>
        <SimpleBtn
          title="Daftar Isi Otomatis"
          active={openPopover === 'tocMenu'}
          onClick={(e) => togglePopover('tocMenu', e.currentTarget)}
        >
          <ListTree className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Daftar Isi</span>
          <ChevronDown className="w-3 h-3 opacity-70" />
        </SimpleBtn>
        <SimpleBtn title="Perbarui Semua Indeks" onClick={onRefreshAutoIndexes}>
          <RefreshCw className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Perbarui</span>
        </SimpleBtn>
        <SimpleDivider />
        <SimpleBtn title="Sisipkan Catatan Kaki" onClick={onInsertFootnote}>
          <StickyNote className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Footnote</span>
        </SimpleBtn>
        <SimpleBtn title="Sisipkan Catatan Akhir" onClick={onInsertEndnote}>
          <StickyNote className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Endnote</span>
        </SimpleBtn>
        <SimpleDivider />
        <SimpleBtn title="Sisipkan Sitasi" onClick={onOpenInsertCitation}>
          <Quote className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Sitasi</span>
        </SimpleBtn>
        <SimpleBtn title="Impor BibTeX / RIS" onClick={() => onOpenBibTexImport?.()}>
          <FileUp className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>BibTeX</span>
        </SimpleBtn>
        <SimpleBtn title="Sisipkan Keterangan (Gambar/Tabel/Persamaan)" onClick={onOpenInsertCaption}>
          <Tag className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Caption</span>
        </SimpleBtn>
        <SimpleBtn title="Daftar Otoritas" onClick={() => onOpenTableOfAuthorities?.()}>
          <Scale className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Otoritas</span>
        </SimpleBtn>
      </>
    );
  }

  return (
    <>
      <RibbonGroup label="Daftar Isi">
        <BigBtn
          title="Daftar Isi Otomatis (Otomatis 1 Klasik, Otomatis 2 Modern, Hapus)"
          label="Daftar Isi"
          hasChevron
          active={openPopover === 'tocMenu'}
          icon={<ListTree className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('tocMenu', e.currentTarget)}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title="Tambah Teks ke Level Daftar Isi (Level 1-3 / Jangan Tampilkan)"
            label="Tambah Teks"
            hasChevron
            active={openPopover === 'addTocLevel'}
            icon={<Plus className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('addTocLevel', e.currentTarget)}
          />
          <StackBtn
            title="Perbarui Nomor Halaman Daftar Isi, Gambar & Tabel"
            label="Perbarui Tabel"
            icon={<RefreshCw className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={onRefreshAutoIndexes}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label="Catatan Kaki">
        <BigBtn
          title="Sisipkan Catatan Kaki (Insert Footnote)"
          label="Catatan Kaki"
          icon={<StickyNote className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onInsertFootnote}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title="Sisipkan Catatan Akhir (Insert Endnote)"
            label="Catatan Akhir"
            icon={<StickyNote className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={onInsertEndnote}
          />
          <StackBtn
            title="Navigasi Catatan Kaki / Akhir Berikutnya & Sebelumnya"
            label="Catatan Berikut"
            hasChevron
            active={openPopover === 'nextFootnoteMenu'}
            icon={<ArrowRight className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('nextFootnoteMenu', e.currentTarget)}
          />
          <StackBtn
            title="Tampilkan & Gulir ke Area Catatan Kaki / Akhir"
            label="Tampilkan Cat."
            icon={<Eye className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onShowNotes?.()}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label="Sitasi & Daftar Pustaka">
        <BigBtn
          title="Sisipkan Sitasi Inline & Tambah Sumber"
          label="Sitasi"
          icon={<Quote className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onOpenInsertCitation}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title="Kelola Sumber Pustaka (Manage Sources)"
            label="Kelola Sumber"
            icon={<BookMarked className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenManageSources?.()}
          />
          <div className="flex items-center gap-1 px-1 h-[20px]">
            <span className="text-[10px] font-semibold text-[var(--m3-on-surface-variant)]">Gaya</span>
            <select
              aria-label="Gaya Sitasi"
              value={citationStyle}
              onChange={(e) => onChangeCitationStyle(e.target.value as CitationStyle)}
              className="h-[19px] rounded bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)] px-1 text-[10.5px] font-semibold cursor-pointer"
            >
              <option value="APA">APA 7th</option>
              <option value="IEEE">IEEE</option>
              <option value="Chicago">Chicago</option>
              <option value="Harvard">Harvard</option>
              <option value="MLA">MLA</option>
            </select>
          </div>
          <StackBtn
            title="Impor Referensi dari Berkas BibTeX (.bib) atau RIS (.ris)"
            label="Impor BibTeX"
            icon={<FileUp className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenBibTexImport?.()}
          />
        </div>
        <BigBtn
          title="Buka & Perbarui Daftar Pustaka Otomatis"
          label="Pustaka"
          icon={<BookOpen className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => onJumpToSectionKind('daftar_pustaka')}
        />
      </RibbonGroup>

      <RibbonGroup label="Keterangan (Captions)">
        <BigBtn
          title="Sisipkan Keterangan Otomatis (Gambar, Tabel, Persamaan)"
          label="Keterangan"
          icon={<Tag className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onOpenInsertCaption}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title="Sisipkan atau Buka Daftar Gambar / Daftar Tabel Otomatis"
            label="Daftar Gambar"
            hasChevron
            active={openPopover === 'listFigTableMenu'}
            icon={<ListOrdered className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('listFigTableMenu', e.currentTarget)}
          />
          <StackBtn
            title="Perbarui Nomor Daftar Gambar & Daftar Tabel"
            label="Perbarui Tabel"
            icon={<RefreshCw className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={onRefreshAutoIndexes}
          />
          <StackBtn
            title="Sisipkan Rujuk Silang (Cross-Reference) ke Bab, Gambar, atau Tabel"
            label="Rujuk Silang"
            icon={<ListChecks className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={onOpenCrossReference}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label="Indeks">
        <BigBtn
          title="Tandai Teks Terpilih sebagai Entri Indeks (Mark Entry)"
          label="Tandai Entri"
          icon={<BookMarked className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => (onMarkIndexEntry ? onMarkIndexEntry() : onOpenIndexGlossary?.())}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title="Sisipkan Daftar Indeks Alfabetis ke Dokumen"
            label="Sisip Indeks"
            icon={<ListTree className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => (onInsertIndexBlock ? onInsertIndexBlock() : onOpenIndexGlossary?.())}
          />
          <StackBtn
            title="Kelola & Perbarui Entri Indeks dan Glosarium"
            label="Perbarui Indeks"
            icon={<RefreshCw className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenIndexGlossary?.()}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label="Daftar Otoritas">
        <BigBtn
          title="Tandai Kutipan Hukum / Regulasi (Mark Citation)"
          label="Tandai Kutip"
          icon={<Scale className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => onMarkAuthorityCitation?.()}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title="Sisipkan Daftar Otoritas (Undang-Undang, PP, Putusan, Doktrin)"
            label="Daftar Otoritas"
            icon={<ListOrdered className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenTableOfAuthorities?.()}
          />
          <StackBtn
            title="Perbarui Daftar Otoritas"
            label="Perbarui"
            icon={<RefreshCw className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenTableOfAuthorities?.()}
          />
        </div>
      </RibbonGroup>
    </>
  );
};
