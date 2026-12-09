import {
  AwanDocument,
  BibliographyItem,
  CaptionEntry,
  CitationStyle,
  DocAccentColor,
  DocSection,
  DocumentStats,
  MailMergeRecipient,
  PageBorderStyle,
  PageColorKind,
  PageNumberInfo,
  PageNumberingScheme,
  PageOrientation,
  PageSetupConfig,
  PaperSizeKind,
  SectionProgressSummary,
  ThemePalette,
  TocEntry,
} from '../types/document';

export const STORAGE_KEY = 'awandocs_active_document_v1';
export const THEME_STORAGE_KEY = 'awandocs_theme_mode_v1';
export const PALETTE_STORAGE_KEY = 'awandocs_theme_palette_v1';

export interface ThemePaletteOption {
  id: ThemePalette;
  name: string;
  swatch: string;
  /** 3 harmonious pill strips: [baseSurface, secondarySurface, primaryAccent] */
  swatches: [string, string, string];
}

export const THEME_PALETTES: ThemePaletteOption[] = [
  { id: 'sage', name: 'Sage Olive', swatch: '#4B6342', swatches: ['#1A2018', '#33402E', '#8EA882'] },
  { id: 'graphite', name: 'Graphite Mono', swatch: '#3B4046', swatches: ['#17191C', '#34383E', '#9CA3AF'] },
  { id: 'lime', name: 'Lime', swatch: '#4E6B13', swatches: ['#1B2012', '#37451D', '#A3C94A'] },
  { id: 'ocean', name: 'Ocean Blue', swatch: '#0B57D0', swatches: ['#141A26', '#253A5E', '#5B9BFF'] },
  { id: 'emerald', name: 'Emerald Green', swatch: '#146C2E', swatches: ['#131E18', '#1F422D', '#4CC37A'] },
  { id: 'mint', name: 'Mint Teal', swatch: '#0E6B66', swatches: ['#121E1D', '#1E4240', '#4AC7BE'] },
  { id: 'cyan', name: 'Sky Cyan', swatch: '#0369A1', swatches: ['#121C24', '#1E3C52', '#4FB8F0'] },
  { id: 'violet', name: 'Royal Violet', swatch: '#6750A4', swatches: ['#1B1626', '#3A2C5C', '#A68BF5'] },
  { id: 'rose', name: 'Rose Pink', swatch: '#AD2867', swatches: ['#24151D', '#54243D', '#E86CA8'] },
  { id: 'crimson', name: 'Crimson', swatch: '#A62639', swatches: ['#241517', '#542129', '#E65C6E'] },
  { id: 'apricot', name: 'Apricot Peach', swatch: '#B04818', swatches: ['#241914', '#543120', '#F08C5B'] },
  { id: 'amber', name: 'Amber Gold', swatch: '#8F5A00', swatches: ['#221C12', '#4F3C17', '#E8B341'] },
];

export const DEFAULT_MAIL_MERGE_RECIPIENTS: MailMergeRecipient[] = [
  {
    id: 'mm-1',
    nama: 'Raka Pratama Putra',
    nim: '210411100142',
    prodi: 'Teknik Informatika',
    keterangan: 'Lulus Sidang Skripsi',
  },
  {
    id: 'mm-2',
    nama: 'Nadia Kusuma Wardhani',
    nim: '210411100158',
    prodi: 'Sistem Informasi',
    keterangan: 'Peserta Ujian Akhir Semester',
  },
  {
    id: 'mm-3',
    nama: 'Dimas Aditya Saputra',
    nim: '210411100174',
    prodi: 'Teknik Komputer',
    keterangan: 'Penerima Surat Keterangan Aktif',
  },
];

export const DOC_ACCENT_HEX: Record<DocAccentColor, { label: string; primary: string; softBg: string }> = {
  ocean: { label: 'Biru Akademik', primary: '#0B57D0', softBg: '#F3F6FA' },
  'classic-black': { label: 'Hitam Klasik', primary: '#000000', softBg: '#F8FAFC' },
  emerald: { label: 'Hijau Zamrud', primary: '#146C2E', softBg: '#F3F7F4' },
  maroon: { label: 'Merah Marun', primary: '#9C4146', softBg: '#F9F5F5' },
  violet: { label: 'Ungu Elegan', primary: '#6750A4', softBg: '#F6F4FA' },
};

export const PAGE_COLOR_HEX: Record<PageColorKind, { label: string; bg: string }> = {
  white: { label: 'Putih Murni', bg: '#FFFFFF' },
  cream: { label: 'Krem Nyaman Baca', bg: '#FDFBF4' },
  'soft-gray': { label: 'Abu Lembut', bg: '#F4F6F9' },
};

export const DEFAULT_PAGE_SETUP_CONFIG: PageSetupConfig = {
  paperSize: 'A4',
  orientation: 'portrait',
  margins: { top: 4, left: 4, bottom: 3, right: 3 },
  defaultFontFamily: 'Times New Roman',
  defaultFontSizePt: 12,
  defaultLineSpacing: 1.5,
  paragraphSpacingBeforePt: 0,
  paragraphSpacingAfterPt: 6,
  paragraphIndentLeftCm: 0,
  paragraphIndentRightCm: 0,
  pageNumberingScheme: 'academic',
  watermarkText: '',
  columns: 1,
  pageColor: 'white',
  pageBorder: 'none',
  docAccentColor: 'ocean',
  showLineNumbers: false,
};

export interface PaperDimensionMm {
  label: string;
  widthMm: number;
  heightMm: number;
}

export const PAPER_SIZES_MM: Record<PaperSizeKind, PaperDimensionMm> = {
  A4: { label: 'A4 (21 × 29,7 cm)', widthMm: 210, heightMm: 297 },
  F4: { label: 'F4 / Folio (21,5 × 33 cm)', widthMm: 215, heightMm: 330 },
  Letter: { label: 'Letter (21,59 × 27,94 cm)', widthMm: 215.9, heightMm: 279.4 },
  Legal: { label: 'Legal (21,59 × 35,56 cm)', widthMm: 215.9, heightMm: 355.6 },
  B5: { label: 'B5 (17,6 × 25 cm)', widthMm: 176, heightMm: 250 },
};

export function formatCmFromMm(mm: number): string {
  return String(Number((mm / 10).toFixed(2)));
}

export function getPaperDimensionsMm(
  paperSize: PaperSizeKind,
  orientation: PageOrientation = 'portrait'
): PaperDimensionMm {
  const base = PAPER_SIZES_MM[paperSize] || PAPER_SIZES_MM.A4;
  if (orientation === 'landscape') {
    return {
      label: `${paperSize} Landscape`,
      widthMm: base.heightMm,
      heightMm: base.widthMm,
    };
  }
  return base;
}

const ROMAN_NUMERALS: Array<[number, string]> = [
  [1000, 'm'],
  [900, 'cm'],
  [500, 'd'],
  [400, 'cd'],
  [100, 'c'],
  [90, 'xc'],
  [50, 'l'],
  [40, 'xl'],
  [10, 'x'],
  [9, 'ix'],
  [5, 'v'],
  [4, 'iv'],
  [1, 'i'],
];

/**
 * Converts a positive integer into lowercase Roman numerals (i, ii, iii, iv...).
 */
export function toLowerRoman(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return '';
  let remaining = Math.floor(num);
  let out = '';
  for (const [value, symbol] of ROMAN_NUMERALS) {
    while (remaining >= value) {
      out += symbol;
      remaining -= value;
    }
  }
  return out;
}

/**
 * Strips HTML tags and normalizes whitespace to plain text.
 */
export function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\/?(?:p|div|br|li|tr|td|th|h[1-6]|blockquote|hr)[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&emsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Estimates how many pages a chapter/section content occupies.
 */
export function estimatePageCount(html: string): number {
  const manualBreaks = (html.match(/page-break-marker/gi) || []).length;
  const plain = stripHtml(html);
  const wordCount = plain ? plain.split(/\s+/).length : 0;
  const figureCount = (html.match(/<figure\b/gi) || []).length;
  const tableCount = (html.match(/<table\b/gi) || []).length;

  const contentUnits = wordCount / 340 + figureCount * 0.42 + tableCount * 0.32;
  const flowPages = Math.max(1, Math.ceil(contentUnits));
  return Math.max(flowPages, 1 + manualBreaks);
}

/**
 * Calculates deterministic page numbers for every section in the document,
 * respecting the chosen numbering scheme (academic Roman+Arabic, all Arabic, or all Roman).
 */
export function computePageNumbers(
  sections: DocSection[],
  scheme: PageNumberingScheme = 'academic'
): Record<string, PageNumberInfo> {
  const result: Record<string, PageNumberInfo> = {};
  let frontCounter = 0;
  let bodyCounter = 0;
  let continuousCounter = 0;

  let currentBabRunningUnits = 0;
  let currentBabBasePage = 1;

  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i];

    if (sec.region === 'cover') {
      frontCounter = 1;
      continuousCounter = 1;
      result[sec.id] = {
        sectionId: sec.id,
        pageNumber: 1,
        displayLabel: '',
        region: 'cover',
        estimatedPages: 1,
      };
      continue;
    }

    if (sec.region === 'front') {
      frontCounter = Math.max(frontCounter + 1, 2);
      continuousCounter = Math.max(continuousCounter + 1, 2);
      const est =
        sec.kind === 'daftar_isi' || sec.kind === 'daftar_gambar' || sec.kind === 'daftar_tabel'
          ? 1
          : estimatePageCount(sec.contentHtml);

      const pageVal = scheme === 'academic' ? frontCounter : continuousCounter;
      const displayLabel = scheme === 'arabic' ? String(pageVal) : toLowerRoman(pageVal);

      result[sec.id] = {
        sectionId: sec.id,
        pageNumber: pageVal,
        displayLabel,
        region: 'front',
        estimatedPages: est,
      };
      frontCounter += est - 1;
      continuousCounter += est - 1;
      continue;
    }

    if (sec.kind === 'bab' || sec.kind === 'daftar_pustaka') {
      bodyCounter += 1;
      continuousCounter += 1;
      currentBabBasePage = scheme === 'academic' ? bodyCounter : continuousCounter;
      currentBabRunningUnits = 0.15;

      const ownPlain = stripHtml(sec.contentHtml);
      const ownWords = ownPlain ? ownPlain.split(/\s+/).length : 0;
      const ownBreaks = (sec.contentHtml.match(/page-break-marker/gi) || []).length;
      currentBabRunningUnits += ownWords / 340 + ownBreaks;

      const extraPages = Math.floor(currentBabRunningUnits);
      const startPage = currentBabBasePage;
      if (extraPages > 0) {
        bodyCounter += extraPages;
        continuousCounter += extraPages;
        currentBabRunningUnits -= extraPages;
      }

      const displayLabel = scheme === 'roman' ? toLowerRoman(startPage) : String(startPage);

      result[sec.id] = {
        sectionId: sec.id,
        pageNumber: startPage,
        displayLabel,
        region: 'body',
        estimatedPages: 1 + extraPages,
      };
      continue;
    }

    const plain = stripHtml(sec.contentHtml);
    const words = plain ? plain.split(/\s+/).length : 0;
    const figureCount = (sec.contentHtml.match(/<figure\b/gi) || []).length;
    const tableCount = (sec.contentHtml.match(/<table\b/gi) || []).length;
    const manualBreaks = (sec.contentHtml.match(/page-break-marker/gi) || []).length;

    if (bodyCounter === 0) bodyCounter = 1;
    if (continuousCounter === 0) continuousCounter = 1;

    if (currentBabRunningUnits >= 0.88) {
      bodyCounter += 1;
      continuousCounter += 1;
      currentBabRunningUnits = 0;
    }

    const startPage = scheme === 'academic' ? bodyCounter : continuousCounter;
    const subUnits = 0.1 + words / 340 + figureCount * 0.42 + tableCount * 0.32 + manualBreaks;
    currentBabRunningUnits += subUnits;

    const overflowPages = Math.floor(currentBabRunningUnits);
    if (overflowPages > 0) {
      bodyCounter += overflowPages;
      continuousCounter += overflowPages;
      currentBabRunningUnits -= overflowPages;
    }

    const displayLabel = scheme === 'roman' ? toLowerRoman(startPage) : String(startPage);

    result[sec.id] = {
      sectionId: sec.id,
      pageNumber: startPage,
      displayLabel,
      region: 'body',
      estimatedPages: Math.max(1, 1 + overflowPages),
    };
  }

  return result;
}

/**
 * Generates automatic Table of Contents entries (Daftar Isi) from document structure.
 */
export function generateTocEntries(
  sections: DocSection[],
  pageMap: Record<string, PageNumberInfo>
): TocEntry[] {
  return sections
    .filter((sec) => {
      if (sec.kind === 'cover') return false;
      const cleanTitle = sec.title.trim();
      // Strictly exclude empty titles, long body paragraphs (> 120 chars), or multi-sentence prose.
      if (!cleanTitle || cleanTitle.length > 120) return false;
      if (cleanTitle.length > 80 && /[.!?]\s+[A-Z]/.test(cleanTitle)) return false;
      return true;
    })
    .map((sec) => {
      // Collapse multi-line heading line breaks into a clean single-line TOC label and strip stale trailing page numbers.
      const cleanTitle = sec.title
        .replace(/\r?\n+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/(?:\.{2,}|\u2026|\t)\s*(?:[ivxlcdm]+|\d+)\s*$/i, '')
        .replace(/\s+\d{1,3}(?:\s+\d{1,3})?\s*$/, (m) => (/\b(?:19|20)\d{2}\b/.test(m) ? m : ''))
        .trim();
      return {
        sectionId: sec.id,
        title: cleanTitle || sec.title.replace(/\r?\n+/g, ' ').trim(),
        level: sec.kind === 'subbab' ? 1 : 0,
        pageLabel: pageMap[sec.id]?.displayLabel ?? '',
      };
    });
}

/**
 * Extracts all academic figures and tables (with captions) across all sections in document order.
 */
export function extractCaptions(
  sections: DocSection[],
  pageMap: Record<string, PageNumberInfo>
): { figures: CaptionEntry[]; tables: CaptionEntry[] } {
  const figures: CaptionEntry[] = [];
  const tables: CaptionEntry[] = [];

  for (const sec of sections) {
    if (!sec.contentHtml) continue;
    const pageLabel = pageMap[sec.id]?.displayLabel || '1';

    const figRegex = /<figcaption[^>]*>([\s\S]*?)<\/figcaption>/gi;
    let match: RegExpExecArray | null;
    let figIdx = 0;
    while ((match = figRegex.exec(sec.contentHtml)) !== null) {
      const label = stripHtml(match[1]);
      if (label) {
        figures.push({
          id: `${sec.id}-fig-${figIdx++}`,
          sectionId: sec.id,
          kind: 'gambar',
          label,
          pageLabel,
        });
      }
    }

    const tblRegex =
      /<(?:p[^>]*class=["'][^"']*table-caption[^"']*["'][^>]*|caption[^>]*)>([\s\S]*?)<\/(?:p|caption)>/gi;
    let tblIdx = 0;
    while ((match = tblRegex.exec(sec.contentHtml)) !== null) {
      const label = stripHtml(match[1]);
      if (label) {
        tables.push({
          id: `${sec.id}-tbl-${tblIdx++}`,
          sectionId: sec.id,
          kind: 'tabel',
          label,
          pageLabel,
        });
      }
    }
  }

  return { figures, tables };
}

/**
 * Returns the chapter number (1, 2, 3...) for a given section id.
 */
export function getChapterNumberForSection(sections: DocSection[], sectionId: string): number {
  const target = sections.find((s) => s.id === sectionId);
  if (!target) return 1;

  const babId = target.kind === 'subbab' && target.parentId ? target.parentId : target.id;
  const babs = sections.filter((s) => s.kind === 'bab');
  const idx = babs.findIndex((b) => b.id === babId);
  return idx >= 0 ? idx + 1 : 1;
}

/**
 * Computes the next automatic caption prefix (e.g., "Gambar 2.2" or "Tabel 1.1") for a section.
 */
export function getNextCaptionPrefix(
  sections: DocSection[],
  sectionId: string,
  kind: 'gambar' | 'tabel'
): string {
  const chapterNum = getChapterNumberForSection(sections, sectionId);
  const pageMap = computePageNumbers(sections);
  const { figures, tables } = extractCaptions(sections, pageMap);
  const list = kind === 'gambar' ? figures : tables;

  const chapterCount = list.filter(
    (item) => getChapterNumberForSection(sections, item.sectionId) === chapterNum
  ).length;

  const prefix = kind === 'gambar' ? 'Gambar' : 'Tabel';
  return `${prefix} ${chapterNum}.${chapterCount + 1}`;
}

export function getNextSequentialCaptionPrefix(
  sections: DocSection[],
  kind: 'gambar' | 'tabel'
): string {
  const pageMap = computePageNumbers(sections);
  const { figures, tables } = extractCaptions(sections, pageMap);
  const count = kind === 'gambar' ? figures.length : tables.length;
  return `${kind === 'gambar' ? 'Gambar' : 'Tabel'} ${count + 1}`;
}

/**
 * Computes the next equation numbering for a chapter, e.g. "(1.1)", "(2.1)".
 */
export function getNextEquationNumber(sections: DocSection[], sectionId: string): string {
  const chapterNum = getChapterNumberForSection(sections, sectionId);
  let countInChapter = 0;
  for (const sec of sections) {
    if (getChapterNumberForSection(sections, sec.id) !== chapterNum) continue;
    const matches = sec.contentHtml.match(/class=["'][^"']*academic-equation[^"']*["']/gi);
    if (matches) countInChapter += matches.length;
  }
  return `(${chapterNum}.${countInChapter + 1})`;
}

/**
 * Computes the next footnote number within a section.
 */
export function getNextFootnoteNumber(contentHtml: string): number {
  const matches = contentHtml.match(/class=["'][^"']*academic-footnote[^"']*["']/gi);
  return (matches ? matches.length : 0) + 1;
}

/**
 * Determines whether each document section is filled and computes overall completion progress.
 */
export function calculateSectionProgress(doc: AwanDocument): SectionProgressSummary {
  const filledMap: Record<string, boolean> = {};
  const pageMap = computePageNumbers(doc.sections, doc.pageSetup.pageNumberingScheme);
  const { figures, tables } = extractCaptions(doc.sections, pageMap);

  for (const sec of doc.sections) {
    let isFilled = false;
    switch (sec.kind) {
      case 'cover':
        isFilled = Boolean(
          doc.metadata.documentTitle.trim() &&
            doc.metadata.authorName.trim() &&
            doc.metadata.university.trim()
        );
        break;
      case 'persetujuan':
        isFilled = Boolean(doc.metadata.advisor1Name.trim() && doc.metadata.headOfProgramName.trim());
        break;
      case 'pengesahan':
        isFilled = Boolean(doc.metadata.examiner1Name.trim() && doc.metadata.deanName.trim());
        break;
      case 'daftar_isi':
        isFilled = doc.sections.length > 1;
        break;
      case 'daftar_gambar':
        isFilled = figures.length > 0;
        break;
      case 'daftar_tabel':
        isFilled = tables.length > 0;
        break;
      case 'daftar_pustaka':
        isFilled = doc.bibliography.length > 0;
        break;
      case 'bab': {
        const ownFilled = stripHtml(sec.contentHtml).length >= 20;
        const children = doc.sections.filter((c) => c.parentId === sec.id);
        const childFilled =
          children.length > 0 && children.some((c) => stripHtml(c.contentHtml).length >= 20);
        isFilled = ownFilled || childFilled;
        break;
      }
      default:
        isFilled = stripHtml(sec.contentHtml).length >= 20;
        break;
    }
    filledMap[sec.id] = isFilled;
  }

  const total = doc.sections.length;
  const filled = Object.values(filledMap).filter(Boolean).length;
  const percent = total > 0 ? Math.round((filled / total) * 100) : 0;

  return { filled, total, percent, filledMap };
}

/**
 * Formats an inline citation in APA 7th Edition or IEEE style.
 */
export function formatCitationInline(
  item: Pick<BibliographyItem, 'author' | 'year'>,
  style: CitationStyle,
  ieeeIndex = 1
): string {
  if (style === 'IEEE') {
    return `[${ieeeIndex}]`;
  }
  const firstAuthor = item.author.split(/&|;/)[0].trim();
  const surname = firstAuthor.includes(',')
    ? firstAuthor.split(',')[0].trim()
    : firstAuthor.split(/\s+/).slice(-1)[0] || firstAuthor;
  if (style === 'MLA') {
    return `(${surname})`;
  }
  if (style === 'Chicago') {
    return `(${surname} ${item.year})`;
  }
  return `(${surname}, ${item.year})`;
}

export function formatBibliographyEntryText(
  item: BibliographyItem,
  style: CitationStyle,
  index: number
): string {
  if (style === 'IEEE') {
    return `[${index + 1}] ${item.author}, "${item.title}," ${item.publisher}, ${item.year}.`;
  }
  if (style === 'MLA') {
    return `${item.author}. ${item.title}. ${item.publisher}, ${item.year}.`;
  }
  if (style === 'Chicago') {
    return `${item.author}. ${item.year}. ${item.title}. ${item.publisher}.`;
  }
  if (style === 'Harvard') {
    return `${item.author} (${item.year}) ${item.title}. ${item.publisher}.`;
  }
  return `${item.author} (${item.year}). ${item.title}. ${item.publisher}.`;
}

/**
 * Converts an entire AwanDocument into clean Markdown (.md) text.
 */
export function documentToMarkdown(doc: AwanDocument): string {
  const lines: string[] = [];
  const { metadata } = doc;
  lines.push(`# ${metadata.documentTitle}`);
  lines.push('');
  lines.push(`**${metadata.documentType}**, ${metadata.authorName} (${metadata.nim})`);
  lines.push(`${metadata.studyProgram}, ${metadata.faculty}, ${metadata.university}`);
  lines.push(`${metadata.city}, ${metadata.year}`);
  lines.push('');
  lines.push('---');
  lines.push('');

  for (const sec of doc.sections) {
    if (sec.kind === 'cover' || sec.kind === 'daftar_isi' || sec.kind === 'daftar_gambar' || sec.kind === 'daftar_tabel') {
      continue;
    }
    if (sec.kind === 'daftar_pustaka') {
      lines.push(`## ${sec.title}`);
      lines.push('');
      const sorted = sortBibliography(doc.bibliography);
      sorted.forEach((b, idx) => {
        lines.push(`- ${formatBibliographyEntryText(b, doc.citationStyle, idx)}`);
      });
      lines.push('');
      continue;
    }

    const headingPrefix = sec.kind === 'subbab' ? '###' : '##';
    lines.push(`${headingPrefix} ${sec.title}`);
    lines.push('');

    if (sec.contentHtml) {
      const mdBody = sec.contentHtml
        .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '# $1\n\n')
        .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '## $1\n\n')
        .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '### $1\n\n')
        .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, '> $1\n\n')
        .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n')
        .replace(/<strong[^>]*>([\s\S]*?)<\/strong>/gi, '**$1**')
        .replace(/<b[^>]*>([\s\S]*?)<\/b>/gi, '**$1**')
        .replace(/<em[^>]*>([\s\S]*?)<\/em>/gi, '*$1*')
        .replace(/<i[^>]*>([\s\S]*?)<\/i>/gi, '*$1*')
        .replace(/<\/p>/gi, '\n\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      if (mdBody) {
        lines.push(mdBody);
        lines.push('');
      }
    }
  }

  return lines.join('\n').trim() + '\n';
}

/**
 * Converts an entire AwanDocument into readable plain text for Clipboard Copy.
 */
export function documentToPlainText(doc: AwanDocument): string {
  const blocks: string[] = [];
  const { metadata } = doc;
  blocks.push(
    [
      metadata.documentTitle,
      metadata.documentType,
      `${metadata.authorName} (NIM. ${metadata.nim})`,
      `${metadata.studyProgram}, ${metadata.university} (${metadata.city}, ${metadata.year})`,
    ].join('\n')
  );

  for (const sec of doc.sections) {
    if (sec.kind === 'cover' || sec.kind === 'daftar_isi' || sec.kind === 'daftar_gambar' || sec.kind === 'daftar_tabel') {
      continue;
    }
    if (sec.kind === 'daftar_pustaka') {
      const bibLines = sortBibliography(doc.bibliography).map((b, idx) =>
        formatBibliographyEntryText(b, doc.citationStyle, idx)
      );
      blocks.push(`${sec.title}\n${bibLines.join('\n')}`);
      continue;
    }
    const plain = stripHtml(sec.contentHtml);
    if (sec.kind === 'bab') {
      blocks.push(plain ? `${sec.title}\n${plain}` : sec.title);
    } else if (plain) {
      blocks.push(`${sec.title}\n${plain}`);
    }
  }

  return blocks.join('\n\n');
}

/**
 * Adds a new Bab or Sub-bab cleanly into the document tree.
 */
export function addSectionToTree(
  sections: DocSection[],
  params: { title: string; kind: 'bab' | 'subbab'; parentId?: string }
): { sections: DocSection[]; newSection: DocSection } {
  const cleanTitle = params.title.trim();
  const id = `sec-${params.kind}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  if (params.kind === 'subbab' && params.parentId) {
    const newSection: DocSection = {
      id,
      title: cleanTitle,
      kind: 'subbab',
      region: 'body',
      parentId: params.parentId,
      contentHtml: '',
      guideTip: 'Sub-bab baru. Uraikan gagasan utama secara sistematis dalam paragraf yang padu.',
      removable: true,
    };

    const insertIdx = sections.findIndex((s) => s.id === params.parentId);
    if (insertIdx === -1) {
      return { sections: [...sections, newSection], newSection };
    }

    let cursor = insertIdx + 1;
    while (cursor < sections.length && sections[cursor].parentId === params.parentId) {
      cursor += 1;
    }

    const next = [...sections];
    next.splice(cursor, 0, newSection);
    return { sections: next, newSection };
  }

  const newSection: DocSection = {
    id,
    title: cleanTitle.toUpperCase(),
    kind: 'bab',
    region: 'body',
    contentHtml: '',
    guideTip: 'Bab baru. Anda dapat menambahkan sub-bab turunan melalui tombol + Tambah Bab / Sub-bab.',
    removable: true,
  };

  const bibIndex = sections.findIndex((s) => s.kind === 'daftar_pustaka');
  const next = [...sections];
  if (bibIndex >= 0) {
    next.splice(bibIndex, 0, newSection);
  } else {
    next.push(newSection);
  }
  return { sections: next, newSection };
}

/**
 * Deletes a section (and its child sub-babs if it's a Bab).
 */
export function removeSectionFromTree(sections: DocSection[], sectionId: string): DocSection[] {
  const target = sections.find((s) => s.id === sectionId);
  if (!target || target.kind === 'cover' || target.kind === 'daftar_isi') {
    return sections;
  }
  return sections.filter((s) => s.id !== sectionId && s.parentId !== sectionId);
}

/**
 * Reorders a section up or down among its siblings.
 */
export function reorderSectionInTree(
  sections: DocSection[],
  sectionId: string,
  direction: 'up' | 'down'
): DocSection[] {
  const target = sections.find((s) => s.id === sectionId);
  if (!target) return sections;

  if (target.kind === 'subbab' && target.parentId) {
    const siblingIndices: number[] = [];
    sections.forEach((s, idx) => {
      if (s.parentId === target.parentId) siblingIndices.push(idx);
    });
    const posInSiblings = siblingIndices.findIndex((idx) => sections[idx].id === sectionId);
    const swapPos = direction === 'up' ? posInSiblings - 1 : posInSiblings + 1;
    if (swapPos < 0 || swapPos >= siblingIndices.length) return sections;

    const next = [...sections];
    const idxA = siblingIndices[posInSiblings];
    const idxB = siblingIndices[swapPos];
    [next[idxA], next[idxB]] = [next[idxB], next[idxA]];
    return next;
  }

  if (target.kind === 'bab') {
    const babBlocks: Array<{ babId: string; items: DocSection[] }> = [];
    const beforeBabs: DocSection[] = [];
    const afterBabs: DocSection[] = [];
    let seenFirstBab = false;

    for (let i = 0; i < sections.length; i++) {
      const s = sections[i];
      if (s.kind === 'bab') {
        seenFirstBab = true;
        const children = sections.filter((c) => c.parentId === s.id);
        babBlocks.push({ babId: s.id, items: [s, ...children] });
      } else if (s.kind === 'subbab') {
        continue;
      } else if (!seenFirstBab) {
        beforeBabs.push(s);
      } else {
        afterBabs.push(s);
      }
    }

    const currentIdx = babBlocks.findIndex((b) => b.babId === sectionId);
    const targetIdx = direction === 'up' ? currentIdx - 1 : currentIdx + 1;
    if (currentIdx === -1 || targetIdx < 0 || targetIdx >= babBlocks.length) {
      return sections;
    }

    const nextBlocks = [...babBlocks];
    [nextBlocks[currentIdx], nextBlocks[targetIdx]] = [
      nextBlocks[targetIdx],
      nextBlocks[currentIdx],
    ];

    return [...beforeBabs, ...nextBlocks.flatMap((b) => b.items), ...afterBabs];
  }

  return sections;
}

/**
 * Sorts bibliography alphabetically by author.
 */
export function sortBibliography(items: BibliographyItem[]): BibliographyItem[] {
  return [...items].sort((a, b) => a.author.localeCompare(b.author, 'id'));
}

/**
 * Counts total words across the document.
 */
export function countDocumentWords(doc: AwanDocument): number {
  let total = 0;
  for (const sec of doc.sections) {
    const plain = stripHtml(sec.contentHtml);
    if (plain) total += plain.split(/\s+/).length;
  }
  return total;
}

/**
 * Computes detailed document statistics (words, chars with/without spaces,
 * paragraphs, and estimated reading time at ~200 words/minute).
 */
export function computeDocumentStats(doc: AwanDocument): DocumentStats {
  let words = 0;
  let charsWithSpaces = 0;
  let charsWithoutSpaces = 0;
  let paragraphs = 0;

  for (const sec of doc.sections) {
    if (!sec.contentHtml) continue;
    const plain = stripHtml(sec.contentHtml);
    if (plain) {
      words += plain.split(/\s+/).length;
      charsWithSpaces += plain.length;
      charsWithoutSpaces += plain.replace(/\s+/g, '').length;
    }

    const blockMatches = sec.contentHtml.match(/<(?:p|li|h1|h2|h3|blockquote)\b[^>]*>[\s\S]*?<\/(?:p|li|h1|h2|h3|blockquote)>/gi);
    if (blockMatches && blockMatches.length > 0) {
      for (const block of blockMatches) {
        if (stripHtml(block).length > 0) {
          paragraphs += 1;
        }
      }
    } else if (plain) {
      paragraphs += 1;
    }
  }

  const readingTimeMinutes = words > 0 ? Math.max(1, Math.ceil(words / 200)) : 0;

  return {
    words,
    charsWithSpaces,
    charsWithoutSpaces,
    paragraphs,
    readingTimeMinutes,
  };
}

/**
 * Safe LocalStorage load with backward-compatible field migration.
 */
export function loadDocumentFromStorage(storage: Pick<Storage, 'getItem'>): AwanDocument | null {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AwanDocument>;
    if (!parsed || !parsed.metadata || !Array.isArray(parsed.sections) || parsed.sections.length === 0) {
      return null;
    }
    return {
      ...(parsed as AwanDocument),
      pageSetup: parsed.pageSetup
        ? {
            ...DEFAULT_PAGE_SETUP_CONFIG,
            ...parsed.pageSetup,
            orientation: parsed.pageSetup.orientation === 'landscape' ? 'landscape' : 'portrait',
            pageNumberingScheme:
              parsed.pageSetup.pageNumberingScheme === 'arabic' ||
              parsed.pageSetup.pageNumberingScheme === 'roman'
                ? parsed.pageSetup.pageNumberingScheme
                : 'academic',
            watermarkText:
              typeof parsed.pageSetup.watermarkText === 'string'
                ? parsed.pageSetup.watermarkText
                : '',
            columns: parsed.pageSetup.columns === 3 ? 3 : parsed.pageSetup.columns === 2 ? 2 : 1,
            paragraphSpacingBeforePt:
              typeof parsed.pageSetup.paragraphSpacingBeforePt === 'number'
                ? parsed.pageSetup.paragraphSpacingBeforePt
                : DEFAULT_PAGE_SETUP_CONFIG.paragraphSpacingBeforePt,
            paragraphSpacingAfterPt:
              typeof parsed.pageSetup.paragraphSpacingAfterPt === 'number'
                ? parsed.pageSetup.paragraphSpacingAfterPt
                : DEFAULT_PAGE_SETUP_CONFIG.paragraphSpacingAfterPt,
            paragraphIndentLeftCm:
              typeof parsed.pageSetup.paragraphIndentLeftCm === 'number'
                ? parsed.pageSetup.paragraphIndentLeftCm
                : 0,
            paragraphIndentRightCm:
              typeof parsed.pageSetup.paragraphIndentRightCm === 'number'
                ? parsed.pageSetup.paragraphIndentRightCm
                : 0,
            pageColor: (['white', 'cream', 'soft-gray'] as PageColorKind[]).includes(
              parsed.pageSetup.pageColor as PageColorKind
            )
              ? (parsed.pageSetup.pageColor as PageColorKind)
              : 'white',
            pageBorder: (['none', 'single', 'double', 'dashed'] as PageBorderStyle[]).includes(
              parsed.pageSetup.pageBorder as PageBorderStyle
            )
              ? (parsed.pageSetup.pageBorder as PageBorderStyle)
              : 'none',
            docAccentColor: (
              ['ocean', 'classic-black', 'emerald', 'maroon', 'violet'] as DocAccentColor[]
            ).includes(parsed.pageSetup.docAccentColor as DocAccentColor)
              ? (parsed.pageSetup.docAccentColor as DocAccentColor)
              : 'ocean',
            showLineNumbers: Boolean(parsed.pageSetup.showLineNumbers),
            margins: {
              ...DEFAULT_PAGE_SETUP_CONFIG.margins,
              ...(parsed.pageSetup.margins || {}),
            },
          }
        : { ...DEFAULT_PAGE_SETUP_CONFIG },
      citationStyle: parsed.citationStyle === 'IEEE' ? 'IEEE' : 'APA',
      headerText: typeof parsed.headerText === 'string' ? parsed.headerText : '',
      footerText: typeof parsed.footerText === 'string' ? parsed.footerText : '',
      comments: Array.isArray(parsed.comments) ? parsed.comments : [],
      trackChangesEnabled: Boolean(parsed.trackChangesEnabled),
      mailMergeRecipients:
        Array.isArray(parsed.mailMergeRecipients) && parsed.mailMergeRecipients.length > 0
          ? parsed.mailMergeRecipients
          : DEFAULT_MAIL_MERGE_RECIPIENTS,
    };
  } catch {
    return null;
  }
}

/**
 * Safe LocalStorage save.
 */
export function saveDocumentToStorage(
  storage: Pick<Storage, 'setItem'>,
  doc: AwanDocument
): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(doc));
    return true;
  } catch {
    return false;
  }
}

/**
 * Replaces Mail Merge placeholders ({{Nama}}, {{NIM}}, {{Prodi}}, {{Keterangan}}) with recipient values.
 */
export function applyMailMergeToHtml(html: string, recipient?: MailMergeRecipient | null): string {
  if (!recipient || !html) return html;
  return html
    .replace(/\{\{\s*Nama\s*\}\}/gi, recipient.nama || '')
    .replace(/\{\{\s*NIM\s*\}\}/gi, recipient.nim || '')
    .replace(/\{\{\s*Prodi\s*\}\}/gi, recipient.prodi || '')
    .replace(/\{\{\s*Keterangan\s*\}\}/gi, recipient.keterangan || '');
}

export interface PuebiIssue {
  id: string;
  original: string;
  suggestion: string;
  reason: string;
}

const NON_STANDARD_ID_WORDS: Array<[RegExp, string, string]> = [
  [/\banalisa\b/gi, 'analisis', 'Kata baku KBBI: analisis'],
  [/\bpraktek\b/gi, 'praktik', 'Kata baku KBBI: praktik'],
  [/\bsistim\b/gi, 'sistem', 'Kata baku KBBI: sistem'],
  [/\bresiko\b/gi, 'risiko', 'Kata baku KBBI: risiko'],
  [/\baktifitas\b/gi, 'aktivitas', 'Kata baku KBBI: aktivitas'],
  [/\bkwalitas\b/gi, 'kualitas', 'Kata baku KBBI: kualitas'],
  [/\btehnik\b/gi, 'teknik', 'Kata baku KBBI: teknik'],
  [/\bjadual\b/gi, 'jadwal', 'Kata baku KBBI: jadwal'],
  [/\bobyek\b/gi, 'objek', 'Kata baku KBBI: objek'],
  [/\bsubyek\b/gi, 'subjek', 'Kata baku KBBI: subjek'],
  [/\bmetoda\b/gi, 'metode', 'Kata baku KBBI: metode'],
  [/\bijin\b/gi, 'izin', 'Kata baku KBBI: izin'],
  [/\bnasehat\b/gi, 'nasihat', 'Kata baku KBBI: nasihat'],
  [/\bantri\b/gi, 'antre', 'Kata baku KBBI: antre'],
  [/\bapotik\b/gi, 'apotek', 'Kata baku KBBI: apotek'],
];

/**
 * Scans HTML content for basic Indonesian PUEBI & spelling issues.
 */
export function scanHtmlForPuebiIssues(html: string): PuebiIssue[] {
  const issues: PuebiIssue[] = [];
  const plain = html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, '\n')
    .replace(/&nbsp;/gi, ' ');

  if (/ {2,}/.test(plain)) {
    issues.push({
      id: 'double-space',
      original: '  ',
      suggestion: ' ',
      reason: 'Spasi ganda ditemukan pada naskah',
    });
  }

  const sentenceLowerRegex = /\.\s+([a-z][a-zA-Z]*)/g;
  let match: RegExpExecArray | null;
  const seen = new Set<string>();
  while ((match = sentenceLowerRegex.exec(plain)) !== null) {
    const full = match[0];
    const word = match[1];
    if (seen.has(full)) continue;
    seen.add(full);
    const fixed = `. ${word.charAt(0).toUpperCase()}${word.slice(1)}`;
    issues.push({
      id: `cap-${issues.length}`,
      original: full,
      suggestion: fixed,
      reason: 'Huruf awal kalimat setelah tanda titik harus kapital (PUEBI)',
    });
  }

  for (const [regex, replacement, reason] of NON_STANDARD_ID_WORDS) {
    let m: RegExpExecArray | null;
    regex.lastIndex = 0;
    while ((m = regex.exec(plain)) !== null) {
      const found = m[0];
      const key = found.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const casedReplacement =
        found[0] === found[0].toUpperCase()
          ? replacement.charAt(0).toUpperCase() + replacement.slice(1)
          : replacement;
      issues.push({
        id: `kbbi-${key}`,
        original: found,
        suggestion: casedReplacement,
        reason,
      });
    }
  }

  return issues;
}

export interface WordFontOption {
  label: string;
  value: string;
  cssStack: string;
  category: 'Serif' | 'Sans' | 'Mono';
}

export const WORD_FONT_OPTIONS: WordFontOption[] = [
  {
    label: 'Times New Roman',
    value: 'Times New Roman',
    cssStack: "'Times New Roman', 'Newsreader', Times, serif",
    category: 'Serif',
  },
  {
    label: 'Calibri',
    value: 'Calibri',
    cssStack: "'Calibri', 'Carlito', 'Segoe UI', sans-serif",
    category: 'Sans',
  },
  {
    label: 'Arial',
    value: 'Arial',
    cssStack: "'Arial', 'Plus Jakarta Sans', Helvetica, sans-serif",
    category: 'Sans',
  },
  {
    label: 'Cambria',
    value: 'Cambria',
    cssStack: "'Cambria', 'Caladea', Georgia, serif",
    category: 'Serif',
  },
  {
    label: 'Georgia',
    value: 'Georgia',
    cssStack: "'Georgia', 'Lora', serif",
    category: 'Serif',
  },
  {
    label: 'Garamond',
    value: 'Garamond',
    cssStack: "'Garamond', 'EB Garamond', Georgia, serif",
    category: 'Serif',
  },
  {
    label: 'Book Antiqua',
    value: 'Book Antiqua',
    cssStack: "'Book Antiqua', 'Palatino Linotype', 'Lora', Georgia, serif",
    category: 'Serif',
  },
  {
    label: 'Palatino Linotype',
    value: 'Palatino Linotype',
    cssStack: "'Palatino Linotype', 'Book Antiqua', 'Lora', Georgia, serif",
    category: 'Serif',
  },
  {
    label: 'Segoe UI',
    value: 'Segoe UI',
    cssStack: "'Segoe UI', 'Plus Jakarta Sans', system-ui, sans-serif",
    category: 'Sans',
  },
  {
    label: 'Tahoma',
    value: 'Tahoma',
    cssStack: "'Tahoma', 'Carlito', Geneva, sans-serif",
    category: 'Sans',
  },
  {
    label: 'Verdana',
    value: 'Verdana',
    cssStack: "'Verdana', 'Carlito', Geneva, sans-serif",
    category: 'Sans',
  },
  {
    label: 'Trebuchet MS',
    value: 'Trebuchet MS',
    cssStack: "'Trebuchet MS', 'Plus Jakarta Sans', sans-serif",
    category: 'Sans',
  },
  {
    label: 'Century Gothic',
    value: 'Century Gothic',
    cssStack: "'Century Gothic', 'Plus Jakarta Sans', sans-serif",
    category: 'Sans',
  },
  {
    label: 'Courier New',
    value: 'Courier New',
    cssStack: "'Courier New', 'JetBrains Mono', Courier, monospace",
    category: 'Mono',
  },
  {
    label: 'Consolas',
    value: 'Consolas',
    cssStack: "'Consolas', 'JetBrains Mono', monospace",
    category: 'Mono',
  },
  {
    label: 'Plus Jakarta Sans',
    value: 'Plus Jakarta Sans',
    cssStack: "'Plus Jakarta Sans', system-ui, sans-serif",
    category: 'Sans',
  },
];

const EMPTY_LEADING_INLINE_TAG_RE =
  /^(?:<(?:strong|b|em|i|u|s|sub|sup|span\b(?![^>]*data-ooxml-tab)[^>]*)>(?:[ \r\n\u00A0\u200B\uFEFF]|&nbsp;)*<\/(?:strong|b|em|i|u|s|sub|sup|span)>)+/i;
const LEADING_OOXML_TAB_SPAN_RE =
  /^((?:<(?:strong|b|em|i|u|s|sub|sup|span\b(?![^>]*data-ooxml-tab)[^>]*)>(?:[ \r\n\u00A0\u200B\uFEFF]|&nbsp;)*)*)<span\b[^>]*data-ooxml-tab="1"[^>]*>[\s\t\u2003]*<\/span>(?:[\s\u00A0\u2002\u2003\u2007\u200B\uFEFF\t]|&nbsp;|&ensp;|&emsp;|&#9;|&#x0*9;|&#8195;|&#x2003;)*/i;
const LEADING_TAB_TOKEN_RE =
  /^((?:<(?:strong|b|em|i|u|s|sub|sup|span\b[^>]*)>(?:[\s\u00A0\u200B\uFEFF]|&nbsp;)*)*)(?:[\s\u00A0\u2002\u2007\u200B\uFEFF]|&nbsp;|&ensp;)*(?:&emsp;|\u2003|\t|&#9;|&#x0*9;|&#8195;|&#x2003;)+(?:[\s\u00A0\u2002\u2003\u2007\u200B\uFEFF\t]|&nbsp;|&ensp;|&emsp;|&#9;|&#x0*9;|&#8195;|&#x2003;)*/i;
const LEADING_SPACE_ONLY_RE =
  /^((?:<(?:strong|b|em|i|u|s|sub|sup|span\b[^>]*)>)*)(?:[\s\u00A0\u2002\u2007\u200B\uFEFF]|&nbsp;|&ensp;)+/i;
const LEADING_INDENT_WS_RE = /^[\t\u2003\u2002\u2007\u00A0\u200B\uFEFF \r\n]+/;

/**
 * Strips leading tabs (<w:tab/> -> &emsp;, literal \t, or <span data-ooxml-tab="1">) and excess leading spaces
 * at the very start of an indented paragraph while preserving all internal tabs
 * (e.g. colon alignment on Cover pages or page-number tabs in Table of Contents).
 */
export function stripLeadingIndentArtifactsFromHtml(
  rawHtml: string,
  options: { stripLeadingSpaces?: boolean } = {}
): { html: string; hadLeadingTab: boolean } {
  const { stripLeadingSpaces = true } = options;
  let html = rawHtml;
  let hadLeadingTab = false;

  for (let pass = 0; pass < 16; pass++) {
    const before = html;
    html = html.replace(EMPTY_LEADING_INLINE_TAG_RE, '');

    if (LEADING_OOXML_TAB_SPAN_RE.test(html)) {
      hadLeadingTab = true;
      html = html.replace(LEADING_OOXML_TAB_SPAN_RE, '$1');
      html = html.replace(EMPTY_LEADING_INLINE_TAG_RE, '');
      continue;
    }

    if (LEADING_TAB_TOKEN_RE.test(html)) {
      hadLeadingTab = true;
      html = html.replace(LEADING_TAB_TOKEN_RE, '$1');
      html = html.replace(EMPTY_LEADING_INLINE_TAG_RE, '');
      continue;
    }

    if (stripLeadingSpaces && LEADING_SPACE_ONLY_RE.test(html)) {
      html = html.replace(LEADING_SPACE_ONLY_RE, '$1');
      html = html.replace(EMPTY_LEADING_INLINE_TAG_RE, '');
      continue;
    }

    if (html === before) break;
  }

  return { html, hadLeadingTab };
}

/**
 * Strips leading tabs (\t, \u2003 em-space) and excess leading spaces from the
 * start of an indented paragraph while preserving internal tabs and spaces.
 */
export function stripLeadingParagraphWhitespaceAndTabs(text: string): string {
  return text.replace(LEADING_INDENT_WS_RE, '');
}

export function getFontCssStack(fontFamily: string): string {
  const found = WORD_FONT_OPTIONS.find(
    (f) => f.value.toLowerCase() === (fontFamily || '').toLowerCase()
  );
  return found ? found.cssStack : `'${fontFamily || 'Times New Roman'}', 'Newsreader', Times, serif`;
}

/**
 * Parses BibTeX (.bib) or RIS (.ris) citation text into BibliographyItem payloads.
 */
export function parseBibTexOrRis(raw: string): Array<Omit<BibliographyItem, 'id'>> {
  const text = raw.trim();
  if (!text) return [];
  const results: Array<Omit<BibliographyItem, 'id'>> = [];

  if (/^TY\s*-/m.test(text)) {
    const blocks = text.split(/\nER\s*-[^\n]*/i);
    for (const block of blocks) {
      if (!block.trim()) continue;
      const authors: string[] = [];
      let title = '';
      let year = '';
      let publisher = '';
      for (const line of block.split(/\r?\n/)) {
        const m = line.match(/^([A-Z0-9]{2})\s*-\s*(.+)$/);
        if (!m) continue;
        const [, tag, val] = m;
        const cleanVal = val.trim();
        if (tag === 'AU' || tag === 'A1') authors.push(cleanVal);
        else if ((tag === 'TI' || tag === 'T1') && !title) title = cleanVal;
        else if ((tag === 'PY' || tag === 'Y1') && !year) year = cleanVal.slice(0, 4);
        else if ((tag === 'PB' || tag === 'JO' || tag === 'T2') && !publisher) publisher = cleanVal;
      }
      if (title || authors.length > 0) {
        results.push({
          author: authors.join('; ') || 'Anonim',
          year: year || String(new Date().getFullYear()),
          title: title || 'Tanpa Judul',
          publisher: publisher || 'Sumber Akademik',
        });
      }
    }
    return results;
  }

  const entries = text.split(/(?=@\w+\s*\{)/g).filter((b) => b.trim().startsWith('@'));
  for (const entry of entries) {
    const readField = (name: string): string => {
      const re = new RegExp(`\\b${name}\\s*=\\s*(?:\\{([\\s\\S]*?)\\}|"([\\s\\S]*?)"|(\\d{4}))`, 'i');
      const m = entry.match(re);
      return (m?.[1] || m?.[2] || m?.[3] || '').replace(/\s+/g, ' ').replace(/[{}]/g, '').trim();
    };
    const title = readField('title');
    const author = readField('author');
    const year = readField('year') || String(new Date().getFullYear());
    const publisher = readField('publisher') || readField('journal') || readField('booktitle') || 'Sumber Akademik';
    if (title || author) {
      results.push({
        author: author || 'Anonim',
        year,
        title: title || 'Tanpa Judul',
        publisher,
      });
    }
  }
  return results;
}
