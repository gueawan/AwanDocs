import { useMemo } from 'react';
import type { ContextMenuCommandItem } from '../components/EditorContextMenu';
import type { QuickCommandItem } from '../components/TopAppBar';
import type { EditorActions } from './useEditorActions';
import type { ModalManager } from './useModalManager';
import type { PageSetupConfig, RibbonTab } from '../types/document';

interface UseQuickCommandsParams {
  actions: EditorActions;
  modals: ModalManager;
  setActiveTab: React.Dispatch<React.SetStateAction<RibbonTab>>;
  setReadMode: React.Dispatch<React.SetStateAction<boolean>>;
  setShowGridlines: React.Dispatch<React.SetStateAction<boolean>>;
  updatePageSetup: (patch: Partial<PageSetupConfig>) => void;
  showToast: (msg: string) => void;
  depsKey: string;
}

export function useQuickCommands({
  actions,
  modals,
  setActiveTab,
  setReadMode,
  setShowGridlines,
  updatePageSetup,
  showToast,
  depsKey,
}: UseQuickCommandsParams) {
  const quickCommands: QuickCommandItem[] = useMemo(
    () => [
      {
        id: 'cmd-save',
        label: 'Simpan Perubahan Lokal (Ctrl+S)',
        category: 'File',
        keywords: 'save simpan lokal indexeddb ctrl+s',
        action: () => {
          void actions.handleInstantSave();
        },
      },
      {
        id: 'cmd-docx',
        label: 'Ekspor Microsoft Word (.DOCX)',
        category: 'File',
        keywords: 'download simpan export word docx',
        action: actions.handleExportDocx,
      },
      {
        id: 'cmd-pdf',
        label: 'Cetak / Simpan PDF (Ctrl+P)',
        category: 'File',
        keywords: 'print cetak pdf ctrl+p',
        action: actions.handlePrintPdf,
      },
      {
        id: 'cmd-import',
        label: 'Buka / Impor Dokumen (.DOCX, .MD, .TXT, .JSON)',
        category: 'File',
        keywords: 'open import buka file',
        action: actions.handleTriggerImportFile,
      },
      {
        id: 'cmd-goto',
        label: 'Ke Halaman / Lompat ke Bab Tertentu (Ctrl+G)',
        category: 'Navigasi',
        keywords: 'go to lompat halaman bab ctrl+g',
        action: () => modals.setGoToModalOpen(true),
      },
      {
        id: 'cmd-preset',
        label: 'Galeri Preset Dokumen (Skripsi, Makalah, Soal Ujian 2 Kolom)',
        category: 'Desain',
        keywords: 'preset template skripsi soal ujian makalah galeri',
        action: () => modals.setTemplateModalOpen(true),
      },
      {
        id: 'cmd-table',
        label: 'Sisipkan Tabel Akademik',
        category: 'Sisipkan',
        keywords: 'insert table tabel baris kolom',
        action: () => {
          setActiveTab('insert');
          modals.setTableModalOpen(true);
        },
      },
      {
        id: 'cmd-image',
        label: 'Sisipkan Gambar & Caption',
        category: 'Sisipkan',
        keywords: 'insert image foto gambar',
        action: () => {
          setActiveTab('insert');
          modals.setImageModalOpen(true);
        },
      },
      {
        id: 'cmd-chart',
        label: 'Sisipkan Grafik Batang (Chart SVG)',
        category: 'Sisipkan',
        keywords: 'chart grafik batang diagram',
        action: () => {
          setActiveTab('insert');
          modals.setChartModalState({ open: true, initialConfig: null, onApplyEdit: null });
        },
      },
      {
        id: 'cmd-bookmark',
        label: 'Kelola Penanda (Bookmark)',
        category: 'Sisipkan',
        keywords: 'bookmark penanda lompat',
        action: () => {
          setActiveTab('insert');
          modals.setBookmarkModalOpen(true);
        },
      },
      {
        id: 'cmd-equation',
        label: 'Sisipkan Persamaan / Rumus Ilmiah',
        category: 'Sisipkan',
        keywords: 'equation rumus matematika',
        action: () => {
          setActiveTab('insert');
          modals.setEquationModalOpen(true);
        },
      },
      {
        id: 'cmd-citation',
        label: 'Sisipkan Sitasi & Daftar Pustaka (APA / IEEE)',
        category: 'Referensi',
        keywords: 'citation sitasi referensi daftar pustaka',
        action: () => {
          setActiveTab('references');
          modals.setCitationModalOpen(true);
        },
      },
      {
        id: 'cmd-pagesetup',
        label: 'Pengaturan Halaman, Margin, Ukuran Kertas & Kolom',
        category: 'Tata Letak',
        keywords: 'page setup margin a4 f4 letter kolom landscape',
        action: () => modals.setPageSetupModalOpen(true),
      },
      {
        id: 'cmd-2col',
        label: 'Aktifkan Layout 2 Kolom (Jurnal / Soal Ujian)',
        category: 'Tata Letak',
        keywords: '2 kolom columns soal ujian jurnal',
        action: () => {
          updatePageSetup({ columns: 2 });
          showToast('Layout diubah ke 2 Kolom.');
        },
      },
      {
        id: 'cmd-mailmerge',
        label: 'Kelola Data Penerima Mail Merge',
        category: 'Surat',
        keywords: 'mail merge surat massal penerima',
        action: () => {
          setActiveTab('mailings');
          modals.setMailMergeModalOpen(true);
        },
      },
      {
        id: 'cmd-spell',
        label: 'Periksa Ejaan & PUEBI Dasar',
        category: 'Tinjauan',
        keywords: 'spell check ejaan puebi kbbi typo',
        action: () => {
          setActiveTab('review');
          modals.setSpellCheckModalOpen(true);
        },
      },
      {
        id: 'cmd-readaloud',
        label: 'Baca Lantang Bagian Aktif (Read Aloud)',
        category: 'Tinjauan',
        keywords: 'read aloud baca suara speech',
        action: actions.handleToggleReadAloud,
      },
      {
        id: 'cmd-track',
        label: 'Aktifkan / Matikan Track Changes (Lacak Perubahan)',
        category: 'Tinjauan',
        keywords: 'track changes lacak perubahan revisi',
        action: actions.handleToggleTrackChanges,
      },
      {
        id: 'cmd-readmode',
        label: 'Mode Baca Layar Penuh (Read Mode)',
        category: 'Tampilan',
        keywords: 'read mode baca layar penuh',
        action: () => setReadMode((r) => !r),
      },
      {
        id: 'cmd-gridlines',
        label: 'Tampilkan / Sembunyikan Garis Kisi (Gridlines)',
        category: 'Tampilan',
        keywords: 'gridlines garis kisi penggaris',
        action: () => setShowGridlines((g) => !g),
      },
      {
        id: 'cmd-shortcuts',
        label: 'Daftar Pintasan Keyboard & Pusat Bantuan AwanDocs',
        category: 'Bantuan',
        keywords: 'help bantuan shortcuts pintasan keyboard panduan tur',
        action: () => modals.setHelpCenterModal({ open: true, view: 'shortcuts' }),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [depsKey]
  );

  const contextMenuCommands: ContextMenuCommandItem[] = useMemo(
    () => [
      ...quickCommands.map((qc) => ({ id: qc.id, label: qc.label, group: qc.category, run: qc.action })),
      { id: 'cm-font', label: 'Pengaturan Font Detail...', group: 'Beranda', run: () => modals.setFontModalOpen(true) },
      { id: 'cm-para', label: 'Pengaturan Paragraf Detail...', group: 'Beranda', run: () => modals.setParagraphModalOpen(true) },
      { id: 'cm-acad', label: 'Alat Akademik (Validator 4-4-3-3 & Outline)', group: 'Beranda', run: () => modals.setAcademicToolsOpen(true) },
      { id: 'cm-iso', label: '3D / Vektor Aset Ilustrasi', group: 'Sisipkan', run: () => modals.setIsometricAssetsOpen(true) },
      { id: 'cm-selpane', label: 'Selection Pane (Layer Objek)', group: 'Tata Letak', run: () => modals.setSelectionPaneOpen((v) => !v) },
      { id: 'cm-thesaurus', label: 'Tesaurus & Sinonim', group: 'Tinjauan', run: () => modals.setThesaurusModalState({ open: true, word: '' }) },
      { id: 'cm-translate', label: 'Translate (ID <-> EN)', group: 'Tinjauan', run: () => modals.setTranslateModalState({ open: true, text: '' }) },
      { id: 'cm-immersive', label: 'Immersive Reader', group: 'Tampilan', run: () => modals.setImmersiveReaderOpen(true) },
      { id: 'cm-macros', label: 'Makro Pemformatan Otomatis', group: 'Tampilan', run: () => modals.setMacrosModalOpen(true) },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [quickCommands]
  );

  return { quickCommands, contextMenuCommands };
}
