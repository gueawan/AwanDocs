// Classic 2-3 row MS Word Desktop Ribbon + Simplified 1-row toggle (auto-simplified on < 768px mobile/tablet).
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  ArrowLeft,
  ArrowRight,
  ArrowUpZA,
  BarChart2,
  BarChart3,
  Bold,
  BookA,
  Bookmark,
  BookOpen,
  BookOpenCheck,
  Boxes,
  CalendarDays,
  Camera,
  CaseSensitive,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clipboard,
  Columns2,
  Columns3,
  Copy,
  Download,
  Eye,
  FileCode2,
  FileInput,
  FileJson,
  FilePlus,
  FilePlus2,
  FileText,
  FileUp,
  FolderOpen,
  Footprints,
  GitCompareArrows,
  GraduationCap,
  Grid3x3,
  Hash,
  Highlighter,
  ImagePlus,
  IndentDecrease,
  IndentIncrease,
  Info,
  Italic,
  Keyboard,
  Languages,
  Layers,
  Link2,
  List,
  ListOrdered,
  ListTree,
  Lock,
  Mail,
  Maximize2,
  MessageSquare,
  MessageSquarePlus,
  Network,
  Omega,
  PaintBucket,
  Paintbrush,
  PanelBottom,
  PanelTop,
  PenTool,
  Pilcrow,
  Play,
  Printer,
  RectangleHorizontal,
  RectangleVertical,
  RefreshCw,
  RemoveFormatting,
  Replace,
  RotateCw,
  Ruler,
  Scissors,
  Search,
  SeparatorHorizontal,
  Shapes,
  Sigma,
  SlidersHorizontal,
  Sparkles,
  SpellCheck,
  SplitSquareVertical,
  Square,
  SquareDashedBottom,
  SquareSquare,
  Stamp,
  Strikethrough,
  Subscript,
  Superscript,
  Table2,
  Tag,
  TextQuote,
  Type,
  Underline,
  Unlock,
  UserCheck,
  Users,
  Video,
  Volume2,
  VolumeX,
  Wand2,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  CitationStyle,
  ColumnLayout,
  DocAccentColor,
  DocumentViewMode,
  PageBorderStyle,
  PageColorKind,
  PageMarginsCm,
  PageMovementMode,
  PageNumberingScheme,
  PageNumberPosition,
  PageOrientation,
  PageSetupConfig,
  PaperSizeKind,
  RibbonTab,
  ShapeEffectPreset,
} from '../types/document';
import { DOC_ACCENT_HEX, PAGE_COLOR_HEX, WORD_FONT_OPTIONS } from '../utils/documentLogic';
import {
  ExtendedShapeKind,
  QuickPartKind,
  ShapesGalleryPopoverContent,
  WORDART_STYLES,
  WordArtStyleId,
} from './WordInsertBuilders';

export type VisualStyleId =
  | 'normal'
  | 'no-spacing'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'title'
  | 'subtitle'
  | 'quote'
  | 'code';
export type TextCaseMode = 'upper' | 'lower' | 'title' | 'sentence';
export type TextEffectId =
  | 'outline-blue'
  | 'outline-orange'
  | 'shadow-soft'
  | 'shadow-3d'
  | 'glow-blue'
  | 'glow-gold'
  | 'glow-purple'
  | 'reflection'
  | 'gradient-blue-cyan'
  | 'gradient-gold'
  | 'gradient-red-orange'
  | 'hollow-thick'
  | 'emboss-academic'
  | 'neon-dark'
  | 'classic-title'
  | 'clear';

export interface TextEffectPreset {
  id: Exclude<TextEffectId, 'clear'>;
  label: string;
  inlineCss: string;
  previewStyle: React.CSSProperties;
  darkPreviewBg?: boolean;
}

export const TEXT_EFFECT_PRESETS: TextEffectPreset[] = [
  {
    id: 'outline-blue',
    label: 'Outline Biru',
    inlineCss: '-webkit-text-stroke:0.9px #0B57D0;color:#FFFFFF;font-weight:700;',
    previewStyle: { color: '#FFFFFF', WebkitTextStroke: '1px #0B57D0', fontWeight: 800 },
  },
  {
    id: 'outline-orange',
    label: 'Outline Oranye',
    inlineCss: '-webkit-text-stroke:0.9px #EA580C;color:#FFFFFF;font-weight:700;',
    previewStyle: { color: '#FFFFFF', WebkitTextStroke: '1px #EA580C', fontWeight: 800 },
  },
  {
    id: 'shadow-soft',
    label: 'Shadow Halus',
    inlineCss: 'color:#1E293B;text-shadow:1.5px 1.5px 3px rgba(15,23,42,0.38);font-weight:700;',
    previewStyle: { color: '#1E293B', textShadow: '1.5px 1.5px 3px rgba(15,23,42,0.4)', fontWeight: 800 },
  },
  {
    id: 'shadow-3d',
    label: 'Shadow Tegas 3D',
    inlineCss: 'color:#0F172A;text-shadow:1px 1px 0 #94A3B8,2px 2px 0 #64748B,3px 3px 4px rgba(15,23,42,0.45);font-weight:800;',
    previewStyle: {
      color: '#0F172A',
      textShadow: '1px 1px 0 #94A3B8, 2px 2px 0 #64748B, 3px 3px 4px rgba(15,23,42,0.45)',
      fontWeight: 800,
    },
  },
  {
    id: 'glow-blue',
    label: 'Glow Biru',
    inlineCss: 'color:#0B57D0;text-shadow:0 0 8px rgba(11,87,208,0.65),0 0 2px rgba(11,87,208,0.45);font-weight:700;',
    previewStyle: {
      color: '#0B57D0',
      textShadow: '0 0 7px rgba(11,87,208,0.7), 0 0 2px rgba(11,87,208,0.5)',
      fontWeight: 800,
    },
  },
  {
    id: 'glow-gold',
    label: 'Glow Emas',
    inlineCss: 'color:#B45309;text-shadow:0 0 8px rgba(245,158,11,0.75),0 0 3px rgba(217,119,6,0.5);font-weight:700;',
    previewStyle: {
      color: '#B45309',
      textShadow: '0 0 7px rgba(245,158,11,0.8), 0 0 3px rgba(217,119,6,0.55)',
      fontWeight: 800,
    },
  },
  {
    id: 'glow-purple',
    label: 'Glow Ungu',
    inlineCss: 'color:#7E22CE;text-shadow:0 0 8px rgba(147,51,234,0.65),0 0 2px rgba(126,34,206,0.45);font-weight:700;',
    previewStyle: {
      color: '#7E22CE',
      textShadow: '0 0 7px rgba(147,51,234,0.7), 0 0 2px rgba(126,34,206,0.5)',
      fontWeight: 800,
    },
  },
  {
    id: 'reflection',
    label: 'Refleksi Bawah',
    inlineCss: 'color:#1D4ED8;display:inline-block;text-shadow:0 7px 3px rgba(29,78,216,0.28);-webkit-box-reflect:below -4px linear-gradient(transparent,rgba(0,0,0,0.24));font-weight:700;',
    previewStyle: {
      color: '#1D4ED8',
      textShadow: '0 6px 2.5px rgba(29,78,216,0.32)',
      fontWeight: 800,
    },
  },
  {
    id: 'gradient-blue-cyan',
    label: 'Gradient Biru-Cyan',
    inlineCss: 'background:linear-gradient(135deg,#0B57D0,#06B6D4);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-weight:800;',
    previewStyle: {
      background: 'linear-gradient(135deg, #0B57D0, #06B6D4)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      fontWeight: 800,
    },
  },
  {
    id: 'gradient-gold',
    label: 'Gradient Emas',
    inlineCss: 'background:linear-gradient(135deg,#92400E,#F59E0B,#FDE047);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-weight:800;',
    previewStyle: {
      background: 'linear-gradient(135deg, #92400E, #F59E0B, #EAB308)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      fontWeight: 800,
    },
  },
  {
    id: 'gradient-red-orange',
    label: 'Gradient Merah-Oranye',
    inlineCss: 'background:linear-gradient(135deg,#B91C1C,#F97316);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-weight:800;',
    previewStyle: {
      background: 'linear-gradient(135deg, #B91C1C, #F97316)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      fontWeight: 800,
    },
  },
  {
    id: 'hollow-thick',
    label: 'Fill Transparan + Outline Tebal',
    inlineCss: 'color:transparent;-webkit-text-stroke:1.4px #0F172A;font-weight:800;',
    previewStyle: {
      color: 'transparent',
      WebkitTextStroke: '1.4px #0F172A',
      fontWeight: 800,
    },
  },
  {
    id: 'emboss-academic',
    label: 'Emboss Akademik',
    inlineCss: 'color:#334155;text-shadow:-1px -1px 0 rgba(255,255,255,0.9),1px 1px 1px rgba(15,23,42,0.52);font-weight:700;',
    previewStyle: {
      color: '#475569',
      textShadow: '-1px -1px 0 rgba(255,255,255,0.95), 1px 1px 1.5px rgba(15,23,42,0.55)',
      fontWeight: 800,
    },
  },
  {
    id: 'neon-dark',
    label: 'Neon Gelap',
    inlineCss: 'color:#E0F2FE;background-color:#0F172A;padding:0 3px;border-radius:3px;text-shadow:0 0 6px #38BDF8,0 0 12px #0284C7;font-weight:700;',
    previewStyle: {
      color: '#E0F2FE',
      textShadow: '0 0 6px #38BDF8, 0 0 10px #0284C7',
      fontWeight: 800,
    },
    darkPreviewBg: true,
  },
  {
    id: 'classic-title',
    label: 'Gaya Judul Klasik',
    inlineCss: "color:#1E3A8A;font-family:Georgia,'Times New Roman',serif;letter-spacing:0.06em;text-shadow:1px 1px 0 rgba(30,58,138,0.22);font-weight:700;",
    previewStyle: {
      color: '#1E3A8A',
      fontFamily: "Georgia, 'Times New Roman', serif",
      letterSpacing: '0.06em',
      textShadow: '1px 1px 0 rgba(30,58,138,0.25)',
      fontWeight: 700,
    },
  },
];
export type ParagraphBorderStyle = 'none' | 'all' | 'bottom' | 'top' | 'left';
export type ShapeKind = ExtendedShapeKind;
export type BreakKind = 'page' | 'column' | 'section-next' | 'section-continuous';
export type DocStyleSetId = 'academic-classic' | 'modern-clean' | 'journal-garamond' | 'tech-report';
export type ArrangeAction =
  | 'front'
  | 'back'
  | 'forward'
  | 'backward'
  | 'align-left'
  | 'align-center'
  | 'align-right'
  | 'rotate-90r'
  | 'rotate-90l'
  | 'flip-h'
  | 'flip-v'
  | 'wrap-inline'
  | 'wrap-square'
  | 'wrap-infront'
  | 'wrap-behind';

export interface ActiveFormatState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikeThrough: boolean;
  subscript: boolean;
  superscript: boolean;
  align: 'left' | 'center' | 'right' | 'justify';
}

interface WordRibbonProps {
  activeTab: RibbonTab;
  onSelectTab: (tab: RibbonTab) => void;
  disabledFormatting?: boolean;
  pageSetup: PageSetupConfig;
  citationStyle: CitationStyle;
  onChangeCitationStyle: (style: CitationStyle) => void;
  viewMode: 'single' | 'all';
  onChangeViewMode: (mode: 'single' | 'all') => void;
  readMode: boolean;
  onToggleReadMode: () => void;
  focusMode: boolean;
  onToggleFocusMode: () => void;
  showRulers: boolean;
  onToggleRulers: () => void;
  showGridlines: boolean;
  onToggleGridlines: () => void;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
  onZoomReset100: () => void;
  onZoomPageWidth: () => void;
  templatePanelOpen: boolean;
  onToggleTemplatePanel: () => void;
  onOpenTemplates: () => void;
  onJumpToSectionKind: (
    kind: 'cover' | 'pengesahan' | 'abstrak' | 'daftar_isi' | 'daftar_gambar' | 'daftar_tabel' | 'daftar_pustaka'
  ) => void;
  // File
  isImporting?: boolean;
  isExporting?: boolean;
  onNewBlankDocument: () => void;
  onTriggerImportFile: () => void;
  onSaveProjectJson: () => void;
  onExportDocx: () => void;
  onPrintPdf: () => void;
  onExportMarkdown: () => void;
  onCopyPlainText: () => void;
  // Home
  activeFormats: ActiveFormatState;
  formatPainterActive: boolean;
  onToggleFormatPainter: () => void;
  onClipboardPaste: () => void;
  onClipboardCut: () => void;
  onClipboardCopy: () => void;
  onExecCommand: (cmd: string, value?: string) => void;
  onApplyVisualStyle: (styleId: VisualStyleId) => void;
  activeVisualStyle: VisualStyleId;
  onChangeFontFamily: (font: string) => void;
  onChangeFontSize: (pt: number) => void;
  onStepFontSize: (direction: 'up' | 'down') => void;
  onTransformCase: (mode: TextCaseMode) => void;
  onChangeLineSpacing: (spacing: number) => void;
  onInsertMultilevelList: () => void;
  onToggleFirstLineIndent: () => void;
  onApplyParagraphShading: (color: string) => void;
  onApplyParagraphBorder: (border: ParagraphBorderStyle) => void;
  onSortText: (order: 'asc' | 'desc') => void;
  showPilcrow: boolean;
  onTogglePilcrow: () => void;
  onClearFormatting: () => void;
  onToggleFindReplace: () => void;
  onSelectAllEditor: () => void;
  // Insert
  onInsertPageBreak: () => void;
  onInsertBreak: (kind: BreakKind) => void;
  onInsertBlankPage: () => void;
  onQuickInsertTable: (rows: number, cols: number) => void;
  onOpenInsertTable: () => void;
  onOpenInsertImage: () => void;
  onInsertShape: (shape: ShapeKind) => void;
  onOpenDrawingCanvas?: () => void;
  onOpenFreeformDraw?: () => void;
  onOpenInsertIcon: () => void;
  onOpenInsertSmartArt: () => void;
  onOpenInsertChart: () => void;
  onOpenInsertVideo: () => void;
  onInsertTextBox: () => void;
  onInsertQuickPart: (kind: QuickPartKind) => void;
  onInsertWordArt: (styleId: WordArtStyleId) => void;
  onToggleDropCap: () => void;
  onOpenSignatureLine: () => void;
  onOpenESignature: () => void;
  onOpenInsertHyperlink: () => void;
  onOpenInsertBookmark: () => void;
  onOpenCrossReference: () => void;
  onOpenInsertEquation: () => void;
  onInsertFootnote: () => void;
  onInsertEndnote: () => void;
  onOpenInsertCitation: () => void;
  onOpenInsertCaption: () => void;
  onInsertSymbol: (symbol: string) => void;
  onInsertCurrentDate: () => void;
  onFocusHeader: () => void;
  onFocusFooter: () => void;
  // Design & Layout
  onApplyStyleSet: (setId: DocStyleSetId) => void;
  onUpdatePageSetup: (patch: Partial<PageSetupConfig>) => void;
  onOpenPageSetupModal: () => void;
  // References
  onRefreshAutoIndexes: () => void;
  // Mailings
  mailMergeCount: number;
  mailMergeIndex: number;
  mailMergePreview: boolean;
  onOpenMailMergeModal: () => void;
  onInsertMailMergeField: (fieldTag: string) => void;
  onToggleMailMergePreview: () => void;
  onNavigateMailMerge: (target: 'first' | 'prev' | 'next' | 'last') => void;
  onPrintAllMailMerge: () => void;
  // Review
  onOpenSpellCheck: () => void;
  speechStatus: 'idle' | 'speaking' | 'paused';
  onToggleReadAloud: () => void;
  onStopReadAloud: () => void;
  commentsPanelOpen: boolean;
  openCommentCount: number;
  onToggleCommentsPanel: () => void;
  onOpenNewComment: () => void;
  onNavigateComment: (direction: 'prev' | 'next') => void;
  trackChangesEnabled: boolean;
  onToggleTrackChanges: () => void;
  onMarkTrackedDeletion: () => void;
  onNavigateTrackedChange: (direction: 'prev' | 'next') => void;
  onAcceptCurrentChange: () => void;
  onRejectCurrentChange: () => void;
  onAcceptAllTrackedChanges: () => void;
  onRejectAllTrackedChanges: () => void;
  onShowStatsSummary: () => void;
  // Help
  onOpenHelp: (tab: 'shortcuts' | 'guide') => void;
  // Extended Desktop Word 1:1 handlers
  onPasteWithMode?: (mode: 'keep' | 'merge' | 'plain') => void;
  onApplyUnderlineStyle?: (style: 'solid' | 'double' | 'dashed') => void;
  onApplyTextEffect?: (effect: TextEffectId) => void;
  onInsertNumberingStyle?: (listType: 'decimal' | 'lower-alpha' | 'upper-alpha' | 'upper-roman' | 'lower-roman') => void;
  onSelectObjects?: () => void;
  onOpenAcademicTools?: () => void;
  onOpenFontModal?: () => void;
  onApplyCoverPreset?: (preset: 'skripsi' | 'makalah' | 'laporan' | 'modern') => void;
  onOpenIsometricAssets?: () => void;
  onCaptureScreenshot?: () => void;
  onInsertTextFromFile?: () => void;
  onSaveDesignDefault?: () => void;
  onArrangeMedia?: (action: ArrangeAction) => void;
  selectionPaneOpen?: boolean;
  onToggleSelectionPane?: () => void;
  onAddTextTocLevel?: (level: 0 | 1 | 2 | 3) => void;
  onNextFootnote?: () => void;
  onOpenManageSources?: () => void;
  onOpenIndexGlossary?: () => void;
  onOpenEnvelopeLabel?: (mode: 'envelope' | 'label' | 'rules') => void;
  onInsertAddressBlock?: () => void;
  onInsertGreetingLine?: () => void;
  onHighlightMergeFields?: () => void;
  onCheckMailMergeErrors?: () => void;
  onOpenThesaurus?: () => void;
  onOpenTranslate?: () => void;
  restrictEditing?: boolean;
  onToggleRestrictEditing?: () => void;
  documentViewMode?: DocumentViewMode;
  onChangeDocumentViewMode?: (mode: DocumentViewMode) => void;
  pageMovement?: PageMovementMode;
  onChangePageMovement?: (mode: PageMovementMode) => void;
  onOpenImmersiveReader?: () => void;
  onOpenZoomModal?: () => void;
  onZoomOnePage?: () => void;
  onZoomMultiplePages?: () => void;
  splitView?: boolean;
  onToggleSplitView?: () => void;
  onOpenNewWindow?: () => void;
  onOpenMacros?: () => void;
  onOpenDocProperties?: () => void;
  onOpenFeedback?: () => void;
  onOpenAbout?: () => void;
}

export const RIBBON_FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36, 48, 72];
const RIBBON_MODE_STORAGE_KEY = 'awandocs_ribbon_mode_v1';

const LINE_SPACINGS = [
  { label: '1.0', desc: 'Tunggal', value: 1.0 },
  { label: '1.15', desc: 'Rapat', value: 1.15 },
  { label: '1.5', desc: 'Standar Skripsi', value: 1.5 },
  { label: '2.0', desc: 'Ganda', value: 2.0 },
];

// MS Word Theme Colors: 10 columns x 6 rows (1 main row + 5 light-to-dark shade tiers).
// Columns: Putih/Abu, Hitam, Biru Navy, Biru Aksen, Oranye, Abu-abu, Emas, Biru Langit, Hijau, Merah Marun.
const THEME_COLOR_ROWS: Array<Array<{ hex: string; label: string }>> = [
  [
    { hex: '#FFFFFF', label: 'Putih' },
    { hex: '#000000', label: 'Hitam' },
    { hex: '#1F3864', label: 'Biru Navy' },
    { hex: '#0B57D0', label: 'Biru Aksen' },
    { hex: '#ED7D31', label: 'Oranye' },
    { hex: '#7F7F7F', label: 'Abu-abu' },
    { hex: '#FFC000', label: 'Emas' },
    { hex: '#5B9BD5', label: 'Biru Langit' },
    { hex: '#70AD47', label: 'Hijau' },
    { hex: '#9C4146', label: 'Merah Marun' },
  ],
  [
    { hex: '#F2F2F2', label: 'Putih Gelap 5%' },
    { hex: '#7F7F7F', label: 'Hitam Terang 50%' },
    { hex: '#D9E1F2', label: 'Biru Navy Terang 80%' },
    { hex: '#D3E3FD', label: 'Biru Aksen Terang 80%' },
    { hex: '#FCE4D6', label: 'Oranye Terang 80%' },
    { hex: '#EDEDED', label: 'Abu-abu Terang 80%' },
    { hex: '#FFF2CC', label: 'Emas Terang 80%' },
    { hex: '#DDEBF7', label: 'Biru Langit Terang 80%' },
    { hex: '#E2EFDA', label: 'Hijau Terang 80%' },
    { hex: '#F4DCDC', label: 'Merah Marun Terang 80%' },
  ],
  [
    { hex: '#D9D9D9', label: 'Putih Gelap 15%' },
    { hex: '#595959', label: 'Hitam Terang 35%' },
    { hex: '#B4C6E7', label: 'Biru Navy Terang 60%' },
    { hex: '#A8C7FA', label: 'Biru Aksen Terang 60%' },
    { hex: '#F8CBAD', label: 'Oranye Terang 60%' },
    { hex: '#DBDBDB', label: 'Abu-abu Terang 60%' },
    { hex: '#FFE699', label: 'Emas Terang 60%' },
    { hex: '#BDD7EE', label: 'Biru Langit Terang 60%' },
    { hex: '#C6E0B4', label: 'Hijau Terang 60%' },
    { hex: '#E8B8BA', label: 'Merah Marun Terang 60%' },
  ],
  [
    { hex: '#BFBFBF', label: 'Putih Gelap 25%' },
    { hex: '#3F3F3F', label: 'Hitam Terang 25%' },
    { hex: '#8EA9DB', label: 'Biru Navy Terang 40%' },
    { hex: '#669DF6', label: 'Biru Aksen Terang 40%' },
    { hex: '#F4B084', label: 'Oranye Terang 40%' },
    { hex: '#C9C9C9', label: 'Abu-abu Terang 40%' },
    { hex: '#FFD966', label: 'Emas Terang 40%' },
    { hex: '#9BC2E6', label: 'Biru Langit Terang 40%' },
    { hex: '#A9D08E', label: 'Hijau Terang 40%' },
    { hex: '#D48A8E', label: 'Merah Marun Terang 40%' },
  ],
  [
    { hex: '#A5A5A5', label: 'Putih Gelap 35%' },
    { hex: '#262626', label: 'Hitam Terang 15%' },
    { hex: '#2F5597', label: 'Biru Navy Gelap 25%' },
    { hex: '#0842A0', label: 'Biru Aksen Gelap 25%' },
    { hex: '#C65911', label: 'Oranye Gelap 25%' },
    { hex: '#636363', label: 'Abu-abu Gelap 25%' },
    { hex: '#BF8F00', label: 'Emas Gelap 25%' },
    { hex: '#2E75B6', label: 'Biru Langit Gelap 25%' },
    { hex: '#548235', label: 'Hijau Gelap 25%' },
    { hex: '#7A2E33', label: 'Merah Marun Gelap 25%' },
  ],
  [
    { hex: '#7F7F7F', label: 'Putih Gelap 50%' },
    { hex: '#0C0C0C', label: 'Hitam Terang 5%' },
    { hex: '#162849', label: 'Biru Navy Gelap 50%' },
    { hex: '#041E49', label: 'Biru Aksen Gelap 50%' },
    { hex: '#833C0C', label: 'Oranye Gelap 50%' },
    { hex: '#3B3B3B', label: 'Abu-abu Gelap 50%' },
    { hex: '#806000', label: 'Emas Gelap 50%' },
    { hex: '#1F4E78', label: 'Biru Langit Gelap 50%' },
    { hex: '#375623', label: 'Hijau Gelap 50%' },
    { hex: '#591D21', label: 'Merah Marun Gelap 50%' },
  ],
];

const STANDARD_COLORS: Array<{ hex: string; label: string }> = [
  { hex: '#C00000', label: 'Merah Tua' },
  { hex: '#FF0000', label: 'Merah' },
  { hex: '#FFC000', label: 'Oranye' },
  { hex: '#FFFF00', label: 'Kuning' },
  { hex: '#92D050', label: 'Hijau Muda' },
  { hex: '#00B050', label: 'Hijau' },
  { hex: '#00B0F0', label: 'Biru Muda' },
  { hex: '#0070C0', label: 'Biru' },
  { hex: '#002060', label: 'Biru Tua' },
  { hex: '#7030A0', label: 'Ungu' },
];

// 15 Standard MS Word Highlight Colors (5x3 grid).
const HIGHLIGHT_SWATCHES: Array<{ hex: string; label: string }> = [
  { hex: '#FFFF00', label: 'Kuning' },
  { hex: '#00FF00', label: 'Hijau Neon' },
  { hex: '#00FFFF', label: 'Cyan' },
  { hex: '#FF00FF', label: 'Pink' },
  { hex: '#0000FF', label: 'Biru' },
  { hex: '#FF0000', label: 'Merah' },
  { hex: '#000080', label: 'Biru Tua' },
  { hex: '#008080', label: 'Teal' },
  { hex: '#008000', label: 'Hijau Tua' },
  { hex: '#800080', label: 'Ungu' },
  { hex: '#800000', label: 'Merah Tua' },
  { hex: '#808000', label: 'Kuning Tua' },
  { hex: '#808080', label: 'Abu Tua' },
  { hex: '#C0C0C0', label: 'Abu Muda' },
  { hex: '#000000', label: 'Hitam' },
];
const SHADING_COLORS = [
  { label: 'Tanpa Latar', value: 'transparent' },
  { label: 'Biru Akademik', value: '#EDF2FA' },
  { label: 'Kuning Lembut', value: '#FEF9C3' },
  { label: 'Hijau Lembut', value: '#DCFCE7' },
  { label: 'Merah Muda', value: '#FCE7F3' },
  { label: 'Abu Netral', value: '#F1F5F9' },
];

const BORDER_OPTIONS: Array<{ id: ParagraphBorderStyle; label: string }> = [
  { id: 'none', label: 'Tanpa Garis Batas' },
  { id: 'all', label: 'Semua Sisi (Kotak)' },
  { id: 'bottom', label: 'Garis Bawah' },
  { id: 'top', label: 'Garis Atas' },
  { id: 'left', label: 'Garis Kiri Aksen' },
];

const SPECIAL_SYMBOLS = [
  'α', 'β', 'γ', 'δ', 'θ', 'λ', 'μ', 'π', 'σ', 'Ω',
  '∑', '∫', '√', '±', '×', '÷', '≤', '≥', '≠', '≈',
  '∞', '°', '©', '®', '™',
  'ā', 'ī', 'ū', 'ṣ', 'ḍ', 'ṭ', 'ẓ', 'ḥ', '‘', '’',
];

const MARGIN_PRESETS: Array<{ label: string; desc: string; margins: PageMarginsCm }> = [
  { label: '4-4-3-3', desc: 'Skripsi', margins: { top: 4, left: 4, bottom: 3, right: 3 } },
  { label: '3-3-3-3', desc: 'Makalah', margins: { top: 3, left: 3, bottom: 3, right: 3 } },
  { label: 'Normal', desc: '2,54 cm', margins: { top: 2.54, left: 2.54, bottom: 2.54, right: 2.54 } },
  { label: 'Soal 2cm', desc: 'Hemat Soal 2 cm', margins: { top: 2, left: 2, bottom: 2, right: 2 } },
];

const WATERMARK_PRESETS = [
  { label: 'Tanpa Watermark', value: '' },
  { label: 'DRAFT', value: 'DRAFT' },
  { label: 'RAHASIA', value: 'RAHASIA' },
  { label: 'SALINAN', value: 'SALINAN' },
];

const VISUAL_STYLES: Array<{
  id: VisualStyleId;
  label: string;
  preview: string;
  previewClass: string;
}> = [
  { id: 'normal', label: 'Normal', preview: 'AaBbCc', previewClass: 'font-serif text-[11px] font-normal text-[var(--m3-on-surface)]' },
  { id: 'no-spacing', label: 'Tanpa Spasi', preview: 'AaBbCc', previewClass: 'font-serif text-[10.5px] leading-none tracking-tight text-[var(--m3-on-surface)]' },
  { id: 'h1', label: 'Heading 1', preview: 'BAB I', previewClass: 'font-serif text-[11px] font-bold uppercase text-[var(--m3-primary)]' },
  { id: 'h2', label: 'Heading 2', preview: '1.1 Sub', previewClass: 'font-serif text-[11px] font-bold text-[var(--m3-on-surface)]' },
  { id: 'h3', label: 'Heading 3', preview: '1.1.1 Rinci', previewClass: 'font-serif text-[10.5px] font-semibold italic text-[var(--m3-on-surface-variant)]' },
  { id: 'title', label: 'Title', preview: 'Judul', previewClass: 'font-serif text-xs font-extrabold text-[var(--m3-on-surface)]' },
  { id: 'subtitle', label: 'Subtitle', preview: 'Subjudul', previewClass: 'font-serif text-[10.5px] font-medium text-[var(--m3-on-surface-variant)]' },
  { id: 'quote', label: 'Kutipan', preview: '“Kutipan”', previewClass: 'font-serif text-[10.5px] italic text-[var(--m3-primary)]' },
  { id: 'code', label: 'Blok Kode', preview: 'code()', previewClass: 'font-mono text-[10.5px] text-slate-700' },
];

const CASE_OPTIONS: Array<{ mode: TextCaseMode; label: string; example: string }> = [
  { mode: 'sentence', label: 'Sentence case', example: 'Huruf kapital di awal kalimat' },
  { mode: 'lower', label: 'lowercase', example: 'semua huruf kecil' },
  { mode: 'upper', label: 'UPPERCASE', example: 'SEMUA HURUF BESAR' },
  { mode: 'title', label: 'Capitalize Each Word', example: 'Kapital Setiap Awal Kata' },
];

const STYLE_SETS: Array<{
  id: DocStyleSetId;
  label: string;
  shortLabel: string;
  desc: string;
  fontFamily: string;
  accentColor: DocAccentColor;
  accentHex: string;
  titleAlign: 'center' | 'left';
  lineGapClass: string;
}> = [
  { id: 'academic-classic', label: 'Akademik Klasik', shortLabel: 'Akademik', desc: 'Times New Roman 12pt · Spasi 1.5', fontFamily: "'Times New Roman', Times, serif", accentColor: 'ocean', accentHex: '#0B57D0', titleAlign: 'center', lineGapClass: 'gap-[3px]' },
  { id: 'modern-clean', label: 'Modern Bersih', shortLabel: 'Modern', desc: 'Calibri 11pt · Spasi 1.15', fontFamily: "Calibri, 'Segoe UI', sans-serif", accentColor: 'emerald', accentHex: '#146C2E', titleAlign: 'left', lineGapClass: 'gap-[2px]' },
  { id: 'journal-garamond', label: 'Jurnal Garamond', shortLabel: 'Garamond', desc: 'Garamond 12pt · Spasi 1.15', fontFamily: 'Garamond, Georgia, serif', accentColor: 'violet', accentHex: '#6750A4', titleAlign: 'center', lineGapClass: 'gap-[2.5px]' },
  { id: 'tech-report', label: 'Laporan Teknis', shortLabel: 'Teknis', desc: 'Arial 11pt · Spasi 1.15', fontFamily: 'Arial, Helvetica, sans-serif', accentColor: 'classic-black', accentHex: '#1E293B', titleAlign: 'left', lineGapClass: 'gap-[2px]' },
];

type PopoverKind =
  | 'pasteMode'
  | 'fontFamily'
  | 'fontSize'
  | 'underlineStyle'
  | 'textEffects'
  | 'lineSpacing'
  | 'textColor'
  | 'highlight'
  | 'caseMenu'
  | 'numberingStyle'
  | 'sortMenu'
  | 'shading'
  | 'borders'
  | 'stylesGallery'
  | 'selectMenu'
  | 'coverGallery'
  | 'tableGrid'
  | 'shapes'
  | 'quickParts'
  | 'wordArt'
  | 'breaks'
  | 'margins'
  | 'pageNum'
  | 'symbol'
  | 'watermark'
  | 'pageColor'
  | 'pageBorder'
  | 'shapeEffects'
  | 'arrangeMenu'
  | 'addTocLevel'
  | 'quickJump'
  | 'mergeField'
  | null;

/* Portal Popover (Never Clipped by Overflow) */
interface RibbonPortalPopoverProps {
  open: boolean;
  anchorEl: HTMLElement | null;
  widthPx: number;
  align?: 'left' | 'right';
  role?: string;
  ariaLabel: string;
  className?: string;
  children: React.ReactNode;
}

const RibbonPortalPopover: React.FC<RibbonPortalPopoverProps> = ({
  open,
  anchorEl,
  widthPx,
  align = 'left',
  role = 'menu',
  ariaLabel,
  className = '',
  children,
}) => {
  const [coords, setCoords] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);

  useLayoutEffect(() => {
    if (!open || !anchorEl) {
      setCoords(null);
      return;
    }
    const updatePosition = () => {
      const rect = anchorEl.getBoundingClientRect();
      const SAFE_PAD = 12;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const effectiveWidth = Math.min(widthPx, vw - SAFE_PAD * 2);
      let left = align === 'right' ? rect.right - effectiveWidth : rect.left;
      left = Math.max(SAFE_PAD, Math.min(left, vw - effectiveWidth - SAFE_PAD));
      const top = Math.min(rect.bottom + 5, Math.max(SAFE_PAD, vh - 140));
      const maxHeight = Math.max(150, vh - top - SAFE_PAD);
      setCoords({ top, left, width: effectiveWidth, maxHeight });
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, anchorEl, widthPx, align]);

  if (!open || !coords || typeof document === 'undefined') return null;

  return createPortal(
    <div
      data-ribbon-popover="true"
      role={role}
      aria-label={ariaLabel}
      style={{
        position: 'fixed',
        top: `${coords.top}px`,
        left: `${coords.left}px`,
        width: `${coords.width}px`,
        maxHeight: `${coords.maxHeight}px`,
      }}
      className={`m3-popover-animate no-print z-[60] overflow-y-auto rounded-2xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl text-[var(--m3-on-surface)] ${className}`}
    >
      {children}
    </div>,
    document.body
  );
};

/* Classic Stacked Ribbon Group Container with Uniform Full-Height Vertical Divider + Non-Clipping Bottom Label */
const RibbonGroup: React.FC<{
  label: string;
  children: React.ReactNode;
}> = ({ label, children }) => (
  <div
    role="group"
    aria-label={label}
    className="group/rg flex items-stretch shrink-0 last:[&>.ribbon-sep]:hidden"
  >
    <div className="flex flex-col justify-between gap-1.5 px-2 group-first/rg:pl-0.5 shrink-0">
      <div className="flex items-center gap-1 min-h-[62px]">{children}</div>
      <div className="text-[11px] leading-[1.3] pb-0.5 font-medium text-[var(--m3-on-surface-variant)] text-center select-none whitespace-nowrap">
        {label}
      </div>
    </div>
    <span
      aria-hidden="true"
      className="ribbon-sep w-px bg-[var(--m3-outline-variant)]/60 self-stretch my-1 shrink-0"
    />
  </div>
);

/* Large Icon-Top Label-Bottom Classic Word Button (Locked 62px height for exact parity with 2-row & 3-row stacks) */
const BigBtn: React.FC<{
  title: string;
  label: string;
  icon: React.ReactNode;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  active?: boolean;
  primary?: boolean;
  hasChevron?: boolean;
}> = ({ title, label, icon, onClick, disabled, active, primary, hasChevron }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    aria-pressed={active}
    disabled={disabled}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
    className={`m3-tactile h-[62px] min-w-[46px] px-1.5 rounded-xl flex flex-col items-center justify-center gap-1 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors shrink-0 box-border ${
      primary
        ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
        : active
          ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] ring-1 ring-inset ring-[var(--m3-primary)]/45'
          : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)]'
    }`}
  >
    <span className="shrink-0 flex items-center justify-center">{icon}</span>
    <span className="text-[10.5px] font-semibold leading-[1.15] text-center whitespace-nowrap flex items-center gap-0.5">
      <span>{label}</span>
      {hasChevron && <ChevronDown className="w-2.5 h-2.5 opacity-70 shrink-0" />}
    </span>
  </button>
);

/* Compact Mini Button for 2-Row Font / Paragraph Grids (Locked h-7 = 28px) */
const MiniBtn: React.FC<{
  title: string;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  active?: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ title, onClick, disabled, active, className = '', children }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    aria-pressed={active}
    disabled={disabled}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
    className={`m3-tactile h-7 min-w-7 px-1.5 rounded-md flex items-center justify-center gap-0.5 disabled:opacity-40 disabled:pointer-events-none cursor-pointer text-[11px] font-semibold whitespace-nowrap shrink-0 box-border ${
      active
        ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] ring-1 ring-inset ring-[var(--m3-primary)]/45'
        : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)]'
    } ${className}`}
  >
    {children}
  </button>
);

/* Slim Horizontal Row Button for 3-Row Vertical Stacks (3 x 20px + 2 x 1px = 62px exact match to BigBtn) */
const StackBtn: React.FC<{
  title: string;
  label: string;
  icon?: React.ReactNode;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  active?: boolean;
  hasChevron?: boolean;
}> = ({ title, label, icon, onClick, disabled, active, hasChevron }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    aria-pressed={active}
    disabled={disabled}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
    className={`m3-tactile h-[20px] px-1.5 rounded-md flex items-center gap-1 disabled:opacity-40 disabled:pointer-events-none cursor-pointer text-[10.5px] font-medium whitespace-nowrap text-left shrink-0 box-border ${
      active
        ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] font-semibold ring-1 ring-inset ring-[var(--m3-primary)]/35'
        : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)]'
    }`}
  >
    {icon && <span className="shrink-0 flex items-center">{icon}</span>}
    <span className="leading-[1.2]">{label}</span>
    {hasChevron && <ChevronDown className="w-2.5 h-2.5 opacity-70 shrink-0 ml-auto" />}
  </button>
);

/* Simplified 1-Row Button (Mobile & Compact Mode) */
const SimpleBtn: React.FC<{
  title: string;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  active?: boolean;
  children: React.ReactNode;
}> = ({ title, onClick, disabled, active, children }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    aria-pressed={active}
    disabled={disabled}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
    className={`m3-tactile h-9 sm:h-7 min-w-8 px-2 rounded-lg flex items-center justify-center gap-1 disabled:opacity-40 disabled:pointer-events-none cursor-pointer text-[11px] font-semibold whitespace-nowrap shrink-0 ${
      active
        ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] ring-1 ring-[var(--m3-primary)]/40'
        : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)]'
    }`}
  >
    {children}
  </button>
);

const SimpleDivider = () => (
  <div className="h-5 w-px bg-[var(--m3-outline-variant)] mx-1 shrink-0" />
);

export const WordRibbon: React.FC<WordRibbonProps> = (props) => {
  const {
    activeTab,
    onSelectTab,
    disabledFormatting = false,
    pageSetup,
    citationStyle,
    onChangeCitationStyle,
    viewMode,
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
    templatePanelOpen,
    onToggleTemplatePanel,
    onOpenTemplates,
    onJumpToSectionKind,
    isImporting = false,
    isExporting = false,
    onNewBlankDocument,
    onTriggerImportFile,
    onSaveProjectJson,
    onExportDocx,
    onPrintPdf,
    onExportMarkdown,
    onCopyPlainText,
    activeFormats,
    formatPainterActive,
    onToggleFormatPainter,
    onClipboardPaste,
    onClipboardCut,
    onClipboardCopy,
    onExecCommand,
    onApplyVisualStyle,
    activeVisualStyle,
    onChangeFontFamily,
    onChangeFontSize,
    onStepFontSize,
    onTransformCase,
    onChangeLineSpacing,
    onInsertMultilevelList,
    onToggleFirstLineIndent,
    onApplyParagraphShading,
    onApplyParagraphBorder,
    onSortText,
    showPilcrow,
    onTogglePilcrow,
    onClearFormatting,
    onToggleFindReplace,
    onSelectAllEditor,
    onInsertPageBreak,
    onInsertBreak,
    onInsertBlankPage,
    onQuickInsertTable,
    onOpenInsertTable,
    onOpenInsertImage,
    onInsertShape,
    onOpenDrawingCanvas,
    onOpenFreeformDraw,
    onOpenInsertIcon,
    onOpenInsertSmartArt,
    onOpenInsertChart,
    onOpenInsertVideo,
    onInsertTextBox,
    onInsertQuickPart,
    onInsertWordArt,
    onToggleDropCap,
    onOpenSignatureLine,
    onOpenESignature,
    onOpenInsertHyperlink,
    onOpenInsertBookmark,
    onOpenCrossReference,
    onOpenInsertEquation,
    onInsertFootnote,
    onInsertEndnote,
    onOpenInsertCitation,
    onOpenInsertCaption,
    onInsertSymbol,
    onInsertCurrentDate,
    onFocusHeader,
    onFocusFooter,
    onApplyStyleSet,
    onUpdatePageSetup,
    onOpenPageSetupModal,
    onRefreshAutoIndexes,
    mailMergeCount,
    mailMergeIndex,
    mailMergePreview,
    onOpenMailMergeModal,
    onInsertMailMergeField,
    onToggleMailMergePreview,
    onNavigateMailMerge,
    onPrintAllMailMerge,
    onOpenSpellCheck,
    speechStatus,
    onToggleReadAloud,
    onStopReadAloud,
    commentsPanelOpen,
    openCommentCount,
    onToggleCommentsPanel,
    onOpenNewComment,
    onNavigateComment,
    trackChangesEnabled,
    onToggleTrackChanges,
    onMarkTrackedDeletion,
    onNavigateTrackedChange,
    onAcceptCurrentChange,
    onRejectCurrentChange,
    onAcceptAllTrackedChanges,
    onRejectAllTrackedChanges,
    onShowStatsSummary,
    onOpenHelp,
    onPasteWithMode,
    onApplyUnderlineStyle,
    onApplyTextEffect,
    onInsertNumberingStyle,
    onSelectObjects,
    onOpenAcademicTools,
    onOpenFontModal,
    onApplyCoverPreset,
    onOpenIsometricAssets,
    onCaptureScreenshot,
    onInsertTextFromFile,
    onSaveDesignDefault,
    onArrangeMedia,
    selectionPaneOpen = false,
    onToggleSelectionPane,
    onAddTextTocLevel,
    onNextFootnote,
    onOpenManageSources,
    onOpenIndexGlossary,
    onOpenEnvelopeLabel,
    onInsertAddressBlock,
    onInsertGreetingLine,
    onHighlightMergeFields,
    onCheckMailMergeErrors,
    onOpenThesaurus,
    onOpenTranslate,
    restrictEditing = false,
    onToggleRestrictEditing,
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
    onOpenFeedback,
    onOpenAbout,
  } = props;

  // Classic (2-3 row stacked) vs Simplified (1-row compact), persisted to localStorage.
  const [desktopRibbonMode, setDesktopRibbonMode] = useState<'classic' | 'simplified'>(() => {
    if (typeof window === 'undefined') return 'classic';
    return window.localStorage.getItem(RIBBON_MODE_STORAGE_KEY) === 'simplified' ? 'simplified' : 'classic';
  });
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e: MediaQueryListEvent) => setIsCompactViewport(e.matches);
    setIsCompactViewport(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const toggleRibbonMode = () => {
    setDesktopRibbonMode((prev) => {
      const next = prev === 'classic' ? 'simplified' : 'classic';
      try {
        window.localStorage.setItem(RIBBON_MODE_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const isClassic = !isCompactViewport && desktopRibbonMode === 'classic';

  const [openPopover, setOpenPopover] = useState<PopoverKind>(null);
  const [popoverAnchor, setPopoverAnchor] = useState<HTMLElement | null>(null);
  const [customWatermark, setCustomWatermark] = useState(pageSetup.watermarkText || '');
  const [gridHover, setGridHover] = useState<{ rows: number; cols: number }>({ rows: 3, cols: 3 });
  const [activeFontColor, setActiveFontColor] = useState<string>('#C00000');
  const [activeHighlightColor, setActiveHighlightColor] = useState<string>('#FFFF00');
  const [customHexInput, setCustomHexInput] = useState<string>('#0B57D0');
  const ribbonRef = useRef<HTMLDivElement | null>(null);

  const normalizeHexColor = (raw: string): string | null => {
    const cleaned = raw.trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
      return `#${cleaned.split('').map((c) => c + c).join('').toUpperCase()}`;
    }
    if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
      return `#${cleaned.toUpperCase()}`;
    }
    return null;
  };

  const applyFontColor = (hex: string) => {
    const normalized = normalizeHexColor(hex) || '#000000';
    setActiveFontColor(normalized);
    setCustomHexInput(normalized);
    onExecCommand('foreColor', normalized);
    closePopover();
  };

  const applyHighlightColor = (color: string) => {
    setActiveHighlightColor(color);
    onExecCommand('hiliteColor', color);
    closePopover();
  };

  const closePopover = () => {
    setOpenPopover(null);
    setPopoverAnchor(null);
  };

  const togglePopover = (kind: Exclude<PopoverKind, null>, anchor: HTMLElement) => {
    if (openPopover === kind) {
      closePopover();
    } else {
      setOpenPopover(kind);
      setPopoverAnchor(anchor);
    }
  };

  useEffect(() => {
    setCustomWatermark(pageSetup.watermarkText || '');
  }, [pageSetup.watermarkText]);

  useEffect(() => {
    const closeOnOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-ribbon-popover="true"]')) return;
      if (ribbonRef.current && target && !ribbonRef.current.contains(target)) {
        closePopover();
      }
    };
    const closeOnEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePopover();
    };
    document.addEventListener('mousedown', closeOnOutside);
    document.addEventListener('keydown', closeOnEsc);
    return () => {
      document.removeEventListener('mousedown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEsc);
    };
  }, []);

  const tabs: Array<{ id: RibbonTab; label: string; isFile?: boolean }> = [
    { id: 'file', label: 'File', isFile: true },
    { id: 'home', label: 'Beranda' },
    { id: 'insert', label: 'Sisipkan' },
    { id: 'design', label: 'Desain' },
    { id: 'layout', label: 'Tata Letak' },
    { id: 'references', label: 'Referensi' },
    { id: 'mailings', label: 'Surat' },
    { id: 'review', label: 'Tinjauan' },
    { id: 'view', label: 'Tampilan' },
    { id: 'help', label: 'Bantuan' },
  ];

  const isMarginEqual = (a: PageMarginsCm, b: PageMarginsCm) =>
    Math.abs(a.top - b.top) < 0.05 &&
    Math.abs(a.left - b.left) < 0.05 &&
    Math.abs(a.bottom - b.bottom) < 0.05 &&
    Math.abs(a.right - b.right) < 0.05;

  const activeStyleMeta = VISUAL_STYLES.find((s) => s.id === activeVisualStyle) || VISUAL_STYLES[0];

  const clampNum = (raw: string, min: number, max: number) => {
    const parsed = parseFloat(raw);
    if (!Number.isFinite(parsed)) return min;
    return Math.min(max, Math.max(min, parsed));
  };

  return (
    <div
      ref={ribbonRef}
      className="no-print relative shrink-0 bg-[var(--m3-surface)] border-b border-[var(--m3-outline-variant)] z-20"
    >
      {/* Row 1: Tab Strip + Unified View Pill */}
      <div className="px-3 sm:px-4 h-9 flex items-center justify-between gap-2 border-b border-[var(--m3-outline-variant)]/70 min-w-0">
        <div
          role="tablist"
          aria-label="Tab Ribbon Editor"
          className="flex items-center gap-0.5 min-w-0 flex-1 overflow-x-auto no-scrollbar h-full"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  onSelectTab(tab.id);
                  closePopover();
                }}
                className={`relative h-9 px-2.5 text-xs whitespace-nowrap cursor-pointer transition-colors flex items-center shrink-0 ${
                  tab.isFile
                    ? isActive
                      ? 'font-bold text-[var(--m3-primary)] bg-[var(--m3-secondary-container)]/55'
                      : 'font-bold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)]/40'
                    : isActive
                      ? 'font-semibold text-[var(--m3-primary)]'
                      : 'font-semibold text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-low)]'
                }`}
              >
                {tab.label}
                {tab.id === 'review' && openCommentCount > 0 && (
                  <span className="ml-1 inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-[10px] font-bold tabular-nums">
                    {openCommentCount}
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-1.5 right-1.5 h-[2.5px] rounded-t-full bg-[var(--m3-primary)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Right Unified View Controls */}
        <div className="hidden lg:flex items-center shrink-0">
          <div
            role="group"
            aria-label="Kontrol Tampilan Kertas dan Penggaris"
            className="inline-flex items-center p-0.5 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode('single')}
              aria-pressed={viewMode === 'single'}
              className={`m3-tactile h-6 px-2 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                viewMode === 'single'
                  ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                  : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
              }`}
            >
              <FileText className="w-3 h-3" />
              <span>Fokus</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('all')}
              aria-pressed={viewMode === 'all'}
              className={`m3-tactile h-6 px-2 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                viewMode === 'all'
                  ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                  : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>Semua</span>
            </button>
            <span aria-hidden="true" className="h-3.5 w-px bg-[var(--m3-outline-variant)] mx-0.5" />
            <button
              type="button"
              onClick={onToggleRulers}
              aria-pressed={showRulers}
              title={showRulers ? 'Sembunyikan Penggaris (Ruler)' : 'Tampilkan Penggaris (Ruler)'}
              aria-label="Toggle Penggaris"
              className={`m3-tactile h-6 px-2 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                showRulers
                  ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                  : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
              }`}
            >
              <Ruler className="w-3 h-3" />
              <span>Penggaris</span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Classic 2-3 Row Stacked Ribbon OR Simplified 1-Row Strip */}
      <div className="relative bg-[var(--m3-surface-container)]">
        <div
          key={`${activeTab}-${isClassic ? 'classic' : 'simple'}`}
          role="toolbar"
          aria-label={`Toolbar ${tabs.find((t) => t.id === activeTab)?.label || ''}`}
          className={`m3-ribbon-enter px-2.5 sm:px-3.5 pr-9 flex flex-nowrap overflow-x-auto no-scrollbar ${
            isClassic ? 'h-auto min-h-[106px] pt-1.5 pb-2 items-stretch gap-0' : 'h-12 items-center gap-1'
          }`}
        >
          {/* ================= CLASSIC 2-3 ROW RIBBON ================= */}
          {isClassic && (
            <>
              {/* 1. FILE (Classic) */}
              {activeTab === 'file' && (
                <>
                  <RibbonGroup label="Dokumen Baru">
                    <BigBtn title="Dokumen Kosong Baru" label="Kosong" icon={<FilePlus2 className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onNewBlankDocument} />
                    <BigBtn title="Baru dari Galeri Preset Akademik" label="Dari Preset" icon={<FolderOpen className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenTemplates} />
                  </RibbonGroup>
                  <RibbonGroup label="Buka & Simpan">
                    <BigBtn
                      title="Buka atau Impor file .docx, .md, .txt, .json"
                      label={isImporting ? 'Mengimpor...' : 'Buka / Impor'}
                      primary
                      disabled={isImporting}
                      icon={<FileUp className="w-5 h-5" />}
                      onClick={onTriggerImportFile}
                    />
                    <BigBtn title="Simpan proyek ke berkas .JSON" label="Simpan .JSON" icon={<FileJson className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onSaveProjectJson} />
                  </RibbonGroup>
                  <RibbonGroup label="Ekspor">
                    <BigBtn title="Unduh Microsoft Word (.DOCX)" label=".DOCX" disabled={isExporting} icon={<Download className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onExportDocx} />
                    <BigBtn title="Cetak atau Simpan PDF" label="Cetak PDF" icon={<Printer className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onPrintPdf} />
                    <div className="flex flex-col gap-0.5">
                      <StackBtn title="Unduh Markdown (.MD)" label="Ekspor .MD" icon={<FileCode2 className="w-3.5 h-3.5" />} onClick={onExportMarkdown} />
                      <StackBtn title="Salin Seluruh Teks Polos" label="Salin Teks" icon={<Copy className="w-3.5 h-3.5" />} onClick={onCopyPlainText} />
                    </div>
                  </RibbonGroup>
                  <RibbonGroup label="Informasi">
                    <BigBtn title="Info Statistik & Ringkasan Dokumen" label="Statistik" icon={<BarChart2 className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onShowStatsSummary} />
                    {onOpenDocProperties && (
                      <BigBtn title="Properti Metadata Dokumen" label="Properti" icon={<Info className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenDocProperties} />
                    )}
                  </RibbonGroup>
                </>
              )}

              {/* 2. BERANDA / HOME (Classic 2-3 Rows) */}
              {activeTab === 'home' && (
                <>
                  {/* Clipboard: Big Paste + 3 stacked Cut/Copy/Format Painter */}
                  <RibbonGroup label="Clipboard">
                    <BigBtn
                      title="Tempel (Paste / Opsi Tempel)"
                      label="Tempel"
                      hasChevron
                      disabled={disabledFormatting}
                      active={openPopover === 'pasteMode'}
                      icon={<Clipboard className="w-5 h-5 text-[var(--m3-primary)]" />}
                      onClick={(e) => togglePopover('pasteMode', e.currentTarget)}
                    />
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Potong (Ctrl+X)" label="Potong" disabled={disabledFormatting} icon={<Scissors className="w-3 h-3" />} onClick={onClipboardCut} />
                      <StackBtn title="Salin (Ctrl+C)" label="Salin" disabled={disabledFormatting} icon={<Copy className="w-3 h-3" />} onClick={onClipboardCopy} />
                      <StackBtn title="Format Painter" label="Painter" disabled={disabledFormatting} active={formatPainterActive} icon={<Paintbrush className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onToggleFormatPainter} />
                    </div>
                  </RibbonGroup>

                  {/* Font: 2 Symmetrical Stacked Rows (Locked h-7 controls, flush left & right alignment) */}
                  <RibbonGroup label="Font">
                    <div className="flex flex-col justify-between h-[62px]">
                      {/* Row 1: Font Family (144px), Size (54px), A▲, A▼, Aa▼, Clear Formatting */}
                      <div className="flex items-center gap-1 h-7">
                        <button
                          type="button"
                          aria-label="Jenis Huruf"
                          aria-haspopup="listbox"
                          aria-expanded={openPopover === 'fontFamily'}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(e) => togglePopover('fontFamily', e.currentTarget)}
                          className={`m3-tactile h-7 w-[144px] px-2 rounded-md border flex items-center justify-between gap-1 text-[11px] font-semibold cursor-pointer box-border ${
                            openPopover === 'fontFamily'
                              ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)]'
                              : 'bg-[var(--m3-surface)] border-[var(--m3-outline-variant)] hover:bg-[var(--m3-surface-container-high)]'
                          }`}
                        >
                          <span className="truncate">{pageSetup.defaultFontFamily}</span>
                          <ChevronDown className="w-3 h-3 opacity-70 shrink-0" />
                        </button>
                        <button
                          type="button"
                          aria-label="Ukuran Huruf"
                          aria-haspopup="listbox"
                          aria-expanded={openPopover === 'fontSize'}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(e) => togglePopover('fontSize', e.currentTarget)}
                          className={`m3-tactile h-7 w-[54px] px-1.5 rounded-md border flex items-center justify-between gap-0.5 text-[11px] font-mono tabular-nums font-semibold cursor-pointer box-border ${
                            openPopover === 'fontSize'
                              ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)]'
                              : 'bg-[var(--m3-surface)] border-[var(--m3-outline-variant)] hover:bg-[var(--m3-surface-container-high)]'
                          }`}
                        >
                          <span>{pageSetup.defaultFontSizePt}</span>
                          <ChevronDown className="w-2.5 h-2.5 opacity-70 shrink-0" />
                        </button>
                        <MiniBtn title="Perbesar Font (+1pt)" className="w-7 px-0" onClick={() => onStepFontSize('up')}>
                          <span className="font-serif font-bold text-[12px] leading-none">
                            A<sup className="text-[7px] text-[var(--m3-primary)]">▲</sup>
                          </span>
                        </MiniBtn>
                        <MiniBtn title="Perkecil Font (-1pt)" className="w-7 px-0" onClick={() => onStepFontSize('down')}>
                          <span className="font-serif font-bold text-[10.5px] leading-none">
                            A<sup className="text-[7px] text-[var(--m3-primary)]">▼</sup>
                          </span>
                        </MiniBtn>
                        <MiniBtn title="Ubah Kapitalisasi (Aa)" className="w-9 px-1" disabled={disabledFormatting} active={openPopover === 'caseMenu'} onClick={(e) => togglePopover('caseMenu', e.currentTarget)}>
                          <CaseSensitive className="w-3.5 h-3.5" />
                          <ChevronDown className="w-2.5 h-2.5 opacity-70" />
                        </MiniBtn>
                        <MiniBtn title="Hapus Semua Format (Clear Formatting)" className="w-7 px-0" disabled={disabledFormatting} onClick={onClearFormatting}>
                          <RemoveFormatting className="w-3.5 h-3.5" />
                        </MiniBtn>
                      </div>

                      {/* Row 2: B, I, U▼, S, x₂, x², Efek Teks▼, Highlight▼, Warna Huruf▼ (flush with Row 1 width) */}
                      <div className="flex items-center justify-between gap-1 h-7 w-full">
                        <MiniBtn title="Tebal (Ctrl+B)" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.bold} onClick={() => onExecCommand('bold')}>
                          <Bold className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Miring (Ctrl+I)" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.italic} onClick={() => onExecCommand('italic')}>
                          <Italic className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Garis Bawah & Gaya Garis Bawah" className="w-9 px-1" disabled={disabledFormatting} active={activeFormats.underline || openPopover === 'underlineStyle'} onClick={(e) => togglePopover('underlineStyle', e.currentTarget)}>
                          <Underline className="w-3.5 h-3.5" />
                          <ChevronDown className="w-2.5 h-2.5 opacity-70" />
                        </MiniBtn>
                        <MiniBtn title="Coret (Strikethrough)" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.strikeThrough} onClick={() => onExecCommand('strikeThrough')}>
                          <Strikethrough className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Subscript (x₂)" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.subscript} onClick={() => onExecCommand('subscript')}>
                          <Subscript className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Superscript (x²)" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.superscript} onClick={() => onExecCommand('superscript')}>
                          <Superscript className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Efek Teks & Tipografi (15 Gaya)" className="w-9 px-1" disabled={disabledFormatting} active={openPopover === 'textEffects'} onClick={(e) => togglePopover('textEffects', e.currentTarget)}>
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
                        <MiniBtn title="Warna Sorot (Highlight)" className="w-10 px-1" disabled={disabledFormatting} active={openPopover === 'highlight'} onClick={(e) => togglePopover('highlight', e.currentTarget)}>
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
                        <MiniBtn title={`Warna Huruf (${activeFontColor})`} className="w-10 px-1" disabled={disabledFormatting} active={openPopover === 'textColor'} onClick={(e) => togglePopover('textColor', e.currentTarget)}>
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

                  {/* Paragraf: 2 Symmetrical Stacked Rows (Locked h-7 controls, flush left & right alignment) */}
                  <RibbonGroup label="Paragraf">
                    <div className="flex flex-col justify-between h-[62px]">
                      {/* Row 1: Bullets, Numbering▼, Multilevel, Decrease/Increase Indent, 1.27, Sort A-Z▼, ¶ */}
                      <div className="flex items-center justify-between gap-1 h-7 w-full">
                        <MiniBtn title="Daftar Poin (Bullets)" className="w-7 px-0" disabled={disabledFormatting} onClick={() => onExecCommand('insertUnorderedList')}>
                          <List className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Daftar Bernomor (1., a., A., I., i.)" className="w-9 px-1" disabled={disabledFormatting} active={openPopover === 'numberingStyle'} onClick={(e) => togglePopover('numberingStyle', e.currentTarget)}>
                          <ListOrdered className="w-3.5 h-3.5" />
                          <ChevronDown className="w-2.5 h-2.5 opacity-70" />
                        </MiniBtn>
                        <MiniBtn title="Daftar Bertingkat (Multilevel 1., 1.1)" className="w-7 px-0" disabled={disabledFormatting} onClick={onInsertMultilevelList}>
                          <ListTree className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Kurangi Indentasi" className="w-7 px-0" disabled={disabledFormatting} onClick={() => onExecCommand('outdent')}>
                          <IndentDecrease className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Tambah Indentasi" className="w-7 px-0" disabled={disabledFormatting} onClick={() => onExecCommand('indent')}>
                          <IndentIncrease className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="First-Line Indent 1,27 cm" className="w-9 px-1" disabled={disabledFormatting} onClick={onToggleFirstLineIndent}>
                          <span className="font-mono text-[9.5px] font-bold text-[var(--m3-primary)]">1,27</span>
                        </MiniBtn>
                        <MiniBtn title="Urutkan Paragraf (Sort A-Z / Z-A)" className="w-7 px-0" disabled={disabledFormatting} active={openPopover === 'sortMenu'} onClick={(e) => togglePopover('sortMenu', e.currentTarget)}>
                          <ArrowDownAZ className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Tampilkan / Sembunyikan Tanda Paragraf (¶)" className="w-7 px-0" active={showPilcrow} onClick={onTogglePilcrow}>
                          <Pilcrow className="w-3.5 h-3.5" />
                        </MiniBtn>
                      </div>

                      {/* Row 2: Left, Center, Right, Justify, Line Spacing▼, Shading▼, Borders▼ */}
                      <div className="flex items-center justify-between gap-1 h-7 w-full">
                        <MiniBtn title="Rata Kiri" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.align === 'left'} onClick={() => onExecCommand('justifyLeft')}>
                          <AlignLeft className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Rata Tengah" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.align === 'center'} onClick={() => onExecCommand('justifyCenter')}>
                          <AlignCenter className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Rata Kanan" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.align === 'right'} onClick={() => onExecCommand('justifyRight')}>
                          <AlignRight className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Rata Kiri-Kanan (Justify)" className="w-7 px-0" disabled={disabledFormatting} active={activeFormats.align === 'justify'} onClick={() => onExecCommand('justifyFull')}>
                          <AlignJustify className="w-3.5 h-3.5" />
                        </MiniBtn>
                        <MiniBtn title="Spasi Baris" className="min-w-[44px] px-1.5" active={openPopover === 'lineSpacing'} onClick={(e) => togglePopover('lineSpacing', e.currentTarget)}>
                          <span className="font-mono text-[10.5px]">{pageSetup.defaultLineSpacing}</span>
                          <ChevronDown className="w-2.5 h-2.5 opacity-70" />
                        </MiniBtn>
                        <MiniBtn title="Shading Latar Paragraf" className="w-9 px-1" disabled={disabledFormatting} active={openPopover === 'shading'} onClick={(e) => togglePopover('shading', e.currentTarget)}>
                          <PaintBucket className="w-3.5 h-3.5" />
                          <ChevronDown className="w-2.5 h-2.5 opacity-70" />
                        </MiniBtn>
                        <MiniBtn title="Garis Batas Paragraf (Borders)" className="w-9 px-1" disabled={disabledFormatting} active={openPopover === 'borders'} onClick={(e) => togglePopover('borders', e.currentTarget)}>
                          <SquareDashedBottom className="w-3.5 h-3.5" />
                          <ChevronDown className="w-2.5 h-2.5 opacity-70" />
                        </MiniBtn>
                      </div>
                    </div>
                  </RibbonGroup>

                  {/* Styles: Compact Inline 3-Card Visual Gallery + Expand Dropdown */}
                  <RibbonGroup label="Styles">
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
                            <div className={`${st.previewClass} truncate w-full`}>{st.preview}</div>
                            <div className="text-[9.5px] font-medium text-[var(--m3-on-surface-variant)] truncate w-full mt-0.5">
                              {st.label}
                            </div>
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        title="Lihat Semua Styles (9 Gaya)"
                        aria-label="Ekspansi Galeri Styles Penuh"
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

                  {/* Sunting (Editing): 3-Row Vertical Stack (Cari, Ganti, Pilih▼) */}
                  <RibbonGroup label="Sunting">
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Cari Teks (Ctrl+F)" label="Cari" icon={<Search className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onToggleFindReplace} />
                      <StackBtn title="Cari & Ganti (Ctrl+H)" label="Ganti" icon={<Replace className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onToggleFindReplace} />
                      <StackBtn title="Pilih (Select All / Objects)" label="Pilih" hasChevron disabled={disabledFormatting} active={openPopover === 'selectMenu'} icon={<CheckCheck className="w-3 h-3" />} onClick={(e) => togglePopover('selectMenu', e.currentTarget)} />
                    </div>
                  </RibbonGroup>

                  {/* Alat Akademik */}
                  {onOpenAcademicTools && (
                    <RibbonGroup label="Akademik">
                      <BigBtn
                        title="Alat Akademik (Validator 4-4-3-3, Outline Otomatis, Terbilang & Romawi)"
                        label="Akademik"
                        icon={<GraduationCap className="w-5 h-5 text-[var(--m3-primary)]" />}
                        onClick={onOpenAcademicTools}
                      />
                    </RibbonGroup>
                  )}
                </>
              )}

              {/* 3. SISIPKAN / INSERT (Classic 2-3 Rows) */}
              {activeTab === 'insert' && (
                <>
                  <RibbonGroup label="Halaman">
                    <BigBtn title="Galeri Cover Page" label="Cover" hasChevron active={openPopover === 'coverGallery'} icon={<FileText className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('coverGallery', e.currentTarget)} />
                    <div className="flex flex-col justify-center gap-0.5">
                      <StackBtn title="Sisipkan Halaman Kosong" label="Hal. Kosong" disabled={disabledFormatting} icon={<FilePlus className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onInsertBlankPage} />
                      <StackBtn title="Pemisah Halaman (Ctrl+Enter)" label="Page Break" disabled={disabledFormatting} icon={<SeparatorHorizontal className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onInsertPageBreak} />
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Tabel">
                    <BigBtn title="Sisipkan Tabel (Grid 10×8)" label="Tabel" hasChevron disabled={disabledFormatting} active={openPopover === 'tableGrid'} icon={<Table2 className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('tableGrid', e.currentTarget)} />
                  </RibbonGroup>

                  <RibbonGroup label="Ilustrasi">
                    <BigBtn title="Sisipkan Gambar" label="Gambar" disabled={disabledFormatting} icon={<ImagePlus className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenInsertImage} />
                    <BigBtn title="Galeri Shapes SVG" label="Bentuk" hasChevron disabled={disabledFormatting} active={openPopover === 'shapes'} icon={<Shapes className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('shapes', e.currentTarget)} />
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Galeri Ikon Vektor SVG" label="Ikon Vektor" disabled={disabledFormatting} icon={<Sparkles className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertIcon} />
                      <StackBtn title="SmartArt Diagram Builder" label="SmartArt" disabled={disabledFormatting} icon={<Network className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertSmartArt} />
                      <StackBtn title="Generator Grafik SVG" label="Grafik" disabled={disabledFormatting} icon={<BarChart3 className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertChart} />
                    </div>
                    <div className="flex flex-col justify-between h-[62px]">
                      {onOpenIsometricAssets && (
                        <StackBtn title="3D / Vektor Aset Isometrik" label="3D Aset" disabled={disabledFormatting} icon={<Boxes className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenIsometricAssets} />
                      )}
                      {onCaptureScreenshot && (
                        <StackBtn title="Tangkap Layar / Screenshot" label="Screenshot" disabled={disabledFormatting} icon={<Camera className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onCaptureScreenshot} />
                      )}
                      <StackBtn title="Kartu Video Online" label="Video" disabled={disabledFormatting} icon={<Video className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertVideo} />
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Tautan & Komentar">
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Sisipkan Hyperlink (Ctrl+K)" label="Hyperlink" disabled={disabledFormatting} icon={<Link2 className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertHyperlink} />
                      <StackBtn title="Penanda Bagian (Bookmark)" label="Bookmark" disabled={disabledFormatting} icon={<Bookmark className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertBookmark} />
                      <StackBtn title="Rujuk Silang (Cross-Reference)" label="Rujuk Silang" disabled={disabledFormatting} icon={<GitCompareArrows className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenCrossReference} />
                    </div>
                    <BigBtn title="Komentar Baru" label="Komentar" icon={<MessageSquarePlus className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenNewComment} />
                  </RibbonGroup>

                  <RibbonGroup label="Header & Footer">
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Edit Header Halaman" label="Header" icon={<PanelTop className="w-3 h-3" />} onClick={onFocusHeader} />
                      <StackBtn title="Edit Footer Halaman" label="Footer" icon={<PanelBottom className="w-3 h-3" />} onClick={onFocusFooter} />
                      <StackBtn title="Format & Posisi Nomor Halaman" label="No. Hal." hasChevron active={openPopover === 'pageNum'} icon={<Hash className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('pageNum', e.currentTarget)} />
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Teks & TTD">
                    <BigBtn title="Sisipkan Kotak Teks" label="Kotak Teks" disabled={disabledFormatting} icon={<TextQuote className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onInsertTextBox} />
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Quick Parts Akademik" label="Quick Parts" hasChevron disabled={disabledFormatting} active={openPopover === 'quickParts'} icon={<FilePlus2 className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('quickParts', e.currentTarget)} />
                      <StackBtn title="WordArt (6 Gaya)" label="WordArt" hasChevron disabled={disabledFormatting} active={openPopover === 'wordArt'} icon={<Wand2 className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('wordArt', e.currentTarget)} />
                      <StackBtn title="Drop Cap Awal Paragraf" label="Drop Cap" disabled={disabledFormatting} icon={<Type className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onToggleDropCap} />
                    </div>
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Garis Tanda Tangan Resmi" label="Garis TTD" disabled={disabledFormatting} icon={<UserCheck className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenSignatureLine} />
                      <StackBtn title="Kanvas TTD Digital (eSignature)" label="TTD Digital" disabled={disabledFormatting} icon={<PenTool className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenESignature} />
                      <div className="flex items-center gap-0.5">
                        <StackBtn title="Tanggal Hari Ini" label="Tgl" disabled={disabledFormatting} icon={<CalendarDays className="w-3 h-3" />} onClick={onInsertCurrentDate} />
                        {onInsertTextFromFile && (
                          <StackBtn title="Objek: Sisip Teks dari File" label="Objek" disabled={disabledFormatting} icon={<FileInput className="w-3 h-3" />} onClick={onInsertTextFromFile} />
                        )}
                      </div>
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Simbol">
                    <BigBtn title="Sisipkan Rumus Matematika" label="Rumus" disabled={disabledFormatting} icon={<Sigma className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenInsertEquation} />
                    <BigBtn title="Sisipkan Simbol & Transliterasi Arab" label="Simbol" hasChevron disabled={disabledFormatting} active={openPopover === 'symbol'} icon={<Omega className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('symbol', e.currentTarget)} />
                  </RibbonGroup>
                </>
              )}

              {/* 4. DESAIN / DESIGN (Classic) */}
              {activeTab === 'design' && (
                <>
                  <RibbonGroup label="Format Dokumen">
                    <div className="flex items-center gap-1">
                      {STYLE_SETS.map((set) => {
                        const isActiveStyle =
                          (set.id === 'academic-classic' && pageSetup.defaultFontFamily === 'Times New Roman') ||
                          (set.id === 'modern-clean' && pageSetup.defaultFontFamily === 'Calibri') ||
                          (set.id === 'journal-garamond' && pageSetup.defaultFontFamily === 'Garamond') ||
                          (set.id === 'tech-report' && pageSetup.defaultFontFamily === 'Arial');
                        return (
                          <button
                            key={set.id}
                            type="button"
                            title={`${set.label}: ${set.desc}`}
                            aria-pressed={isActiveStyle}
                            onClick={() => onApplyStyleSet(set.id)}
                            className={`m3-tactile w-20 h-[62px] rounded-xl overflow-hidden flex flex-col border cursor-pointer shrink-0 box-border ${
                              isActiveStyle
                                ? 'border-[var(--m3-primary)] ring-2 ring-[var(--m3-primary)]/25'
                                : 'border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)]/70'
                            }`}
                          >
                            <div style={{ fontFamily: set.fontFamily }} className="flex-1 w-full bg-white px-1.5 pt-1 flex flex-col overflow-hidden border-b border-slate-200">
                              <div className={`text-[8px] font-bold leading-none text-slate-900 truncate ${set.titleAlign === 'center' ? 'text-center' : 'text-left'}`}>JUDUL</div>
                              <div style={{ color: set.accentHex }} className="text-[6.5px] font-bold leading-tight mt-0.5 truncate">1.1 Sub-bab</div>
                              <div className={`mt-1 flex flex-col ${set.lineGapClass}`}>
                                <span className="block h-[2px] w-full rounded-full bg-slate-300" />
                                <span className="block h-[2px] w-[75%] rounded-full bg-slate-200" />
                              </div>
                            </div>
                            <div className={`h-[16px] w-full px-1 flex items-center justify-center text-[9px] font-semibold truncate ${isActiveStyle ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'bg-[var(--m3-surface)]'}`}>
                              {set.shortLabel}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Warna & Spasi">
                    <div className="flex flex-col justify-center gap-1.5">
                      <div className="flex items-center gap-1">
                        {(Object.keys(DOC_ACCENT_HEX) as DocAccentColor[]).map((key) => {
                          const info = DOC_ACCENT_HEX[key];
                          const active = (pageSetup.docAccentColor || 'ocean') === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              title={`Warna Aksen: ${info.label}`}
                              aria-label={`Warna Aksen ${info.label}`}
                              onClick={() => onUpdatePageSetup({ docAccentColor: key })}
                              className={`w-4 h-4 rounded-full border-2 cursor-pointer ${active ? 'border-[var(--m3-on-surface)] scale-110' : 'border-black/15'}`}
                              style={{ backgroundColor: info.primary }}
                            />
                          );
                        })}
                      </div>
                      <div className="inline-flex items-center rounded-md border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] overflow-hidden h-[22px]">
                        {(
                          [
                            { label: 'No', line: 1.0, after: 0 },
                            { label: '1.15', line: 1.15, after: 4 },
                            { label: '1.5', line: 1.5, after: 6 },
                            { label: '2.0', line: 2.0, after: 10 },
                          ] as const
                        ).map((preset, idx) => {
                          const active = Math.abs(pageSetup.defaultLineSpacing - preset.line) < 0.04;
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => onUpdatePageSetup({ defaultLineSpacing: preset.line, paragraphSpacingAfterPt: preset.after })}
                              className={`h-full px-1.5 text-[10px] font-semibold cursor-pointer ${idx > 0 ? 'border-l border-[var(--m3-outline-variant)]' : ''} ${active ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container-high)]'}`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="flex flex-col justify-center gap-1">
                      <StackBtn title="Efek Visual Shapes & SmartArt" label="Effects" hasChevron active={openPopover === 'shapeEffects'} icon={<Sparkles className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('shapeEffects', e.currentTarget)} />
                      {onSaveDesignDefault && (
                        <StackBtn title="Simpan sebagai Desain Default" label="Set Default" icon={<Check className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onSaveDesignDefault} />
                      )}
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Latar Halaman">
                    <BigBtn title="Watermark Halaman" label="Watermark" hasChevron active={Boolean(pageSetup.watermarkText) || openPopover === 'watermark'} icon={<Stamp className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('watermark', e.currentTarget)} />
                    <BigBtn title="Warna Halaman" label="Warna Hal." hasChevron active={(pageSetup.pageColor && pageSetup.pageColor !== 'white') || openPopover === 'pageColor'} icon={<PaintBucket className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('pageColor', e.currentTarget)} />
                    <BigBtn title="Batas Halaman (Page Borders)" label="Batas Hal." hasChevron active={(pageSetup.pageBorder && pageSetup.pageBorder !== 'none') || openPopover === 'pageBorder'} icon={<SquareSquare className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('pageBorder', e.currentTarget)} />
                  </RibbonGroup>

                  <RibbonGroup label="Template & Metadata">
                    <BigBtn title="Form Metadata Otomatis" label="Metadata" primary={templatePanelOpen} icon={<Wand2 className={`w-5 h-5 ${templatePanelOpen ? '' : 'text-[var(--m3-primary)]'}`} />} onClick={onToggleTemplatePanel} />
                    <BigBtn title="Galeri Preset Dokumen" label="Preset" icon={<FolderOpen className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenTemplates} />
                    <BigBtn title="Lompat Cepat Bagian Akademik" label="Lompat" hasChevron active={openPopover === 'quickJump'} icon={<BookOpenCheck className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('quickJump', e.currentTarget)} />
                  </RibbonGroup>
                </>
              )}

              {/* 5. TATA LETAK / LAYOUT (Classic) */}
              {activeTab === 'layout' && (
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
                          className="h-7 rounded-md bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] px-1.5 text-[11px] font-semibold cursor-pointer"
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
                    <div className="flex flex-col justify-center gap-1 text-[10.5px] font-semibold text-[var(--m3-on-surface-variant)]">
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
              )}

              {/* 6. REFERENSI / REFERENCES (Classic) */}
              {activeTab === 'references' && (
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
                        className="h-[22px] rounded-md bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] px-1.5 text-[10.5px] font-semibold cursor-pointer"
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
              )}

              {/* 7. SURAT / MAILINGS (Classic) */}
              {activeTab === 'mailings' && (
                <>
                  {onOpenEnvelopeLabel && (
                    <RibbonGroup label="Buat">
                      <BigBtn title="Template Amplop Resmi" label="Amplop" disabled={disabledFormatting} icon={<Mail className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={() => onOpenEnvelopeLabel('envelope')} />
                      <BigBtn title="Label Alamat Massal" label="Label" disabled={disabledFormatting} icon={<Tag className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={() => onOpenEnvelopeLabel('label')} />
                    </RibbonGroup>
                  )}
                  <RibbonGroup label="Mulai Mail Merge">
                    <BigBtn title="Kelola Penerima atau Impor CSV" label={`Penerima (${mailMergeCount})`} primary icon={<Users className="w-5 h-5" />} onClick={onOpenMailMergeModal} />
                  </RibbonGroup>
                  <RibbonGroup label="Tulis & Sisipkan Field">
                    <BigBtn title="Sisipkan Field Merge" label="Insert Field" hasChevron disabled={disabledFormatting} active={openPopover === 'mergeField'} icon={<Mail className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('mergeField', e.currentTarget)} />
                    <div className="flex flex-col justify-between h-[62px]">
                      {onHighlightMergeFields && <StackBtn title="Sorot Field Merge" label="Highlight Fields" icon={<Highlighter className="w-3 h-3 text-amber-600" />} onClick={onHighlightMergeFields} />}
                      {onInsertAddressBlock && <StackBtn title="Sisipkan Blok Alamat" label="Address Block" disabled={disabledFormatting} onClick={onInsertAddressBlock} />}
                      {onInsertGreetingLine && <StackBtn title="Sisipkan Baris Salam" label="Greeting Line" disabled={disabledFormatting} onClick={onInsertGreetingLine} />}
                    </div>
                    {onOpenEnvelopeLabel && (
                      <BigBtn title="Aturan If...Then...Else" label="Rules" disabled={disabledFormatting} icon={<SlidersHorizontal className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={() => onOpenEnvelopeLabel('rules')} />
                    )}
                  </RibbonGroup>
                  <RibbonGroup label="Pratinjau Hasil">
                    <BigBtn title="Pratinjau Hasil Mail Merge" label="Pratinjau" active={mailMergePreview} icon={<Eye className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onToggleMailMergePreview} />
                    <div className="flex flex-col justify-center gap-1">
                      <div className="flex items-center gap-0.5">
                        <MiniBtn title="Pertama" onClick={() => onNavigateMailMerge('first')}><ChevronFirst className="w-3 h-3" /></MiniBtn>
                        <MiniBtn title="Sebelumnya" onClick={() => onNavigateMailMerge('prev')}><ChevronLeft className="w-3 h-3" /></MiniBtn>
                        <span className="px-1.5 text-[10.5px] font-mono tabular-nums font-bold">{mailMergeCount > 0 ? `${mailMergeIndex + 1}/${mailMergeCount}` : '0/0'}</span>
                        <MiniBtn title="Berikutnya" onClick={() => onNavigateMailMerge('next')}><ChevronRight className="w-3 h-3" /></MiniBtn>
                        <MiniBtn title="Terakhir" onClick={() => onNavigateMailMerge('last')}><ChevronLast className="w-3 h-3" /></MiniBtn>
                      </div>
                      {onCheckMailMergeErrors && (
                        <StackBtn title="Periksa Kesalahan Field" label="Check for Errors" icon={<CheckCheck className="w-3 h-3 text-emerald-700" />} onClick={onCheckMailMergeErrors} />
                      )}
                    </div>
                  </RibbonGroup>
                  <RibbonGroup label="Selesai">
                    <BigBtn title="Cetak / Gabung Semua Penerima" label="Finish & Merge" icon={<Printer className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onPrintAllMailMerge} />
                  </RibbonGroup>
                </>
              )}

              {/* 8. TINJAUAN / REVIEW (Classic) */}
              {activeTab === 'review' && (
                <>
                  <RibbonGroup label="Pemeriksaan">
                    <BigBtn title="Pemeriksa Ejaan & PUEBI" label="Ejaan PUEBI" icon={<SpellCheck className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenSpellCheck} />
                    <div className="flex flex-col justify-center gap-0.5">
                      {onOpenThesaurus && <StackBtn title="Tesaurus & Sinonim" label="Tesaurus" icon={<BookA className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenThesaurus} />}
                      <StackBtn title="Statistik Jumlah Kata" label="Word Count" icon={<BarChart2 className="w-3 h-3" />} onClick={onShowStatsSummary} />
                    </div>
                  </RibbonGroup>
                  <RibbonGroup label="Suara & Bahasa">
                    <BigBtn
                      title={speechStatus === 'speaking' ? 'Jeda Baca Lantang' : 'Baca Lantang (id-ID)'}
                      label={speechStatus === 'speaking' ? 'Jeda' : speechStatus === 'paused' ? 'Lanjut' : 'Read Aloud'}
                      active={speechStatus !== 'idle'}
                      icon={<Volume2 className="w-5 h-5 text-[var(--m3-primary)]" />}
                      onClick={onToggleReadAloud}
                    />
                    {speechStatus !== 'idle' && (
                      <BigBtn title="Hentikan Suara" label="Stop" icon={<VolumeX className="w-5 h-5 text-red-600" />} onClick={onStopReadAloud} />
                    )}
                    {onOpenTranslate && (
                      <BigBtn title="Terjemahkan Teks (ID ↔ EN)" label="Translate" icon={<Languages className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenTranslate} />
                    )}
                  </RibbonGroup>
                  <RibbonGroup label="Komentar">
                    <BigBtn title="Tambahkan Komentar Baru" label="Komentar" icon={<MessageSquarePlus className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenNewComment} />
                    <div className="flex flex-col justify-center gap-0.5">
                      <div className="flex items-center gap-0.5">
                        <MiniBtn title="Komentar Sebelumnya" onClick={() => onNavigateComment('prev')}><ChevronLeft className="w-3 h-3" /></MiniBtn>
                        <MiniBtn title="Komentar Berikutnya" onClick={() => onNavigateComment('next')}><ChevronRight className="w-3 h-3" /></MiniBtn>
                      </div>
                      <StackBtn title="Tampilkan Panel Komentar" label={`Panel (${openCommentCount})`} active={commentsPanelOpen} icon={<MessageSquare className="w-3 h-3" />} onClick={onToggleCommentsPanel} />
                    </div>
                  </RibbonGroup>
                  <RibbonGroup label="Pelacakan & Perubahan">
                    <BigBtn title="Aktif/Nonaktifkan Track Changes" label={`Track: ${trackChangesEnabled ? 'ON' : 'OFF'}`} primary={trackChangesEnabled} icon={<GitCompareArrows className="w-5 h-5" />} onClick={onToggleTrackChanges} />
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Terima Perubahan Terpilih" label="Terima" disabled={disabledFormatting} icon={<Check className="w-3 h-3 text-emerald-700" />} onClick={onAcceptCurrentChange} />
                      <StackBtn title="Tolak Perubahan Terpilih" label="Tolak" disabled={disabledFormatting} icon={<X className="w-3 h-3 text-red-600" />} onClick={onRejectCurrentChange} />
                      <StackBtn title="Tandai Penghapusan" label="Tandai Hapus" disabled={disabledFormatting} icon={<Strikethrough className="w-3 h-3 text-red-600" />} onClick={onMarkTrackedDeletion} />
                    </div>
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Terima Semua Perubahan" label="Terima Semua" disabled={disabledFormatting} icon={<CheckCheck className="w-3 h-3 text-emerald-700" />} onClick={onAcceptAllTrackedChanges} />
                      <StackBtn title="Tolak Semua Perubahan" label="Tolak Semua" disabled={disabledFormatting} icon={<RemoveFormatting className="w-3 h-3 text-red-600" />} onClick={onRejectAllTrackedChanges} />
                      <div className="flex items-center gap-0.5">
                        <StackBtn title="Revisi Sebelumnya" label="Sblm" disabled={disabledFormatting} icon={<ArrowLeft className="w-3 h-3" />} onClick={() => onNavigateTrackedChange('prev')} />
                        <StackBtn title="Revisi Berikutnya" label="Lanjut" disabled={disabledFormatting} icon={<ArrowRight className="w-3 h-3" />} onClick={() => onNavigateTrackedChange('next')} />
                      </div>
                    </div>
                  </RibbonGroup>
                  {onToggleRestrictEditing && (
                    <RibbonGroup label="Lindungi">
                      <BigBtn
                        title={restrictEditing ? 'Buka Kunci Penyuntingan' : 'Restrict Editing (Read-Only)'}
                        label={restrictEditing ? 'Terkunci' : 'Restrict'}
                        active={restrictEditing}
                        icon={restrictEditing ? <Lock className="w-5 h-5 text-amber-600" /> : <Unlock className="w-5 h-5 text-[var(--m3-primary)]" />}
                        onClick={onToggleRestrictEditing}
                      />
                    </RibbonGroup>
                  )}
                </>
              )}

              {/* 9. TAMPILAN / VIEW (Classic) */}
              {activeTab === 'view' && (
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
              )}

              {/* 10. BANTUAN / HELP (Classic) */}
              {activeTab === 'help' && (
                <>
                  <RibbonGroup label="Panduan">
                    <BigBtn title="Daftar Pintasan Keyboard" label="Pintasan" primary icon={<Keyboard className="w-5 h-5" />} onClick={() => onOpenHelp('shortcuts')} />
                    <BigBtn title="Panduan Cepat & Training" label="Panduan" icon={<BookOpen className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={() => onOpenHelp('guide')} />
                  </RibbonGroup>
                  <RibbonGroup label="Dukungan & Info">
                    {onOpenFeedback && <BigBtn title="Umpan Balik & Laporkan Bug" label="Umpan Balik" icon={<MessageSquarePlus className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenFeedback} />}
                    {onOpenAbout && <BigBtn title="Info Aplikasi & Install PWA" label="Info App" icon={<Info className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenAbout} />}
                    <BigBtn title="Statistik Dokumen" label="Statistik" icon={<BarChart2 className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onShowStatsSummary} />
                  </RibbonGroup>
                </>
              )}
            </>
          )}

          {/* ================= SIMPLIFIED 1-ROW RIBBON (Mobile < 768px & Toggle Mode) ================= */}
          {!isClassic && (
            <>
              {activeTab === 'file' && (
                <>
                  <SimpleBtn title="Dokumen Kosong" onClick={onNewBlankDocument}><FilePlus2 className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Kosong</span></SimpleBtn>
                  <SimpleBtn title="Baru dari Preset" onClick={onOpenTemplates}><FolderOpen className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Preset</span></SimpleBtn>
                  <SimpleDivider />
                  <SimpleBtn title="Buka / Impor" disabled={isImporting} onClick={onTriggerImportFile}><FileUp className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>{isImporting ? 'Impor...' : 'Impor'}</span></SimpleBtn>
                  <SimpleBtn title="Simpan .JSON" onClick={onSaveProjectJson}><FileJson className="w-3.5 h-3.5" /><span>.JSON</span></SimpleBtn>
                  <SimpleDivider />
                  <SimpleBtn title="Unduh .DOCX" disabled={isExporting} onClick={onExportDocx}><Download className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>.DOCX</span></SimpleBtn>
                  <SimpleBtn title="Cetak PDF" onClick={onPrintPdf}><Printer className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>PDF</span></SimpleBtn>
                  <SimpleBtn title="Unduh .MD" onClick={onExportMarkdown}><FileCode2 className="w-3.5 h-3.5" /><span>.MD</span></SimpleBtn>
                  <SimpleBtn title="Salin Teks" onClick={onCopyPlainText}><Copy className="w-3.5 h-3.5" /><span>Salin</span></SimpleBtn>
                  <SimpleBtn title="Info Statistik" onClick={onShowStatsSummary}><BarChart2 className="w-3.5 h-3.5" /></SimpleBtn>
                </>
              )}

              {activeTab === 'home' && (
                <>
                  <SimpleBtn title="Tempel (Paste Options)" disabled={disabledFormatting} active={openPopover === 'pasteMode'} onClick={(e) => togglePopover('pasteMode', e.currentTarget)}><Clipboard className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
                  <SimpleBtn title="Potong" disabled={disabledFormatting} onClick={onClipboardCut}><Scissors className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Salin" disabled={disabledFormatting} onClick={onClipboardCopy}><Copy className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Format Painter" disabled={disabledFormatting} active={formatPainterActive} onClick={onToggleFormatPainter}><Paintbrush className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleDivider />
                  <SimpleBtn title="Jenis Huruf" active={openPopover === 'fontFamily'} onClick={(e) => togglePopover('fontFamily', e.currentTarget)}><span className="max-w-[96px] truncate">{pageSetup.defaultFontFamily}</span><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
                  <SimpleBtn title="Ukuran Huruf" active={openPopover === 'fontSize'} onClick={(e) => togglePopover('fontSize', e.currentTarget)}><span className="font-mono">{pageSetup.defaultFontSizePt}pt</span><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
                  <SimpleBtn title="Tebal" disabled={disabledFormatting} active={activeFormats.bold} onClick={() => onExecCommand('bold')}><Bold className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Miring" disabled={disabledFormatting} active={activeFormats.italic} onClick={() => onExecCommand('italic')}><Italic className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Garis Bawah" disabled={disabledFormatting} active={activeFormats.underline} onClick={(e) => togglePopover('underlineStyle', e.currentTarget)}><Underline className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Efek Teks & Tipografi" disabled={disabledFormatting} active={openPopover === 'textEffects'} onClick={(e) => togglePopover('textEffects', e.currentTarget)}>
                    <span className="font-serif font-extrabold text-[13px] leading-none" style={{ color: '#FFFFFF', WebkitTextStroke: '1px var(--m3-primary)' }}>A</span>
                  </SimpleBtn>
                  <SimpleBtn title="Highlight" disabled={disabledFormatting} active={openPopover === 'highlight'} onClick={(e) => togglePopover('highlight', e.currentTarget)}>
                    <span className="flex flex-col items-center leading-none">
                      <Highlighter className="w-3.5 h-3.5" />
                      <span className="w-3.5 h-[2.5px] mt-[1px]" style={{ backgroundColor: activeHighlightColor === 'transparent' ? '#FFFFFF' : activeHighlightColor }} />
                    </span>
                  </SimpleBtn>
                  <SimpleBtn title={`Warna Huruf (${activeFontColor})`} disabled={disabledFormatting} active={openPopover === 'textColor'} onClick={(e) => togglePopover('textColor', e.currentTarget)}>
                    <span className="flex flex-col items-center leading-none">
                      <span className="font-serif font-extrabold text-[12.5px] leading-[11px]">A</span>
                      <span className="w-3.5 h-[3px] mt-[1px]" style={{ backgroundColor: activeFontColor }} />
                    </span>
                  </SimpleBtn>
                  <SimpleBtn title="Hapus Format" disabled={disabledFormatting} onClick={onClearFormatting}><RemoveFormatting className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleDivider />
                  <SimpleBtn title="Rata Kiri" disabled={disabledFormatting} active={activeFormats.align === 'left'} onClick={() => onExecCommand('justifyLeft')}><AlignLeft className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Rata Tengah" disabled={disabledFormatting} active={activeFormats.align === 'center'} onClick={() => onExecCommand('justifyCenter')}><AlignCenter className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Rata Kanan" disabled={disabledFormatting} active={activeFormats.align === 'right'} onClick={() => onExecCommand('justifyRight')}><AlignRight className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Justify" disabled={disabledFormatting} active={activeFormats.align === 'justify'} onClick={() => onExecCommand('justifyFull')}><AlignJustify className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Spasi Baris" active={openPopover === 'lineSpacing'} onClick={(e) => togglePopover('lineSpacing', e.currentTarget)}><span className="font-mono">{pageSetup.defaultLineSpacing}</span><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
                  <SimpleBtn title="Bullets" disabled={disabledFormatting} onClick={() => onExecCommand('insertUnorderedList')}><List className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Numbering" disabled={disabledFormatting} active={openPopover === 'numberingStyle'} onClick={(e) => togglePopover('numberingStyle', e.currentTarget)}><ListOrdered className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Styles" disabled={disabledFormatting} active={openPopover === 'stylesGallery'} onClick={(e) => togglePopover('stylesGallery', e.currentTarget)}><span>{activeStyleMeta.label}</span><ChevronDown className="w-2.5 h-2.5" /></SimpleBtn>
                  <SimpleDivider />
                  <SimpleBtn title="Cari & Ganti" onClick={onToggleFindReplace}><Search className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Pilih" disabled={disabledFormatting} active={openPopover === 'selectMenu'} onClick={(e) => togglePopover('selectMenu', e.currentTarget)}><CheckCheck className="w-3.5 h-3.5" /></SimpleBtn>
                  {onOpenAcademicTools && <SimpleBtn title="Alat Akademik" onClick={onOpenAcademicTools}><GraduationCap className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Akademik</span></SimpleBtn>}
                </>
              )}

              {activeTab === 'insert' && (
                <>
                  <SimpleBtn title="Cover Page" active={openPopover === 'coverGallery'} onClick={(e) => togglePopover('coverGallery', e.currentTarget)}><FileText className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Cover</span></SimpleBtn>
                  <SimpleBtn title="Hal. Kosong" disabled={disabledFormatting} onClick={onInsertBlankPage}><FilePlus className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Page Break" disabled={disabledFormatting} onClick={onInsertPageBreak}><SeparatorHorizontal className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleDivider />
                  <SimpleBtn title="Tabel" disabled={disabledFormatting} active={openPopover === 'tableGrid'} onClick={(e) => togglePopover('tableGrid', e.currentTarget)}><Table2 className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Tabel</span></SimpleBtn>
                  <SimpleBtn title="Gambar" disabled={disabledFormatting} onClick={onOpenInsertImage}><ImagePlus className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Gambar</span></SimpleBtn>
                  <SimpleBtn title="Bentuk" disabled={disabledFormatting} active={openPopover === 'shapes'} onClick={(e) => togglePopover('shapes', e.currentTarget)}><Shapes className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Bentuk</span></SimpleBtn>
                  <SimpleBtn title="Ikon" disabled={disabledFormatting} onClick={onOpenInsertIcon}><Sparkles className="w-3.5 h-3.5" /><span>Ikon</span></SimpleBtn>
                  {onOpenIsometricAssets && <SimpleBtn title="3D Aset" disabled={disabledFormatting} onClick={onOpenIsometricAssets}><Boxes className="w-3.5 h-3.5" /><span>3D</span></SimpleBtn>}
                  <SimpleBtn title="SmartArt" disabled={disabledFormatting} onClick={onOpenInsertSmartArt}><Network className="w-3.5 h-3.5" /><span>SmartArt</span></SimpleBtn>
                  <SimpleBtn title="Grafik" disabled={disabledFormatting} onClick={onOpenInsertChart}><BarChart3 className="w-3.5 h-3.5" /><span>Grafik</span></SimpleBtn>
                  {onCaptureScreenshot && <SimpleBtn title="Screenshot" disabled={disabledFormatting} onClick={onCaptureScreenshot}><Camera className="w-3.5 h-3.5" /></SimpleBtn>}
                  <SimpleBtn title="Video Online" disabled={disabledFormatting} onClick={onOpenInsertVideo}><Video className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleDivider />
                  <SimpleBtn title="Hyperlink" disabled={disabledFormatting} onClick={onOpenInsertHyperlink}><Link2 className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Bookmark" disabled={disabledFormatting} onClick={onOpenInsertBookmark}><Bookmark className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Rujuk Silang" disabled={disabledFormatting} onClick={onOpenCrossReference}><GitCompareArrows className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Komentar" onClick={onOpenNewComment}><MessageSquarePlus className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleDivider />
                  <SimpleBtn title="Header" onClick={onFocusHeader}><PanelTop className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Footer" onClick={onFocusFooter}><PanelBottom className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="No. Halaman" active={openPopover === 'pageNum'} onClick={(e) => togglePopover('pageNum', e.currentTarget)}><Hash className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Kotak Teks" disabled={disabledFormatting} onClick={onInsertTextBox}><TextQuote className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Quick Parts" disabled={disabledFormatting} active={openPopover === 'quickParts'} onClick={(e) => togglePopover('quickParts', e.currentTarget)}><span>Quick Parts</span></SimpleBtn>
                  <SimpleBtn title="WordArt" disabled={disabledFormatting} active={openPopover === 'wordArt'} onClick={(e) => togglePopover('wordArt', e.currentTarget)}><span>WordArt</span></SimpleBtn>
                  <SimpleBtn title="Garis TTD" disabled={disabledFormatting} onClick={onOpenSignatureLine}><UserCheck className="w-3.5 h-3.5" /><span>TTD</span></SimpleBtn>
                  <SimpleBtn title="TTD Digital" disabled={disabledFormatting} onClick={onOpenESignature}><PenTool className="w-3.5 h-3.5" /><span>eSign</span></SimpleBtn>
                  <SimpleBtn title="Rumus" disabled={disabledFormatting} onClick={onOpenInsertEquation}><Sigma className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Simbol" disabled={disabledFormatting} active={openPopover === 'symbol'} onClick={(e) => togglePopover('symbol', e.currentTarget)}><Omega className="w-3.5 h-3.5" /></SimpleBtn>
                </>
              )}

              {activeTab === 'design' && (
                <>
                  {STYLE_SETS.map((set) => (
                    <SimpleBtn key={set.id} title={set.desc} onClick={() => onApplyStyleSet(set.id)}><span>{set.shortLabel}</span></SimpleBtn>
                  ))}
                  <SimpleDivider />
                  <SimpleBtn title="Effects" active={openPopover === 'shapeEffects'} onClick={(e) => togglePopover('shapeEffects', e.currentTarget)}><Sparkles className="w-3.5 h-3.5" /><span>Effects</span></SimpleBtn>
                  <SimpleBtn title="Watermark" active={openPopover === 'watermark'} onClick={(e) => togglePopover('watermark', e.currentTarget)}><Stamp className="w-3.5 h-3.5" /><span>Watermark</span></SimpleBtn>
                  <SimpleBtn title="Warna Halaman" active={openPopover === 'pageColor'} onClick={(e) => togglePopover('pageColor', e.currentTarget)}><PaintBucket className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Batas Halaman" active={openPopover === 'pageBorder'} onClick={(e) => togglePopover('pageBorder', e.currentTarget)}><SquareSquare className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleDivider />
                  <SimpleBtn title="Form Metadata" active={templatePanelOpen} onClick={onToggleTemplatePanel}><Wand2 className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Metadata</span></SimpleBtn>
                  <SimpleBtn title="Galeri Preset" onClick={onOpenTemplates}><FolderOpen className="w-3.5 h-3.5" /><span>Preset</span></SimpleBtn>
                  <SimpleBtn title="Lompat Cepat" active={openPopover === 'quickJump'} onClick={(e) => togglePopover('quickJump', e.currentTarget)}><BookOpenCheck className="w-3.5 h-3.5" /></SimpleBtn>
                </>
              )}

              {activeTab === 'layout' && (
                <>
                  <SimpleBtn title="Margin" active={openPopover === 'margins'} onClick={(e) => togglePopover('margins', e.currentTarget)}><SlidersHorizontal className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Margin</span></SimpleBtn>
                  <SimpleBtn title="Portrait" active={pageSetup.orientation === 'portrait'} onClick={() => onUpdatePageSetup({ orientation: 'portrait' })}><RectangleVertical className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Landscape" active={pageSetup.orientation === 'landscape'} onClick={() => onUpdatePageSetup({ orientation: 'landscape' })}><RectangleHorizontal className="w-3.5 h-3.5" /></SimpleBtn>
                  <select aria-label="Ukuran Kertas" value={pageSetup.paperSize} onChange={(e) => onUpdatePageSetup({ paperSize: e.target.value as PaperSizeKind })} className="h-7 rounded-lg bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] px-1.5 text-[11px] font-semibold">
                    <option value="A4">A4</option><option value="F4">F4</option><option value="Letter">Letter</option><option value="Legal">Legal</option>
                  </select>
                  {([1, 2, 3] as ColumnLayout[]).map((col) => (
                    <SimpleBtn key={col} title={`${col} Kolom`} active={(pageSetup.columns || 1) === col} onClick={() => onUpdatePageSetup({ columns: col })}><span>{col}K</span></SimpleBtn>
                  ))}
                  <SimpleBtn title="Breaks" disabled={disabledFormatting} active={openPopover === 'breaks'} onClick={(e) => togglePopover('breaks', e.currentTarget)}><SeparatorHorizontal className="w-3.5 h-3.5" /><span>Breaks</span></SimpleBtn>
                  <SimpleBtn title="Arrange" active={openPopover === 'arrangeMenu'} onClick={(e) => togglePopover('arrangeMenu', e.currentTarget)}><RotateCw className="w-3.5 h-3.5" /><span>Arrange</span></SimpleBtn>
                  {onToggleSelectionPane && <SimpleBtn title="Selection Pane" active={selectionPaneOpen} onClick={onToggleSelectionPane}><Layers className="w-3.5 h-3.5" /></SimpleBtn>}
                </>
              )}

              {activeTab === 'references' && (
                <>
                  <SimpleBtn title="Perbarui Indeks" onClick={onRefreshAutoIndexes}><RefreshCw className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Perbarui</span></SimpleBtn>
                  <SimpleBtn title="Daftar Isi" onClick={() => onJumpToSectionKind('daftar_isi')}><span>Daftar Isi</span></SimpleBtn>
                  <SimpleBtn title="Add Text TOC" active={openPopover === 'addTocLevel'} onClick={(e) => togglePopover('addTocLevel', e.currentTarget)}><span>Add Text</span></SimpleBtn>
                  <SimpleBtn title="Footnote" disabled={disabledFormatting} onClick={onInsertFootnote}><Footprints className="w-3.5 h-3.5" /><span>Footnote</span></SimpleBtn>
                  <SimpleBtn title="Endnote" disabled={disabledFormatting} onClick={onInsertEndnote}><BookOpen className="w-3.5 h-3.5" /><span>Endnote</span></SimpleBtn>
                  <SimpleBtn title="Sitasi" disabled={disabledFormatting} onClick={onOpenInsertCitation}><BookOpenCheck className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Sitasi</span></SimpleBtn>
                  {onOpenManageSources && <SimpleBtn title="Sources" onClick={onOpenManageSources}><Users className="w-3.5 h-3.5" /></SimpleBtn>}
                  <select aria-label="Gaya Sitasi" value={citationStyle} onChange={(e) => onChangeCitationStyle(e.target.value as CitationStyle)} className="h-7 rounded-lg bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] px-1.5 text-[11px] font-semibold">
                    <option value="APA">APA 7th</option><option value="IEEE">IEEE</option><option value="Chicago">Chicago</option><option value="Harvard">Harvard</option><option value="MLA">MLA</option>
                  </select>
                  <SimpleBtn title="Caption" disabled={disabledFormatting} onClick={onOpenInsertCaption}><Tag className="w-3.5 h-3.5" /><span>Caption</span></SimpleBtn>
                  {onOpenIndexGlossary && <SimpleBtn title="Indeks & Glosarium" onClick={onOpenIndexGlossary}><BookA className="w-3.5 h-3.5" /></SimpleBtn>}
                </>
              )}

              {activeTab === 'mailings' && (
                <>
                  {onOpenEnvelopeLabel && <SimpleBtn title="Amplop" onClick={() => onOpenEnvelopeLabel('envelope')}><span>Amplop</span></SimpleBtn>}
                  {onOpenEnvelopeLabel && <SimpleBtn title="Label" onClick={() => onOpenEnvelopeLabel('label')}><span>Label</span></SimpleBtn>}
                  <SimpleBtn title="Kelola Penerima" onClick={onOpenMailMergeModal}><Users className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Penerima ({mailMergeCount})</span></SimpleBtn>
                  <SimpleBtn title="Insert Field" active={openPopover === 'mergeField'} onClick={(e) => togglePopover('mergeField', e.currentTarget)}><Mail className="w-3.5 h-3.5" /><span>Field</span></SimpleBtn>
                  <SimpleBtn title="Pratinjau" active={mailMergePreview} onClick={onToggleMailMergePreview}><Eye className="w-3.5 h-3.5" /><span>Pratinjau</span></SimpleBtn>
                  <SimpleBtn title="Sebelumnya" onClick={() => onNavigateMailMerge('prev')}><ChevronLeft className="w-3.5 h-3.5" /></SimpleBtn>
                  <span className="text-xs font-mono font-bold px-1">{mailMergeCount > 0 ? `${mailMergeIndex + 1}/${mailMergeCount}` : '0/0'}</span>
                  <SimpleBtn title="Berikutnya" onClick={() => onNavigateMailMerge('next')}><ChevronRight className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Finish & Merge" onClick={onPrintAllMailMerge}><Printer className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Cetak</span></SimpleBtn>
                </>
              )}

              {activeTab === 'review' && (
                <>
                  <SimpleBtn title="Ejaan & PUEBI" onClick={onOpenSpellCheck}><SpellCheck className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>PUEBI</span></SimpleBtn>
                  {onOpenThesaurus && <SimpleBtn title="Tesaurus" onClick={onOpenThesaurus}><BookA className="w-3.5 h-3.5" /></SimpleBtn>}
                  <SimpleBtn title="Baca Lantang" active={speechStatus !== 'idle'} onClick={onToggleReadAloud}><Volume2 className="w-3.5 h-3.5" /></SimpleBtn>
                  {onOpenTranslate && <SimpleBtn title="Translate" onClick={onOpenTranslate}><Languages className="w-3.5 h-3.5" /></SimpleBtn>}
                  <SimpleBtn title="Komentar Baru" onClick={onOpenNewComment}><MessageSquarePlus className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Panel Komentar" active={commentsPanelOpen} onClick={onToggleCommentsPanel}><MessageSquare className="w-3.5 h-3.5" /><span>({openCommentCount})</span></SimpleBtn>
                  <SimpleBtn title="Track Changes" active={trackChangesEnabled} onClick={onToggleTrackChanges}><GitCompareArrows className="w-3.5 h-3.5" /><span>{trackChangesEnabled ? 'ON' : 'OFF'}</span></SimpleBtn>
                  <SimpleBtn title="Terima" disabled={disabledFormatting} onClick={onAcceptCurrentChange}><Check className="w-3.5 h-3.5 text-emerald-700" /></SimpleBtn>
                  <SimpleBtn title="Tolak" disabled={disabledFormatting} onClick={onRejectCurrentChange}><X className="w-3.5 h-3.5 text-red-600" /></SimpleBtn>
                  {onToggleRestrictEditing && <SimpleBtn title="Restrict Editing" active={restrictEditing} onClick={onToggleRestrictEditing}>{restrictEditing ? <Lock className="w-3.5 h-3.5 text-amber-600" /> : <Unlock className="w-3.5 h-3.5" />}</SimpleBtn>}
                </>
              )}

              {activeTab === 'view' && (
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
              )}

              {activeTab === 'help' && (
                <>
                  <SimpleBtn title="Pintasan Keyboard" onClick={() => onOpenHelp('shortcuts')}><Keyboard className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Pintasan</span></SimpleBtn>
                  <SimpleBtn title="Panduan Cepat" onClick={() => onOpenHelp('guide')}><BookOpen className="w-3.5 h-3.5" /><span>Panduan</span></SimpleBtn>
                  {onOpenFeedback && <SimpleBtn title="Umpan Balik" onClick={onOpenFeedback}><MessageSquarePlus className="w-3.5 h-3.5" /><span>Umpan Balik</span></SimpleBtn>}
                  {onOpenAbout && <SimpleBtn title="Info App" onClick={onOpenAbout}><Info className="w-3.5 h-3.5" /><span>Info</span></SimpleBtn>}
                </>
              )}
            </>
          )}
        </div>

        {/* Bottom-Right Mode Toggle Button (Desktop >= 768px): Classic 2-3 Row vs Simplified 1-Row */}
        {!isCompactViewport && (
          <button
            type="button"
            onClick={toggleRibbonMode}
            title={
              desktopRibbonMode === 'classic'
                ? 'Ringkas Ribbon ke Mode 1 Baris'
                : 'Buka Ribbon Klasik (2-3 Baris Bertumpuk)'
            }
            aria-label={
              desktopRibbonMode === 'classic'
                ? 'Ubah ke Ribbon Ringkas 1 Baris'
                : 'Ubah ke Ribbon Klasik 2-3 Baris'
            }
            className="m3-tactile absolute right-1.5 bottom-1.5 h-6 w-6 rounded-lg bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] text-[var(--m3-on-surface-variant)] flex items-center justify-center shadow-xs cursor-pointer z-10"
          >
            {desktopRibbonMode === 'classic' ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>

      {/* ================= SHARED PORTAL POPOVERS (Zero Duplication, Zero Clipping) ================= */}
      <RibbonPortalPopover open={openPopover === 'pasteMode'} anchorEl={popoverAnchor} widthPx={216} ariaLabel="Opsi Tempel" className="p-1.5 space-y-0.5">
        {([['keep', 'Keep Source Formatting'], ['merge', 'Merge Formatting'], ['plain', 'Keep Text Only']] as const).map(([m, lbl]) => (
          <button key={m} type="button" role="menuitem" onClick={() => { (onPasteWithMode ? () => onPasteWithMode(m) : onClipboardPaste)(); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'fontFamily'} anchorEl={popoverAnchor} widthPx={256} role="listbox" ariaLabel="Pilih Jenis Huruf" className="p-1.5 space-y-0.5">
        <div className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">Pilih Jenis Huruf (16 Font)</div>
        {WORD_FONT_OPTIONS.map((font) => {
          const selected = pageSetup.defaultFontFamily.toLowerCase() === font.value.toLowerCase();
          return (
            <button key={font.value} type="button" role="option" aria-selected={selected} onMouseDown={(e) => e.preventDefault()} onClick={() => { onChangeFontFamily(font.value); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left cursor-pointer ${selected ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>
              <span style={{ fontFamily: font.cssStack }} className="text-[13px] font-medium truncate">{font.label}</span>
              <span className="flex items-center gap-1.5 shrink-0">
                <span className="text-[9.5px] font-sans uppercase text-[var(--m3-on-surface-variant)]">{font.category}</span>
                {selected && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
              </span>
            </button>
          );
        })}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'fontSize'} anchorEl={popoverAnchor} widthPx={116} role="listbox" ariaLabel="Pilih Ukuran Huruf" className="p-1.5 space-y-0.5">
        {Array.from(new Set([...RIBBON_FONT_SIZES, pageSetup.defaultFontSizePt])).sort((a, b) => a - b).map((pt) => {
          const selected = pageSetup.defaultFontSizePt === pt;
          return (
            <button key={pt} type="button" role="option" aria-selected={selected} onMouseDown={(e) => e.preventDefault()} onClick={() => { onChangeFontSize(pt); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-mono font-semibold cursor-pointer ${selected ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>
              <span>{pt} pt</span>
              {selected && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            </button>
          );
        })}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'caseMenu'} anchorEl={popoverAnchor} widthPx={224} ariaLabel="Ubah Kapitalisasi" className="p-1.5 space-y-0.5">
        {CASE_OPTIONS.map((opt) => (
          <button key={opt.mode} type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onTransformCase(opt.mode); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
            <div className="text-xs font-semibold">{opt.label}</div>
            <div className="text-[10px] text-[var(--m3-on-surface-variant)]">{opt.example}</div>
          </button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'underlineStyle'} anchorEl={popoverAnchor} widthPx={204} ariaLabel="Gaya Garis Bawah" className="p-1.5 space-y-0.5">
        <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onExecCommand('underline'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">Garis Bawah Tunggal (Ctrl+U)</button>
        <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onApplyUnderlineStyle?.('double'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">Garis Bawah Ganda (Double)</button>
        <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onApplyUnderlineStyle?.('dashed'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">Garis Bawah Putus-putus</button>
      </RibbonPortalPopover>

      {/* 15-Card Visual Text Effects & Typography Gallery */}
      <RibbonPortalPopover open={openPopover === 'textEffects'} anchorEl={popoverAnchor} widthPx={270} role="dialog" ariaLabel="Galeri Efek Teks dan Tipografi" className="p-2.5">
        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-0.5 mb-2">
          Efek Teks &amp; Tipografi (15 Gaya)
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {TEXT_EFFECT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              title={preset.label}
              aria-label={`Efek Teks: ${preset.label}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onApplyTextEffect?.(preset.id);
                closePopover();
              }}
              className={`m3-tactile h-11 w-full rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                preset.darkPreviewBg
                  ? 'bg-[#0F172A] border-slate-700 hover:border-[var(--m3-primary)]'
                  : 'bg-white border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] hover:bg-[#F8FAFC]'
              }`}
            >
              <span aria-hidden="true" className="text-[20px] leading-none select-none" style={preset.previewStyle}>
                A
              </span>
            </button>
          ))}
        </div>
        <div className="mt-2.5 pt-2 border-t border-[var(--m3-outline-variant)] space-y-0.5">
          <button
            type="button"
            role="menuitem"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onApplyTextEffect?.('clear');
              closePopover();
            }}
            className="m3-tactile w-full flex items-center gap-2 text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer"
          >
            <RemoveFormatting className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)]" />
            <span>Hapus Efek Teks</span>
          </button>
          {onOpenFontModal && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onOpenFontModal();
                closePopover();
              }}
              className="m3-tactile w-full flex items-center gap-2 text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Dialog Font Detail...</span>
            </button>
          )}
        </div>
      </RibbonPortalPopover>

      {/* MS Word Full Font Color Picker: Automatic + 10x6 Theme Colors + 10 Standard Colors + Custom HEX */}
      <RibbonPortalPopover open={openPopover === 'textColor'} anchorEl={popoverAnchor} widthPx={252} role="dialog" ariaLabel="Palet Warna Huruf" className="p-3 space-y-2.5">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => applyFontColor('#000000')}
          className="m3-tactile w-full h-8 px-2.5 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] flex items-center gap-2 text-xs font-semibold cursor-pointer"
        >
          <span className="w-4 h-4 rounded-xs bg-[#000000] border border-black/25 shrink-0" />
          <span>Otomatis (Hitam)</span>
        </button>

        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] mb-1.5">
            Warna Tema
          </div>
          <div className="space-y-1">
            {THEME_COLOR_ROWS.map((row, rowIdx) => (
              <div
                key={rowIdx}
                className={`grid grid-cols-10 gap-1 ${rowIdx === 0 ? 'pb-1 mb-1 border-b border-[var(--m3-outline-variant)]/60' : ''}`}
              >
                {row.map((swatch, colIdx) => {
                  const isActive = activeFontColor.toUpperCase() === swatch.hex.toUpperCase();
                  return (
                    <button
                      key={`${rowIdx}-${colIdx}`}
                      type="button"
                      title={`${swatch.label} (${swatch.hex})`}
                      aria-label={`Warna tema ${swatch.label}`}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyFontColor(swatch.hex)}
                      className={`w-full aspect-square rounded-[3px] border cursor-pointer transition-transform hover:scale-115 ${
                        isActive
                          ? 'ring-2 ring-[var(--m3-primary)] ring-offset-1 border-black/40 z-10'
                          : 'border-black/20'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] mb-1.5">
            Warna Standar
          </div>
          <div className="grid grid-cols-10 gap-1">
            {STANDARD_COLORS.map((swatch) => {
              const isActive = activeFontColor.toUpperCase() === swatch.hex.toUpperCase();
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  title={`${swatch.label} (${swatch.hex})`}
                  aria-label={`Warna standar ${swatch.label}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyFontColor(swatch.hex)}
                  className={`w-full aspect-square rounded-[3px] border cursor-pointer transition-transform hover:scale-115 ${
                    isActive
                      ? 'ring-2 ring-[var(--m3-primary)] ring-offset-1 border-black/40 z-10'
                      : 'border-black/20'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              );
            })}
          </div>
        </div>

        <div className="pt-2 border-t border-[var(--m3-outline-variant)]">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] mb-1.5">
            Warna Kustom...
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              aria-label="Pilih warna kustom"
              value={normalizeHexColor(customHexInput) || '#0B57D0'}
              onChange={(e) => setCustomHexInput(e.target.value.toUpperCase())}
              className="w-8 h-7 p-0.5 rounded-md border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] cursor-pointer shrink-0"
            />
            <input
              type="text"
              aria-label="Kode HEX warna kustom"
              value={customHexInput}
              onChange={(e) => setCustomHexInput(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const valid = normalizeHexColor(customHexInput);
                  if (valid) applyFontColor(valid);
                }
              }}
              placeholder="#0B57D0"
              maxLength={7}
              className="flex-1 min-w-0 h-7 rounded-md border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2 font-mono text-[11px] font-semibold text-[var(--m3-on-surface)]"
            />
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                const valid = normalizeHexColor(customHexInput);
                if (valid) applyFontColor(valid);
              }}
              className="m3-tactile h-7 px-2.5 rounded-md bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-[11px] font-semibold cursor-pointer shrink-0"
            >
              Pakai
            </button>
          </div>
        </div>
      </RibbonPortalPopover>

      {/* MS Word 15-Color Highlight Palette (5x3 Grid) + No Color */}
      <RibbonPortalPopover open={openPopover === 'highlight'} anchorEl={popoverAnchor} widthPx={228} role="dialog" ariaLabel="Palet Warna Sorot" className="p-3 space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
          Warna Sorot (Highlight)
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {HIGHLIGHT_SWATCHES.map((swatch) => {
            const isActive = activeHighlightColor.toUpperCase() === swatch.hex.toUpperCase();
            return (
              <button
                key={swatch.hex}
                type="button"
                title={swatch.label}
                aria-label={`Sorot ${swatch.label}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyHighlightColor(swatch.hex)}
                className={`h-7 w-full rounded-md border cursor-pointer transition-transform hover:scale-105 ${
                  isActive
                    ? 'ring-2 ring-[var(--m3-primary)] ring-offset-1 border-black/40'
                    : 'border-black/20'
                }`}
                style={{ backgroundColor: swatch.hex }}
              />
            );
          })}
        </div>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => applyHighlightColor('transparent')}
          className="m3-tactile w-full h-8 px-2.5 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer"
        >
          <X className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)]" />
          <span>Tanpa Warna (No Color)</span>
        </button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'numberingStyle'} anchorEl={popoverAnchor} widthPx={196} ariaLabel="Gaya Penomoran" className="p-1.5 space-y-0.5">
        {([['decimal', '1. 2. 3. (Angka)'], ['lower-alpha', 'a. b. c. (Huruf Kecil)'], ['upper-alpha', 'A. B. C. (Huruf Besar)'], ['upper-roman', 'I. II. III. (Romawi Besar)'], ['lower-roman', 'i. ii. iii. (Romawi Kecil)']] as const).map(([lt, lbl]) => (
          <button key={lt} type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { if (onInsertNumberingStyle) onInsertNumberingStyle(lt); else onExecCommand('insertOrderedList'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'sortMenu'} anchorEl={popoverAnchor} widthPx={186} ariaLabel="Urutkan Paragraf" className="p-1.5 space-y-0.5">
        <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onSortText('asc'); closePopover(); }} className="m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer"><ArrowDownAZ className="w-3.5 h-3.5 text-[var(--m3-primary)]" /> Urutkan A-Z</button>
        <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onSortText('desc'); closePopover(); }} className="m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer"><ArrowUpZA className="w-3.5 h-3.5 text-[var(--m3-primary)]" /> Urutkan Z-A</button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'lineSpacing'} anchorEl={popoverAnchor} widthPx={176} role="listbox" ariaLabel="Spasi Baris" className="p-1.5 space-y-0.5">
        {LINE_SPACINGS.map((sp) => {
          const selected = Math.abs(pageSetup.defaultLineSpacing - sp.value) < 0.05;
          return (
            <button key={sp.value} type="button" role="option" aria-selected={selected} onMouseDown={(e) => e.preventDefault()} onClick={() => { onChangeLineSpacing(sp.value); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs cursor-pointer ${selected ? 'bg-[var(--m3-secondary-container)] font-bold' : 'hover:bg-[var(--m3-surface-container)] font-medium'}`}>
              <span><span className="font-mono mr-1.5">{sp.label}</span><span className="text-[11px] opacity-80">{sp.desc}</span></span>
              {selected && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            </button>
          );
        })}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'shading'} anchorEl={popoverAnchor} widthPx={200} ariaLabel="Shading Paragraf" className="p-2 space-y-1.5">
        <div className="text-[10.5px] font-bold uppercase text-[var(--m3-on-surface-variant)] px-1">Shading Paragraf</div>
        <div className="grid grid-cols-6 gap-1.5 px-1">
          {SHADING_COLORS.map((sw) => (
            <button key={sw.value} type="button" title={sw.label} aria-label={`Shading ${sw.label}`} onMouseDown={(e) => e.preventDefault()} onClick={() => { onApplyParagraphShading(sw.value); closePopover(); }} className="w-6 h-6 rounded-full border border-black/20 cursor-pointer flex items-center justify-center text-[9px] font-bold text-slate-600" style={{ backgroundColor: sw.value === 'transparent' ? '#FFFFFF' : sw.value }}>
              {sw.value === 'transparent' ? '×' : ''}
            </button>
          ))}
        </div>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'borders'} anchorEl={popoverAnchor} widthPx={196} ariaLabel="Garis Batas Paragraf" className="p-1.5 space-y-0.5">
        {BORDER_OPTIONS.map((opt) => (
          <button key={opt.id} type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onApplyParagraphBorder(opt.id); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{opt.label}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'stylesGallery'} anchorEl={popoverAnchor} widthPx={330} align="right" role="dialog" ariaLabel="Galeri Styles Penuh" className="p-2.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1 mb-2">Galeri Styles Visual (9 Gaya)</div>
        <div className="grid grid-cols-3 gap-1.5">
          {VISUAL_STYLES.map((st) => {
            const isSelected = activeVisualStyle === st.id;
            return (
              <button key={st.id} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { onApplyVisualStyle(st.id); closePopover(); }} className={`m3-tactile p-2 rounded-xl border text-left cursor-pointer ${isSelected ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)]' : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)]/70 hover:border-[var(--m3-primary)]'}`}>
                <div className={st.previewClass}>{st.preview}</div>
                <div className="text-[10px] font-semibold text-[var(--m3-on-surface-variant)] mt-1 truncate">{st.label}</div>
              </button>
            );
          })}
        </div>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'selectMenu'} anchorEl={popoverAnchor} widthPx={208} align="right" ariaLabel="Opsi Seleksi" className="p-1.5 space-y-0.5">
        <button type="button" role="menuitem" onClick={() => { onSelectAllEditor(); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">Select All (Ctrl+A)</button>
        <button type="button" role="menuitem" onClick={() => { onSelectObjects?.(); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">Select Objects (Selection Pane)</button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'coverGallery'} anchorEl={popoverAnchor} widthPx={236} ariaLabel="Galeri Halaman Sampul" className="p-1.5 space-y-0.5">
        <button type="button" role="menuitem" onClick={() => { onJumpToSectionKind('cover'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] cursor-pointer">Buka Halaman Cover Aktif</button>
        <div className="my-1 border-t border-[var(--m3-outline-variant)]" />
        {([['skripsi', 'Cover Skripsi / Tugas Akhir'], ['makalah', 'Cover Makalah Kelompok'], ['laporan', 'Cover Laporan Praktikum'], ['modern', 'Cover Modern Minimalis']] as const).map(([preset, lbl]) => (
          <button key={preset} type="button" role="menuitem" onClick={() => { onApplyCoverPreset?.(preset); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'tableGrid'} anchorEl={popoverAnchor} widthPx={292} role="dialog" ariaLabel="Pilih Ukuran Grid Tabel 10x8" className="p-3">
        <div className="flex items-center justify-between text-xs font-semibold mb-2">
          <span>Sisipkan Tabel</span>
          <span className="font-mono text-[var(--m3-primary)]">{gridHover.rows} × {gridHover.cols}</span>
        </div>
        <div className="grid grid-cols-10 gap-1 mb-2.5">
          {Array.from({ length: 80 }, (_, idx) => {
            const r = Math.floor(idx / 10) + 1;
            const c = (idx % 10) + 1;
            const highlighted = r <= gridHover.rows && c <= gridHover.cols;
            return (
              <button key={`${r}-${c}`} type="button" aria-label={`Sisipkan tabel ${r} baris ${c} kolom`} onMouseEnter={() => setGridHover({ rows: r, cols: c })} onClick={() => { onQuickInsertTable(r, c); closePopover(); }} className={`h-5 w-full rounded border cursor-pointer ${highlighted ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)]' : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)]'}`} />
            );
          })}
        </div>
        <button type="button" onClick={() => { closePopover(); onOpenInsertTable(); }} className="m3-tactile w-full h-8 rounded-lg bg-[var(--m3-surface-container)] hover:bg-[var(--m3-secondary-container)] text-[11px] font-semibold cursor-pointer">Opsi Tabel &amp; Judul Kustom...</button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'shapes'} anchorEl={popoverAnchor} widthPx={340} role="dialog" ariaLabel="Galeri Bentuk SVG (8 Kategori)" className="p-0 overflow-hidden">
        <ShapesGalleryPopoverContent
          onSelectShape={(id) => {
            onInsertShape(id);
            closePopover();
          }}
          onOpenDrawingCanvas={() => {
            closePopover();
            onOpenDrawingCanvas?.();
          }}
          onOpenFreeform={() => {
            closePopover();
            onOpenFreeformDraw?.();
          }}
        />
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'pageNum'} anchorEl={popoverAnchor} widthPx={240} ariaLabel="Format dan Posisi Nomor Halaman" className="p-2 space-y-1">
        <div className="px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)]">Format Penomoran</div>
        {([['academic', 'Campuran (i, ii & 1, 2)'], ['arabic', 'Semua Angka (1, 2, 3)'], ['roman', 'Semua Romawi (i, ii, iii)']] as const).map(([val, label]) => (
          <button key={val} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ pageNumberingScheme: val as PageNumberingScheme }); closePopover(); }} className={`m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${pageSetup.pageNumberingScheme === val ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>{label}</button>
        ))}
        <div className="px-2 pt-1.5 border-t border-[var(--m3-outline-variant)] text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)]">Posisi Nomor Halaman</div>
        {([['bottom-center', 'Bawah Tengah'], ['bottom-right', 'Bawah Kanan'], ['top-right', 'Atas Kanan'], ['top-center', 'Atas Tengah']] as const).map(([pos, lbl]) => (
          <button key={pos} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ pageNumberPosition: pos as PageNumberPosition }); closePopover(); }} className={`m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${(pageSetup.pageNumberPosition || 'bottom-center') === pos ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>{lbl}</button>
        ))}
        <label className="flex items-center gap-2 px-2 pt-1.5 border-t border-[var(--m3-outline-variant)] text-xs cursor-pointer">
          <input type="checkbox" checked={pageSetup.differentFirstPage !== false} onChange={(e) => onUpdatePageSetup({ differentFirstPage: e.target.checked })} />
          <span>Different First Page (Cover)</span>
        </label>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'quickParts'} anchorEl={popoverAnchor} widthPx={256} ariaLabel="Blok Quick Parts Akademik" className="p-1.5 space-y-0.5">
        {([['keaslian', 'Pernyataan Keaslian Karya', 'Blok pernyataan orisinalitas + tanda tangan'], ['pengesahan', 'Pengesahan Pembimbing & Penguji', 'Tabel 4 kolom tanda tangan dosen'], ['abstrak_box', 'Kotak Abstrak & Kata Kunci', 'Bingkai ringkasan penelitian siap isi'], ['kop_surat', 'Kop Surat Resmi', 'Header instansi bergaris bawah ganda']] as const).map(([id, title, desc]) => (
          <button key={id} type="button" role="menuitem" onClick={() => { onInsertQuickPart(id); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-2 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer">
            <div className="text-xs font-semibold">{title}</div>
            <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">{desc}</div>
          </button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'wordArt'} anchorEl={popoverAnchor} widthPx={290} align="right" role="dialog" ariaLabel="Pilih Gaya WordArt" className="p-2.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1 mb-2">Gaya Tipografi WordArt</div>
        <div className="grid grid-cols-2 gap-1.5">
          {WORDART_STYLES.map((ws) => (
            <button key={ws.id} type="button" onClick={() => { onInsertWordArt(ws.id); closePopover(); }} className="m3-tactile p-2 rounded-xl border border-[var(--m3-outline-variant)] bg-white hover:border-[var(--m3-primary)] text-center cursor-pointer">
              <div className="text-base leading-tight" style={ws.previewStyle}>Aa</div>
              <div className="text-[10px] font-semibold text-slate-700 mt-1 truncate">{ws.label}</div>
            </button>
          ))}
        </div>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'symbol'} anchorEl={popoverAnchor} widthPx={268} align="right" role="dialog" ariaLabel="Palet Simbol Khusus" className="p-2.5">
        <div className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mb-2 px-0.5">Simbol Ilmiah &amp; Transliterasi Arab</div>
        <div className="grid grid-cols-5 gap-1">
          {SPECIAL_SYMBOLS.map((sym) => (
            <button key={sym} type="button" aria-label={`Sisipkan simbol ${sym}`} onMouseDown={(e) => e.preventDefault()} onClick={() => { onInsertSymbol(sym); closePopover(); }} className="m3-tactile h-8 rounded-lg bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] border border-[var(--m3-outline-variant)]/70 font-serif text-sm cursor-pointer">{sym}</button>
          ))}
        </div>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'shapeEffects'} anchorEl={popoverAnchor} widthPx={190} ariaLabel="Efek Visual Shapes" className="p-1.5 space-y-0.5">
        {([['clean', 'Datar (Clean)'], ['soft-shadow', 'Bayangan Halus'], ['crisp-outline', 'Bayangan Tegas']] as const).map(([fx, lbl]) => (
          <button key={fx} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ shapeEffectPreset: fx as ShapeEffectPreset }); closePopover(); }} className={`m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${(pageSetup.shapeEffectPreset || 'clean') === fx ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'watermark'} anchorEl={popoverAnchor} widthPx={260} align="right" role="dialog" ariaLabel="Watermark Halaman" className="p-3 space-y-2.5">
        <div className="text-[11px] font-bold uppercase text-[var(--m3-on-surface-variant)]">Preset Watermark</div>
        <div className="grid grid-cols-2 gap-1.5">
          {WATERMARK_PRESETS.map((preset) => (
            <button key={preset.label} type="button" onClick={() => { onUpdatePageSetup({ watermarkText: preset.value }); setCustomWatermark(preset.value); closePopover(); }} className={`m3-tactile h-8 px-2 rounded-lg text-[11px] font-semibold cursor-pointer border truncate ${(pageSetup.watermarkText || '') === preset.value ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)]' : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)]'}`}>{preset.label}</button>
          ))}
        </div>
        <div className="pt-2 border-t border-[var(--m3-outline-variant)] flex items-center gap-1.5">
          <input type="text" value={customWatermark} onChange={(e) => setCustomWatermark(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { onUpdatePageSetup({ watermarkText: customWatermark.trim() }); closePopover(); } }} placeholder="Teks watermark kustom..." className="flex-1 min-w-0 h-8 rounded-lg bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] px-2 text-xs" />
          <button type="button" onClick={() => { onUpdatePageSetup({ watermarkText: customWatermark.trim() }); closePopover(); }} className="m3-tactile h-8 px-2.5 rounded-lg bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-[11px] font-semibold cursor-pointer">Terapkan</button>
        </div>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'pageColor'} anchorEl={popoverAnchor} widthPx={196} align="right" ariaLabel="Warna Halaman" className="p-1.5 space-y-0.5">
        {(Object.keys(PAGE_COLOR_HEX) as PageColorKind[]).map((key) => {
          const item = PAGE_COLOR_HEX[key];
          return (
            <button key={key} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ pageColor: key }); closePopover(); }} className={`m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${(pageSetup.pageColor || 'white') === key ? 'bg-[var(--m3-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>
              <span className="w-4 h-4 rounded-full border border-black/20 shrink-0" style={{ backgroundColor: item.bg }} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'pageBorder'} anchorEl={popoverAnchor} widthPx={184} align="right" ariaLabel="Batas Halaman" className="p-1.5 space-y-0.5">
        {([['none', 'Tanpa Bingkai'], ['single', 'Garis Tunggal'], ['double', 'Garis Ganda'], ['dashed', 'Garis Putus-putus']] as const).map(([val, label]) => (
          <button key={val} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ pageBorder: val as PageBorderStyle }); closePopover(); }} className={`m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${(pageSetup.pageBorder || 'none') === val ? 'bg-[var(--m3-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>{label}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'quickJump'} anchorEl={popoverAnchor} widthPx={200} align="right" ariaLabel="Lompat Cepat" className="p-1.5 space-y-0.5">
        {([{ kind: 'cover', label: 'Halaman Cover' }, { kind: 'pengesahan', label: 'Lembar Pengesahan' }, { kind: 'abstrak', label: 'Abstrak' }, { kind: 'daftar_isi', label: 'Daftar Isi Otomatis' }, { kind: 'daftar_gambar', label: 'Daftar Gambar' }, { kind: 'daftar_tabel', label: 'Daftar Tabel' }, { kind: 'daftar_pustaka', label: 'Daftar Pustaka' }] as const).map((shortcut) => (
          <button key={shortcut.kind} type="button" role="menuitem" onClick={() => { onJumpToSectionKind(shortcut.kind); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{shortcut.label}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'margins'} anchorEl={popoverAnchor} widthPx={228} ariaLabel="Preset Margin" className="p-1.5 space-y-0.5">
        {MARGIN_PRESETS.map((preset) => (
          <button key={preset.label} type="button" role="menuitem" onClick={() => { onUpdatePageSetup({ margins: preset.margins }); closePopover(); }} className={`m3-tactile w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${isMarginEqual(pageSetup.margins, preset.margins) ? 'bg-[var(--m3-secondary-container)]' : 'hover:bg-[var(--m3-surface-container)]'}`}>
            <span>{preset.label}</span>
            <span className="text-[10.5px] opacity-75">{preset.desc}</span>
          </button>
        ))}
        <div className="my-1 border-t border-[var(--m3-outline-variant)]" />
        <button type="button" role="menuitem" onClick={() => { closePopover(); onOpenPageSetupModal(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] cursor-pointer">Margin Kustom...</button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'breaks'} anchorEl={popoverAnchor} widthPx={268} ariaLabel="Jenis Pemisah (Breaks)" className="p-1.5 space-y-0.5">
        <div className="px-2 py-1 text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)]">Page &amp; Column Breaks</div>
        <button type="button" role="menuitem" onClick={() => { onInsertBreak('page'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer"><div className="text-xs font-semibold">Page Break</div><div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">Mulai teks di halaman baru berikutnya</div></button>
        <button type="button" role="menuitem" onClick={() => { onInsertBreak('column'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer"><div className="text-xs font-semibold">Column Break</div><div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">Pindah ke kolom berikutnya</div></button>
        <div className="px-2 pt-2 pb-1 text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)] border-t border-[var(--m3-outline-variant)] mt-1">Section Breaks</div>
        <button type="button" role="menuitem" onClick={() => { onInsertBreak('section-next'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer"><div className="text-xs font-semibold">Section Break (Next Page)</div><div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">Bagian baru mulai di halaman baru</div></button>
        <button type="button" role="menuitem" onClick={() => { onInsertBreak('section-continuous'); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-secondary-container)] cursor-pointer"><div className="text-xs font-semibold">Section Break (Continuous)</div><div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">Bagian baru di halaman yang sama</div></button>
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'arrangeMenu'} anchorEl={popoverAnchor} widthPx={232} align="right" ariaLabel="Menu Susun Objek" className="p-1.5 space-y-0.5">
        {([['wrap-inline', 'Wrap: In Line with Text'], ['wrap-square', 'Wrap: Square'], ['wrap-infront', 'Wrap: In Front of Text'], ['wrap-behind', 'Wrap: Behind Text'], ['front', 'Bring to Front'], ['back', 'Send to Back'], ['align-left', 'Align Left'], ['align-center', 'Align Center'], ['align-right', 'Align Right'], ['rotate-90r', 'Rotate Right 90°'], ['rotate-90l', 'Rotate Left 90°'], ['flip-h', 'Flip Horizontal'], ['flip-v', 'Flip Vertical']] as const).map(([act, lbl]) => (
          <button key={act} type="button" role="menuitem" onClick={() => { onArrangeMedia?.(act); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'addTocLevel'} anchorEl={popoverAnchor} widthPx={204} ariaLabel="Atur Level Daftar Isi" className="p-1.5 space-y-0.5">
        {([[0, 'Do Not Show in TOC'], [1, 'Level 1 (Heading 1)'], [2, 'Level 2 (Heading 2)'], [3, 'Level 3 (Heading 3)']] as const).map(([lvl, lbl]) => (
          <button key={lvl} type="button" role="menuitem" onClick={() => { onAddTextTocLevel?.(lvl); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-[var(--m3-secondary-container)] cursor-pointer">{lbl}</button>
        ))}
      </RibbonPortalPopover>

      <RibbonPortalPopover open={openPopover === 'mergeField'} anchorEl={popoverAnchor} widthPx={196} ariaLabel="Pilih Field Mail Merge" className="p-1.5 space-y-0.5">
        {['{{Nama}}', '{{NIM}}', '{{Prodi}}', '{{Keterangan}}'].map((tag) => (
          <button key={tag} type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => { onInsertMailMergeField(tag); closePopover(); }} className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-mono font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] cursor-pointer">{tag}</button>
        ))}
      </RibbonPortalPopover>
    </div>
  );
};
