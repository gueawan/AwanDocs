export type ThemeMode = 'light' | 'dark';

export type ThemePalette =
  | 'sage'
  | 'graphite'
  | 'lime'
  | 'ocean'
  | 'emerald'
  | 'mint'
  | 'cyan'
  | 'violet'
  | 'rose'
  | 'crimson'
  | 'apricot'
  | 'amber';

export type RibbonTab =
  | 'file'
  | 'home'
  | 'insert'
  | 'design'
  | 'layout'
  | 'references'
  | 'mailings'
  | 'review'
  | 'view'
  | 'help';

export type EditorMode = 'template' | 'manual';

export type TemplateKind = 'skripsi' | 'proposal' | 'makalah' | 'laporan' | 'soal_ujian' | 'kosong';

export type PaperSizeKind = 'A4' | 'F4' | 'Letter' | 'Legal' | 'B5';

export type PageOrientation = 'portrait' | 'landscape';

export type PageNumberingScheme = 'academic' | 'arabic' | 'roman';

export type PageNumberPosition = 'bottom-center' | 'bottom-right' | 'top-right' | 'top-center';

export type CitationStyle = 'APA' | 'IEEE' | 'Chicago' | 'Harvard' | 'MLA';

export type ColumnLayout = 1 | 2 | 3;

export type ColumnPresetKind = '1' | '2' | '3' | 'left' | 'right';

export type LineNumberMode = 'none' | 'continuous' | 'restart-page';

export type PageBorderBoxType = 'none' | 'box' | 'shadow' | '3d';

export interface PageBorderConfig {
  boxType: PageBorderBoxType;
  lineStyle: Exclude<PageBorderStyle, 'none'>;
  colorHex: string;
  widthPx: number;
}

export type MarkupViewMode = 'all' | 'simple' | 'none' | 'original';

export interface MarkupFilters {
  comments: boolean;
  insertions: boolean;
  formatting: boolean;
}

export type AuthorityCategory =
  | 'Undang-Undang'
  | 'Peraturan Pemerintah'
  | 'Putusan'
  | 'Doktrin';

export interface AuthorityCitation {
  id: string;
  text: string;
  category: AuthorityCategory;
  sectionId: string;
}

export type MailMergeDocType = 'surat' | 'amplop' | 'label' | 'direktori';

export interface MailMergeFieldMapping {
  nama: string;
  nim: string;
  prodi: string;
  keterangan: string;
}

export type DocumentViewMode = 'print' | 'read' | 'web' | 'outline' | 'draft';

export type PageMovementMode = 'vertical' | 'side-by-side';

export type ShapeEffectPreset =
  | 'clean'
  | 'soft-shadow'
  | 'crisp-outline'
  | 'office'
  | 'office-2007'
  | 'subtle-solids'
  | 'banded-edges'
  | 'smokey-glass'
  | 'glow-edge'
  | 'grunge-texture'
  | 'frosted-glass'
  | 'top-shadow'
  | 'inset'
  | 'milk-glass'
  | 'riblet'
  | 'reflection'
  | 'extreme-shadow'
  | 'glossy';

export type PageColorKind = 'white' | 'cream' | 'soft-gray';

export type PageBorderStyle = 'none' | 'single' | 'double' | 'dashed';

export type DocAccentColor = 'ocean' | 'classic-black' | 'emerald' | 'maroon' | 'violet';

export interface PageMarginsCm {
  top: number;
  left: number;
  bottom: number;
  right: number;
}

export type TabStopAlignment = 'left' | 'center' | 'right';

export interface RulerTabStop {
  id: string;
  positionCm: number;
  alignment: TabStopAlignment;
}

export interface PageSetupConfig {
  paperSize: PaperSizeKind;
  /** Exact portrait paper width in twips when imported from an external OOXML document with non-standard w:pgSz. */
  customWidthTwips?: number;
  /** Exact portrait paper height in twips when imported from an external OOXML document with non-standard w:pgSz. */
  customHeightTwips?: number;
  orientation: PageOrientation;
  margins: PageMarginsCm;
  headerDistanceCm?: number;
  footerDistanceCm?: number;
  defaultFontFamily: string;
  defaultFontSizePt: number;
  defaultLineSpacing: number;
  paragraphSpacingBeforePt: number;
  paragraphSpacingAfterPt: number;
  paragraphIndentLeftCm: number;
  paragraphIndentRightCm: number;
  paragraphFirstLineIndentCm?: number;
  paragraphHangingIndentCm?: number;
  tabStops?: RulerTabStop[];
  pageNumberingScheme: PageNumberingScheme;
  watermarkText: string;
  watermarkImageUrl?: string;
  columns: ColumnLayout;
  columnPreset?: ColumnPresetKind;
  /** Whether to draw a vertical rule between columns (OOXML <w:cols w:sep="1"/>). */
  columnSep?: boolean;
  pageColor: PageColorKind;
  pageColorCustomHex?: string;
  pageBorder: PageBorderStyle;
  pageBorderConfig?: PageBorderConfig;
  docAccentColor: DocAccentColor;
  docColorPaletteId?: string;
  docAccentCustomHex?: string;
  docAccentSecondaryHex?: string;
  docHeadingColorHex?: string;
  docLinkColorHex?: string;
  docAccentSoftHex?: string;
  documentThemeId?: string;
  docStyleSetId?: string;
  headingFontFamily?: string;
  showLineNumbers: boolean;
  lineNumberMode?: LineNumberMode;
  hyphenation?: boolean;
  differentFirstPage?: boolean;
  pageNumberPosition?: PageNumberPosition;
  shapeEffectPreset?: ShapeEffectPreset;
}

export type SectionRegion = 'cover' | 'front' | 'body';

export type SectionKind =
  | 'cover'
  | 'persetujuan'
  | 'pengesahan'
  | 'abstrak'
  | 'abstract'
  | 'kata_pengantar'
  | 'daftar_isi'
  | 'daftar_gambar'
  | 'daftar_tabel'
  | 'bab'
  | 'subbab'
  | 'daftar_pustaka';

export type OoxmlPageNumberFormat =
  | 'decimal'
  | 'lowerRoman'
  | 'upperRoman'
  | 'lowerLetter'
  | 'upperLetter';

export interface SectionPageSetupOverride {
  columnCount?: number;
  columnSpaceTwips?: number;
  columnSep?: boolean;
  sectionBreakType?: 'continuous' | 'nextPage';
  orientation?: PageOrientation;
  marginsCm?: PageMarginsCm;
  /** Exact portrait page width in twips from OOXML w:pgSz. */
  pageWidthTwips?: number;
  /** Exact portrait page height in twips from OOXML w:pgSz. */
  pageHeightTwips?: number;
  /** Per-section OOXML w:pgNumType w:fmt value. */
  pageNumberFormat?: OoxmlPageNumberFormat;
  /** Per-section OOXML w:pgNumType w:start restart value. */
  pageNumberStart?: number;
  /** Per-section OOXML w:titlePg flag. */
  titlePage?: boolean;
}

export interface DocSection {
  id: string;
  title: string;
  kind: SectionKind;
  region: SectionRegion;
  parentId?: string;
  contentHtml: string;
  manualOverride?: boolean;
  /** True when imported from an external Word file whose original heading typography/alignment must not be overridden by academic template defaults. */
  preserveOriginalStyle?: boolean;
  /** True when this imported section keeps its original heading HTML verbatim inside `contentHtml` (no synthetic academic heading rebuilt on render/export). */
  headingInContent?: boolean;
  /** Original inline CSS captured from the Word heading paragraph (e.g. font-size, text-align, color, margin). */
  headingStyleCss?: string;
  /** Per-section OOXML layout override (mixed columns, continuous/nextPage break, orientation, margins). */
  pageSetupOverride?: SectionPageSetupOverride;
  guideTip?: string;
  removable?: boolean;
}

export interface DocMetadata {
  projectTitle: string;
  documentTitle: string;
  documentType: string;
  purposeStatement: string;
  authorName: string;
  nim: string;
  studyProgram: string;
  faculty: string;
  university: string;
  city: string;
  year: string;
  logoDataUrl: string | null;
  advisor1Name: string;
  advisor1Nip: string;
  advisor2Name: string;
  advisor2Nip: string;
  headOfProgramName: string;
  headOfProgramNip: string;
  examiner1Name: string;
  examiner2Name: string;
  deanName: string;
  deanNip: string;
  approvalDate: string;
  abstractKeywordsId: string;
  abstractKeywordsEn: string;
}

export interface BibliographyItem {
  id: string;
  author: string;
  year: string;
  title: string;
  publisher: string;
}

export interface ReviewComment {
  id: string;
  sectionId: string;
  author: string;
  quote?: string;
  text: string;
  createdAt: string;
  resolved: boolean;
}

export interface MailMergeRecipient {
  id: string;
  nama: string;
  nim: string;
  prodi: string;
  keterangan: string;
}

export interface GlossaryEntry {
  id: string;
  term: string;
  definition: string;
}

export interface AwanDocument {
  id: string;
  templateKind: TemplateKind;
  updatedAt: string;
  metadata: DocMetadata;
  pageSetup: PageSetupConfig;
  citationStyle: CitationStyle;
  headerText: string;
  footerText: string;
  sections: DocSection[];
  bibliography: BibliographyItem[];
  comments: ReviewComment[];
  trackChangesEnabled: boolean;
  restrictEditing?: boolean;
  protectPinHash?: string;
  proofingLanguage?: 'id' | 'en';
  indexEntries?: string[];
  glossaryEntries?: GlossaryEntry[];
  authorityCitations?: AuthorityCitation[];
  mailMergeRecipients: MailMergeRecipient[];
  /** Native OOXML footnotes map (`id` -> plain/rich note text), rendered at the bottom of the page and exported to `word/footnotes.xml`. */
  footnotes?: Record<string, string>;
  /** Marks documents imported from external .docx so academic template defaults do not overwrite original heading styles. */
  importedFromWord?: boolean;
}

export interface PageNumberInfo {
  sectionId: string;
  pageNumber: number;
  displayLabel: string;
  region: SectionRegion;
  estimatedPages: number;
}

export interface TocEntry {
  sectionId: string;
  title: string;
  level: 0 | 1;
  pageLabel: string;
}

export interface CaptionEntry {
  id: string;
  sectionId: string;
  kind: 'gambar' | 'tabel';
  label: string;
  pageLabel: string;
}

export interface SectionProgressSummary {
  filled: number;
  total: number;
  percent: number;
  filledMap: Record<string, boolean>;
}

export interface DocumentStats {
  words: number;
  charsWithSpaces: number;
  charsWithoutSpaces: number;
  paragraphs: number;
  readingTimeMinutes: number;
}

export interface TemplatePresetInfo {
  id: TemplateKind;
  name: string;
  subtitle: string;
  chapterCountLabel: string;
  description: string;
}
