import { useMemo } from 'react';
import type { ContextMenuCommandItem } from '../components/EditorContextMenu';
import type { QuickCommandItem } from '../components/TopAppBar';
import { useI18n } from '../i18n';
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
  const { lang, t, pick } = useI18n();

  const quickCommands: QuickCommandItem[] = useMemo(
    () => [
      {
        id: 'cmd-save',
        label: pick('Simpan Perubahan Lokal (Ctrl+S)', 'Save Local Changes (Ctrl+S)'),
        category: t('ribbon.tab.file'),
        keywords: 'save simpan lokal indexeddb ctrl+s',
        action: () => {
          void actions.handleInstantSave();
        },
      },
      {
        id: 'cmd-docx',
        label: pick('Ekspor Microsoft Word (.DOCX)', 'Export Microsoft Word (.DOCX)'),
        category: t('ribbon.tab.file'),
        keywords: 'download simpan export word docx',
        action: actions.handleExportDocx,
      },
      {
        id: 'cmd-pdf',
        label: pick('Cetak / Simpan PDF (Ctrl+P)', 'Print / Save PDF (Ctrl+P)'),
        category: t('ribbon.tab.file'),
        keywords: 'print cetak pdf ctrl+p',
        action: actions.handlePrintPdf,
      },
      {
        id: 'cmd-import',
        label: pick(
          'Buka / Impor Dokumen (.DOCX, .DOC, .PDF, .MD, .TXT, .JSON)',
          'Open / Import Document (.DOCX, .DOC, .PDF, .MD, .TXT, .JSON)'
        ),
        category: t('ribbon.tab.file'),
        keywords: 'open import buka file docx doc pdf',
        action: actions.handleTriggerImportFile,
      },
      {
        id: 'cmd-goto',
        label: pick('Ke Halaman / Lompat ke Bab Tertentu (Ctrl+G)', 'Go To Page / Chapter (Ctrl+G)'),
        category: pick('Navigasi', 'Navigation'),
        keywords: 'go to lompat halaman bab page chapter ctrl+g',
        action: () => modals.setGoToModalOpen(true),
      },
      {
        id: 'cmd-preset',
        label: pick(
          'Galeri Preset Dokumen (Skripsi, Makalah, Soal Ujian 2 Kolom)',
          'Document Preset Gallery (Thesis, Paper, 2-Column Exam)'
        ),
        category: t('ribbon.tab.design'),
        keywords: 'preset template skripsi thesis exam soal ujian makalah galeri gallery',
        action: () => modals.setTemplateModalOpen(true),
      },
      {
        id: 'cmd-table',
        label: pick('Sisipkan Tabel Akademik', 'Insert Academic Table'),
        category: t('ribbon.tab.insert'),
        keywords: 'insert table tabel baris kolom rows columns',
        action: () => {
          setActiveTab('insert');
          modals.setTableModalOpen(true);
        },
      },
      {
        id: 'cmd-image',
        label: pick('Sisipkan Gambar & Caption', 'Insert Picture & Caption'),
        category: t('ribbon.tab.insert'),
        keywords: 'insert image picture foto gambar',
        action: () => {
          setActiveTab('insert');
          modals.setImageModalOpen(true);
        },
      },
      {
        id: 'cmd-chart',
        label: pick('Sisipkan Grafik Batang (Chart SVG)', 'Insert Chart (SVG Chart)'),
        category: t('ribbon.tab.insert'),
        keywords: 'chart grafik batang diagram bar',
        action: () => {
          setActiveTab('insert');
          modals.setChartModalState({ open: true, initialConfig: null, onApplyEdit: null });
        },
      },
      {
        id: 'cmd-bookmark',
        label: pick('Kelola Penanda (Bookmark)', 'Manage Bookmarks'),
        category: t('ribbon.tab.insert'),
        keywords: 'bookmark penanda lompat jump',
        action: () => {
          setActiveTab('insert');
          modals.setBookmarkModalOpen(true);
        },
      },
      {
        id: 'cmd-equation',
        label: pick('Sisipkan Persamaan / Rumus Ilmiah', 'Insert Math Equation / Formula'),
        category: t('ribbon.tab.insert'),
        keywords: 'equation rumus matematika formula math',
        action: () => {
          setActiveTab('insert');
          modals.setEquationModalOpen(true);
        },
      },
      {
        id: 'cmd-citation',
        label: pick('Sisipkan Sitasi & Daftar Pustaka (APA / IEEE)', 'Insert Citation & Bibliography (APA / IEEE)'),
        category: t('ribbon.tab.references'),
        keywords: 'citation sitasi referensi bibliography daftar pustaka',
        action: () => {
          setActiveTab('references');
          modals.setCitationModalOpen(true);
        },
      },
      {
        id: 'cmd-pagesetup',
        label: pick('Pengaturan Halaman, Margin, Ukuran Kertas & Kolom', 'Page Setup, Margins, Paper Size & Columns'),
        category: t('ribbon.tab.layout'),
        keywords: 'page setup margin a4 f4 letter kolom columns landscape',
        action: () => modals.setPageSetupModalOpen(true),
      },
      {
        id: 'cmd-2col',
        label: pick('Aktifkan Layout 2 Kolom (Jurnal / Soal Ujian)', 'Switch to 2-Column Layout (Journal / Exam)'),
        category: t('ribbon.tab.layout'),
        keywords: '2 kolom columns soal ujian jurnal journal',
        action: () => {
          updatePageSetup({ columns: 2 });
          showToast(t('toast.layout2Col'));
        },
      },
      {
        id: 'cmd-mailmerge',
        label: pick('Kelola Data Penerima Mail Merge', 'Manage Mail Merge Recipients'),
        category: t('ribbon.tab.mailings'),
        keywords: 'mail merge surat massal penerima recipients',
        action: () => {
          setActiveTab('mailings');
          modals.setMailMergeModalOpen(true);
        },
      },
      {
        id: 'cmd-spell',
        label: pick('Periksa Ejaan & Tata Bahasa', 'Check Spelling & Grammar'),
        category: t('ribbon.tab.review'),
        keywords: 'spell check ejaan puebi kbbi typo grammar',
        action: () => {
          setActiveTab('review');
          modals.setSpellCheckModalOpen(true);
        },
      },
      {
        id: 'cmd-readaloud',
        label: pick('Baca Lantang Bagian Aktif (Read Aloud)', 'Read Aloud Active Section'),
        category: t('ribbon.tab.review'),
        keywords: 'read aloud baca suara speech voice',
        action: actions.handleToggleReadAloud,
      },
      {
        id: 'cmd-track',
        label: pick('Aktifkan / Matikan Track Changes (Lacak Perubahan)', 'Toggle Track Changes'),
        category: t('ribbon.tab.review'),
        keywords: 'track changes lacak perubahan revisi revision',
        action: actions.handleToggleTrackChanges,
      },
      {
        id: 'cmd-readmode',
        label: pick('Mode Baca Layar Penuh (Read Mode)', 'Full-Screen Read Mode'),
        category: t('ribbon.tab.view'),
        keywords: 'read mode baca layar penuh fullscreen',
        action: () => setReadMode((r) => !r),
      },
      {
        id: 'cmd-gridlines',
        label: pick('Tampilkan / Sembunyikan Garis Kisi (Gridlines)', 'Show / Hide Gridlines'),
        category: t('ribbon.tab.view'),
        keywords: 'gridlines garis kisi penggaris ruler',
        action: () => setShowGridlines((g) => !g),
      },
      {
        id: 'cmd-shortcuts',
        label: pick('Daftar Pintasan Keyboard & Pusat Bantuan AwanDocs', 'Keyboard Shortcuts & AwanDocs Help Center'),
        category: t('ribbon.tab.help'),
        keywords: 'help bantuan shortcuts pintasan keyboard panduan tur guide',
        action: () => modals.setHelpCenterModal({ open: true, view: 'shortcuts' }),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [depsKey, lang]
  );

  const contextMenuCommands: ContextMenuCommandItem[] = useMemo(
    () => [
      ...quickCommands.map((qc) => ({ id: qc.id, label: qc.label, group: qc.category, run: qc.action })),
      { id: 'cm-font', label: pick('Pengaturan Font Detail...', 'Detailed Font Settings...'), group: t('ribbon.tab.home'), run: () => modals.setFontModalOpen(true) },
      { id: 'cm-para', label: pick('Pengaturan Paragraf Detail...', 'Detailed Paragraph Settings...'), group: t('ribbon.tab.home'), run: () => modals.setParagraphModalOpen(true) },
      { id: 'cm-acad', label: pick('Alat Akademik (Validator 4-4-3-3 & Outline)', 'Academic Tools (4-4-3-3 Validator & Outline)'), group: t('ribbon.tab.home'), run: () => modals.setAcademicToolsOpen(true) },
      { id: 'cm-iso', label: pick('3D / Vektor Aset Ilustrasi', '3D / Vector Illustration Assets'), group: t('ribbon.tab.insert'), run: () => modals.setIsometricAssetsOpen(true) },
      { id: 'cm-selpane', label: pick('Selection Pane (Layer Objek)', 'Selection Pane (Object Layers)'), group: t('ribbon.tab.layout'), run: () => modals.setSelectionPaneOpen((v) => !v) },
      { id: 'cm-thesaurus', label: pick('Tesaurus & Sinonim', 'Thesaurus & Synonyms'), group: t('ribbon.tab.review'), run: () => modals.setThesaurusModalState({ open: true, word: '' }) },
      { id: 'cm-translate', label: pick('Terjemahkan (ID ↔ EN)', 'Translate (ID ↔ EN)'), group: t('ribbon.tab.review'), run: () => modals.setTranslateModalState({ open: true, text: '' }) },
      { id: 'cm-immersive', label: 'Immersive Reader', group: t('ribbon.tab.view'), run: () => modals.setImmersiveReaderOpen(true) },
      { id: 'cm-macros', label: pick('Makro Pemformatan Otomatis', 'Auto-Formatting Macros'), group: t('ribbon.tab.view'), run: () => modals.setMacrosModalOpen(true) },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [quickCommands, lang]
  );

  return { quickCommands, contextMenuCommands };
}
