import {
  AlignmentType,
  BookmarkEnd,
  BookmarkStart,
  BorderStyle,
  ColumnBreak,
  DeletedTextRun,
  Document,
  ExternalHyperlink,
  Footer,
  FootnoteReferenceRun,
  Header,
  HeadingLevel,
  HeightRule,
  HorizontalPositionAlign,
  HorizontalPositionRelativeFrom,
  ImageRun,
  InsertedTextRun,
  InternalHyperlink,
  INumberingOptions,
  ISectionOptions,
  ISectionPropertiesOptions,
  IStylesOptions,
  LeaderType,
  LevelFormat,
  LineNumberRestartFormat,
  LineRuleType,
  NumberFormat,
  Packer,
  PageBorderDisplay,
  PageBorderOffsetFrom,
  PageBreak,
  PageNumber,
  PageOrientation as DocxPageOrientation,
  Paragraph,
  ParagraphChild,
  SectionType,
  ShadingType,
  Tab,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TabStopPosition,
  TabStopType,
  TextRun,
  TextWrappingSide,
  TextWrappingType,
  VerticalAlignTable,
  VerticalPositionAlign,
  VerticalPositionRelativeFrom,
  WidthType,
} from 'docx';
import fileSaver from 'file-saver';
import JSZip from 'jszip';
const saveAs =
  (fileSaver as unknown as { saveAs?: typeof fileSaver }).saveAs ?? fileSaver;
import {
  AwanDocument,
  DocSection,
  MailMergeRecipient,
  OoxmlPageNumberFormat,
  PageBorderConfig,
  PageBorderStyle,
  SectionPageSetupOverride,
} from '../types/document';
import {
  applyMailMergeToHtml,
  computePageNumbers,
  DOC_ACCENT_HEX,
  documentToMarkdown,
  extractCaptions,
  formatBibliographyEntryText,
  generateTocEntries,
  getPaperDimensionsMm,
  PAGE_COLOR_HEX,
  sortBibliography,
  stripLeadingParagraphWhitespaceAndTabs,
} from './documentLogic';
import {
  EMU_PER_PX,
  PX_PER_CM,
  TWIPS_PER_PX,
  cmToTwips,
  emuToCm,
  mmToTwips,
  parseCssLengthToTwips,
  ptToTwips,
} from './ooxmlUnits';
import { sanitizeOoxmlBookmarkName } from './richFootnoteAndBookmark';
export { stripLeadingParagraphWhitespaceAndTabs };

export interface RasterizedSvgEntry {
  data: Uint8Array;
  width: number;
  height: number;
}

interface CustomListNumberingSpec {
  reference: string;
  baseRef: string;
  startNum?: number;
  level?: number;
  leftTwips?: number;
  hangingTwips?: number;
  numFmt?: string;
  lvlText?: string;
}

export interface DrawingShadowSpec {
  blurRadEmu: number;
  distEmu: number;
  dirAngle60k: number;
  colorHex: string;
  alpha100k: number;
}

interface DocxRenderContext {
  fontName: string;
  defaultHalfPt: number;
  lineTwips: number;
  paraBeforeTwips: number;
  paraAfterTwips: number;
  paraIndentLeftTwips: number;
  paraIndentRightTwips: number;
  paraFirstLineTwips: number;
  paraHangingTwips: number;
  importedFromWord?: boolean;
  tabStops?: Array<{ type: (typeof TabStopType)[keyof typeof TabStopType]; position: number }>;
  contentWidthTwips: number;
  revisionAuthor: string;
  revisionDate: string;
  nextListInstance: () => number;
  nextRevisionId: () => number;
  nextFloatingZIndex: () => number;
  allocateBookmark: (rawName: string) => { id: number; name: string } | null;
  referencedInternalAnchors: Set<string>;
  registerCustomListConfig: (opts: {
    baseRef: string;
    startNum?: number;
    level?: number;
    leftTwips?: number;
    hangingTwips?: number;
    numFmt?: string;
    lvlText?: string;
  }) => string;
  footnotesMap: Record<string, string>;
  svgPngMap: Map<string, RasterizedSvgEntry>;
  imageEffectsQueue: Array<DrawingShadowSpec | null>;
}

function parseCssColorToHex(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const s = raw.trim();
  const hex3 = s.match(/^#([0-9a-f]{3})$/i);
  if (hex3) {
    return hex3[1]
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase();
  }
  const hex6 = s.match(/^#([0-9a-f]{6})$/i);
  if (hex6) return hex6[1].toUpperCase();
  const rgb = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgb) {
    const toHex = (n: string) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0');
    return `${toHex(rgb[1])}${toHex(rgb[2])}${toHex(rgb[3])}`.toUpperCase();
  }
  return undefined;
}

function parseCssFontSizeToHalfPt(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const m = raw.trim().toLowerCase().match(/^(\d+(?:\.\d+)?)\s*(pt|px)$/);
  if (!m) return undefined;
  const val = parseFloat(m[1]);
  if (Number.isNaN(val) || val <= 0) return undefined;
  const pt = m[2] === 'px' ? val * 0.75 : val;
  return Math.round(pt * 2);
}

function parseCssFontFamily(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const primary = raw.split(',')[0]?.replace(/['"]/g, '').trim();
  if (!primary || /^(serif|sans-serif|monospace|inherit|initial|unset)$/i.test(primary)) {
    return undefined;
  }
  return primary;
}

function parseCssLineHeightSpec(
  raw: string | undefined,
  fallbackTwips: number
): { line: number; lineRule: (typeof LineRuleType)[keyof typeof LineRuleType] } {
  if (!raw) return { line: fallbackTwips, lineRule: LineRuleType.AUTO };
  const trimmed = raw.trim().toLowerCase();
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    const mult = parseFloat(trimmed);
    if (!Number.isNaN(mult) && mult >= 0.8 && mult <= 4) {
      return { line: Math.round(mult * 240), lineRule: LineRuleType.AUTO };
    }
  }
  const exactMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*(pt|px|cm|mm)$/);
  if (exactMatch) {
    const twips = parseCssLengthToTwips(trimmed);
    if (twips && twips >= 20 && twips <= 4000) {
      return { line: twips, lineRule: LineRuleType.EXACT };
    }
  }
  return { line: fallbackTwips, lineRule: LineRuleType.AUTO };
}

function parseCssLineHeightToTwips(raw: string | undefined, fallbackTwips: number): number {
  return parseCssLineHeightSpec(raw, fallbackTwips).line;
}

export interface ParsedDocxTabStop {
  type: (typeof TabStopType)[keyof typeof TabStopType];
  position: number;
  leader?: (typeof LeaderType)[keyof typeof LeaderType];
}

export function parseTabStopsAttr(raw: string | null | undefined): ParsedDocxTabStop[] {
  if (!raw || !raw.trim()) return [];
  const out: ParsedDocxTabStop[] = [];
  for (const token of raw.split(',')) {
    const [posStrRaw, valStr, leaderStr] = token.trim().split(':');
    const posStr = (posStrRaw || '').trim().toLowerCase();
    let position: number;
    if (posStr.endsWith('tw')) {
      const tw = parseFloat(posStr.slice(0, -2));
      if (!Number.isFinite(tw) || tw <= 0) continue;
      position = Math.round(tw);
    } else {
      const posCm = parseFloat(posStr);
      if (!Number.isFinite(posCm) || posCm <= 0) continue;
      position = cmToTwips(posCm);
    }
    const val = (valStr || 'left').toLowerCase();
    const type =
      val === 'right'
        ? TabStopType.RIGHT
        : val === 'center'
          ? TabStopType.CENTER
          : val === 'decimal'
            ? TabStopType.DECIMAL
            : val === 'bar'
              ? TabStopType.BAR
              : TabStopType.LEFT;
    const ldr = (leaderStr || 'none').toLowerCase();
    const leader: ParsedDocxTabStop['leader'] =
      ldr === 'dot'
        ? LeaderType.DOT
        : ldr === 'middledot'
          ? LeaderType.MIDDLE_DOT
          : ldr === 'hyphen'
            ? LeaderType.HYPHEN
            : ldr === 'heavy'
              ? ('heavy' as unknown as (typeof LeaderType)[keyof typeof LeaderType])
              : ldr === 'underscore'
                ? LeaderType.UNDERSCORE
                : undefined;
    out.push({
      type,
      position,
      ...(leader ? { leader } : {}),
    });
  }
  return out;
}

interface DocxBorderDef {
  style: (typeof BorderStyle)[keyof typeof BorderStyle];
  size: number;
  color: string;
}

function parseCssBorderSide(raw: string | undefined): DocxBorderDef | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const lower = trimmed.toLowerCase();
  if (lower === 'none' || lower === '0' || lower === '0px' || /\bnone\b/.test(lower)) {
    return { style: BorderStyle.NONE, size: 0, color: 'auto' };
  }
  const style = /\bdouble\b/.test(lower)
    ? BorderStyle.DOUBLE
    : /\bdashed\b/.test(lower)
      ? BorderStyle.DASHED
      : /\bdotted\b/.test(lower)
        ? BorderStyle.DOTTED
        : BorderStyle.SINGLE;

  const widthMatch = lower.match(/(\d+(?:\.\d+)?)\s*(pt|px)/);
  let sizeEighths = 4;
  if (widthMatch) {
    const n = parseFloat(widthMatch[1]);
    const pt = widthMatch[2] === 'px' ? n * 0.75 : n;
    sizeEighths = Math.max(2, Math.min(96, Math.round(pt * 8)));
    if (style === BorderStyle.DOUBLE && sizeEighths > 8) {
      sizeEighths = Math.max(4, Math.round(sizeEighths / 2));
    }
  }

  const hexMatch = trimmed.match(/#[0-9a-f]{3,6}|rgba?\([^)]+\)/i);
  const color = parseCssColorToHex(hexMatch?.[0]) || '000000';
  return { style, size: sizeEighths, color };
}

function parseElementBorders(el: HTMLElement): {
  top?: DocxBorderDef;
  bottom?: DocxBorderDef;
  left?: DocxBorderDef;
  right?: DocxBorderDef;
} | undefined {
  const s = el.style;
  if (!s) return undefined;
  const allBdr = parseCssBorderSide(s.border);
  const top = parseCssBorderSide(s.borderTop) ?? allBdr;
  const bottom = parseCssBorderSide(s.borderBottom) ?? allBdr;
  const left = parseCssBorderSide(s.borderLeft) ?? allBdr;
  const right = parseCssBorderSide(s.borderRight) ?? allBdr;
  if (!top && !bottom && !left && !right) return undefined;
  return { top, bottom, left, right };
}

function parseStyleStringMap(css: string | undefined): Record<string, string> {
  const map: Record<string, string> = {};
  if (!css) return map;
  for (const part of css.split(';')) {
    const colonIdx = part.indexOf(':');
    if (colonIdx <= 0) continue;
    const key = part.slice(0, colonIdx).trim().toLowerCase();
    const val = part.slice(colonIdx + 1).trim();
    if (key && val) map[key] = val;
  }
  return map;
}

export function readImageBinaryDimensions(
  data: Uint8Array,
  type?: string
): { width: number; height: number } | null {
  if (!data || data.length < 10) return null;
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);

  // PNG: 8-byte signature + IHDR chunk at bytes 16..23 (big-endian uint32 width & height)
  if (
    data.length >= 24 &&
    data[0] === 0x89 &&
    data[1] === 0x50 &&
    data[2] === 0x4e &&
    data[3] === 0x47
  ) {
    const width = view.getUint32(16, false);
    const height = view.getUint32(20, false);
    if (width > 0 && height > 0) return { width, height };
  }

  // GIF: "GIF87a" / "GIF89a" + little-endian uint16 width & height at bytes 6..9
  if (data.length >= 10 && data[0] === 0x47 && data[1] === 0x49 && data[2] === 0x46) {
    const width = view.getUint16(6, true);
    const height = view.getUint16(8, true);
    if (width > 0 && height > 0) return { width, height };
  }

  // BMP: "BM" + signed int32 width & height in DIB header at bytes 18..25
  if (data.length >= 26 && data[0] === 0x42 && data[1] === 0x4d) {
    const width = Math.abs(view.getInt32(18, true));
    const height = Math.abs(view.getInt32(22, true));
    if (width > 0 && height > 0) return { width, height };
  }

  // WebP: "RIFF"...."WEBP"
  if (
    data.length >= 30 &&
    data[0] === 0x52 &&
    data[1] === 0x49 &&
    data[2] === 0x46 &&
    data[3] === 0x46 &&
    data[8] === 0x57 &&
    data[9] === 0x45 &&
    data[10] === 0x42 &&
    data[11] === 0x50
  ) {
    const chunk = String.fromCharCode(data[12], data[13], data[14], data[15]);
    if (chunk === 'VP8X' && data.length >= 30) {
      const width = 1 + (data[24] | (data[25] << 8) | (data[26] << 16));
      const height = 1 + (data[27] | (data[28] << 8) | (data[29] << 16));
      if (width > 0 && height > 0) return { width, height };
    } else if (chunk === 'VP8 ' && data.length >= 30) {
      const width = view.getUint16(26, true) & 0x3fff;
      const height = view.getUint16(28, true) & 0x3fff;
      if (width > 0 && height > 0) return { width, height };
    } else if (chunk === 'VP8L' && data.length >= 25) {
      const bits = view.getUint32(21, true);
      const width = (bits & 0x3fff) + 1;
      const height = ((bits >> 14) & 0x3fff) + 1;
      if (width > 0 && height > 0) return { width, height };
    }
  }

  // JPEG: 0xFFD8 SOI followed by markers until SOF0..SOF3 / SOF5..SOF7 / SOF9..SOF11 / SOF13..SOF15
  if ((data[0] === 0xff && data[1] === 0xd8) || type === 'jpg') {
    let offset = 2;
    while (offset + 4 < data.length) {
      if (data[offset] !== 0xff) {
        offset++;
        continue;
      }
      while (offset < data.length && data[offset] === 0xff) offset++;
      if (offset >= data.length) break;
      const marker = data[offset++];
      if (marker === 0xd9 || marker === 0xda) break; // EOI or SOS
      if (marker >= 0xd0 && marker <= 0xd8) continue;
      if (offset + 2 > data.length) break;
      const segLen = view.getUint16(offset, false);
      const isSof =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);
      if (isSof && offset + 7 <= data.length) {
        const height = view.getUint16(offset + 3, false);
        const width = view.getUint16(offset + 5, false);
        if (width > 0 && height > 0) return { width, height };
      }
      if (segLen < 2) break;
      offset += segLen;
    }
  }

  return null;
}

function parseDataUrlImage(
  src: string
): { type: 'png' | 'jpg' | 'gif' | 'bmp'; data: Uint8Array } | null {
  const match = src.match(/^data:image\/(png|jpeg|jpg|gif|bmp);base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) return null;
  const rawExt = match[1].toLowerCase();
  const type = rawExt === 'jpeg' ? 'jpg' : (rawExt as 'png' | 'jpg' | 'gif' | 'bmp');
  const cleanB64 = match[2].replace(/\s+/g, '');

  try {
    if (typeof atob === 'function') {
      const binary = atob(cleanB64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return { type, data: bytes };
    }
    if (typeof Buffer !== 'undefined') {
      return { type, data: new Uint8Array(Buffer.from(cleanB64, 'base64')) };
    }
  } catch {
    return null;
  }
  return null;
}

function buildPageBorders(
  borderStyle: PageBorderStyle,
  accentHex: string,
  customCfg?: PageBorderConfig
) {
  const effectiveStyle =
    customCfg && customCfg.boxType !== 'none' ? customCfg.lineStyle : borderStyle;
  if (!effectiveStyle || effectiveStyle === 'none') return undefined;
  const styleMap = {
    single: BorderStyle.SINGLE,
    double: BorderStyle.DOUBLE,
    dashed: BorderStyle.DASHED,
  } as const;
  const resolvedColor = (customCfg?.colorHex || `#${accentHex}`).replace('#', '');
  const resolvedSize = customCfg?.widthPx
    ? Math.max(4, Math.min(36, Math.round(customCfg.widthPx * 6)))
    : effectiveStyle === 'double'
      ? 12
      : 8;
  const bdr = {
    style: styleMap[effectiveStyle],
    size: resolvedSize,
    space: 24,
    color: resolvedColor,
  };
  return {
    pageBorders: {
      display: PageBorderDisplay.ALL_PAGES,
      offsetFrom: PageBorderOffsetFrom.PAGE,
    },
    pageBorderTop: bdr,
    pageBorderBottom: bdr,
    pageBorderLeft: bdr,
    pageBorderRight: bdr,
  };
}

function mapOoxmlPageNumberFormat(
  fmt: OoxmlPageNumberFormat | undefined
): (typeof NumberFormat)[keyof typeof NumberFormat] | undefined {
  switch (fmt) {
    case 'decimal':
      return NumberFormat.DECIMAL;
    case 'lowerRoman':
      return NumberFormat.LOWER_ROMAN;
    case 'upperRoman':
      return NumberFormat.UPPER_ROMAN;
    case 'lowerLetter':
      return NumberFormat.LOWER_LETTER;
    case 'upperLetter':
      return NumberFormat.UPPER_LETTER;
    default:
      return undefined;
  }
}

function buildPagePropsFromSetup(doc: AwanDocument, override?: SectionPageSetupOverride) {
  const orientation = override?.orientation || doc.pageSetup.orientation || 'portrait';
  // docx v9 swaps width/height internally when orientation is LANDSCAPE, so pass portrait dimensions.
  const portraitDim = getPaperDimensionsMm(doc.pageSetup.paperSize, 'portrait');
  const margins = override?.marginsCm || doc.pageSetup.margins;
  const accentHex = (DOC_ACCENT_HEX[doc.pageSetup.docAccentColor]?.primary || '#1F2937').replace('#', '');
  const exactPortraitW = override?.pageWidthTwips || doc.pageSetup.customWidthTwips;
  const exactPortraitH = override?.pageHeightTwips || doc.pageSetup.customHeightTwips;
  const portraitWidthTwips =
    exactPortraitW && exactPortraitW > 0
      ? Math.round(exactPortraitW)
      : doc.pageSetup.paperSize === 'Letter'
        ? 12240
        : mmToTwips(portraitDim.widthMm);
  const portraitHeightTwips =
    exactPortraitH && exactPortraitH > 0
      ? Math.round(exactPortraitH)
      : doc.pageSetup.paperSize === 'Letter'
        ? 15840
        : mmToTwips(portraitDim.heightMm);

  return {
    size: {
      width: portraitWidthTwips,
      height: portraitHeightTwips,
      orientation:
        orientation === 'landscape'
          ? DocxPageOrientation.LANDSCAPE
          : DocxPageOrientation.PORTRAIT,
    },
    margin: {
      top: cmToTwips(margins.top),
      left: cmToTwips(margins.left),
      bottom: cmToTwips(margins.bottom),
      right: cmToTwips(margins.right),
      header:
        doc.pageSetup.headerDistanceCm !== undefined
          ? cmToTwips(doc.pageSetup.headerDistanceCm)
          : 720,
      footer:
        doc.pageSetup.footerDistanceCm !== undefined
          ? cmToTwips(doc.pageSetup.footerDistanceCm)
          : 720,
      gutter: 0,
    },
    borders: buildPageBorders(doc.pageSetup.pageBorder, accentHex, doc.pageSetup.pageBorderConfig),
  };
}

function buildDocumentStyles(ctx: DocxRenderContext): IStylesOptions {
  return {
    default: {
      document: {
        run: {
          font: ctx.fontName,
          size: ctx.defaultHalfPt,
          color: '000000',
        },
        paragraph: {
          spacing: {
            line: ctx.lineTwips,
            lineRule: LineRuleType.AUTO,
            before: ctx.paraBeforeTwips,
            after: ctx.paraAfterTwips,
          },
        },
      },
      heading1: {
        run: {
          font: ctx.fontName,
          size: ctx.importedFromWord ? ctx.defaultHalfPt : ctx.defaultHalfPt + 4,
          bold: true,
          color: '000000',
        },
        paragraph: {
          alignment: ctx.importedFromWord ? AlignmentType.LEFT : AlignmentType.CENTER,
          spacing: {
            before: 240,
            after: 160,
            line: ctx.lineTwips,
            lineRule: LineRuleType.AUTO,
          },
          keepNext: true,
          keepLines: true,
        },
      },
      heading2: {
        run: {
          font: ctx.fontName,
          size: ctx.defaultHalfPt,
          bold: true,
          color: '000000',
        },
        paragraph: {
          alignment: AlignmentType.LEFT,
          spacing: {
            before: 200,
            after: 100,
            line: ctx.lineTwips,
            lineRule: LineRuleType.AUTO,
          },
          keepNext: true,
          keepLines: true,
        },
      },
      heading3: {
        run: {
          font: ctx.fontName,
          size: ctx.defaultHalfPt,
          bold: true,
          italics: true,
          color: '000000',
        },
        paragraph: {
          alignment: AlignmentType.LEFT,
          spacing: {
            before: 160,
            after: 80,
            line: ctx.lineTwips,
            lineRule: LineRuleType.AUTO,
          },
          keepNext: true,
          keepLines: true,
        },
      },
      listParagraph: {
        run: {
          font: ctx.fontName,
          size: ctx.defaultHalfPt,
          color: '000000',
        },
        paragraph: {
          spacing: {
            line: ctx.lineTwips,
            lineRule: LineRuleType.AUTO,
            after: 80,
          },
          indent: {
            left: 720,
            hanging: 360,
          },
        },
      },
    },
    paragraphStyles: [
      {
        id: 'Normal',
        name: 'Normal',
        quickFormat: true,
        run: {
          font: ctx.fontName,
          size: ctx.defaultHalfPt,
          color: '000000',
        },
        paragraph: {
          spacing: {
            line: ctx.lineTwips,
            lineRule: LineRuleType.AUTO,
            before: ctx.paraBeforeTwips,
            after: ctx.paraAfterTwips,
          },
        },
      },
      {
        id: 'Caption',
        name: 'Caption',
        basedOn: 'Normal',
        next: 'Normal',
        quickFormat: true,
        run: {
          font: ctx.fontName,
          size: Math.max(20, ctx.defaultHalfPt - 2),
          bold: true,
          color: '000000',
        },
        paragraph: {
          alignment: AlignmentType.CENTER,
          spacing: { before: 140, after: 80, line: 276, lineRule: LineRuleType.AUTO },
          keepNext: true,
        },
      },
    ],
  };
}

function buildNumberingConfig(
  fontName: string,
  customConfigs: CustomListNumberingSpec[] = []
): INumberingOptions {
  const makeLevels = (
    formats: Array<{
      format: (typeof LevelFormat)[keyof typeof LevelFormat];
      text: string;
      font?: string;
      start?: number;
      leftTwips?: number;
      hangingTwips?: number;
    }>
  ) =>
    formats.map((f, idx) => ({
      level: idx,
      start: f.start ?? 1,
      format: f.format,
      text: f.text,
      alignment: AlignmentType.LEFT,
      style: {
        run: {
          font: f.font || fontName,
        },
        paragraph: {
          indent: {
            left: f.leftTwips !== undefined ? f.leftTwips : 720 * (idx + 1),
            hanging: f.hangingTwips !== undefined ? f.hangingTwips : 360,
          },
        },
      },
    }));

  const baseSpecs: Record<
    string,
    Array<{ format: (typeof LevelFormat)[keyof typeof LevelFormat]; text: string; font?: string }>
  > = {
    'awandocs-bullet': [
      { format: LevelFormat.BULLET, text: '•', font: 'Arial' },
      { format: LevelFormat.BULLET, text: '◦', font: 'Arial' },
      { format: LevelFormat.BULLET, text: '▪', font: 'Arial' },
    ],
    'awandocs-decimal': [
      { format: LevelFormat.DECIMAL, text: '%1.' },
      { format: LevelFormat.LOWER_LETTER, text: '%2.' },
      { format: LevelFormat.LOWER_ROMAN, text: '%3.' },
    ],
    'awandocs-multilevel': [
      { format: LevelFormat.DECIMAL, text: '%1.' },
      { format: LevelFormat.DECIMAL, text: '%1.%2.' },
      { format: LevelFormat.DECIMAL, text: '%1.%2.%3.' },
    ],
    'awandocs-alpha-lower': [
      { format: LevelFormat.LOWER_LETTER, text: '%1.' },
      { format: LevelFormat.LOWER_ROMAN, text: '%2.' },
      { format: LevelFormat.DECIMAL, text: '%3.' },
    ],
    'awandocs-alpha-upper': [
      { format: LevelFormat.UPPER_LETTER, text: '%1.' },
      { format: LevelFormat.DECIMAL, text: '%2.' },
      { format: LevelFormat.LOWER_LETTER, text: '%3.' },
    ],
    'awandocs-roman-lower': [
      { format: LevelFormat.LOWER_ROMAN, text: '%1.' },
      { format: LevelFormat.LOWER_LETTER, text: '%2.' },
      { format: LevelFormat.DECIMAL, text: '%3.' },
    ],
    'awandocs-roman-upper': [
      { format: LevelFormat.UPPER_ROMAN, text: '%1.' },
      { format: LevelFormat.UPPER_LETTER, text: '%2.' },
      { format: LevelFormat.DECIMAL, text: '%3.' },
    ],
  };

  const config = Object.entries(baseSpecs).map(([reference, levels]) => ({
    reference,
    levels: makeLevels(levels),
  }));

  const mapNumFmtToLevelFormat = (
    fmt?: string
  ): (typeof LevelFormat)[keyof typeof LevelFormat] | undefined => {
    switch ((fmt || '').trim()) {
      case 'upperRoman':
        return LevelFormat.UPPER_ROMAN;
      case 'lowerRoman':
        return LevelFormat.LOWER_ROMAN;
      case 'upperLetter':
        return LevelFormat.UPPER_LETTER;
      case 'lowerLetter':
        return LevelFormat.LOWER_LETTER;
      case 'decimal':
        return LevelFormat.DECIMAL;
      case 'bullet':
        return LevelFormat.BULLET;
      default:
        return undefined;
    }
  };

  for (const cs of customConfigs) {
    const spec = baseSpecs[cs.baseRef] || baseSpecs['awandocs-decimal'];
    const targetLevel = Math.max(0, Math.min(8, cs.level ?? 0));
    const levelCount = Math.max(spec.length, targetLevel + 1);
    const customFormat = mapNumFmtToLevelFormat(cs.numFmt);
    const expanded = Array.from({ length: levelCount }, (_, idx) => {
      const baseLvl = spec[idx % spec.length];
      const defaultText =
        idx < spec.length
          ? baseLvl.text
          : baseLvl.text.replace(/%\d+/g, `%${idx + 1}`);
      const isTarget = cs.level === undefined || idx === targetLevel;
      const format = isTarget && customFormat ? customFormat : baseLvl.format;
      const text = isTarget && cs.lvlText ? cs.lvlText : defaultText;
      return {
        ...baseLvl,
        format,
        text,
        font: format === LevelFormat.BULLET ? (baseLvl.font || 'Arial') : undefined,
        start: isTarget && cs.startNum && cs.startNum > 1 ? cs.startNum : 1,
        leftTwips: isTarget && cs.leftTwips !== undefined ? cs.leftTwips : undefined,
        hangingTwips: isTarget && cs.hangingTwips !== undefined ? cs.hangingTwips : undefined,
      };
    });
    config.push({
      reference: cs.reference,
      levels: makeLevels(expanded),
    });
  }

  return { config };
}

interface RunStyleOptions {
  font?: string;
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  superScript?: boolean;
  subScript?: boolean;
  allCaps?: boolean;
  smallCaps?: boolean;
  shadingFill?: string;
  size?: number;
  color?: string;
}

function makeRun(
  text: string,
  fontName: string,
  defaultHalfPt: number,
  opts?: RunStyleOptions
): TextRun {
  return new TextRun({
    text,
    font: opts?.font || fontName,
    size: opts?.size ?? defaultHalfPt,
    bold: opts?.bold || undefined,
    italics: opts?.italics || undefined,
    underline: opts?.underline ? {} : undefined,
    strike: opts?.strike || undefined,
    superScript: opts?.superScript || undefined,
    subScript: opts?.subScript || undefined,
    allCaps: opts?.allCaps ? true : undefined,
    smallCaps: !opts?.allCaps && opts?.smallCaps ? true : undefined,
    shading: opts?.shadingFill
      ? { type: ShadingType.CLEAR, fill: opts.shadingFill, color: 'auto' }
      : undefined,
    color: opts?.color ?? '000000',
  });
}

function parseSvgDimensions(svgText: string): { width: number; height: number } {
  const vb = svgText.match(/viewBox=["']\s*[\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)\s*["']/i);
  const wAttr = svgText.match(/\bwidth=["'](\d+(?:\.\d+)?)/i);
  const hAttr = svgText.match(/\bheight=["'](\d+(?:\.\d+)?)/i);
  const width = Math.max(24, Math.round(Number(wAttr?.[1] || vb?.[1] || 480)));
  const height = Math.max(18, Math.round(Number(hAttr?.[1] || vb?.[2] || 220)));
  return { width, height };
}

async function rasterizeSvgDataUrlToPng(svgDataUrl: string): Promise<RasterizedSvgEntry | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined' || typeof Image === 'undefined') {
    return null;
  }
  let svgText = '';
  try {
    if (svgDataUrl.startsWith('data:image/svg+xml;utf8,')) {
      svgText = decodeURIComponent(svgDataUrl.slice('data:image/svg+xml;utf8,'.length));
    } else if (svgDataUrl.startsWith('data:image/svg+xml;base64,')) {
      svgText = atob(svgDataUrl.slice('data:image/svg+xml;base64,'.length));
    } else {
      return null;
    }
  } catch {
    return null;
  }

  const { width, height } = parseSvgDimensions(svgText);
  // Render at 2x scale so SmartArt, Charts, Shapes, and Icons stay crisp at 300 DPI in MS Word.
  const scale = 2;
  const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('SVG load failed'));
      el.src = objectUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return null;
    ctx2d.scale(scale, scale);
    ctx2d.drawImage(img, 0, 0, width, height);
    const pngUrl = canvas.toDataURL('image/png');
    const decoded = parseDataUrlImage(pngUrl);
    if (!decoded) return null;
    return { data: decoded.data, width, height };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function collectRasterizedSvgs(doc: AwanDocument): Promise<Map<string, RasterizedSvgEntry>> {
  const map = new Map<string, RasterizedSvgEntry>();
  if (typeof DOMParser === 'undefined' || typeof document === 'undefined') return map;

  const uniqueSources = new Set<string>();
  const parser = new DOMParser();

  for (const sec of doc.sections) {
    if (!sec.contentHtml) continue;
    const parsed = parser.parseFromString(`<div>${sec.contentHtml}</div>`, 'text/html');
    parsed.querySelectorAll('img').forEach((img) => {
      const src = img.getAttribute('src') || '';
      if (src.startsWith('data:image/svg+xml')) uniqueSources.add(src);
    });
    parsed.querySelectorAll('svg').forEach((svgEl) => {
      const serialized = svgEl.outerHTML;
      uniqueSources.add(`data:image/svg+xml;utf8,${encodeURIComponent(serialized)}`);
    });
  }

  await Promise.all(
    Array.from(uniqueSources).map(async (src) => {
      const entry = await rasterizeSvgDataUrlToPng(src);
      if (entry) map.set(src, entry);
    })
  );

  return map;
}

function mapHorizontalRelativeFrom(
  raw: string | null | undefined,
  fallback: (typeof HorizontalPositionRelativeFrom)[keyof typeof HorizontalPositionRelativeFrom]
): (typeof HorizontalPositionRelativeFrom)[keyof typeof HorizontalPositionRelativeFrom] {
  switch ((raw || '').trim()) {
    case 'page':
      return HorizontalPositionRelativeFrom.PAGE;
    case 'margin':
      return HorizontalPositionRelativeFrom.MARGIN;
    case 'column':
      return HorizontalPositionRelativeFrom.COLUMN;
    case 'character':
      return HorizontalPositionRelativeFrom.CHARACTER;
    case 'leftMargin':
      return HorizontalPositionRelativeFrom.LEFT_MARGIN;
    case 'rightMargin':
      return HorizontalPositionRelativeFrom.RIGHT_MARGIN;
    case 'insideMargin':
      return HorizontalPositionRelativeFrom.INSIDE_MARGIN;
    case 'outsideMargin':
      return HorizontalPositionRelativeFrom.OUTSIDE_MARGIN;
    default:
      return fallback;
  }
}

function mapVerticalRelativeFrom(
  raw: string | null | undefined,
  fallback: (typeof VerticalPositionRelativeFrom)[keyof typeof VerticalPositionRelativeFrom]
): (typeof VerticalPositionRelativeFrom)[keyof typeof VerticalPositionRelativeFrom] {
  switch ((raw || '').trim()) {
    case 'page':
      return VerticalPositionRelativeFrom.PAGE;
    case 'margin':
      return VerticalPositionRelativeFrom.MARGIN;
    case 'paragraph':
      return VerticalPositionRelativeFrom.PARAGRAPH;
    case 'line':
      return VerticalPositionRelativeFrom.LINE;
    case 'topMargin':
      return VerticalPositionRelativeFrom.TOP_MARGIN;
    case 'bottomMargin':
      return VerticalPositionRelativeFrom.BOTTOM_MARGIN;
    case 'insideMargin':
      return VerticalPositionRelativeFrom.INSIDE_MARGIN;
    case 'outsideMargin':
      return VerticalPositionRelativeFrom.OUTSIDE_MARGIN;
    default:
      return fallback;
  }
}

function mapHorizontalAlign(
  raw: string | null | undefined
): (typeof HorizontalPositionAlign)[keyof typeof HorizontalPositionAlign] | undefined {
  switch ((raw || '').trim().toLowerCase()) {
    case 'left':
      return HorizontalPositionAlign.LEFT;
    case 'center':
      return HorizontalPositionAlign.CENTER;
    case 'right':
      return HorizontalPositionAlign.RIGHT;
    case 'inside':
      return HorizontalPositionAlign.INSIDE;
    case 'outside':
      return HorizontalPositionAlign.OUTSIDE;
    default:
      return undefined;
  }
}

function mapVerticalAlign(
  raw: string | null | undefined
): (typeof VerticalPositionAlign)[keyof typeof VerticalPositionAlign] | undefined {
  switch ((raw || '').trim().toLowerCase()) {
    case 'top':
      return VerticalPositionAlign.TOP;
    case 'center':
      return VerticalPositionAlign.CENTER;
    case 'bottom':
      return VerticalPositionAlign.BOTTOM;
    case 'inside':
      return VerticalPositionAlign.INSIDE;
    case 'outside':
      return VerticalPositionAlign.OUTSIDE;
    default:
      return undefined;
  }
}

function makeImageRunFromEl(img: HTMLImageElement, ctx: DocxRenderContext): ImageRun | null {
  const src = img.getAttribute('src') || '';
  const host = (img.closest('figure') as HTMLElement | null) || img;
  const readAttr = (name: string): string => host.getAttribute(name) || img.getAttribute(name) || '';
  const cropAttr = readAttr('data-crop');
  const rasterizedSvg = ctx.svgPngMap.get(src);
  const decoded = rasterizedSvg ? { type: 'png' as const, data: rasterizedSvg.data } : parseDataUrlImage(src);
  if (!decoded) return null;

  const cropParts =
    cropAttr && cropAttr !== '0,0,0,0'
      ? cropAttr.split(',').map((n) => Math.max(0, Math.min(45, Number(n) || 0)))
      : [];
  const nativeCrop =
    cropParts.length === 4 && cropParts.some((n) => n > 0)
      ? {
          top: cropParts[0],
          right: cropParts[1],
          bottom: cropParts[2],
          left: cropParts[3],
        }
      : undefined;

  const flipH = readAttr('data-flip-h') === '1';
  const flipV = readAttr('data-flip-v') === '1';

  const borderStyleRaw = (readAttr('data-border-style') || 'none').trim().toLowerCase();
  const borderWidthPx = Math.max(0, Number(readAttr('data-border-width') || 0));
  const borderColorHex = parseCssColorToHex(readAttr('data-border-color')) || '0F172A';
  const outline =
    borderStyleRaw !== 'none' && borderWidthPx > 0
      ? {
          type: 'solidFill' as const,
          solidFillType: 'rgb' as const,
          value: borderColorHex,
          width: Math.round(borderWidthPx * EMU_PER_PX),
        }
      : undefined;

  const hasShadow = readAttr('data-shadow') === '1';
  const shadowSpec: DrawingShadowSpec | null = hasShadow
    ? {
        blurRadEmu: Math.max(0, Math.round((Number(readAttr('data-shadow-blur') || 18)) * EMU_PER_PX)),
        distEmu: Math.max(0, Math.round((Number(readAttr('data-shadow-dist') || 8)) * EMU_PER_PX)),
        dirAngle60k: Math.round((((Number(readAttr('data-shadow-angle') || 90) % 360) + 360) % 360) * 60000),
        colorHex: parseCssColorToHex(readAttr('data-shadow-color')) || '0F172A',
        alpha100k: Math.max(5000, Math.min(100000, Math.round((Number(readAttr('data-shadow-opacity') || 24)) * 1000))),
      }
    : null;
  const userZAttr = Number(readAttr('data-z') || 0);

  const widthCmAttr = Number(readAttr('data-width-cm') || 0);
  const heightCmAttr = Number(readAttr('data-height-cm') || 0);
  const widthEmuAttr = Number(readAttr('data-width-emu') || 0);
  const heightEmuAttr = Number(readAttr('data-height-emu') || 0);
  const rotationDeg = Number(readAttr('data-rotation') || 0);
  const wrapMode = (readAttr('data-wrap') || readAttr('data-wrap-mode') || 'inline').trim().toLowerCase();
  const behindDocAttr = readAttr('data-behind-doc').trim();
  const floatSide = (readAttr('data-float-side') || 'left').trim().toLowerCase();
  const xPxRaw = readAttr('data-x') || readAttr('data-pos-x');
  const yPxRaw = readAttr('data-y') || readAttr('data-pos-y');
  const xPx = Number(xPxRaw || 0);
  const yPx = Number(yPxRaw || 0);
  const posXEmuAttr = readAttr('data-pos-x-emu');
  const posYEmuAttr = readAttr('data-pos-y-emu');
  const posHAlign = mapHorizontalAlign(readAttr('data-align'));
  const posVAlign = mapVerticalAlign(readAttr('data-valign'));
  const posHRelRaw = readAttr('data-pos-h-rel');
  const posVRelRaw = readAttr('data-pos-v-rel');
  const distEmuRaw = readAttr('data-dist-emu');
  const relHeightAttr = Number(readAttr('data-rel-height') || 0);
  const altText = readAttr('data-alt') || img.getAttribute('alt') || 'Gambar AwanDocs';

  const maxPx = Math.max(120, Math.round(ctx.contentWidthTwips / TWIPS_PER_PX));
  const cmStyleW = (img.style?.width || '').match(/^(\d+(?:\.\d+)?)cm$/i);
  const cmStyleH = (img.style?.height || '').match(/^(\d+(?:\.\d+)?)cm$/i);
  const pxStyleW = (img.style?.width || '').match(/^(\d+(?:\.\d+)?)px$/i);
  const pxStyleH = (img.style?.height || '').match(/^(\d+(?:\.\d+)?)px$/i);
  const pctStyleW = (img.style?.width || '').match(/(\d+(?:\.\d+)?)%/);
  const attrW = Number(img.getAttribute('width')) || 0;
  const attrH = Number(img.getAttribute('height')) || 0;
  const naturalDims =
    (img.naturalWidth > 0 && img.naturalHeight > 0
      ? { width: img.naturalWidth, height: img.naturalHeight }
      : null) || readImageBinaryDimensions(decoded.data, decoded.type);

  const canUseExactWidthEmu =
    widthEmuAttr > 0 &&
    !pxStyleW &&
    !pctStyleW &&
    (widthCmAttr <= 0 || Math.abs(emuToCm(widthEmuAttr) - widthCmAttr) <= 0.02) &&
    (!cmStyleW || Math.abs(emuToCm(widthEmuAttr) - parseFloat(cmStyleW[1])) <= 0.02);
  const canUseExactHeightEmu =
    heightEmuAttr > 0 &&
    !pxStyleH &&
    (heightCmAttr <= 0 || Math.abs(emuToCm(heightEmuAttr) - heightCmAttr) <= 0.02) &&
    (!cmStyleH || Math.abs(emuToCm(heightEmuAttr) - parseFloat(cmStyleH[1])) <= 0.02);

  let targetWidth: number;
  if (canUseExactWidthEmu) {
    targetWidth = Math.min(maxPx, Math.max(16, Math.round(widthEmuAttr / EMU_PER_PX)));
  } else if (widthCmAttr > 0) {
    targetWidth = Math.min(maxPx, Math.max(16, Math.round(widthCmAttr * PX_PER_CM)));
  } else if (cmStyleW) {
    targetWidth = Math.min(maxPx, Math.max(16, Math.round(parseFloat(cmStyleW[1]) * PX_PER_CM)));
  } else if (pxStyleW) {
    targetWidth = Math.min(maxPx, Math.max(16, Math.round(parseFloat(pxStyleW[1]))));
  } else if (pctStyleW) {
    const widthPct = Math.max(5, Math.min(100, parseFloat(pctStyleW[1])));
    targetWidth = Math.round((maxPx * widthPct) / 100);
  } else if (attrW > 0) {
    targetWidth = Math.min(maxPx, Math.max(16, attrW));
  } else if (rasterizedSvg) {
    targetWidth = Math.min(maxPx, rasterizedSvg.width);
  } else if (naturalDims) {
    targetWidth = Math.min(maxPx, Math.max(16, naturalDims.width));
  } else {
    targetWidth = Math.round(maxPx * 0.75);
  }

  let targetHeight: number;
  if (canUseExactHeightEmu) {
    targetHeight = Math.max(16, Math.round(heightEmuAttr / EMU_PER_PX));
  } else if (heightCmAttr > 0) {
    targetHeight = Math.max(16, Math.round(heightCmAttr * PX_PER_CM));
  } else if (cmStyleH) {
    targetHeight = Math.max(16, Math.round(parseFloat(cmStyleH[1]) * PX_PER_CM));
  } else if (pxStyleH) {
    targetHeight = Math.max(16, Math.round(parseFloat(pxStyleH[1])));
  } else if (attrW > 0 && attrH > 0) {
    targetHeight = Math.max(16, Math.round((targetWidth * attrH) / attrW));
  } else if (rasterizedSvg && rasterizedSvg.width > 0) {
    targetHeight = Math.max(16, Math.round((targetWidth * rasterizedSvg.height) / rasterizedSvg.width));
  } else if (naturalDims && naturalDims.width > 0) {
    targetHeight = Math.max(16, Math.round((targetWidth * naturalDims.height) / naturalDims.width));
  } else {
    targetHeight = targetWidth;
  }

  const isFloating =
    wrapMode === 'in-front' ||
    wrapMode === 'behind' ||
    wrapMode === 'square' ||
    wrapMode === 'tight' ||
    wrapMode === 'top-bottom';

  let floating:
    | {
        horizontalPosition:
          | { relative: (typeof HorizontalPositionRelativeFrom)[keyof typeof HorizontalPositionRelativeFrom]; align: (typeof HorizontalPositionAlign)[keyof typeof HorizontalPositionAlign] }
          | { relative: (typeof HorizontalPositionRelativeFrom)[keyof typeof HorizontalPositionRelativeFrom]; offset: number };
        verticalPosition:
          | { relative: (typeof VerticalPositionRelativeFrom)[keyof typeof VerticalPositionRelativeFrom]; align: (typeof VerticalPositionAlign)[keyof typeof VerticalPositionAlign] }
          | { relative: (typeof VerticalPositionRelativeFrom)[keyof typeof VerticalPositionRelativeFrom]; offset: number };
        behindDocument: boolean;
        allowOverlap: boolean;
        layoutInCell: boolean;
        lockAnchor: boolean;
        zIndex: number;
        margins: { top: number; right: number; bottom: number; left: number };
        wrap: {
          type: (typeof TextWrappingType)[keyof typeof TextWrappingType];
          side?: (typeof TextWrappingSide)[keyof typeof TextWrappingSide];
        };
      }
    | undefined;

  if (isFloating) {
    const isBehind = wrapMode === 'behind' || (wrapMode !== 'in-front' && behindDocAttr === '1');
    const hRelative = mapHorizontalRelativeFrom(
      posHRelRaw,
      wrapMode === 'square' || wrapMode === 'tight' || wrapMode === 'top-bottom'
        ? HorizontalPositionRelativeFrom.COLUMN
        : HorizontalPositionRelativeFrom.MARGIN
    );
    const vRelative = mapVerticalRelativeFrom(posVRelRaw, VerticalPositionRelativeFrom.PARAGRAPH);

    const parsedXEmu =
      posXEmuAttr !== '' && Number.isFinite(Number(posXEmuAttr)) ? Math.round(Number(posXEmuAttr)) : undefined;
    const parsedYEmu =
      posYEmuAttr !== '' && Number.isFinite(Number(posYEmuAttr)) ? Math.round(Number(posYEmuAttr)) : undefined;
    const useExactXEmu =
      parsedXEmu !== undefined && Math.abs(Math.round(parsedXEmu / EMU_PER_PX) - xPx) <= 1;
    const useExactYEmu =
      parsedYEmu !== undefined && Math.abs(Math.round(parsedYEmu / EMU_PER_PX) - yPx) <= 1;

    const effectiveHAlign =
      posHAlign ??
      (wrapMode === 'square' || wrapMode === 'tight'
        ? !useExactXEmu && xPx === 0
          ? floatSide === 'right'
            ? HorizontalPositionAlign.RIGHT
            : HorizontalPositionAlign.LEFT
          : undefined
        : wrapMode === 'top-bottom' && !useExactXEmu && xPx === 0
          ? HorizontalPositionAlign.CENTER
          : undefined);

    const horizontalPosition = effectiveHAlign
      ? { relative: hRelative, align: effectiveHAlign }
      : { relative: hRelative, offset: useExactXEmu ? parsedXEmu! : Math.round(xPx * EMU_PER_PX) };

    const verticalPosition = posVAlign
      ? { relative: vRelative, align: posVAlign }
      : { relative: vRelative, offset: useExactYEmu ? parsedYEmu! : Math.round(yPx * EMU_PER_PX) };

    const defaultMargins =
      wrapMode === 'square' || wrapMode === 'tight'
        ? { top: 0, right: 114300, bottom: 0, left: 114300 }
        : wrapMode === 'top-bottom'
          ? { top: 57150, right: 0, bottom: 57150, left: 0 }
          : { top: 0, right: 0, bottom: 0, left: 0 };
    const distParts = distEmuRaw ? distEmuRaw.split(',').map((n) => Math.max(0, Math.round(Number(n) || 0))) : [];
    const margins =
      distParts.length === 4
        ? { top: distParts[0], right: distParts[1], bottom: distParts[2], left: distParts[3] }
        : defaultMargins;

    const wrap =
      wrapMode === 'square'
        ? { type: TextWrappingType.SQUARE, side: TextWrappingSide.BOTH_SIDES }
        : wrapMode === 'tight'
          ? { type: TextWrappingType.TIGHT, side: TextWrappingSide.BOTH_SIDES }
          : wrapMode === 'top-bottom'
            ? { type: TextWrappingType.TOP_AND_BOTTOM }
            : { type: TextWrappingType.NONE };

    const zIndex =
      Number.isFinite(relHeightAttr) && relHeightAttr > 0
        ? Math.round(relHeightAttr)
        : Number.isFinite(userZAttr) && userZAttr > 0
          ? 251658240 + Math.round(userZAttr) * 4096
          : ctx.nextFloatingZIndex();

    floating = {
      horizontalPosition,
      verticalPosition,
      behindDocument: isBehind,
      allowOverlap: true,
      layoutInCell: true,
      lockAnchor: false,
      zIndex,
      margins,
      wrap,
    };
  }

  ctx.imageEffectsQueue.push(shadowSpec);

  return new ImageRun({
    type: decoded.type,
    data: decoded.data,
    altText: { title: altText, description: altText, name: altText },
    transformation: {
      width: Math.max(16, targetWidth),
      height: Math.max(16, targetHeight),
      rotation: rotationDeg ? rotationDeg : undefined,
      flip: flipH || flipV ? { horizontal: flipH, vertical: flipV } : undefined,
    },
    outline,
    crop: nativeCrop,
    floating,
  });
}

function wrapChildrenWithBookmark(
  rawName: string | null | undefined,
  children: ParagraphChild[],
  ctx: DocxRenderContext
): ParagraphChild[] {
  if (!rawName || !rawName.trim()) return children;
  const allocated = ctx.allocateBookmark(rawName);
  if (!allocated) return children;
  return [
    new BookmarkStart(allocated.name, allocated.id) as unknown as ParagraphChild,
    ...children,
    new BookmarkEnd(allocated.id) as unknown as ParagraphChild,
  ];
}

function parseInlineRuns(
  node: Node,
  ctx: DocxRenderContext,
  inherited: RunStyleOptions = {}
): ParagraphChild[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const val = node.textContent || '';
    if (!val) return [];
    const emitSegmentWithTabs = (seg: string): ParagraphChild[] => {
      if (!seg) return [];
      if (seg.includes('\u2003') || seg.includes('\t')) {
        const parts = seg.split(/\u2003|\t/);
        const out: ParagraphChild[] = [];
        parts.forEach((part, idx) => {
          if (idx > 0) {
            out.push(
              new TextRun({
                children: [new Tab()],
                font: inherited.font || ctx.fontName,
                size: inherited.size ?? ctx.defaultHalfPt,
                bold: inherited.bold || undefined,
                italics: inherited.italics || undefined,
                color: inherited.color ?? '000000',
              })
            );
          }
          if (part) out.push(makeRun(part, ctx.fontName, ctx.defaultHalfPt, inherited));
        });
        return out;
      }
      return [makeRun(seg, ctx.fontName, ctx.defaultHalfPt, inherited)];
    };
    // Never emit raw newline characters inside <w:t> (MS Word ignores them and glues lines together).
    if (val.includes('\n')) {
      const lines = val.replace(/\r\n/g, '\n').split('\n');
      const out: ParagraphChild[] = [];
      lines.forEach((line, idx) => {
        if (idx > 0) {
          out.push(
            new TextRun({
              break: 1,
              font: inherited.font || ctx.fontName,
              size: inherited.size ?? ctx.defaultHalfPt,
              bold: inherited.bold || undefined,
              italics: inherited.italics || undefined,
              color: inherited.color ?? '000000',
            })
          );
        }
        out.push(...emitSegmentWithTabs(line));
      });
      return out;
    }
    return emitSegmentWithTabs(val);
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return [];
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (tag === 'br') {
    return [new TextRun({ break: 1, font: inherited.font || ctx.fontName, size: inherited.size ?? ctx.defaultHalfPt, color: inherited.color ?? '000000' })];
  }

  // Export visual OOXML tab spans (<span data-ooxml-tab="1">\t</span>) strictly as native <w:tab/> runs.
  if (el.getAttribute('data-ooxml-tab') === '1') {
    if (el.getAttribute('data-ooxml-tab-stripped') === '1') return [];
    return [
      new TextRun({
        children: [new Tab()],
        font: inherited.font || ctx.fontName,
        size: inherited.size ?? ctx.defaultHalfPt,
        bold: inherited.bold || undefined,
        italics: inherited.italics || undefined,
        underline: inherited.underline ? {} : undefined,
        color: inherited.color ?? '000000',
        shading: inherited.shadingFill
          ? { type: ShadingType.CLEAR, fill: inherited.shadingFill, color: 'auto' }
          : undefined,
      }),
    ];
  }

  if (tag === 'img') {
    const imgRun = makeImageRunFromEl(el as HTMLImageElement, ctx);
    return imgRun ? [imgRun] : [];
  }

  // Export native OOXML footnote reference markers (<sup data-footnote-id="N">N</sup>) using FootnoteReferenceRun.
  const footnoteIdAttr = el.getAttribute('data-footnote-id');
  if (footnoteIdAttr) {
    const fnNum = Number(footnoteIdAttr);
    if (Number.isInteger(fnNum) && fnNum > 0 && ctx.footnotesMap[String(fnNum)]) {
      return [new FootnoteReferenceRun(fnNum)];
    }
  }

  // Export Track Changes revisions natively using OOXML InsertedTextRun / DeletedTextRun.
  if (tag === 'ins') {
    const text = el.textContent || '';
    if (!text) return [];
    return [
      new InsertedTextRun({
        id: ctx.nextRevisionId(),
        author: ctx.revisionAuthor,
        date: ctx.revisionDate,
        text,
        font: inherited.font || ctx.fontName,
        size: inherited.size ?? ctx.defaultHalfPt,
        bold: inherited.bold,
        italics: inherited.italics,
        color: inherited.color ?? '000000',
      }),
    ];
  }

  if (tag === 'del') {
    const text = el.textContent || '';
    if (!text) return [];
    return [
      new DeletedTextRun({
        id: ctx.nextRevisionId(),
        author: ctx.revisionAuthor,
        date: ctx.revisionDate,
        text,
        font: inherited.font || ctx.fontName,
        size: inherited.size ?? ctx.defaultHalfPt,
        bold: inherited.bold,
        italics: inherited.italics,
        color: inherited.color ?? '000000',
      }),
    ];
  }

  const legacyFontColor = tag === 'font' ? parseCssColorToHex(el.getAttribute('color') || undefined) : undefined;
  const legacyFontFace = tag === 'font' ? parseCssFontFamily(el.getAttribute('face') || undefined) : undefined;
  const legacyFontSizeMap: Record<number, number> = {
    1: 16, // 8pt
    2: 20, // 10pt
    3: 24, // 12pt
    4: 28, // 14pt
    5: 36, // 18pt
    6: 48, // 24pt
    7: 72, // 36pt
  };
  const legacyFontSize =
    tag === 'font' && el.getAttribute('size')
      ? legacyFontSizeMap[Math.max(1, Math.min(7, Number(el.getAttribute('size')) || 3))]
      : undefined;

  const inlineColor = parseCssColorToHex(el.style?.color) || legacyFontColor;
  const inlineSize = parseCssFontSizeToHalfPt(el.style?.fontSize) || legacyFontSize;
  const inlineFont = parseCssFontFamily(el.style?.fontFamily) || legacyFontFace;
  const isBlockTag = tag === 'p' || tag === 'div' || tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'li';
  const inlineBg = !isBlockTag ? parseCssColorToHex(el.style?.backgroundColor) : undefined;
  const shadingFill =
    inlineBg && inlineBg !== 'FFFFFF'
      ? inlineBg
      : tag === 'mark'
        ? 'FFFF00'
        : inherited.shadingFill;
  const textTransform = (el.style?.textTransform || '').toLowerCase();
  const fontVariant = (el.style?.fontVariant || '').toLowerCase();
  const textDec = (el.style?.textDecoration || el.style?.textDecorationLine || '').toLowerCase();
  const hasUnderlineOn = tag === 'u' || textDec.includes('underline');
  const hasUnderlineOff = /\bnone\b/.test(textDec) && !textDec.includes('underline');
  const resolvedUnderline = hasUnderlineOn ? true : hasUnderlineOff ? false : inherited.underline;

  const nextStyle: RunStyleOptions = {
    ...inherited,
    font: inlineFont || inherited.font,
    bold: inherited.bold || tag === 'b' || tag === 'strong' || el.style?.fontWeight === '700' || el.style?.fontWeight === 'bold',
    italics: inherited.italics || tag === 'i' || tag === 'em' || el.style?.fontStyle === 'italic',
    underline: resolvedUnderline,
    strike: inherited.strike || tag === 's' || tag === 'strike' || textDec.includes('line-through'),
    superScript: inherited.superScript || tag === 'sup',
    subScript: inherited.subScript || tag === 'sub',
    allCaps: inherited.allCaps || textTransform === 'uppercase',
    smallCaps: inherited.smallCaps || fontVariant.includes('small-caps'),
    shadingFill,
    color: inlineColor || inherited.color,
    size: inlineSize || inherited.size,
  };

  if (tag === 'a') {
    const internalAnchorRaw = (el.getAttribute('data-internal-anchor') || '').trim();
    const href = (el.getAttribute('href') || '').trim();
    const isOoxmlLink = el.getAttribute('data-ooxml-link') === '1';
    const linkStyle: RunStyleOptions = isOoxmlLink
      ? nextStyle
      : {
          ...nextStyle,
          underline: hasUnderlineOff ? false : (nextStyle.underline ?? true),
          color: inlineColor || inherited.color || '0B57D0',
        };
    const linkChildren: ParagraphChild[] = [];
    el.childNodes.forEach((child) => {
      linkChildren.push(...parseInlineRuns(child, ctx, linkStyle));
    });
    if (linkChildren.length === 0) return [];
    if (internalAnchorRaw || (href.startsWith('#') && href.length > 1)) {
      const anchor = sanitizeOoxmlBookmarkName(internalAnchorRaw || href.slice(1));
      return [new InternalHyperlink({ anchor, children: linkChildren })];
    }
    if (/^https?:\/\/|^mailto:/i.test(href)) {
      return [new ExternalHyperlink({ link: href, children: linkChildren })];
    }
    return linkChildren;
  }

  // Inline OOXML bookmarks (<span data-bookmark-name="...">...</span> or <span data-bookmark="...">)
  const inlineBookmarkRaw =
    !isBlockTag ? (el.getAttribute('data-bookmark-name') || el.getAttribute('data-bookmark') || '').trim() : '';
  if (inlineBookmarkRaw) {
    const isVisualPillOnly =
      el.classList.contains('doc-bookmark') &&
      (el.textContent || '').trim() === `#${inlineBookmarkRaw}`;
    const innerRuns: ParagraphChild[] = [];
    if (!isVisualPillOnly) {
      el.childNodes.forEach((child) => {
        innerRuns.push(...parseInlineRuns(child, ctx, nextStyle));
      });
    }
    return wrapChildrenWithBookmark(inlineBookmarkRaw, innerRuns, ctx);
  }

  const runs: ParagraphChild[] = [];
  el.childNodes.forEach((child) => {
    runs.push(...parseInlineRuns(child, ctx, nextStyle));
  });
  return runs;
}

function getAlignmentFromElement(
  el: HTMLElement,
  fallback: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.JUSTIFIED
): (typeof AlignmentType)[keyof typeof AlignmentType] {
  const align = (el.style?.textAlign || el.getAttribute('align') || '').toLowerCase();
  if (align === 'center') return AlignmentType.CENTER;
  if (align === 'right') return AlignmentType.RIGHT;
  if (align === 'left') return AlignmentType.LEFT;
  if (align === 'justify') return AlignmentType.JUSTIFIED;
  return fallback;
}

function cloneAndStripLeadingIndentFromElement(el: HTMLElement): HTMLElement {
  const clone = el.cloneNode(true) as HTMLElement;
  const stripLead = (node: Node): boolean => {
    if (node.nodeType === Node.TEXT_NODE) {
      const cleaned = stripLeadingParagraphWhitespaceAndTabs(node.textContent || '');
      node.textContent = cleaned;
      return cleaned.length > 0;
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      const elem = node as HTMLElement;
      const tag = elem.tagName.toLowerCase();
      if (elem.getAttribute('data-ooxml-tab') === '1') {
        elem.setAttribute('data-ooxml-tab-stripped', '1');
        elem.textContent = '';
        return false;
      }
      if (tag === 'img' || tag === 'svg' || tag === 'br' || tag === 'hr') {
        return true;
      }
      for (let i = 0; i < node.childNodes.length; i++) {
        if (stripLead(node.childNodes[i])) return true;
      }
    }
    return false;
  };
  stripLead(clone);
  return clone;
}

function extractParagraphIndent(
  el: HTMLElement,
  ctx: DocxRenderContext,
  isTableCaption: boolean,
  forceHangingIndent = false
): { left?: number; right?: number; firstLine?: number; hanging?: number } | undefined {
  if (isTableCaption) return undefined;

  const explicitAlign = (el.style?.textAlign || '').trim().toLowerCase();
  const styleLeft = parseCssLengthToTwips(el.style?.marginLeft || el.style?.paddingLeft);
  const styleRight = parseCssLengthToTwips(el.style?.marginRight);
  const styleTextIndent = parseCssLengthToTwips(el.style?.textIndent);

  const left = styleLeft !== undefined ? styleLeft : ctx.paraIndentLeftTwips > 0 ? ctx.paraIndentLeftTwips : undefined;
  const right =
    styleRight !== undefined ? styleRight : ctx.paraIndentRightTwips > 0 ? ctx.paraIndentRightTwips : undefined;

  // Strict symmetric ECMA-376 w:ind <-> CSS mapping:
  // - Positive text-indent  -> w:firstLine (never w:hanging)
  // - Negative text-indent  -> w:hanging (paired with exact w:left = margin-left, never inflated)
  // - Explicit 0 text-indent -> neither firstLine nor hanging (explicit 0)
  if (styleTextIndent !== undefined) {
    if (styleTextIndent > 0) {
      return {
        left,
        right,
        firstLine: styleTextIndent,
      };
    }
    if (styleTextIndent < 0) {
      const hangTwips = Math.abs(styleTextIndent);
      const effectiveLeft =
        styleLeft !== undefined
          ? styleLeft
          : el.classList.contains('bib-hanging')
            ? Math.max(720, hangTwips)
            : left;
      return {
        left: effectiveLeft,
        right,
        hanging: hangTwips,
      };
    }
    // styleTextIndent === 0: explicitly zero firstLine/hanging, never synthesize hanging or 1.27cm firstLine.
    if (!left && !right) return { left: 0, right: 0, firstLine: 0 };
    return {
      left,
      right,
      firstLine: 0,
    };
  }

  // Only when text-indent is NOT explicitly specified: honor template bibliography class / forceHangingIndent (non-imported docs).
  if (!ctx.importedFromWord && (forceHangingIndent || el.classList.contains('bib-hanging')) && explicitAlign !== 'center') {
    const leftTwips = styleLeft !== undefined ? styleLeft : 720;
    return {
      left: leftTwips,
      right,
      hanging: 720,
    };
  }

  let firstLine: number | undefined;
  let hanging: number | undefined;

  if (
    !ctx.importedFromWord &&
    !el.classList.contains('no-indent') &&
    !el.classList.contains('no-spacing') &&
    !el.classList.contains('drop-cap') &&
    !el.getAttribute('data-tab-stops') &&
    explicitAlign !== 'center' &&
    explicitAlign !== 'right'
  ) {
    if (ctx.paraHangingTwips > 0) {
      hanging = ctx.paraHangingTwips;
    } else if (ctx.paraFirstLineTwips > 0) {
      firstLine = ctx.paraFirstLineTwips;
    }
  }

  const effectiveLeft = hanging && left === undefined ? hanging : left;
  if (!effectiveLeft && !right && !firstLine && !hanging) return undefined;

  return {
    left: effectiveLeft,
    right,
    firstLine,
    hanging,
  };
}

export function computeDocxColumnWidthsDxa(
  usableTableWidth: number,
  pctHints: Array<number | null>,
  maxCols: number
): number[] {
  if (maxCols <= 0) return [];
  const safeWidth = Math.max(2400, Math.round(usableTableWidth));
  const columnWidths: number[] = [];

  if (pctHints.length === maxCols && pctHints.some((p) => p !== null && p > 0)) {
    const definedSum = pctHints.reduce<number>((s, p) => s + (p && p > 0 ? p : 0), 0);
    const missingCount = pctHints.filter((p) => !p || p <= 0).length;
    const fallbackPct = missingCount > 0 ? Math.max(5, (100 - definedSum) / missingCount) : 0;
    const normalized = pctHints.map((p) => (p && p > 0 ? p : fallbackPct));
    const normSum = normalized.reduce((a, b) => a + b, 0) || 100;
    let allocated = 0;
    normalized.forEach((pct, idx) => {
      if (idx === normalized.length - 1) {
        columnWidths.push(Math.max(400, safeWidth - allocated));
      } else {
        const w = Math.max(400, Math.round((safeWidth * pct) / normSum));
        columnWidths.push(w);
        allocated += w;
      }
    });
  } else {
    const equalW = Math.floor(safeWidth / maxCols);
    let allocated = 0;
    for (let i = 0; i < maxCols; i++) {
      if (i === maxCols - 1) {
        columnWidths.push(Math.max(400, safeWidth - allocated));
      } else {
        columnWidths.push(equalW);
        allocated += equalW;
      }
    }
  }

  return columnWidths;
}

function parseOoxmlBorderStyleVal(valRaw: string): (typeof BorderStyle)[keyof typeof BorderStyle] {
  const v = valRaw.toLowerCase();
  if (v === 'none' || v === 'nil') return BorderStyle.NONE;
  if (v.includes('double') || v.includes('triple')) return BorderStyle.DOUBLE;
  if (v.includes('dash')) return BorderStyle.DASHED;
  if (v.includes('dot')) return BorderStyle.DOTTED;
  return BorderStyle.SINGLE;
}

function parseTableBordersAttr(raw: string | null | undefined): {
  top?: DocxBorderDef;
  bottom?: DocxBorderDef;
  left?: DocxBorderDef;
  right?: DocxBorderDef;
  insideHorizontal?: DocxBorderDef;
  insideVertical?: DocxBorderDef;
} | null {
  if (!raw || !raw.trim()) return null;
  const out: {
    top?: DocxBorderDef;
    bottom?: DocxBorderDef;
    left?: DocxBorderDef;
    right?: DocxBorderDef;
    insideHorizontal?: DocxBorderDef;
    insideVertical?: DocxBorderDef;
  } = {};
  for (const entry of raw.split(';')) {
    const [side, val, szStr, color] = entry.trim().split(':');
    if (!side || !val) continue;
    const style = parseOoxmlBorderStyleVal(val);
    const sz = Math.max(0, Math.round(Number(szStr) || 0));
    const def: DocxBorderDef =
      style === BorderStyle.NONE
        ? { style: BorderStyle.NONE, size: 0, color: 'auto' }
        : { style, size: Math.max(2, sz || 4), color: color && /^[0-9A-F]{6}$/i.test(color) ? color.toUpperCase() : '000000' };
    if (side === 'top') out.top = def;
    else if (side === 'bottom') out.bottom = def;
    else if (side === 'left') out.left = def;
    else if (side === 'right') out.right = def;
    else if (side === 'insideH') out.insideHorizontal = def;
    else if (side === 'insideV') out.insideVertical = def;
  }
  return Object.keys(out).length > 0 ? out : null;
}

function buildTableBlock(el: HTMLElement, ctx: DocxRenderContext): Table | null {
  const isBorderless = el.classList.contains('borderless');
  const isHorizontalOnly = el.classList.contains('horizontal-only');

  const noneBdr = { style: BorderStyle.NONE, size: 0, color: 'auto' };
  const thinBdr = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
  const thickBdr = { style: BorderStyle.SINGLE, size: 12, color: '000000' };
  const midBdr = { style: BorderStyle.SINGLE, size: 6, color: '000000' };

  const defaultTableBorders = isBorderless
    ? {
        top: noneBdr,
        bottom: noneBdr,
        left: noneBdr,
        right: noneBdr,
        insideHorizontal: noneBdr,
        insideVertical: noneBdr,
      }
    : isHorizontalOnly
      ? {
          top: thickBdr,
          bottom: thickBdr,
          left: noneBdr,
          right: noneBdr,
          insideHorizontal: thinBdr,
          insideVertical: noneBdr,
        }
      : {
          top: thinBdr,
          bottom: thinBdr,
          left: thinBdr,
          right: thinBdr,
          insideHorizontal: thinBdr,
          insideVertical: thinBdr,
        };
  const parsedTblBorders = parseTableBordersAttr(el.getAttribute('data-tbl-borders'));
  const tableBorders = parsedTblBorders
    ? { ...defaultTableBorders, ...parsedTblBorders }
    : defaultTableBorders;

  const trEls = Array.from(el.querySelectorAll('tr'));
  if (trEls.length === 0) return null;

  // Measure column count accounting for active rowSpan cells from earlier rows,
  // and prefer <colgroup><col style="width:...%"> before row-cell widths for w:tblGrid.
  let maxCols = 0;
  const colgroupCols = Array.from(el.querySelectorAll('colgroup > col')) as HTMLElement[];
  const pctHints: Array<number | null> = [];
  if (colgroupCols.length > 0) {
    colgroupCols.forEach((col) => {
      const wRaw = col.style?.width || col.getAttribute('width') || '';
      const wMatch = wRaw.match(/(\d+(?:\.\d+)?)%/);
      pctHints.push(wMatch ? parseFloat(wMatch[1]) : null);
    });
    maxCols = colgroupCols.length;
  }

  const measureOccupied = new Map<number, number>();
  for (const tr of trEls) {
    const cells = Array.from(tr.children).filter(
      (c) => c.tagName.toLowerCase() === 'td' || c.tagName.toLowerCase() === 'th'
    ) as HTMLElement[];
    let colIdx = 0;
    const nextOccupied = new Map<number, number>();
    measureOccupied.forEach((rem, cIdx) => {
      if (rem > 1) nextOccupied.set(cIdx, rem - 1);
    });
    for (const c of cells) {
      while (measureOccupied.has(colIdx)) colIdx += 1;
      const cSpan = Math.max(1, Number(c.getAttribute('colspan') || 1));
      const rSpan = Math.max(1, Number(c.getAttribute('rowspan') || 1));
      if (rSpan > 1) {
        for (let k = 0; k < cSpan; k++) {
          nextOccupied.set(colIdx + k, rSpan - 1);
        }
      }
      colIdx += cSpan;
    }
    while (measureOccupied.has(colIdx)) colIdx += 1;
    if (colIdx > maxCols) maxCols = colIdx;
    if (pctHints.length === 0 && measureOccupied.size === 0 && cells.length === colIdx && cells.length > 0) {
      cells.forEach((c) => {
        const wMatch = (c.style?.width || '').match(/(\d+(?:\.\d+)?)%/);
        pctHints.push(wMatch ? parseFloat(wMatch[1]) : null);
      });
    }
    measureOccupied.clear();
    nextOccupied.forEach((v, k) => measureOccupied.set(k, v));
  }
  if (maxCols === 0) return null;

  const tblMarginLeftRaw = (el.style?.marginLeft || '').trim().toLowerCase();
  const tblMarginRightRaw = (el.style?.marginRight || '').trim().toLowerCase();
  const tableAlignment =
    tblMarginLeftRaw === 'auto' && tblMarginRightRaw === 'auto'
      ? AlignmentType.CENTER
      : tblMarginLeftRaw === 'auto'
        ? AlignmentType.RIGHT
        : AlignmentType.LEFT;
  const tblIndentTwips =
    tblMarginLeftRaw && tblMarginLeftRaw !== 'auto'
      ? parseCssLengthToTwips(tblMarginLeftRaw)
      : undefined;

  const gridWidthAttrTwips = Number(el.getAttribute('data-grid-width-twips') || 0);
  const rawGridColsAttr = (el.getAttribute('data-grid-cols-twips') || '').trim();
  const parsedGridCols = rawGridColsAttr
    ? rawGridColsAttr
        .split(',')
        .map((n) => Math.round(Number(n)))
        .filter((n) => Number.isFinite(n) && n > 0)
    : [];
  const maxAllowedTableWidth =
    tblIndentTwips !== undefined && tblIndentTwips < 0
      ? Math.max(
          ctx.contentWidthTwips + Math.abs(tblIndentTwips),
          Number.isFinite(gridWidthAttrTwips) && gridWidthAttrTwips > 0 ? gridWidthAttrTwips : 0
        )
      : ctx.contentWidthTwips;

  let usableTableWidth = Math.max(2400, ctx.contentWidthTwips);
  const rawTblWidth = (el.style?.width || el.getAttribute('width') || '').trim();
  const tblPctMatch = rawTblWidth.match(/^(\d+(?:\.\d+)?)%$/);
  if (tblPctMatch) {
    const pct = Math.max(15, Math.min(100, parseFloat(tblPctMatch[1])));
    usableTableWidth = Math.max(2400, Math.round((ctx.contentWidthTwips * pct) / 100));
  } else if (rawTblWidth) {
    const parsedTblTwips = parseCssLengthToTwips(rawTblWidth);
    if (parsedTblTwips && parsedTblTwips >= 1200) {
      usableTableWidth = Math.min(maxAllowedTableWidth, parsedTblTwips);
    }
  } else if (
    tblIndentTwips !== undefined &&
    tblIndentTwips < 0 &&
    Number.isFinite(gridWidthAttrTwips) &&
    gridWidthAttrTwips >= 1200
  ) {
    // Allow negative-indented auto-width tables to follow their original OOXML tblGrid width.
    usableTableWidth = Math.min(20000, Math.round(gridWidthAttrTwips));
  }

  const exactGridSum = parsedGridCols.reduce((a, b) => a + b, 0);
  const canUseExactGridCols =
    parsedGridCols.length === maxCols &&
    exactGridSum >= 1200 &&
    (!rawTblWidth || Math.abs(exactGridSum - usableTableWidth) <= 120);
  const columnWidths = canUseExactGridCols
    ? parsedGridCols
    : computeDocxColumnWidthsDxa(usableTableWidth, pctHints, maxCols);
  if (canUseExactGridCols) {
    usableTableWidth = exactGridSum;
  }

  const defaultCellMargins = isBorderless
    ? { top: 40, bottom: 40, left: 60, right: 60 }
    : { top: 80, bottom: 80, left: 120, right: 120 };
  const rawTblCellMar = (el.getAttribute('data-tbl-cell-mar') || '').trim();
  const tblMarParts = rawTblCellMar ? rawTblCellMar.split(',') : [];
  const parseMarPart = (rawVal: string | undefined, fallback: number): number => {
    if (!rawVal || !rawVal.trim()) return fallback;
    const n = Math.round(Number(rawVal));
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };
  const cellMarginsDxa =
    tblMarParts.length === 4
      ? {
          top: parseMarPart(tblMarParts[0], defaultCellMargins.top),
          right: parseMarPart(tblMarParts[1], defaultCellMargins.right),
          bottom: parseMarPart(tblMarParts[2], defaultCellMargins.bottom),
          left: parseMarPart(tblMarParts[3], defaultCellMargins.left),
        }
      : defaultCellMargins;

  const repeatHeaderAttr = el.getAttribute('data-repeat-header');
  const rows: TableRow[] = [];
  const activeRowSpanOccupancy = new Map<number, number>();
  trEls.forEach((tr, rowIdx) => {
    const isInThead = tr.parentElement?.tagName.toLowerCase() === 'thead';
    const rawCells = Array.from(tr.children).filter(
      (c) => c.tagName.toLowerCase() === 'td' || c.tagName.toLowerCase() === 'th'
    ) as HTMLElement[];
    if (rawCells.length === 0) return;

    const allTh = rawCells.every((c) => c.tagName.toLowerCase() === 'th');
    const isHeaderRow =
      repeatHeaderAttr === 'false'
        ? false
        : repeatHeaderAttr === 'true'
          ? rowIdx === 0 || isInThead || allTh
          : isInThead || (rowIdx === 0 && allTh);
    const explicitCantSplit = tr.getAttribute('data-cant-split') === 'true';
    const rowHeightTwips = parseCssLengthToTwips(tr.style?.height);
    const cells: TableCell[] = [];
    const nextRowOccupancy = new Map<number, number>();
    activeRowSpanOccupancy.forEach((rem, cIdx) => {
      if (rem > 1) nextRowOccupancy.set(cIdx, rem - 1);
    });
    let colCursor = 0;

    rawCells.forEach((cell) => {
      while (activeRowSpanOccupancy.has(colCursor)) {
        colCursor += 1;
      }
      const isHeader = cell.tagName.toLowerCase() === 'th';
      const colSpan = Math.max(1, Number(cell.getAttribute('colspan') || 1));
      const rowSpan = Math.max(1, Number(cell.getAttribute('rowspan') || 1));
      if (rowSpan > 1) {
        for (let k = 0; k < colSpan; k++) {
          nextRowOccupancy.set(colCursor + k, rowSpan - 1);
        }
      }
      const spanWidthTwips = columnWidths
        .slice(colCursor, colCursor + colSpan)
        .reduce((a, b) => a + b, 0);
      colCursor += colSpan;

      const bgHex = parseCssColorToHex(cell.style?.backgroundColor);
      const shadingFill = bgHex || (isHeader && !isBorderless ? 'EDF2FA' : undefined);

      const cellDefaultSize = parseCssFontSizeToHalfPt(cell.style?.fontSize) || ctx.defaultHalfPt;
      const cellDefaultFont = parseCssFontFamily(cell.style?.fontFamily);
      const cellParagraphs: Paragraph[] = [];
      const blockChildren = Array.from(cell.children).filter((c) =>
        ['p', 'div', 'ul', 'ol'].includes(c.tagName.toLowerCase())
      ) as HTMLElement[];

      if (blockChildren.length > 0) {
        blockChildren.forEach((bc) => {
          const bcSize = parseCssFontSizeToHalfPt(bc.style?.fontSize) || cellDefaultSize;
          const bcFont = parseCssFontFamily(bc.style?.fontFamily) || cellDefaultFont;
          const bcColor = parseCssColorToHex(bc.style?.color);
          const bcTabs = parseTabStopsAttr(bc.getAttribute('data-tab-stops'));
          const bcMarginTop = parseCssLengthToTwips(bc.style?.marginTop);
          const bcMarginBottom = parseCssLengthToTwips(bc.style?.marginBottom);
          const bcLineSpec = parseCssLineHeightSpec(bc.style?.lineHeight, 276);
          const bcLeft = parseCssLengthToTwips(bc.style?.marginLeft);
          const bcRight = parseCssLengthToTwips(bc.style?.marginRight);
          const bcTextIndent = parseCssLengthToTwips(bc.style?.textIndent);
          const bcIndent: { left?: number; right?: number; firstLine?: number; hanging?: number } = {};
          if (bcLeft !== undefined && bcLeft > 0) bcIndent.left = bcLeft;
          if (bcRight !== undefined && bcRight > 0) bcIndent.right = bcRight;
          if (bcTextIndent !== undefined && bcTextIndent < 0) {
            bcIndent.hanging = Math.abs(bcTextIndent);
            if (bcLeft !== undefined) bcIndent.left = bcLeft;
          } else if (bcTextIndent !== undefined && bcTextIndent > 0) {
            bcIndent.firstLine = bcTextIndent;
          }
          const hasBcIndent = Object.keys(bcIndent).length > 0;
          const runs = parseInlineRuns(bc, ctx, {
            bold: isHeader,
            size: bcSize,
            font: bcFont,
            color: bcColor,
          });
          cellParagraphs.push(
            new Paragraph({
              alignment: getAlignmentFromElement(bc, isHeader ? AlignmentType.CENTER : AlignmentType.LEFT),
              spacing: {
                line: bcLineSpec.line,
                lineRule: bcLineSpec.lineRule,
                before: bcMarginTop ?? (ctx.importedFromWord ? 0 : 20),
                after: bcMarginBottom ?? (ctx.importedFromWord ? 0 : 20),
              },
              indent: hasBcIndent ? bcIndent : undefined,
              tabStops: bcTabs.length > 0 ? bcTabs : undefined,
              children: runs,
            })
          );
        });
      } else {
        const cellTabs = parseTabStopsAttr(cell.getAttribute('data-tab-stops'));
        const runs = parseInlineRuns(cell, ctx, {
          bold: isHeader,
          size: cellDefaultSize,
          font: cellDefaultFont,
        });
        cellParagraphs.push(
          new Paragraph({
            alignment: getAlignmentFromElement(cell, isHeader ? AlignmentType.CENTER : AlignmentType.LEFT),
            spacing: {
              line: 276,
              lineRule: LineRuleType.AUTO,
              before: ctx.importedFromWord ? 0 : 20,
              after: ctx.importedFromWord ? 0 : 20,
            },
            tabStops: cellTabs.length > 0 ? cellTabs : undefined,
            children: runs,
          })
        );
      }

      const customCellBorders = parseElementBorders(cell);
      const baseCellBorders = isHorizontalOnly && isHeaderRow ? { bottom: midBdr } : undefined;
      const cellBorders = customCellBorders
        ? { ...baseCellBorders, ...customCellBorders }
        : baseCellBorders;

      const padTop = parseCssLengthToTwips(cell.style?.paddingTop);
      const padBottom = parseCssLengthToTwips(cell.style?.paddingBottom);
      const padLeft = parseCssLengthToTwips(cell.style?.paddingLeft);
      const padRight = parseCssLengthToTwips(cell.style?.paddingRight);
      const resolvedCellMargins =
        padTop !== undefined || padBottom !== undefined || padLeft !== undefined || padRight !== undefined
          ? {
              top: padTop ?? cellMarginsDxa.top,
              bottom: padBottom ?? cellMarginsDxa.bottom,
              left: padLeft ?? cellMarginsDxa.left,
              right: padRight ?? cellMarginsDxa.right,
            }
          : cellMarginsDxa;

      const vAlignCss = (cell.style?.verticalAlign || '').trim().toLowerCase();
      const verticalAlign =
        vAlignCss === 'middle' || vAlignCss === 'center'
          ? VerticalAlignTable.CENTER
          : vAlignCss === 'bottom'
            ? VerticalAlignTable.BOTTOM
            : VerticalAlignTable.TOP;

      cells.push(
        new TableCell({
          columnSpan: colSpan > 1 ? colSpan : undefined,
          rowSpan: rowSpan > 1 ? rowSpan : undefined,
          width: spanWidthTwips > 0 ? { size: spanWidthTwips, type: WidthType.DXA } : undefined,
          margins: resolvedCellMargins,
          verticalAlign,
          shading: shadingFill ? { type: ShadingType.CLEAR, fill: shadingFill, color: 'auto' } : undefined,
          borders: cellBorders,
          children: cellParagraphs,
        })
      );
    });

    rows.push(
      new TableRow({
        tableHeader: isHeaderRow || undefined,
        height: rowHeightTwips && rowHeightTwips > 0
          ? { value: rowHeightTwips, rule: HeightRule.ATLEAST }
          : undefined,
        cantSplit: isInThead || explicitCantSplit ? true : undefined,
        children: cells,
      })
    );
    activeRowSpanOccupancy.clear();
    nextRowOccupancy.forEach((v, k) => activeRowSpanOccupancy.set(k, v));
  });

  if (rows.length === 0) return null;

  return new Table({
    width: { size: usableTableWidth, type: WidthType.DXA },
    alignment: tableAlignment,
    indent:
      tblIndentTwips !== undefined && tblIndentTwips !== 0
        ? { size: tblIndentTwips, type: WidthType.DXA }
        : undefined,
    columnWidths,
    layout: TableLayoutType.FIXED,
    borders: tableBorders,
    margins: {
      top: cellMarginsDxa.top,
      bottom: cellMarginsDxa.bottom,
      left: cellMarginsDxa.left,
      right: cellMarginsDxa.right,
      marginUnitType: WidthType.DXA,
    },
    rows,
  });
}

function getListReference(el: HTMLElement): string {
  const tag = el.tagName.toLowerCase();
  if (tag === 'ul') return 'awandocs-bullet';
  if (el.classList.contains('multilevel-list') || el.classList.contains('ml-heading')) {
    return 'awandocs-multilevel';
  }
  const typeAttr = (el.getAttribute('type') || '').trim();
  const listStyle = (el.style?.listStyleType || '').toLowerCase();
  if (typeAttr === 'a' || listStyle === 'lower-alpha') return 'awandocs-alpha-lower';
  if (typeAttr === 'A' || listStyle === 'upper-alpha') return 'awandocs-alpha-upper';
  if (typeAttr === 'i' || listStyle === 'lower-roman') return 'awandocs-roman-lower';
  if (typeAttr === 'I' || listStyle === 'upper-roman') return 'awandocs-roman-upper';
  return 'awandocs-decimal';
}

function htmlToDocxBlocks(
  html: string,
  ctx: DocxRenderContext,
  italicDefault = false,
  forceHangingIndent = false
): Array<Paragraph | Table> {
  if (!html || !html.trim()) return [];
  if (typeof DOMParser === 'undefined') return [];

  const parser = new DOMParser();
  const parsed = parser.parseFromString(`<div>${html}</div>`, 'text/html');
  const root = parsed.body.firstElementChild;
  if (!root) return [];

  const blocks: Array<Paragraph | Table> = [];

  const appendListItems = (
    listEl: HTMLElement,
    reference: string,
    instance: number,
    level: number
  ) => {
    const isExamOptions = listEl.classList.contains('exam-options');
    const isOrdered = listEl.tagName.toLowerCase() === 'ol';
    const startAttr = isOrdered
      ? Number(listEl.getAttribute('data-num-start') || listEl.getAttribute('start') || 1)
      : 1;
    const customNumFmt = (listEl.getAttribute('data-num-fmt') || '').trim() || undefined;
    const customLvlText = (listEl.getAttribute('data-lvl-text') || '').trim() || undefined;
    const attrLevel = Number(listEl.getAttribute('data-list-level') || 0);
    const effectiveLevel = Math.min(8, Math.max(level, Number.isFinite(attrLevel) ? attrLevel : 0));
    const listLeftTwipsAttr = Number(listEl.getAttribute('data-list-left-twips') || 0);
    const listHangingTwipsAttr = Number(listEl.getAttribute('data-list-hanging-twips') || 0);
    const listLeftCmRaw = parseFloat(listEl.getAttribute('data-list-left-cm') || '');
    const listHangingCmRaw = parseFloat(listEl.getAttribute('data-list-hanging-cm') || '');
    const listStylePadLeftTwips = parseCssLengthToTwips(listEl.style?.paddingLeft);
    const listLeftTwips =
      Number.isFinite(listLeftTwipsAttr) && listLeftTwipsAttr > 0
        ? Math.round(listLeftTwipsAttr)
        : Number.isFinite(listLeftCmRaw) && listLeftCmRaw > 0
          ? cmToTwips(listLeftCmRaw)
          : listStylePadLeftTwips !== undefined && listStylePadLeftTwips > 0
            ? listStylePadLeftTwips
            : undefined;
    const listHangingTwips =
      Number.isFinite(listHangingTwipsAttr) && listHangingTwipsAttr > 0
        ? Math.round(listHangingTwipsAttr)
        : Number.isFinite(listHangingCmRaw) && listHangingCmRaw > 0
          ? cmToTwips(listHangingCmRaw)
          : undefined;
    const hasCustomStart = isOrdered && Number.isFinite(startAttr) && startAttr > 1;
    const hasCustomIndent = listLeftTwips !== undefined || listHangingTwips !== undefined;
    const hasCustomFormat = Boolean(customNumFmt || customLvlText);
    const effectiveRef =
      hasCustomStart || hasCustomIndent || hasCustomFormat || effectiveLevel > 2
        ? ctx.registerCustomListConfig({
            baseRef: reference,
            startNum: hasCustomStart ? Math.floor(startAttr) : undefined,
            level: effectiveLevel,
            leftTwips: listLeftTwips,
            hangingTwips: listHangingTwips,
            numFmt: customNumFmt,
            lvlText: customLvlText,
          })
        : reference;
    const liNodes = Array.from(listEl.children).filter((c) => c.tagName.toLowerCase() === 'li') as HTMLElement[];

    for (const li of liNodes) {
      const nestedLists = Array.from(li.children).filter((c) =>
        ['ul', 'ol'].includes(c.tagName.toLowerCase())
      ) as HTMLElement[];

      const inlineClone = li.cloneNode(true) as HTMLElement;
      inlineClone.querySelectorAll('ul, ol').forEach((n) => n.remove());

      const liSize = parseCssFontSizeToHalfPt(li.style?.fontSize);
      const liFont = parseCssFontFamily(li.style?.fontFamily);
      const liColor = parseCssColorToHex(li.style?.color);
      const runs = parseInlineRuns(inlineClone, ctx, {
        italics: italicDefault,
        size: liSize,
        font: liFont,
        color: liColor,
      });
      if (runs.length > 0) {
        if (isExamOptions) {
          blocks.push(
            new Paragraph({
              alignment: AlignmentType.LEFT,
              spacing: { line: ctx.lineTwips, lineRule: LineRuleType.AUTO, after: 40 },
              indent: { left: mmToTwips(5) },
              children: runs,
            })
          );
        } else {
          const liMarginTop = parseCssLengthToTwips(li.style?.marginTop);
          const liMarginBottom = parseCssLengthToTwips(li.style?.marginBottom);
          const liLineSpec = parseCssLineHeightSpec(li.style?.lineHeight, ctx.lineTwips);
          const liTabs = parseTabStopsAttr(li.getAttribute('data-tab-stops'));
          const liRight = parseCssLengthToTwips(li.style?.marginRight);
          const liLeft = parseCssLengthToTwips(li.style?.marginLeft);
          const liTextIndent = parseCssLengthToTwips(li.style?.textIndent);
          const liIndent: { left?: number; right?: number; firstLine?: number; hanging?: number } = {};
          if (liLeft && liLeft > 0 && (listLeftTwips === undefined || Math.abs(liLeft - listLeftTwips) > 15)) {
            liIndent.left = liLeft;
          }
          if (liTextIndent && liTextIndent > 0) {
            liIndent.firstLine = liTextIndent;
          } else if (liTextIndent && liTextIndent < 0) {
            const hangAbs = Math.abs(liTextIndent);
            if (listHangingTwips === undefined || Math.abs(hangAbs - listHangingTwips) > 15) {
              liIndent.hanging = hangAbs;
              if (liLeft && liLeft > 0) liIndent.left = liLeft;
            }
          }
          if (liRight && liRight > 0) liIndent.right = liRight;
          const hasLiIndentOverride = Object.keys(liIndent).length > 0;
          const liPageBreakBefore = li.getAttribute('data-page-break-before') === '1';
          const liBookmark = li.getAttribute('data-bookmark-name') || li.getAttribute('data-bookmark');
          blocks.push(
            new Paragraph({
              alignment: getAlignmentFromElement(
                li,
                ctx.importedFromWord ? AlignmentType.LEFT : AlignmentType.JUSTIFIED
              ),
              pageBreakBefore: liPageBreakBefore || undefined,
              spacing: {
                line: liLineSpec.line,
                lineRule: liLineSpec.lineRule,
                before: liMarginTop ?? (ctx.importedFromWord ? ctx.paraBeforeTwips : undefined),
                after: liMarginBottom ?? (ctx.importedFromWord ? ctx.paraAfterTwips : 80),
              },
              numbering: {
                reference: effectiveRef,
                level: effectiveLevel,
                instance,
              },
              indent: hasLiIndentOverride ? liIndent : undefined,
              tabStops: liTabs.length > 0 ? liTabs : undefined,
              children: wrapChildrenWithBookmark(liBookmark, runs, ctx),
            })
          );
        }
      }

      for (const nested of nestedLists) {
        const nestedTag = nested.tagName.toLowerCase();
        const nestedRef = getListReference(nested);
        const sameListFamily =
          nestedTag === listEl.tagName.toLowerCase() &&
          (nestedRef === effectiveRef ||
            (effectiveRef === 'awandocs-decimal' && nestedRef === 'awandocs-alpha-lower'));
        appendListItems(
          nested,
          sameListFamily ? effectiveRef : nestedRef,
          sameListFamily ? instance : ctx.nextListInstance(),
          effectiveLevel + 1
        );
      }
    }
  };

  const processNode = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const cleaned = stripLeadingParagraphWhitespaceAndTabs(node.textContent || '').trimEnd();
      if (cleaned) {
        blocks.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: {
              line: ctx.lineTwips,
              lineRule: LineRuleType.AUTO,
              before: ctx.paraBeforeTwips,
              after: ctx.paraAfterTwips,
            },
            indent: { firstLine: mmToTwips(12.7) },
            children: [makeRun(cleaned, ctx.fontName, ctx.defaultHalfPt, { italics: italicDefault })],
          })
        );
      }
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'hr' && el.classList.contains('page-break-marker')) {
      blocks.push(new Paragraph({ children: [new PageBreak()] }));
      return;
    }

    if (tag === 'hr' && el.classList.contains('column-break-marker')) {
      blocks.push(new Paragraph({ children: [new ColumnBreak()] }));
      return;
    }

    if (tag === 'hr' && el.classList.contains('section-break-marker')) {
      const brType = (el.getAttribute('data-section-break') || 'nextPage').toLowerCase();
      if (brType === 'nextpage') {
        blocks.push(new Paragraph({ children: [new PageBreak()] }));
      }
      return;
    }

    if (tag === 'hr') {
      blocks.push(
        new Paragraph({
          spacing: { before: 120, after: 120 },
          border: {
            bottom: {
              style: BorderStyle.SINGLE,
              size: 6,
              space: 1,
              color: '94A3B8',
            },
          },
          children: [],
        })
      );
      return;
    }

    if (tag === 'div' && el.classList.contains('academic-video-card')) {
      const videoUrl = el.getAttribute('data-video-url') || el.querySelector('a')?.getAttribute('href') || '';
      const paras = Array.from(el.querySelectorAll('p'));
      const titleText = paras[0]?.textContent?.trim() || 'Materi Video Online';
      const descText = paras[1]?.textContent?.trim() || '';

      const children: ParagraphChild[] = [
        makeRun(`[Video Online] ${titleText}`, ctx.fontName, ctx.defaultHalfPt, { bold: true, color: '0F172A' }),
      ];
      if (descText) {
        children.push(new TextRun({ break: 1, font: ctx.fontName, size: Math.max(18, ctx.defaultHalfPt - 2) }));
        children.push(makeRun(descText, ctx.fontName, Math.max(18, ctx.defaultHalfPt - 2), { color: '475569' }));
      }
      if (/^https?:\/\//i.test(videoUrl)) {
        children.push(new TextRun({ break: 1, font: ctx.fontName, size: Math.max(18, ctx.defaultHalfPt - 2) }));
        children.push(
          new ExternalHyperlink({
            link: videoUrl,
            children: [
              makeRun(videoUrl, ctx.fontName, Math.max(18, ctx.defaultHalfPt - 2), {
                underline: true,
                color: '0B57D0',
              }),
            ],
          })
        );
      }

      blocks.push(
        new Paragraph({
          alignment: AlignmentType.LEFT,
          spacing: { before: 140, after: 140, line: 276, lineRule: LineRuleType.AUTO },
          shading: { type: ShadingType.CLEAR, fill: 'F8FAFC', color: 'auto' },
          border: {
            top: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
            bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
            left: { style: BorderStyle.SINGLE, size: 18, color: '0B57D0' },
            right: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
          },
          indent: { left: mmToTwips(4), right: mmToTwips(4) },
          children,
        })
      );
      return;
    }

    if (tag === 'div' && el.classList.contains('academic-signature-block')) {
      const styleStr = el.getAttribute('style') || '';
      const align = styleStr.includes('margin-left:auto')
        ? AlignmentType.RIGHT
        : styleStr.includes('margin:0 auto')
          ? AlignmentType.CENTER
          : AlignmentType.LEFT;
      const sigParas = Array.from(el.querySelectorAll('p'));
      sigParas.forEach((p, idx) => {
        const isRoleLine = idx === 1 || (sigParas.length === 2 && idx === 0);
        const hasUnderlineRule = (p.getAttribute('style') || '').includes('border-bottom');
        const runs = parseInlineRuns(p, ctx, {
          bold: hasUnderlineRule,
          underline: hasUnderlineRule,
        });
        if (runs.length === 0) return;
        blocks.push(
          new Paragraph({
            alignment: align,
            spacing: {
              before: idx === 0 ? 200 : 0,
              after: isRoleLine ? 840 : 40,
              line: 276,
              lineRule: LineRuleType.AUTO,
            },
            children: runs,
          })
        );
      });
      return;
    }

    if (tag === 'div' && el.classList.contains('academic-wordart')) {
      const text = el.textContent?.trim() || '';
      if (text) {
        const innerP = el.querySelector('p') as HTMLElement | null;
        const colorHex = parseCssColorToHex(innerP?.style?.color) || '0B57D0';
        const bgHex = parseCssColorToHex(innerP?.style?.backgroundColor);
        blocks.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 200, after: 200, line: 300, lineRule: LineRuleType.AUTO },
            shading: bgHex ? { type: ShadingType.CLEAR, fill: bgHex, color: 'auto' } : undefined,
            children: [
              makeRun(text, ctx.fontName, 44, {
                bold: true,
                italics: innerP?.style?.fontStyle === 'italic',
                color: colorHex,
              }),
            ],
          })
        );
      }
      return;
    }

    if (el.classList.contains('academic-equation')) {
      const formula = el.querySelector('.eq-formula')?.textContent?.trim() || '';
      const eqNum = el.querySelector('.eq-number')?.textContent?.trim() || '';
      blocks.push(
        new Paragraph({
          spacing: { before: 140, after: 140, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
          tabStops: [
            { type: TabStopType.CENTER, position: Math.round(ctx.contentWidthTwips / 2) },
            { type: TabStopType.RIGHT, position: ctx.contentWidthTwips },
          ],
          children: [
            makeRun(`\t${formula}`, ctx.fontName, ctx.defaultHalfPt, { italics: true }),
            makeRun(`\t${eqNum}`, ctx.fontName, ctx.defaultHalfPt),
          ],
        })
      );
      return;
    }

    if (tag === 'aside' && el.classList.contains('academic-textbox')) {
      if (el.querySelector('table')) {
        Array.from(el.childNodes).forEach(processNode);
        return;
      }
      const runs = parseInlineRuns(el, ctx);
      if (runs.length > 0) {
        blocks.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { before: 140, after: 140, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
            shading: { type: ShadingType.CLEAR, fill: 'F3F6FA', color: 'auto' },
            border: {
              top: { style: BorderStyle.SINGLE, size: 6, color: '0B57D0' },
              bottom: { style: BorderStyle.SINGLE, size: 6, color: '0B57D0' },
              left: { style: BorderStyle.SINGLE, size: 18, color: '0B57D0' },
              right: { style: BorderStyle.SINGLE, size: 6, color: '0B57D0' },
            },
            indent: { left: mmToTwips(4), right: mmToTwips(4) },
            children: runs,
          })
        );
      }
      return;
    }

    if (tag === 'blockquote') {
      const runs = parseInlineRuns(el, ctx, { italics: true });
      if (runs.length > 0) {
        blocks.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { before: 120, after: 120, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
            indent: { left: mmToTwips(12.7), right: mmToTwips(10) },
            children: runs,
          })
        );
      }
      return;
    }

    if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
      const headingMap = {
        h1: HeadingLevel.HEADING_1,
        h2: HeadingLevel.HEADING_2,
        h3: HeadingLevel.HEADING_3,
      } as const;
      const hMarginTop = parseCssLengthToTwips(el.style?.marginTop);
      const hMarginBottom = parseCssLengthToTwips(el.style?.marginBottom);
      const hLineSpec = parseCssLineHeightSpec(el.style?.lineHeight, ctx.lineTwips);
      const hColor = parseCssColorToHex(el.style?.color) || '000000';
      const hSize =
        parseCssFontSizeToHalfPt(el.style?.fontSize) ||
        (tag === 'h1' && !ctx.importedFromWord ? ctx.defaultHalfPt + 4 : ctx.defaultHalfPt);
      const hFont = parseCssFontFamily(el.style?.fontFamily);
      const hBg = parseCssColorToHex(el.style?.backgroundColor);
      const hBorders = parseElementBorders(el);
      const hTabs = parseTabStopsAttr(el.getAttribute('data-tab-stops'));
      const hLeft = parseCssLengthToTwips(el.style?.marginLeft);
      const hRight = parseCssLengthToTwips(el.style?.marginRight);
      const hTextIndent = parseCssLengthToTwips(el.style?.textIndent);
      const hIndent: { left?: number; right?: number; firstLine?: number; hanging?: number } = {};
      if (hLeft !== undefined && hLeft > 0) hIndent.left = hLeft;
      if (hRight !== undefined && hRight > 0) hIndent.right = hRight;
      if (hTextIndent !== undefined && hTextIndent < 0) {
        hIndent.hanging = Math.abs(hTextIndent);
        if (hLeft !== undefined) hIndent.left = hLeft;
      } else if (hTextIndent !== undefined && hTextIndent > 0) {
        hIndent.firstLine = hTextIndent;
      }
      const hasExplicitHIndent = Object.keys(hIndent).length > 0;
      const hPageBreakBefore = el.getAttribute('data-page-break-before') === '1';
      const hBookmark = el.getAttribute('data-bookmark-name') || el.getAttribute('data-bookmark');
      const hRuns = parseInlineRuns(el, ctx, {
        font: hFont,
        bold: true,
        size: hSize,
        color: hColor,
      });
      blocks.push(
        new Paragraph({
          heading: headingMap[tag],
          alignment: getAlignmentFromElement(
            el,
            tag === 'h1' && !ctx.importedFromWord ? AlignmentType.CENTER : AlignmentType.LEFT
          ),
          pageBreakBefore: hPageBreakBefore || undefined,
          keepNext: true,
          keepLines: true,
          spacing: {
            before: hMarginTop ?? (tag === 'h1' ? 240 : 200),
            after: hMarginBottom ?? (tag === 'h1' ? 160 : 100),
            line: hLineSpec.line,
            lineRule: hLineSpec.lineRule,
          },
          shading: hBg && hBg !== 'FFFFFF' ? { type: ShadingType.CLEAR, fill: hBg, color: 'auto' } : undefined,
          border: hBorders,
          tabStops: hTabs.length > 0 ? hTabs : undefined,
          indent: hasExplicitHIndent ? hIndent : { left: 0, right: 0, firstLine: 0 },
          children: wrapChildrenWithBookmark(hBookmark, hRuns, ctx),
        })
      );
      return;
    }

    if (tag === 'div' && el.classList.contains('exam-kop')) {
      const kopParas = Array.from(el.querySelectorAll('p'));
      kopParas.forEach((p, idx) => {
        const isLast = idx === kopParas.length - 1;
        const runs = parseInlineRuns(p, ctx);
        if (runs.length === 0) return;
        blocks.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { line: 276, lineRule: LineRuleType.AUTO, before: 0, after: isLast ? 120 : 20 },
            border: isLast
              ? { bottom: { style: BorderStyle.DOUBLE, size: 12, space: 4, color: '000000' } }
              : undefined,
            children: runs,
          })
        );
      });
      return;
    }

    if (tag === 'pre' && el.classList.contains('academic-codeblock')) {
      const codeLines = (el.textContent || '').replace(/\r\n/g, '\n').split('\n');
      const codeRuns: ParagraphChild[] = [];
      codeLines.forEach((line, idx) => {
        if (idx > 0) codeRuns.push(new TextRun({ break: 1, font: 'Consolas', size: 19 }));
        codeRuns.push(new TextRun({ text: line, font: 'Consolas', size: 19, color: '0F172A' }));
      });
      if (codeRuns.length > 0) {
        blocks.push(
          new Paragraph({
            alignment: AlignmentType.LEFT,
            spacing: { before: 120, after: 120, line: 260, lineRule: LineRuleType.AUTO },
            shading: { type: ShadingType.CLEAR, fill: 'F1F5F9', color: 'auto' },
            border: {
              top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
              bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
              left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
              right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
            },
            indent: { left: mmToTwips(3), right: mmToTwips(3) },
            children: codeRuns,
          })
        );
      }
      return;
    }

    if (el.classList.contains('academic-footnote') || el.classList.contains('academic-endnote')) {
      const isEndnote = el.classList.contains('academic-endnote');
      const runs = parseInlineRuns(el, ctx, { size: 19, color: '334155' });
      if (runs.length > 0) {
        blocks.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { before: 140, after: 100, line: 260, lineRule: LineRuleType.AUTO },
            shading: isEndnote ? { type: ShadingType.CLEAR, fill: 'F8FAFC', color: 'auto' } : undefined,
            border: {
              top: { style: BorderStyle.SINGLE, size: isEndnote ? 10 : 6, color: '64748B', space: 4 },
            },
            children: runs,
          })
        );
      }
      return;
    }

    if (tag === 'p' || tag === 'div') {
      if (el.classList.contains('toc-row')) {
        const spans = Array.from(el.children) as HTMLElement[];
        const label = spans[0]?.textContent?.trim() || el.textContent?.trim() || '';
        const pg = el.querySelector('.toc-page')?.textContent?.trim() || '';
        if (label) {
          const padLeft = parseFloat(el.style?.paddingLeft || '0') || 0;
          const isBoldRow = el.style?.fontWeight === '700' || el.style?.fontWeight === 'bold';
          blocks.push(buildTocLine(label, pg, padLeft > 4 ? 1 : 0, ctx, isBoldRow));
          return;
        }
      }
      const isTableCaption = el.classList.contains('table-caption');
      if (tag === 'div' && el.querySelector('p, div, table, ul, ol, figure, h1, h2, h3, blockquote, hr, pre, aside')) {
        el.childNodes.forEach(processNode);
        return;
      }
      const isNoSpacing = el.classList.contains('no-spacing');
      const marginTopTwips = parseCssLengthToTwips(el.style?.marginTop);
      const marginBottomTwips = parseCssLengthToTwips(el.style?.marginBottom);
      const lineSpec = parseCssLineHeightSpec(
        el.style?.lineHeight,
        isNoSpacing ? 276 : ctx.lineTwips
      );
      const pBgHex = parseCssColorToHex(el.style?.backgroundColor);
      const pBorders = parseElementBorders(el);
      const customTabs = parseTabStopsAttr(el.getAttribute('data-tab-stops'));
      const effectiveTabStops =
        customTabs.length > 0
          ? customTabs
          : ctx.tabStops && ctx.tabStops.length > 0
            ? ctx.tabStops
            : undefined;

      const hasMediaChild = Boolean(el.querySelector('img, svg'));
      const cleanedPlain = (el.textContent || '').replace(/\u00a0/g, '').trim();
      const isEmptySpacerParagraph =
        tag === 'p' &&
        !hasMediaChild &&
        !cleanedPlain &&
        (el.classList.contains('empty-spacer') ||
          Boolean(el.querySelector('br')) ||
          el.innerHTML.trim() === '' ||
          el.innerHTML.trim() === '&nbsp;');

      if (isEmptySpacerParagraph) {
        blocks.push(
          new Paragraph({
            alignment: getAlignmentFromElement(el, AlignmentType.LEFT),
            spacing: {
              line: lineSpec.line,
              lineRule: lineSpec.lineRule,
              before: marginTopTwips ?? 0,
              after: marginBottomTwips ?? 0,
            },
            shading:
              pBgHex && pBgHex !== 'FFFFFF'
                ? { type: ShadingType.CLEAR, fill: pBgHex, color: 'auto' }
                : undefined,
            border: pBorders,
            children: [],
          })
        );
        return;
      }

      const indentObj = extractParagraphIndent(el, ctx, isTableCaption, forceHangingIndent);
      const shouldStripLeadingIndent =
        customTabs.length === 0 &&
        ((indentObj?.firstLine && indentObj.firstLine > 0) ||
          (indentObj?.hanging && indentObj.hanging > 0 && !el.classList.contains('tab-preserved')));
      const cloneForRuns = shouldStripLeadingIndent ? cloneAndStripLeadingIndentFromElement(el) : el;

      const runs = parseInlineRuns(cloneForRuns, ctx, {
        bold: isTableCaption,
        italics: italicDefault,
        size: isTableCaption ? Math.max(20, ctx.defaultHalfPt - 2) : ctx.defaultHalfPt,
      });
      if (runs.length === 0) return;

      const pPageBreakBefore = el.getAttribute('data-page-break-before') === '1';
      const pBookmark = el.getAttribute('data-bookmark-name') || el.getAttribute('data-bookmark');
      blocks.push(
        new Paragraph({
          style: isTableCaption ? 'Caption' : undefined,
          alignment: isTableCaption
            ? AlignmentType.CENTER
            : getAlignmentFromElement(
                el,
                ctx.importedFromWord ? AlignmentType.LEFT : AlignmentType.JUSTIFIED
              ),
          pageBreakBefore: pPageBreakBefore || undefined,
          keepNext: isTableCaption || undefined,
          spacing: {
            line: lineSpec.line,
            lineRule: lineSpec.lineRule,
            before: isTableCaption ? 160 : isNoSpacing ? 0 : (marginTopTwips ?? ctx.paraBeforeTwips),
            after: isTableCaption ? 80 : isNoSpacing ? 0 : (marginBottomTwips ?? ctx.paraAfterTwips),
          },
          shading:
            pBgHex && pBgHex !== 'FFFFFF'
              ? { type: ShadingType.CLEAR, fill: pBgHex, color: 'auto' }
              : undefined,
          border: pBorders,
          indent: indentObj ?? { left: 0, right: 0, firstLine: 0 },
          tabStops: effectiveTabStops,
          children: wrapChildrenWithBookmark(pBookmark, runs, ctx),
        })
      );
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      const ref = getListReference(el);
      const instance = ctx.nextListInstance();
      appendListItems(el, ref, instance, 0);
      return;
    }

    if (tag === 'table') {
      const tbl = buildTableBlock(el, ctx);
      if (tbl) {
        blocks.push(tbl);
      }
      return;
    }

    if (tag === 'figure') {
      const imgEl = el.querySelector('img');
      const inlineSvg = !imgEl ? el.querySelector('svg') : null;
      const figcaption = el.querySelector('figcaption');
      const captionText = figcaption?.textContent?.trim() || '';
      const figAlign = getAlignmentFromElement(el, AlignmentType.CENTER);

      let imgRun: ImageRun | null = imgEl ? makeImageRunFromEl(imgEl, ctx) : null;
      if (!imgRun && inlineSvg) {
        const svgKey = `data:image/svg+xml;utf8,${encodeURIComponent(inlineSvg.outerHTML)}`;
        const entry = ctx.svgPngMap.get(svgKey);
        if (entry) {
          const maxPx = Math.max(120, Math.round(ctx.contentWidthTwips / 15));
          const targetWidth = Math.min(maxPx, entry.width);
          const targetHeight = Math.max(18, Math.round((targetWidth * entry.height) / entry.width));
          ctx.imageEffectsQueue.push(null);
          imgRun = new ImageRun({
            type: 'png',
            data: entry.data,
            transformation: { width: targetWidth, height: targetHeight },
          });
        }
      }

      if (imgRun) {
        blocks.push(
          new Paragraph({
            alignment: figAlign,
            keepNext: Boolean(captionText) || undefined,
            spacing: { before: 120, after: captionText ? 60 : 120, line: 240, lineRule: LineRuleType.AUTO },
            children: [imgRun],
          })
        );
      } else if (captionText) {
        blocks.push(
          new Paragraph({
            alignment: figAlign,
            keepNext: true,
            spacing: { before: 160, after: 80, line: 276, lineRule: LineRuleType.AUTO },
            children: [makeRun(`[ ${captionText} ]`, ctx.fontName, ctx.defaultHalfPt, { italics: true, size: 22, color: '000000' })],
          })
        );
      }

      // Render optional name lines inside eSignature figure blocks.
      el.querySelectorAll('p').forEach((pEl) => {
        const runs = parseInlineRuns(pEl, ctx);
        if (runs.length > 0) {
          blocks.push(
            new Paragraph({
              alignment: figAlign,
              spacing: { before: 20, after: 80, line: 276, lineRule: LineRuleType.AUTO },
              children: runs,
            })
          );
        }
      });

      if (captionText) {
        blocks.push(
          new Paragraph({
            style: 'Caption',
            alignment: figAlign,
            spacing: { before: 60, after: 160, line: 276, lineRule: LineRuleType.AUTO },
            children: [makeRun(captionText, ctx.fontName, ctx.defaultHalfPt, { size: 22, color: '000000' })],
          })
        );
      }
    }
  };

  root.childNodes.forEach(processNode);
  return blocks;
}

function buildTocLine(
  label: string,
  pageLabel: string,
  indentLevel: 0 | 1,
  ctx: DocxRenderContext,
  bold = false
): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { before: 0, after: 60, line: 320, lineRule: LineRuleType.AUTO },
    indent: indentLevel === 1 ? { left: mmToTwips(8) } : { left: 0 },
    tabStops: [
      {
        type: TabStopType.RIGHT,
        position: Math.min(ctx.contentWidthTwips, TabStopPosition.MAX),
        leader: 'dot',
      },
    ],
    children: [
      makeRun(label, ctx.fontName, ctx.defaultHalfPt, { bold, color: '000000' }),
      new TextRun({ children: [new Tab(), pageLabel], font: ctx.fontName, size: ctx.defaultHalfPt, bold, color: '000000' }),
    ],
  });
}

function buildCoverBlocks(doc: AwanDocument, ctx: DocxRenderContext): Array<Paragraph | Table> {
  const coverSec = doc.sections.find((s) => s.kind === 'cover');
  if (coverSec && coverSec.manualOverride && coverSec.contentHtml.trim()) {
    const manualBlocks = htmlToDocxBlocks(coverSec.contentHtml, ctx);
    if (manualBlocks.length > 0) return manualBlocks;
  }

  const m = doc.metadata;
  const logoRun = m.logoDataUrl ? parseDataUrlImage(m.logoDataUrl) : null;
  const blocks: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 320, line: 360, lineRule: LineRuleType.AUTO },
      children: [makeRun(m.documentTitle.toUpperCase(), ctx.fontName, ctx.defaultHalfPt, { bold: true, size: 28 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 240, after: 120, line: 320, lineRule: LineRuleType.AUTO },
      children: [makeRun(m.documentType.toUpperCase(), ctx.fontName, ctx.defaultHalfPt, { bold: true, size: 26 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 480, line: 320, lineRule: LineRuleType.AUTO },
      children: [makeRun(m.purposeStatement, ctx.fontName, ctx.defaultHalfPt, { size: 22 })],
    }),
  ];

  if (logoRun) {
    ctx.imageEffectsQueue.push(null);
    blocks.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 120, after: 240, line: 240, lineRule: LineRuleType.AUTO },
        children: [
          new ImageRun({
            type: logoRun.type,
            data: logoRun.data,
            transformation: { width: 120, height: 120 },
          }),
        ],
      })
    );
  }

  blocks.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 480, after: 120, line: 300, lineRule: LineRuleType.AUTO },
      children: [makeRun('Disusun Oleh:', ctx.fontName, ctx.defaultHalfPt)],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 60, line: 300, lineRule: LineRuleType.AUTO },
      children: [makeRun(m.authorName, ctx.fontName, ctx.defaultHalfPt, { bold: true })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 840, line: 300, lineRule: LineRuleType.AUTO },
      children: [makeRun(`NIM. ${m.nim}`, ctx.fontName, ctx.defaultHalfPt)],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 480, after: 40, line: 300, lineRule: LineRuleType.AUTO },
      children: [makeRun(m.studyProgram.toUpperCase(), ctx.fontName, ctx.defaultHalfPt, { bold: true, size: 26 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 40, line: 300, lineRule: LineRuleType.AUTO },
      children: [makeRun(m.faculty.toUpperCase(), ctx.fontName, ctx.defaultHalfPt, { bold: true, size: 26 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 60, line: 300, lineRule: LineRuleType.AUTO },
      children: [makeRun(m.university.toUpperCase(), ctx.fontName, ctx.defaultHalfPt, { bold: true, size: 26 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 40, line: 300, lineRule: LineRuleType.AUTO },
      children: [makeRun(`${m.city}, ${m.year}`, ctx.fontName, ctx.defaultHalfPt, { bold: true })],
    })
  );

  return blocks;
}

function buildSectionBlocks(
  sec: DocSection,
  doc: AwanDocument,
  pageMap: ReturnType<typeof computePageNumbers>,
  ctx: DocxRenderContext
): Array<Paragraph | Table> {
  const m = doc.metadata;

  if (sec.kind === 'persetujuan') {
    return [
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        keepNext: true,
        spacing: { before: 0, after: 360, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
        indent: { left: 0, right: 0, firstLine: 0 },
        children: [makeRun('LEMBAR PERSETUJUAN', ctx.fontName, ctx.defaultHalfPt, { bold: true, size: 28, color: '000000' })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 240, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
        children: [makeRun(m.documentTitle.toUpperCase(), ctx.fontName, ctx.defaultHalfPt, { bold: true })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 360, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
        children: [
          makeRun(
            `Disusun oleh ${m.authorName} (NIM. ${m.nim}) telah disetujui untuk diajukan pada Sidang ${m.documentType} ${m.studyProgram}.`,
            ctx.fontName,
            ctx.defaultHalfPt
          ),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 360 },
        children: [makeRun(`${m.city}, ${m.approvalDate}`, ctx.fontName, ctx.defaultHalfPt)],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 240, after: 120 },
        children: [
          makeRun(`Pembimbing I: ${m.advisor1Name} (NIP. ${m.advisor1Nip})`, ctx.fontName, ctx.defaultHalfPt),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 360 },
        children: [
          makeRun(`Pembimbing II: ${m.advisor2Name} (NIP. ${m.advisor2Nip})`, ctx.fontName, ctx.defaultHalfPt),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 240, after: 40 },
        children: [makeRun(`Ketua ${m.studyProgram}`, ctx.fontName, ctx.defaultHalfPt)],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [makeRun(m.headOfProgramName, ctx.fontName, ctx.defaultHalfPt, { bold: true, underline: true })],
      }),
    ];
  }

  if (sec.kind === 'pengesahan') {
    return [
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        keepNext: true,
        spacing: { before: 0, after: 360, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
        indent: { left: 0, right: 0, firstLine: 0 },
        children: [makeRun('LEMBAR PENGESAHAN', ctx.fontName, ctx.defaultHalfPt, { bold: true, size: 28, color: '000000' })],
      }),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 280, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
        children: [
          makeRun(
            `${m.documentType} berjudul "${m.documentTitle}" yang disusun oleh ${m.authorName} (NIM. ${m.nim}) telah dipertahankan di hadapan Dewan Penguji ${m.faculty} ${m.university} pada tanggal ${m.approvalDate} dan dinyatakan diterima.`,
            ctx.fontName,
            ctx.defaultHalfPt
          ),
        ],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [makeRun(`1. Penguji I   : ${m.examiner1Name}`, ctx.fontName, ctx.defaultHalfPt)],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [makeRun(`2. Penguji II  : ${m.examiner2Name}`, ctx.fontName, ctx.defaultHalfPt)],
      }),
      new Paragraph({
        spacing: { after: 360 },
        children: [makeRun(`3. Pembimbing  : ${m.advisor1Name}`, ctx.fontName, ctx.defaultHalfPt)],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 240, after: 640 },
        children: [makeRun(`Dekan ${m.faculty}`, ctx.fontName, ctx.defaultHalfPt)],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [makeRun(m.deanName, ctx.fontName, ctx.defaultHalfPt, { bold: true, underline: true })],
      }),
    ];
  }

  if (sec.kind === 'abstrak' || sec.kind === 'abstract') {
    if (sec.headingInContent) {
      return htmlToDocxBlocks(sec.contentHtml, ctx);
    }
    const isEn = sec.kind === 'abstract';
    return [
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        keepNext: true,
        spacing: { before: 0, after: 280, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
        indent: { left: 0, right: 0, firstLine: 0 },
        children: [
          makeRun(sec.title.toUpperCase(), ctx.fontName, ctx.defaultHalfPt, {
            bold: true,
            italics: isEn,
            size: 28,
            color: '000000',
          }),
        ],
      }),
      ...htmlToDocxBlocks(sec.contentHtml, ctx, isEn),
      new Paragraph({
        spacing: { before: 200, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
        children: [
          makeRun(isEn ? 'Keywords: ' : 'Kata Kunci: ', ctx.fontName, ctx.defaultHalfPt, {
            bold: true,
            italics: isEn,
          }),
          makeRun(isEn ? m.abstractKeywordsEn : m.abstractKeywordsId, ctx.fontName, ctx.defaultHalfPt, {
            italics: isEn,
          }),
        ],
      }),
    ];
  }

  if (sec.kind === 'kata_pengantar') {
    if (sec.headingInContent) {
      return htmlToDocxBlocks(sec.contentHtml, ctx);
    }
    const hasOwnSign =
      Boolean(sec.manualOverride) ||
      !(m.city || m.approvalDate || m.authorName) ||
      /\b(penyusun|penulis,)/i.test(sec.contentHtml || '');
    return [
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        keepNext: true,
        spacing: { before: 0, after: 280, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
        indent: { left: 0, right: 0, firstLine: 0 },
        children: [makeRun('KATA PENGANTAR', ctx.fontName, ctx.defaultHalfPt, { bold: true, size: 28, color: '000000' })],
      }),
      ...htmlToDocxBlocks(sec.contentHtml, ctx),
      ...(hasOwnSign
        ? []
        : [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              spacing: { before: 360, after: 480 },
              children: [makeRun(`${m.city}, ${m.approvalDate}`, ctx.fontName, ctx.defaultHalfPt)],
            }),
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [makeRun('Penulis,', ctx.fontName, ctx.defaultHalfPt, { bold: true })],
            }),
          ]),
    ];
  }

  if (sec.kind === 'daftar_isi') {
    if ((doc.importedFromWord || sec.manualOverride) && sec.contentHtml.trim()) {
      return htmlToDocxBlocks(sec.contentHtml, ctx);
    }
    const entries = generateTocEntries(doc.sections, pageMap);
    return [
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        keepNext: true,
        spacing: { before: 0, after: 280, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
        indent: { left: 0, right: 0, firstLine: 0 },
        children: [makeRun('DAFTAR ISI', ctx.fontName, ctx.defaultHalfPt, { bold: true, size: 28, color: '000000' })],
      }),
      ...entries.map((entry) => buildTocLine(entry.title, entry.pageLabel, entry.level, ctx, entry.level === 0)),
    ];
  }

  if (sec.kind === 'daftar_gambar' || sec.kind === 'daftar_tabel') {
    if ((doc.importedFromWord || sec.manualOverride) && sec.contentHtml.trim()) {
      return htmlToDocxBlocks(sec.contentHtml, ctx);
    }
    const { figures, tables } = extractCaptions(doc.sections, pageMap);
    const items = sec.kind === 'daftar_gambar' ? figures : tables;
    return [
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        keepNext: true,
        spacing: { before: 0, after: 280, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
        indent: { left: 0, right: 0, firstLine: 0 },
        children: [makeRun(sec.title.toUpperCase(), ctx.fontName, ctx.defaultHalfPt, { bold: true, size: 28, color: '000000' })],
      }),
      ...(items.length > 0
        ? items.map((it) => buildTocLine(it.label, it.pageLabel, 0, ctx, false))
        : [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                makeRun(
                  sec.kind === 'daftar_gambar'
                    ? '(Belum ada gambar dengan keterangan)'
                    : '(Belum ada tabel dengan judul tabel)',
                  ctx.fontName,
                  ctx.defaultHalfPt,
                  { italics: true }
                ),
              ],
            }),
          ]),
    ];
  }

  const buildPreservedHeadingParagraph = (
    titleText: string,
    headingLevel: (typeof HeadingLevel)[keyof typeof HeadingLevel],
    styleCss: string | undefined,
    defaultAlign: (typeof AlignmentType)[keyof typeof AlignmentType]
  ): Paragraph => {
    const sMap = parseStyleStringMap(styleCss);
    const alignStr = (sMap['text-align'] || '').toLowerCase();
    const alignment =
      alignStr === 'center'
        ? AlignmentType.CENTER
        : alignStr === 'right'
          ? AlignmentType.RIGHT
          : alignStr === 'justify'
            ? AlignmentType.JUSTIFIED
            : alignStr === 'left'
              ? AlignmentType.LEFT
              : defaultAlign;
    const sizeHalfPt = parseCssFontSizeToHalfPt(sMap['font-size']) ?? ctx.defaultHalfPt;
    const colorHex = parseCssColorToHex(sMap['color']) || '000000';
    const fontFamily = parseCssFontFamily(sMap['font-family']);
    const beforeTwips = parseCssLengthToTwips(sMap['margin-top']) ?? (headingLevel === HeadingLevel.HEADING_1 ? 200 : 160);
    const afterTwips = parseCssLengthToTwips(sMap['margin-bottom']) ?? 120;
    const lineSpec = parseCssLineHeightSpec(sMap['line-height'], ctx.lineTwips);
    const bgHex = parseCssColorToHex(sMap['background-color']);
    const borderTop = parseCssBorderSide(sMap['border-top'] || sMap['border']);
    const borderBottom = parseCssBorderSide(sMap['border-bottom'] || sMap['border']);
    const borderLeft = parseCssBorderSide(sMap['border-left'] || sMap['border']);
    const borderRight = parseCssBorderSide(sMap['border-right'] || sMap['border']);
    const border =
      borderTop || borderBottom || borderLeft || borderRight
        ? { top: borderTop, bottom: borderBottom, left: borderLeft, right: borderRight }
        : undefined;

    const titleLines = titleText.split(/\r?\n/);
    const headingChildren: TextRun[] = [];
    titleLines.forEach((line, idx) => {
      if (idx > 0) {
        headingChildren.push(
          new TextRun({
            break: 1,
            font: fontFamily || ctx.fontName,
            size: sizeHalfPt,
            bold: true,
            color: colorHex,
          })
        );
      }
      headingChildren.push(
        makeRun(line, ctx.fontName, ctx.defaultHalfPt, {
          font: fontFamily,
          bold: true,
          size: sizeHalfPt,
          color: colorHex,
        })
      );
    });

    return new Paragraph({
      heading: headingLevel,
      alignment,
      keepNext: true,
      keepLines: true,
      spacing: {
        before: beforeTwips,
        after: afterTwips,
        line: lineSpec.line,
        lineRule: lineSpec.lineRule,
      },
      shading: bgHex && bgHex !== 'FFFFFF' ? { type: ShadingType.CLEAR, fill: bgHex, color: 'auto' } : undefined,
      border,
      indent: { left: 0, right: 0, firstLine: 0 },
      children: headingChildren,
    });
  };

  if (sec.kind === 'daftar_pustaka') {
    const useTemplateBibHanging = !ctx.importedFromWord && !sec.preserveOriginalStyle;
    if (sec.headingInContent && sec.contentHtml.trim()) {
      return htmlToDocxBlocks(sec.contentHtml, ctx, false, useTemplateBibHanging);
    }
    if (sec.manualOverride && sec.contentHtml.trim()) {
      const headingPara = sec.preserveOriginalStyle
        ? buildPreservedHeadingParagraph(sec.title, HeadingLevel.HEADING_1, sec.headingStyleCss, AlignmentType.LEFT)
        : new Paragraph({
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { before: 0, after: 280, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
            indent: { left: 0, right: 0, firstLine: 0 },
            children: [makeRun(sec.title.toUpperCase(), ctx.fontName, ctx.defaultHalfPt, { bold: true, size: 28, color: '000000' })],
          });
      return [headingPara, ...htmlToDocxBlocks(sec.contentHtml, ctx, false, useTemplateBibHanging)];
    }

    const sorted = sortBibliography(doc.bibliography);
    return [
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        keepNext: true,
        spacing: { before: 0, after: 280, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
        indent: { left: 0, right: 0, firstLine: 0 },
        children: [makeRun('DAFTAR PUSTAKA', ctx.fontName, ctx.defaultHalfPt, { bold: true, size: 28, color: '000000' })],
      }),
      ...sorted.map((item, idx) =>
        doc.citationStyle === 'IEEE'
          ? new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              spacing: { before: 0, after: 140, line: 300, lineRule: LineRuleType.AUTO },
              indent: {
                left: 720,
                hanging: 720,
              },
              children: [
                makeRun(`[${idx + 1}] ${item.author}, "${item.title}," `, ctx.fontName, ctx.defaultHalfPt),
                makeRun(`${item.publisher}, `, ctx.fontName, ctx.defaultHalfPt, { italics: true }),
                makeRun(`${item.year}.`, ctx.fontName, ctx.defaultHalfPt),
              ],
            })
          : doc.citationStyle === 'APA'
            ? new Paragraph({
                alignment: AlignmentType.JUSTIFIED,
                spacing: { before: 0, after: 140, line: 300, lineRule: LineRuleType.AUTO },
                indent: {
                  left: 720,
                  hanging: 720,
                },
                children: [
                  makeRun(`${item.author} (${item.year}). `, ctx.fontName, ctx.defaultHalfPt),
                  makeRun(`${item.title}. `, ctx.fontName, ctx.defaultHalfPt, { italics: true }),
                  makeRun(`${item.publisher}.`, ctx.fontName, ctx.defaultHalfPt),
                ],
              })
            : new Paragraph({
                alignment: AlignmentType.JUSTIFIED,
                spacing: { before: 0, after: 140, line: 300, lineRule: LineRuleType.AUTO },
                indent: {
                  left: 720,
                  hanging: 720,
                },
                children: [
                  makeRun(formatBibliographyEntryText(item, doc.citationStyle, idx), ctx.fontName, ctx.defaultHalfPt),
                ],
              })
      ),
    ];
  }

  if (sec.kind === 'bab') {
    if (sec.headingInContent || /exam-header-block/i.test(sec.contentHtml)) {
      return htmlToDocxBlocks(sec.contentHtml, ctx);
    }
    if (sec.preserveOriginalStyle) {
      return [
        buildPreservedHeadingParagraph(sec.title, HeadingLevel.HEADING_1, sec.headingStyleCss, AlignmentType.LEFT),
        ...htmlToDocxBlocks(sec.contentHtml, ctx),
      ];
    }
    const secAnchor = sanitizeOoxmlBookmarkName(`sec_${sec.id}`);
    const maybeBm = (runs: ParagraphChild[]) =>
      ctx.referencedInternalAnchors.has(secAnchor)
        ? wrapChildrenWithBookmark(secAnchor, runs, ctx)
        : runs;
    const match = sec.title.match(/^((?:BAB|CHAPTER)\s+[IVXLC0-9]+)[\s\r\n]+([\s\S]+)$/i);
    const lines: Paragraph[] = match
      ? [
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER,
            keepNext: true,
            keepLines: true,
            spacing: { before: 0, after: 80, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
            indent: { left: 0, right: 0, firstLine: 0 },
            children: maybeBm([makeRun(match[1].toUpperCase(), ctx.fontName, ctx.defaultHalfPt, { bold: true, size: 28, color: '000000' })]),
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
            keepLines: true,
            spacing: { before: 0, after: 280, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
            indent: { left: 0, right: 0, firstLine: 0 },
            children: [makeRun(match[2].replace(/\r?\n+/g, ' ').trim().toUpperCase(), ctx.fontName, ctx.defaultHalfPt, { bold: true, size: 28, color: '000000' })],
          }),
        ]
      : [
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER,
            keepNext: true,
            keepLines: true,
            spacing: { before: 0, after: 280, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
            indent: { left: 0, right: 0, firstLine: 0 },
            children: maybeBm([makeRun(sec.title.replace(/\r?\n+/g, ' ').toUpperCase(), ctx.fontName, ctx.defaultHalfPt, { bold: true, size: 28, color: '000000' })]),
          }),
        ];
    return [...lines, ...htmlToDocxBlocks(sec.contentHtml, ctx)];
  }

  if (sec.headingInContent) {
    return htmlToDocxBlocks(sec.contentHtml, ctx);
  }

  if (sec.preserveOriginalStyle) {
    return [
      buildPreservedHeadingParagraph(sec.title, HeadingLevel.HEADING_2, sec.headingStyleCss, AlignmentType.LEFT),
      ...htmlToDocxBlocks(sec.contentHtml, ctx),
    ];
  }

  const subSecAnchor = sanitizeOoxmlBookmarkName(`sec_${sec.id}`);
  const subRuns = [makeRun(sec.title, ctx.fontName, ctx.defaultHalfPt, { bold: true, color: '000000' })];
  return [
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      alignment: AlignmentType.LEFT,
      keepNext: true,
      keepLines: true,
      spacing: { before: 200, after: 100, line: ctx.lineTwips, lineRule: LineRuleType.AUTO },
      indent: { left: 0, right: 0, firstLine: 0 },
      children: ctx.referencedInternalAnchors.has(subSecAnchor)
        ? wrapChildrenWithBookmark(subSecAnchor, subRuns, ctx)
        : subRuns,
    }),
    ...htmlToDocxBlocks(sec.contentHtml, ctx),
  ];
}

function makeEmptyHeader(): Header {
  return new Header({ children: [new Paragraph({ children: [] })] });
}

function makeEmptyFooter(): Footer {
  return new Footer({ children: [new Paragraph({ children: [] })] });
}

function makeDocHeader(headerText: string, fontName: string): Header | undefined {
  if (!headerText.trim()) return undefined;
  return new Header({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [makeRun(headerText.trim(), fontName, 20, { italics: true, color: '555555' })],
      }),
    ],
  });
}

function makeCenteredPageFooter(footerText: string, fontName: string): Footer {
  const children: Paragraph[] = [];
  if (footerText.trim()) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 40 },
        children: [makeRun(footerText.trim(), fontName, 18, { italics: true, color: '555555' })],
      })
    );
  }
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          children: [PageNumber.CURRENT],
          font: fontName,
          size: 22,
          color: '000000',
        }),
      ],
    })
  );
  return new Footer({ children });
}

export function buildWordDocument(
  doc: AwanDocument,
  svgPngMap: Map<string, RasterizedSvgEntry> = new Map(),
  imageEffectsQueue: Array<DrawingShadowSpec | null> = []
): Document {
  const scheme = doc.pageSetup.pageNumberingScheme || 'academic';
  const pageMap = computePageNumbers(doc.sections, scheme);
  const pageProps = buildPagePropsFromSetup(doc);
  const fontName = doc.pageSetup.defaultFontFamily || 'Times New Roman';
  const defaultHalfPt = Math.round((doc.pageSetup.defaultFontSizePt || 12) * 2);
  const lineTwips = Math.round((doc.pageSetup.defaultLineSpacing || 1.5) * 240);
  const paraBeforeTwips = ptToTwips(doc.pageSetup.paragraphSpacingBeforePt || 0);
  const paraAfterTwips = ptToTwips(doc.pageSetup.paragraphSpacingAfterPt ?? 6);
  const paraIndentLeftTwips = cmToTwips(doc.pageSetup.paragraphIndentLeftCm || 0);
  const paraIndentRightTwips = cmToTwips(doc.pageSetup.paragraphIndentRightCm || 0);
  const paraFirstLineTwips = cmToTwips(
    doc.pageSetup.paragraphFirstLineIndentCm ?? (doc.importedFromWord ? 0 : 1.27)
  );
  const paraHangingTwips = cmToTwips(doc.pageSetup.paragraphHangingIndentCm || 0);
  const mappedTabStops = (doc.pageSetup.tabStops || []).map((ts) => ({
    type:
      ts.alignment === 'center'
        ? TabStopType.CENTER
        : ts.alignment === 'right'
          ? TabStopType.RIGHT
          : TabStopType.LEFT,
    position: cmToTwips(ts.positionCm),
  }));

  const visualBaseWidth =
    doc.pageSetup.orientation === 'landscape'
      ? pageProps.size.height || 16838
      : pageProps.size.width || 11906;
  const usableFullWidth = Math.max(
    3600,
    visualBaseWidth - (pageProps.margin.left || 1440) - (pageProps.margin.right || 1440)
  );
  const usableTwoColWidth = Math.max(2400, Math.round((usableFullWidth - 450) / 2));

  let listInstanceCounter = 1;
  let revisionIdCounter = 1;
  let floatingZCounter = 251658240;
  const revisionAuthor = doc.metadata.authorName || 'AwanDocs';
  const revisionDate = new Date().toISOString();
  const customListConfigsMap = new Map<string, CustomListNumberingSpec>();
  const registerCustomListConfig = (opts: {
    baseRef: string;
    startNum?: number;
    level?: number;
    leftTwips?: number;
    hangingTwips?: number;
    numFmt?: string;
    lvlText?: string;
  }): string => {
    const safeStart = opts.startNum && opts.startNum > 1 ? Math.floor(opts.startNum) : undefined;
    const safeLevel = opts.level !== undefined ? Math.max(0, Math.min(8, Math.floor(opts.level))) : 0;
    const safeLeft = opts.leftTwips !== undefined && opts.leftTwips > 0 ? Math.round(opts.leftTwips) : undefined;
    const safeHang =
      opts.hangingTwips !== undefined && opts.hangingTwips > 0 ? Math.round(opts.hangingTwips) : undefined;
    const safeFmt = opts.numFmt ? opts.numFmt.replace(/[^a-zA-Z0-9]/g, '') : 'd';
    const safeTxt = opts.lvlText
      ? Array.from(opts.lvlText)
          .map((c) => c.charCodeAt(0).toString(16))
          .join('')
      : 'd';
    const ref = `${opts.baseRef}-l${safeLevel}-s${safeStart ?? 1}-i${safeLeft ?? 'd'}-h${safeHang ?? 'd'}-f${safeFmt}-t${safeTxt}`;
    if (!customListConfigsMap.has(ref)) {
      customListConfigsMap.set(ref, {
        reference: ref,
        baseRef: opts.baseRef,
        startNum: safeStart,
        level: safeLevel,
        leftTwips: safeLeft,
        hangingTwips: safeHang,
        numFmt: opts.numFmt,
        lvlText: opts.lvlText,
      });
    }
    return ref;
  };
  let bookmarkIdCounter = 1;
  const exportedBookmarkNames = new Set<string>();
  const allocateBookmark = (rawName: string): { id: number; name: string } | null => {
    const safeName = sanitizeOoxmlBookmarkName(rawName);
    if (!safeName || exportedBookmarkNames.has(safeName)) return null;
    exportedBookmarkNames.add(safeName);
    return { id: bookmarkIdCounter++, name: safeName };
  };
  const referencedInternalAnchors = new Set<string>();
  const allHtmlForAnchors = [
    ...doc.sections.map((s) => s.contentHtml || ''),
    ...Object.values(doc.footnotes || {}),
  ].join(' ');
  const anchorScanRe = /(?:data-internal-anchor=["']([^"']+)["']|href=["']#([^"']+)["'])/gi;
  let anchorMatch: RegExpExecArray | null;
  while ((anchorMatch = anchorScanRe.exec(allHtmlForAnchors)) !== null) {
    const rawAnchor = (anchorMatch[1] || anchorMatch[2] || '').trim();
    if (rawAnchor) referencedInternalAnchors.add(sanitizeOoxmlBookmarkName(rawAnchor));
  }

  const footnotesMap: Record<string, string> = doc.footnotes ? { ...doc.footnotes } : {};
  const isImportedDocx = Boolean(doc.importedFromWord);

  const makeCtx = (twoCol: boolean): DocxRenderContext => ({
    fontName,
    defaultHalfPt,
    lineTwips,
    paraBeforeTwips,
    paraAfterTwips,
    paraIndentLeftTwips,
    paraIndentRightTwips,
    paraFirstLineTwips,
    paraHangingTwips,
    importedFromWord: isImportedDocx,
    tabStops: mappedTabStops.length > 0 ? mappedTabStops : undefined,
    contentWidthTwips: twoCol ? usableTwoColWidth : usableFullWidth,
    revisionAuthor,
    revisionDate,
    nextListInstance: () => listInstanceCounter++,
    nextRevisionId: () => revisionIdCounter++,
    nextFloatingZIndex: () => {
      const z = floatingZCounter;
      floatingZCounter += 1024;
      return z;
    },
    allocateBookmark,
    referencedInternalAnchors,
    registerCustomListConfig,
    footnotesMap,
    svgPngMap,
    imageEffectsQueue,
  });

  const fullCtx = makeCtx(false);
  const twoColCtx = makeCtx(true);

  const hasCover = doc.sections.some((s) => s.kind === 'cover');
  const frontSections = doc.sections.filter((s) => s.region === 'front');
  const bodySections = doc.sections.filter((s) => s.region === 'body');
  const isThreeColumns = doc.pageSetup.columns === 3;
  const isTwoColumns = !isThreeColumns && (doc.pageSetup.columns === 2 || doc.templateKind === 'soal_ujian');

  const pageNumPos = doc.pageSetup.pageNumberPosition || 'bottom-center';
  const docHeader =
    pageNumPos === 'top-right' || pageNumPos === 'top-center'
      ? new Header({
          children: [
            new Paragraph({
              alignment: pageNumPos === 'top-center' ? AlignmentType.CENTER : AlignmentType.RIGHT,
              children: [
                ...(doc.headerText.trim()
                  ? [makeRun(`${doc.headerText.trim()}   `, fontName, 20, { italics: true, color: '555555' })]
                  : []),
                new TextRun({ children: [PageNumber.CURRENT], font: fontName, size: 22, color: '000000' }),
              ],
            }),
          ],
        })
      : makeDocHeader(doc.headerText, fontName);

  const pageFooter =
    pageNumPos === 'top-right' || pageNumPos === 'top-center'
      ? doc.footerText.trim()
        ? new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [makeRun(doc.footerText.trim(), fontName, 18, { italics: true, color: '555555' })],
              }),
            ],
          })
        : makeEmptyFooter()
      : new Footer({
          children: [
            ...(doc.footerText.trim()
              ? [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { after: 40 },
                    children: [makeRun(doc.footerText.trim(), fontName, 18, { italics: true, color: '555555' })],
                  }),
                ]
              : []),
            new Paragraph({
              alignment: pageNumPos === 'bottom-right' ? AlignmentType.RIGHT : AlignmentType.CENTER,
              children: [
                new TextRun({
                  children: [PageNumber.CURRENT],
                  font: fontName,
                  size: 22,
                  color: '000000',
                }),
              ],
            }),
          ],
        });

  const lineNumbersProp = doc.pageSetup.showLineNumbers
    ? {
        countBy: 1,
        restart:
          doc.pageSetup.lineNumberMode === 'continuous'
            ? LineNumberRestartFormat.CONTINUOUS
            : LineNumberRestartFormat.NEW_PAGE,
      }
    : undefined;

  const docColumnSep = doc.pageSetup.columnSep !== false;
  const oneColProps = { count: 1, space: 720, equalWidth: true };
  const twoColProps = {
    count: 2,
    space: 450,
    equalWidth: true,
    ...(docColumnSep ? { separate: true } : {}),
  };
  const threeColProps = {
    count: 3,
    space: 360,
    equalWidth: true,
    ...(docColumnSep ? { separate: true } : {}),
  };
  const activeMultiColProps = isThreeColumns ? threeColProps : isTwoColumns ? twoColProps : oneColProps;

  const wordSections: ISectionOptions[] = [];

  const explicitDiffFirst = doc.pageSetup.differentFirstPage;
  const coverHidesHeaderFooter = explicitDiffFirst !== false;

  const stripTrailingPageBreakMarker = (sec: DocSection): DocSection => {
    if (!isImportedDocx || !sec.contentHtml) return sec;
    const trimmed = sec.contentHtml.replace(
      /(?:<hr[^>]*class=["'][^"']*page-break-marker[^"']*["'][^>]*>\s*)+$/i,
      ''
    );
    return trimmed === sec.contentHtml ? sec : { ...sec, contentHtml: trimmed };
  };

  // For imported Word documents whose sections interleave regions (e.g. Title in body followed by Abstrak),
  // export sections strictly in their exact top-to-bottom doc.sections order so blocks are never reordered.
  const hasInterleavedRegionsForImport = (() => {
    if (!isImportedDocx || doc.sections.length <= 1) return false;
    const regionRank = (r: DocSection['region']) => (r === 'cover' ? 0 : r === 'front' ? 1 : 2);
    let maxRank = -1;
    for (const s of doc.sections) {
      const rank = regionRank(s.region);
      if (rank < maxRank) return true;
      maxRank = rank;
    }
    return false;
  })();

  const hasSectionOverrides = doc.sections.some((s) => Boolean(s.pageSetupOverride));

  if (hasSectionOverrides) {
    const useDifferentFirstPage =
      explicitDiffFirst !== undefined ? Boolean(explicitDiffFirst) : Boolean(docHeader);

    doc.sections.forEach((sec, idx) => {
      const ov = sec.pageSetupOverride;
      const secPageProps = buildPagePropsFromSetup(doc, ov);
      const secOrient = ov?.orientation || doc.pageSetup.orientation || 'portrait';
      const visualPageWidth =
        secOrient === 'landscape'
          ? secPageProps.size.height || 16838
          : secPageProps.size.width || 11906;
      const secColCount = Math.max(1, Math.min(3, ov?.columnCount ?? doc.pageSetup.columns ?? 1));
      const secColSpace =
        ov?.columnSpaceTwips && ov.columnSpaceTwips > 0
          ? Math.round(ov.columnSpaceTwips)
          : secColCount === 2
            ? 450
            : secColCount === 3
              ? 360
              : 720;
      const secUsableWidth = Math.max(
        3600,
        visualPageWidth - (secPageProps.margin.left || 1440) - (secPageProps.margin.right || 1440)
      );
      const perColWidth =
        secColCount > 1
          ? Math.max(1800, Math.round((secUsableWidth - secColSpace * (secColCount - 1)) / secColCount))
          : secUsableWidth;
      const secCtx: DocxRenderContext = {
        ...fullCtx,
        contentWidthTwips: perColWidth,
      };
      const breakType =
        idx === 0
          ? undefined
          : ov?.sectionBreakType === 'continuous'
            ? SectionType.CONTINUOUS
            : SectionType.NEXT_PAGE;
      const effectiveSec =
        idx < doc.sections.length - 1 && doc.sections[idx + 1]?.pageSetupOverride?.sectionBreakType !== 'continuous'
          ? stripTrailingPageBreakMarker(sec)
          : sec;
      const children = buildSectionBlocks(effectiveSec, doc, pageMap, secCtx);

      const ovPgNumFmt = mapOoxmlPageNumberFormat(ov?.pageNumberFormat);
      const hasExplicitSectionPageNums =
        ovPgNumFmt !== undefined || ov?.pageNumberStart !== undefined;
      const sectionPageNumbers = hasExplicitSectionPageNums
        ? {
            ...(ov?.pageNumberStart !== undefined ? { start: ov.pageNumberStart } : {}),
            ...(ovPgNumFmt !== undefined ? { formatType: ovPgNumFmt } : {}),
          }
        : idx === 0
          ? {
              start: 1,
              formatType: scheme === 'roman' ? NumberFormat.LOWER_ROMAN : NumberFormat.DECIMAL,
            }
          : undefined;
      const secHasTitlePage = Boolean(ov?.titlePage || (idx === 0 && useDifferentFirstPage));

      wordSections.push({
        properties: {
          type: breakType,
          titlePage: secHasTitlePage ? true : undefined,
          column: {
            count: secColCount,
            space: secColSpace,
            equalWidth: true,
            ...(secColCount > 1 && (ov?.columnSep !== undefined ? ov.columnSep : docColumnSep)
              ? { separate: true }
              : {}),
          },
          lineNumbers: lineNumbersProp,
          page: sectionPageNumbers
            ? {
                ...secPageProps,
                pageNumbers: sectionPageNumbers,
              }
            : secPageProps,
        },
        headers: docHeader
          ? secHasTitlePage
            ? { first: makeEmptyHeader(), default: docHeader }
            : { default: docHeader }
          : undefined,
        footers: secHasTitlePage
          ? { first: pageFooter, default: pageFooter }
          : { default: pageFooter },
        children: children.length > 0 ? children : [new Paragraph({ children: [] })],
      });
    });
  } else if (hasInterleavedRegionsForImport) {
    const useDifferentFirstPage =
      explicitDiffFirst !== undefined ? Boolean(explicitDiffFirst) : Boolean(docHeader);
    const orderedChildren: Array<Paragraph | Table> = [];
    const activeCtx = isTwoColumns ? twoColCtx : fullCtx;
    const hasMixedCols =
      isTwoColumns && doc.sections.some((s) => /exam-header-block|column-span-all/i.test(s.contentHtml || ''));

    if (hasMixedCols) {
      doc.sections.forEach((sec, idx) => {
        const isOneCol = /exam-header-block|column-span-all/i.test(sec.contentHtml || '');
        const secCtx = isOneCol ? fullCtx : twoColCtx;
        wordSections.push({
          properties: {
            type: idx === 0 ? undefined : SectionType.CONTINUOUS,
            titlePage: idx === 0 && useDifferentFirstPage ? true : undefined,
            column: isOneCol ? oneColProps : twoColProps,
            lineNumbers: lineNumbersProp,
            page:
              idx === 0
                ? {
                    ...pageProps,
                    pageNumbers: {
                      start: 1,
                      formatType: scheme === 'roman' ? NumberFormat.LOWER_ROMAN : NumberFormat.DECIMAL,
                    },
                  }
                : pageProps,
          },
          headers: docHeader
            ? idx === 0 && useDifferentFirstPage
              ? { first: makeEmptyHeader(), default: docHeader }
              : { default: docHeader }
            : undefined,
          footers:
            idx === 0 && useDifferentFirstPage
              ? { first: pageFooter, default: pageFooter }
              : { default: pageFooter },
          children: buildSectionBlocks(sec, doc, pageMap, secCtx),
        });
      });
    } else {
      doc.sections.forEach((sec) => {
        orderedChildren.push(...buildSectionBlocks(sec, doc, pageMap, activeCtx));
      });
      wordSections.push({
        properties: {
          titlePage: useDifferentFirstPage || undefined,
          column: activeMultiColProps,
          lineNumbers: lineNumbersProp,
          page: {
            ...pageProps,
            pageNumbers: {
              start: 1,
              formatType: scheme === 'roman' ? NumberFormat.LOWER_ROMAN : NumberFormat.DECIMAL,
            },
          },
        },
        headers: docHeader
          ? useDifferentFirstPage
            ? { first: makeEmptyHeader(), default: docHeader }
            : { default: docHeader }
          : undefined,
        footers: useDifferentFirstPage ? { first: pageFooter, default: pageFooter } : { default: pageFooter },
        children: orderedChildren.length > 0 ? orderedChildren : [new Paragraph({ children: [] })],
      });
    }
  } else {
  if (hasCover) {
    const coverDocForExport =
      isImportedDocx && (frontSections.length > 0 || bodySections.length > 0)
        ? {
            ...doc,
            sections: doc.sections.map((s) =>
              s.kind === 'cover' ? stripTrailingPageBreakMarker(s) : s
            ),
          }
        : doc;
    wordSections.push({
      properties: {
        titlePage: coverHidesHeaderFooter || undefined,
        column: oneColProps,
        lineNumbers: lineNumbersProp,
        page: {
          ...pageProps,
          pageNumbers: {
            start: 1,
            formatType: scheme === 'arabic' ? NumberFormat.DECIMAL : NumberFormat.LOWER_ROMAN,
          },
        },
      },
      headers: coverHidesHeaderFooter
        ? {
            first: makeEmptyHeader(),
            default: makeEmptyHeader(),
          }
        : docHeader
          ? { default: docHeader }
          : undefined,
      footers: coverHidesHeaderFooter
        ? {
            first: makeEmptyFooter(),
            default: makeEmptyFooter(),
          }
        : { default: pageFooter },
      children: buildCoverBlocks(coverDocForExport, fullCtx),
    });
  }

  if (frontSections.length > 0) {
    const frontChildren: Array<Paragraph | Table> = [];
    frontSections.forEach((sec, idx) => {
      if (idx > 0 && !isImportedDocx) {
        frontChildren.push(new Paragraph({ children: [new PageBreak()] }));
      }
      const isLastFrontBeforeBody = idx === frontSections.length - 1 && bodySections.length > 0;
      const effectiveSec = isLastFrontBeforeBody ? stripTrailingPageBreakMarker(sec) : sec;
      frontChildren.push(...buildSectionBlocks(effectiveSec, doc, pageMap, fullCtx));
    });

    wordSections.push({
      properties: {
        type: hasCover ? SectionType.NEXT_PAGE : undefined,
        titlePage: Boolean(docHeader) || undefined,
        column: oneColProps,
        lineNumbers: lineNumbersProp,
        page: {
          ...pageProps,
          pageNumbers: {
            start: hasCover ? 2 : 1,
            formatType: scheme === 'arabic' ? NumberFormat.DECIMAL : NumberFormat.LOWER_ROMAN,
          },
        },
      },
      headers: docHeader ? { first: makeEmptyHeader(), default: docHeader } : undefined,
      footers: docHeader
        ? { first: pageFooter, default: pageFooter }
        : { default: pageFooter },
      children: frontChildren,
    });
  }

  if (bodySections.length > 0) {
    const firstBody = bodySections[0];
    const hasExamHeader = isTwoColumns && firstBody && /exam-header-block/i.test(firstBody.contentHtml);
    const bodyPageNumFmt = scheme === 'roman' ? NumberFormat.LOWER_ROMAN : NumberFormat.DECIMAL;
    const bodyPageStart =
      scheme === 'academic' ? 1 : !hasCover && frontSections.length === 0 ? 1 : undefined;
    const useDifferentFirstPage =
      explicitDiffFirst !== undefined
        ? Boolean(explicitDiffFirst)
        : scheme === 'academic' || Boolean(docHeader);

    if (hasExamHeader) {
      const examSubSections = bodySections.filter((s) => s.parentId === firstBody.id);
      const trailingSections = bodySections.filter(
        (s) => s.id !== firstBody.id && s.parentId !== firstBody.id
      );

      // Section 3a: 1-column full-width Kop & Petunjuk Ujian.
      wordSections.push({
        properties: {
          type: wordSections.length > 0 ? SectionType.NEXT_PAGE : undefined,
          titlePage: Boolean(docHeader) || undefined,
          column: oneColProps,
          lineNumbers: lineNumbersProp,
          page: {
            ...pageProps,
            pageNumbers: {
              start: bodyPageStart ?? 1,
              formatType: bodyPageNumFmt,
            },
          },
        },
        headers: docHeader ? { first: makeEmptyHeader(), default: docHeader } : undefined,
        footers: docHeader
          ? { first: pageFooter, default: pageFooter }
          : { default: pageFooter },
        children: buildSectionBlocks(firstBody, doc, pageMap, fullCtx),
      });

      // Section 3b: Continuous 2-column body with center separator rule.
      if (examSubSections.length > 0) {
        const questionChildren: Array<Paragraph | Table> = [];
        examSubSections.forEach((sec) => {
          questionChildren.push(...buildSectionBlocks(sec, doc, pageMap, twoColCtx));
        });
        wordSections.push({
          properties: {
            type: SectionType.CONTINUOUS,
            column: twoColProps,
            lineNumbers: lineNumbersProp,
            page: pageProps,
          },
          headers: docHeader ? { default: docHeader } : undefined,
          footers: {
            default: pageFooter,
          },
          children: questionChildren,
        });
      }

      // Section 3c: Trailing 1-column sections (e.g. Kunci Jawaban / Rubrik) on a fresh page.
      if (trailingSections.length > 0) {
        const trailingChildren: Array<Paragraph | Table> = [];
        trailingSections.forEach((sec, idx) => {
          if (idx > 0 && !isImportedDocx) {
            trailingChildren.push(new Paragraph({ children: [new PageBreak()] }));
          }
          trailingChildren.push(...buildSectionBlocks(sec, doc, pageMap, fullCtx));
        });
        wordSections.push({
          properties: {
            type: SectionType.NEXT_PAGE,
            column: oneColProps,
            lineNumbers: lineNumbersProp,
            page: pageProps,
          },
          headers: docHeader ? { default: docHeader } : undefined,
          footers: {
            default: pageFooter,
          },
          children: trailingChildren,
        });
      }
    } else if (isTwoColumns && bodySections.some((s) => /column-span-all/i.test(s.contentHtml))) {
      // Split mixed 2-column and 1-column (`column-span-all`) body sections using continuous breaks.
      bodySections.forEach((sec, idx) => {
        const isSpanAll = /column-span-all/i.test(sec.contentHtml);
        const secProps: ISectionPropertiesOptions = {
          type: idx === 0 ? (wordSections.length > 0 ? SectionType.NEXT_PAGE : undefined) : SectionType.CONTINUOUS,
          titlePage: idx === 0 && useDifferentFirstPage ? true : undefined,
          column: isSpanAll ? oneColProps : twoColProps,
          lineNumbers: lineNumbersProp,
          page:
            idx === 0
              ? {
                  ...pageProps,
                  pageNumbers: {
                    start: bodyPageStart,
                    formatType: bodyPageNumFmt,
                  },
                }
              : pageProps,
        };
        wordSections.push({
          properties: secProps,
          headers: docHeader
            ? idx === 0 && useDifferentFirstPage
              ? { first: makeEmptyHeader(), default: docHeader }
              : { default: docHeader }
            : undefined,
          footers:
            idx === 0 && useDifferentFirstPage
              ? { first: pageFooter, default: pageFooter }
              : { default: pageFooter },
          children: buildSectionBlocks(sec, doc, pageMap, isSpanAll ? fullCtx : twoColCtx),
        });
      });
    } else {
      const activeCtx = isTwoColumns ? twoColCtx : fullCtx;
      const sectionBreakRe = /<hr[^>]*class=["'][^"']*section-break-marker[^"']*["'][^>]*>/gi;
      const bodyChunks: Array<{
        breakType?: (typeof SectionType)[keyof typeof SectionType];
        children: Array<Paragraph | Table>;
      }> = [{ children: [] }];

      bodySections.forEach((sec, idx) => {
        if (idx > 0 && !isImportedDocx && (sec.kind === 'bab' || sec.kind === 'daftar_pustaka')) {
          bodyChunks[bodyChunks.length - 1].children.push(new Paragraph({ children: [new PageBreak()] }));
        }

        if (sectionBreakRe.test(sec.contentHtml || '')) {
          sectionBreakRe.lastIndex = 0;
          const html = sec.contentHtml || '';
          const parts: Array<{ html: string; nextBreak?: 'continuous' | 'nextPage' }> = [];
          let lastIndex = 0;
          let match: RegExpExecArray | null;
          while ((match = sectionBreakRe.exec(html)) !== null) {
            const tagHtml = match[0];
            const isCont = /data-section-break=["']continuous["']/i.test(tagHtml);
            parts.push({
              html: html.slice(lastIndex, match.index),
              nextBreak: isCont ? 'continuous' : 'nextPage',
            });
            lastIndex = match.index + tagHtml.length;
          }
          parts.push({ html: html.slice(lastIndex) });

          parts.forEach((part, pIdx) => {
            if (pIdx === 0) {
              bodyChunks[bodyChunks.length - 1].children.push(
                ...buildSectionBlocks({ ...sec, contentHtml: part.html }, doc, pageMap, activeCtx)
              );
            } else {
              bodyChunks[bodyChunks.length - 1].children.push(...htmlToDocxBlocks(part.html, activeCtx));
            }
            if (part.nextBreak) {
              bodyChunks.push({
                breakType:
                  part.nextBreak === 'continuous' ? SectionType.CONTINUOUS : SectionType.NEXT_PAGE,
                children: [],
              });
            }
          });
        } else {
          bodyChunks[bodyChunks.length - 1].children.push(...buildSectionBlocks(sec, doc, pageMap, activeCtx));
        }
      });

      bodyChunks.forEach((chunk, chunkIdx) => {
        const isFirstBodyChunk = chunkIdx === 0;
        const firstChunkTitlePg = isFirstBodyChunk && useDifferentFirstPage;
        wordSections.push({
          properties: {
            type: isFirstBodyChunk
              ? wordSections.length > 0
                ? SectionType.NEXT_PAGE
                : undefined
              : chunk.breakType,
            titlePage: firstChunkTitlePg || undefined,
            column: activeMultiColProps,
            lineNumbers: lineNumbersProp,
            page: isFirstBodyChunk
              ? {
                  ...pageProps,
                  pageNumbers: {
                    start: bodyPageStart,
                    formatType: bodyPageNumFmt,
                  },
                }
              : pageProps,
          },
          headers: docHeader
            ? firstChunkTitlePg
              ? { first: makeEmptyHeader(), default: docHeader }
              : { default: docHeader }
            : undefined,
          footers: firstChunkTitlePg
            ? { first: pageFooter, default: pageFooter }
            : { default: pageFooter },
          children: chunk.children.length > 0 ? chunk.children : [new Paragraph({ children: [] })],
        });
      });
    }
  }
  }

  const customBgHex = doc.pageSetup.pageColorCustomHex?.trim();
  const pageColorHex = customBgHex
    ? customBgHex.replace('#', '')
    : doc.pageSetup.pageColor && doc.pageSetup.pageColor !== 'white'
      ? (PAGE_COLOR_HEX[doc.pageSetup.pageColor]?.bg || '#FFFFFF').replace('#', '')
      : undefined;

  const hasInlineRevisions = doc.sections.some((s) => /<(?:ins|del)\b/i.test(s.contentHtml || ''));

  const buildFootnoteParagraphs = (rawNote: string): Paragraph[] => {
    const fnDefaultHalfPt = Math.max(18, defaultHalfPt - 4);
    const defaultAlign = isImportedDocx ? AlignmentType.LEFT : AlignmentType.JUSTIFIED;
    const trimmed = rawNote.trim();
    if (!trimmed) return [];

    if (!/[<>]/.test(trimmed) || typeof DOMParser === 'undefined') {
      return [
        new Paragraph({
          alignment: defaultAlign,
          spacing: { before: 0, after: 40, line: 240, lineRule: LineRuleType.AUTO },
          children: [makeRun(` ${trimmed}`, fontName, fnDefaultHalfPt)],
        }),
      ];
    }

    const parser = new DOMParser();
    const parsed = parser.parseFromString(`<div>${trimmed}</div>`, 'text/html');
    const root = parsed.body.firstElementChild;
    if (!root) {
      return [
        new Paragraph({
          alignment: defaultAlign,
          spacing: { before: 0, after: 40, line: 240, lineRule: LineRuleType.AUTO },
          children: [makeRun(` ${trimmed}`, fontName, fnDefaultHalfPt)],
        }),
      ];
    }

    const childNodes = Array.from(root.childNodes);
    const hasBlockChildren = childNodes.some(
      (n) =>
        n.nodeType === Node.ELEMENT_NODE &&
        ['p', 'div'].includes((n as HTMLElement).tagName.toLowerCase())
    );

    const paragraphs: Paragraph[] = [];
    const appendParaRuns = (
      runs: ParagraphChild[],
      align: (typeof AlignmentType)[keyof typeof AlignmentType],
      isFirst: boolean
    ) => {
      if (runs.length === 0) return;
      const children: ParagraphChild[] = isFirst
        ? [makeRun(' ', fontName, fnDefaultHalfPt), ...runs]
        : runs;
      paragraphs.push(
        new Paragraph({
          alignment: align,
          spacing: { before: 0, after: 40, line: 240, lineRule: LineRuleType.AUTO },
          children,
        })
      );
    };

    if (!hasBlockChildren) {
      const runs = parseInlineRuns(root, fullCtx, { size: fnDefaultHalfPt });
      appendParaRuns(runs, defaultAlign, true);
    } else {
      let pendingInline: ParagraphChild[] = [];
      const flushPending = () => {
        if (pendingInline.length > 0) {
          appendParaRuns(pendingInline, defaultAlign, paragraphs.length === 0);
          pendingInline = [];
        }
      };
      for (const child of childNodes) {
        if (
          child.nodeType === Node.ELEMENT_NODE &&
          ['p', 'div'].includes((child as HTMLElement).tagName.toLowerCase())
        ) {
          flushPending();
          const blockEl = child as HTMLElement;
          const blockRuns = parseInlineRuns(blockEl, fullCtx, { size: fnDefaultHalfPt });
          const blockAlign = getAlignmentFromElement(blockEl, defaultAlign);
          appendParaRuns(blockRuns, blockAlign, paragraphs.length === 0);
        } else {
          pendingInline.push(...parseInlineRuns(child, fullCtx, { size: fnDefaultHalfPt }));
        }
      }
      flushPending();
    }

    if (paragraphs.length === 0) {
      return [
        new Paragraph({
          alignment: defaultAlign,
          spacing: { before: 0, after: 40, line: 240, lineRule: LineRuleType.AUTO },
          children: [makeRun(' ', fontName, fnDefaultHalfPt)],
        }),
      ];
    }
    return paragraphs;
  };

  const nativeFootnotes: Record<number, { children: Paragraph[] }> = {};
  for (const [idStr, noteText] of Object.entries(footnotesMap)) {
    const idNum = Number(idStr);
    if (!Number.isInteger(idNum) || idNum <= 0 || !noteText.trim()) continue;
    const fnParagraphs = buildFootnoteParagraphs(noteText);
    if (fnParagraphs.length > 0) {
      nativeFootnotes[idNum] = { children: fnParagraphs };
    }
  }
  const hasNativeFootnotes = Object.keys(nativeFootnotes).length > 0;

  const trackRevisionsEnabled = Boolean(doc.trackChangesEnabled || hasInlineRevisions);

  return new Document({
    creator: doc.metadata.authorName || 'AwanDocs',
    title: doc.metadata.projectTitle || doc.metadata.documentTitle,
    description: 'Dibuat dengan AwanDocs',
    styles: buildDocumentStyles(fullCtx),
    numbering: buildNumberingConfig(fontName, Array.from(customListConfigsMap.values())),
    footnotes: hasNativeFootnotes ? nativeFootnotes : undefined,
    background: pageColorHex ? { color: pageColorHex } : undefined,
    features: trackRevisionsEnabled ? { trackRevisions: true } : undefined,
    sections: wordSections,
  });
}

async function injectDrawingEffectsIntoDocxBytes(
  rawBytes: Uint8Array,
  imageEffectsQueue: Array<DrawingShadowSpec | null>
): Promise<Uint8Array> {
  if (!imageEffectsQueue.some(Boolean)) return rawBytes;
  const zip = await JSZip.loadAsync(rawBytes);
  const docXmlFile = zip.file('word/document.xml');
  if (!docXmlFile) return rawBytes;
  const xml = await docXmlFile.async('string');
  let picIndex = 0;
  const patched = xml.replace(/<pic:spPr\b[^>]*>[\s\S]*?<\/pic:spPr>/g, (spPrBlock) => {
    const spec = imageEffectsQueue[picIndex++] ?? null;
    if (!spec || spPrBlock.includes('<a:effectLst')) return spPrBlock;
    const effectXml = `<a:effectLst><a:outerShdw blurRad="${spec.blurRadEmu}" dist="${spec.distEmu}" dir="${spec.dirAngle60k}" algn="tl" rotWithShape="0"><a:srgbClr val="${spec.colorHex}"><a:alpha val="${spec.alpha100k}"/></a:srgbClr></a:outerShdw></a:effectLst>`;
    return spPrBlock.replace('</pic:spPr>', `${effectXml}</pic:spPr>`);
  });
  if (patched === xml) return rawBytes;
  zip.file('word/document.xml', patched);
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

export async function buildDocxUint8Array(doc: AwanDocument): Promise<Uint8Array> {
  const svgPngMap = await collectRasterizedSvgs(doc);
  const imageEffectsQueue: Array<DrawingShadowSpec | null> = [];
  const wordDoc = buildWordDocument(doc, svgPngMap, imageEffectsQueue);
  const blob = await Packer.toBlob(wordDoc);
  const rawBytes = new Uint8Array(await blob.arrayBuffer());
  return injectDrawingEffectsIntoDocxBytes(rawBytes, imageEffectsQueue);
}

export async function exportDocumentToDocx(doc: AwanDocument): Promise<string> {
  const finalBytes = await buildDocxUint8Array(doc);
  const blob = new Blob([finalBytes.buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
  const safeBase = (doc.metadata.projectTitle || 'AwanDocs-Dokumen')
    .replace(/[^a-zA-Z0-9\s\-_]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  const fileName = `${safeBase || 'AwanDocs'}.docx`;
  saveAs(blob, fileName);
  return fileName;
}

/**
 * Generates a combined multi-recipient .DOCX file for Mail Merge batch export.
 */
export async function exportMailMergeDocx(
  doc: AwanDocument,
  recipients: MailMergeRecipient[]
): Promise<string> {
  if (recipients.length === 0) {
    return exportDocumentToDocx(doc);
  }
  const mergedSections: DocSection[] = [];
  recipients.forEach((recipient, rIdx) => {
    doc.sections.forEach((sec, sIdx) => {
      const mergedHtml = applyMailMergeToHtml(sec.contentHtml || '', recipient);
      const isFirstOfNextRecipient = rIdx > 0 && sIdx === 0;
      mergedSections.push({
        ...sec,
        id: `${sec.id}-mm-${rIdx}`,
        contentHtml: isFirstOfNextRecipient
          ? `<hr class="page-break-marker" />${mergedHtml}`
          : mergedHtml,
      });
    });
  });

  const mergedDoc: AwanDocument = {
    ...doc,
    sections: mergedSections,
  };
  const finalBytes = await buildDocxUint8Array(mergedDoc);
  const blob = new Blob([finalBytes.buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
  const safeBase = (doc.metadata.projectTitle || 'AwanDocs-MailMerge')
    .replace(/[^a-zA-Z0-9\s\-_]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  const fileName = `${safeBase || 'AwanDocs'}_MailMerge_${recipients.length}penerima.docx`;
  saveAs(blob, fileName);
  return fileName;
}

export function exportDocumentToMarkdownFile(doc: AwanDocument): string {
  const mdContent = documentToMarkdown(doc);
  const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' });
  const safeBase = (doc.metadata.projectTitle || 'AwanDocs-Dokumen')
    .replace(/[^a-zA-Z0-9\s\-_]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  const fileName = `${safeBase || 'AwanDocs'}.md`;
  saveAs(blob, fileName);
  return fileName;
}
