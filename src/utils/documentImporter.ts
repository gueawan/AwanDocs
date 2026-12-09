import fileSaver from 'file-saver';
const saveAs =
  (fileSaver as unknown as { saveAs?: typeof fileSaver }).saveAs ?? fileSaver;
import JSZip from 'jszip';
import mammoth from 'mammoth';
import { createDocumentFromTemplate } from '../data/templates';
import {
  AwanDocument,
  ColumnLayout,
  DocSection,
  OoxmlPageNumberFormat,
  PageBorderStyle,
  PageNumberingScheme,
  PageOrientation,
  PageSetupConfig,
  PaperSizeKind,
  SectionPageSetupOverride,
} from '../types/document';
import {
  DEFAULT_PAGE_SETUP_CONFIG,
  getPaperDimensionsMm,
  stripHtml,
  stripLeadingIndentArtifactsFromHtml,
} from './documentLogic';
import {
  EMU_PER_CM,
  EMU_PER_PX,
  TWIPS_PER_CM,
  TWIPS_PER_MM,
  emuToCm,
  emuToPx,
  mmToTwips,
  twipsToCm,
  twipsToPt,
} from './ooxmlUnits';
import {
  isSystemWordBookmark,
  sanitizeOoxmlBookmarkName,
} from './richFootnoteAndBookmark';
export { emuToCm, emuToPx, stripLeadingIndentArtifactsFromHtml };

export interface ImportDocumentResult {
  document: AwanDocument;
  summary: string;
}

const WORD_HIGHLIGHT_HEX: Record<string, string> = {
  yellow: '#FFFF00',
  green: '#00FF00',
  cyan: '#00FFFF',
  magenta: '#FF00FF',
  blue: '#0000FF',
  red: '#FF0000',
  darkblue: '#000080',
  darkcyan: '#008080',
  darkgreen: '#008000',
  darkmagenta: '#800080',
  darkred: '#800000',
  darkyellow: '#808000',
  darkgray: '#808080',
  lightgray: '#C0C0C0',
  black: '#000000',
  white: '#FFFFFF',
};

export interface ParsedTabStop {
  posTwips: number;
  val: 'left' | 'center' | 'right' | 'decimal' | 'bar' | 'clear';
  leader?: 'none' | 'dot' | 'middleDot' | 'hyphen' | 'underscore' | 'heavy';
}

interface ParsedThemeInfo {
  majorFont?: string;
  minorFont?: string;
  colors: Record<string, string>;
}

interface ParsedCharStyleDef {
  id: string;
  basedOn?: string;
  font?: string;
  sizeHalfPt?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  colorHex?: string;
  highlightHex?: string;
  shadingHex?: string;
  caps?: boolean;
  smallCaps?: boolean;
}

interface ParsedSectionPr {
  widthTwips: number;
  heightTwips: number;
  orientation: PageOrientation;
  marginsCm: { top: number; right: number; bottom: number; left: number };
  headerDistanceCm?: number;
  footerDistanceCm?: number;
  columns: number;
  columnSpaceTwips: number;
  columnSep: boolean;
  sectionType: string;
  titlePg: boolean;
  pgNumFmt: string;
  pgNumStart?: number;
  headerDefaultRelId?: string;
  headerFirstRelId?: string;
  footerDefaultRelId?: string;
  footerFirstRelId?: string;
  pageBorder: PageBorderStyle;
  hasLineNumbers: boolean;
}

interface ParsedStyleDef {
  id: string;
  name: string;
  basedOn?: string;
  outlineLvl?: number;
  jc?: string;
  indLeft?: number;
  indRight?: number;
  indFirstLine?: number;
  indHanging?: number;
  spacingBefore?: number;
  spacingAfter?: number;
  lineSpacing?: number;
  lineRule?: string;
  numId?: string;
  ilvl?: number;
  font?: string;
  sizeHalfPt?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  colorHex?: string;
  caps?: boolean;
  smallCaps?: boolean;
  shadingHex?: string;
  borderCss?: string[];
  tabs?: ParsedTabStop[];
}

interface NumberingLevelDef {
  numFmt: string;
  lvlText: string;
  start: number;
  pStyle?: string;
  indLeft?: number;
  indHanging?: number;
}

interface OpenXmlMetadata {
  pageSetup: Partial<PageSetupConfig>;
  headerText: string;
  footerText: string;
  author?: string;
  docTitle?: string;
  hasTitlePg: boolean;
  sectionsPr: ParsedSectionPr[];
  hasMultiColumnTransition: boolean;
  footnotes?: Record<string, string>;
}

function normalizeParagraphFirstLineHtml(
  el: HTMLElement,
  sectionKind?: DocSection['kind'],
  isWordImport = false
): string {
  // Imported OOXML paragraphs already carry exact ECMA-376 w:ind & w:tabs metadata.
  // Never force synthetic hanging indent or strip tabs on imported Word documents.
  if (isWordImport || sectionKind === 'cover' || sectionKind === 'daftar_isi') {
    return el.outerHTML;
  }
  if (sectionKind === 'daftar_pustaka') {
    const clone = el.cloneNode(true) as HTMLElement;
    const align = (clone.style?.textAlign || '').trim().toLowerCase();
    const plain = stripHtml(clone.innerHTML).trim();
    if (plain && align !== 'center') {
      clone.classList.add('no-indent', 'bib-hanging');
      if (!clone.style.marginLeft) clone.style.marginLeft = '1.27cm';
      if (!clone.style.textIndent) clone.style.textIndent = '-1.27cm';
      const { html } = stripLeadingIndentArtifactsFromHtml(clone.innerHTML, { stripLeadingSpaces: true });
      clone.innerHTML = html;
    }
    return clone.outerHTML;
  }
  const hasNoIndentClass =
    el.classList.contains('no-indent') ||
    el.classList.contains('no-spacing') ||
    el.classList.contains('drop-cap') ||
    el.classList.contains('table-caption') ||
    el.classList.contains('bib-hanging');
  const hasExplicitTabStops = Boolean(el.getAttribute('data-tab-stops'));
  const styleTextIndent = (el.style?.textIndent || '').trim();
  const hasExplicitPositiveIndent =
    /^\s*(?:\d+(?:\.\d+)?|\.\d+)\s*(?:cm|mm|pt|in|px|em|rem)\s*$/i.test(styleTextIndent) &&
    parseFloat(styleTextIndent) > 0;
  const align = (el.style?.textAlign || '').trim().toLowerCase();
  const usesAcademicFirstLine =
    hasExplicitPositiveIndent || (!hasNoIndentClass && !hasExplicitTabStops && align !== 'center' && align !== 'right');

  if (!usesAcademicFirstLine) {
    return el.outerHTML;
  }

  const clone = el.cloneNode(true) as HTMLElement;
  const { html } = stripLeadingIndentArtifactsFromHtml(clone.innerHTML, { stripLeadingSpaces: true });
  clone.innerHTML = html;
  return clone.outerHTML;
}

/**
 * Normalizes a bibliography paragraph HTML string to guarantee 1.27cm hanging indent
 * while preserving Unicode diacritics, superscripts, and inline formatting.
 */
export function applyBibliographyHangingIndentHtml(paragraphHtml: string): string {
  const trimmed = paragraphHtml.trim();
  if (!trimmed || !/^<p\b/i.test(trimmed)) return paragraphHtml;
  const openTagEnd = trimmed.indexOf('>');
  if (openTagEnd < 0) return paragraphHtml;
  const openTag = trimmed.slice(0, openTagEnd + 1);
  const closeIdx = trimmed.toLowerCase().lastIndexOf('</p>');
  const inner = closeIdx > openTagEnd ? trimmed.slice(openTagEnd + 1, closeIdx) : trimmed.slice(openTagEnd + 1);
  const { html: cleanInner } = stripLeadingIndentArtifactsFromHtml(inner, { stripLeadingSpaces: true });

  let updatedOpen = openTag;
  if (/\bclass="([^"]*)"/i.test(updatedOpen)) {
    updatedOpen = updatedOpen.replace(/\bclass="([^"]*)"/i, (_, cls: string) => {
      const tokens = new Set(cls.split(/\s+/).filter(Boolean));
      tokens.add('no-indent');
      tokens.add('bib-hanging');
      return `class="${Array.from(tokens).join(' ')}"`;
    });
  } else {
    updatedOpen = updatedOpen.replace(/^<p\b/i, '<p class="no-indent bib-hanging"');
  }

  if (/\bstyle="([^"]*)"/i.test(updatedOpen)) {
    updatedOpen = updatedOpen.replace(/\bstyle="([^"]*)"/i, (_, st: string) => {
      const cleanSt = st.replace(/;+$/, '');
      const additions: string[] = [];
      if (!/\bmargin-left\s*:/i.test(cleanSt)) additions.push('margin-left:1.27cm');
      if (!/\btext-indent\s*:/i.test(cleanSt)) additions.push('text-indent:-1.27cm');
      return `style="${[cleanSt, ...additions].filter(Boolean).join(';')}"`;
    });
  } else {
    updatedOpen = updatedOpen.replace(/>$/, ' style="margin-left:1.27cm;text-indent:-1.27cm">');
  }

  return `${updatedOpen}${cleanInner}</p>`;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatBaseName(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Dokumen Impor';
}

function parseTabsElement(pPr: Element | null | undefined): ParsedTabStop[] | undefined {
  const tabsEl = firstChild(pPr, 'tabs');
  if (!tabsEl) return undefined;
  const out: ParsedTabStop[] = [];
  for (const tabEl of childElements(tabsEl, 'tab')) {
    const valRaw = (getAttr(tabEl, 'val') || 'left').toLowerCase();
    const pos = Number(getAttr(tabEl, 'pos'));
    if (!Number.isFinite(pos) || pos <= 0) continue;
    const val: ParsedTabStop['val'] =
      valRaw === 'right' || valRaw === 'end'
        ? 'right'
        : valRaw === 'center'
          ? 'center'
          : valRaw === 'decimal'
            ? 'decimal'
            : valRaw === 'bar'
              ? 'bar'
              : valRaw === 'clear'
                ? 'clear'
                : 'left';
    const leaderRaw = (getAttr(tabEl, 'leader') || 'none').toLowerCase();
    const leader: ParsedTabStop['leader'] =
      leaderRaw === 'middledot'
        ? 'middleDot'
        : leaderRaw === 'dot'
          ? 'dot'
          : leaderRaw === 'hyphen'
            ? 'hyphen'
            : leaderRaw === 'heavy'
              ? 'heavy'
              : leaderRaw === 'underscore'
                ? 'underscore'
                : 'none';
    out.push({ posTwips: Math.round(pos), val, leader });
  }
  return out.length > 0 ? out : undefined;
}

/**
 * Merges OOXML tab stop sets following ECMA-376 §17.3.1.38:
 * direct/child stops override inherited stops at the same position,
 * and `w:val="clear"` deletes matching inherited stops.
 */
export function mergeTabStops(
  inherited: ParsedTabStop[] | undefined,
  direct: ParsedTabStop[] | undefined
): ParsedTabStop[] | undefined {
  if (!inherited?.length && !direct?.length) return undefined;
  const result: ParsedTabStop[] = inherited ? inherited.filter((t) => t.val !== 'clear').map((t) => ({ ...t })) : [];
  if (direct) {
    for (const stop of direct) {
      const matchIdx = result.findIndex((existing) => Math.abs(existing.posTwips - stop.posTwips) <= 2);
      if (stop.val === 'clear') {
        if (matchIdx >= 0) result.splice(matchIdx, 1);
      } else if (matchIdx >= 0) {
        result[matchIdx] = { ...stop };
      } else {
        result.push({ ...stop });
      }
    }
  }
  result.sort((a, b) => a.posTwips - b.posTwips);
  return result.length > 0 ? result : undefined;
}

export function serializeTabStopsAttr(tabs: ParsedTabStop[] | undefined): string {
  if (!tabs || tabs.length === 0) return '';
  return tabs
    .filter((t) => t.val !== 'clear' && t.posTwips > 0)
    .map((t) => `${Math.round(t.posTwips)}tw:${t.val}:${t.leader || 'none'}`)
    .join(',');
}

function parseWordBorderSideCss(bdrEl: Element | null | undefined, cssProp: string): string | null {
  if (!bdrEl) return null;
  const valRaw = (getAttr(bdrEl, 'val') || '').toLowerCase();
  if (!valRaw) return null;
  if (valRaw === 'none' || valRaw === 'nil') return `${cssProp}:none`;
  const style = valRaw.includes('double') || valRaw.includes('triple')
    ? 'double'
    : valRaw.includes('dash')
      ? 'dashed'
      : valRaw.includes('dot')
        ? 'dotted'
        : 'solid';
  const szEighths = Number(getAttr(bdrEl, 'sz')) || 4;
  const widthPt = Math.max(0.5, Math.round((szEighths / 8) * 10) / 10);
  const effectiveWidthPt = style === 'double' ? Math.max(2.2, widthPt * 2) : widthPt;
  const colorHex = normalizeWordHexColor(getAttr(bdrEl, 'color')) || '000000';
  return `${cssProp}:${effectiveWidthPt}pt ${style} #${colorHex}`;
}

function parseParagraphBordersCss(pPr: Element | null | undefined): string[] {
  const pBdr = firstChild(pPr, 'pBdr');
  if (!pBdr) return [];
  const css: string[] = [];
  const sides: Array<[string, string]> = [
    ['top', 'border-top'],
    ['bottom', 'border-bottom'],
    ['left', 'border-left'],
    ['right', 'border-right'],
  ];
  for (const [xmlSide, cssProp] of sides) {
    const sideEl = firstChild(pBdr, xmlSide);
    const rule = parseWordBorderSideCss(sideEl, cssProp);
    if (rule && !rule.endsWith(':none')) {
      css.push(rule);
    }
  }
  return css;
}

function resolveWordFont(rFonts: Element | null | undefined, theme?: ParsedThemeInfo): string | undefined {
  if (!rFonts) return undefined;
  const direct = getAttr(rFonts, 'ascii') || getAttr(rFonts, 'hAnsi') || getAttr(rFonts, 'cs');
  if (direct) return direct;
  const themeAttr = (getAttr(rFonts, 'asciiTheme') || getAttr(rFonts, 'hAnsiTheme') || '').toLowerCase();
  if (!themeAttr || !theme) return undefined;
  if (themeAttr.startsWith('major')) return theme.majorFont;
  if (themeAttr.startsWith('minor')) return theme.minorFont;
  return undefined;
}

function resolveWordColorHex(colorEl: Element | null | undefined, theme?: ParsedThemeInfo): string | undefined {
  if (!colorEl) return undefined;
  const direct = normalizeWordHexColor(getAttr(colorEl, 'val'));
  if (direct) return direct;
  const themeColor = (getAttr(colorEl, 'themeColor') || '').toLowerCase();
  if (themeColor && theme?.colors[themeColor]) {
    return theme.colors[themeColor];
  }
  return undefined;
}

function parseThemeXml(xml: string | null): ParsedThemeInfo {
  const info: ParsedThemeInfo = { colors: {} };
  if (!xml || typeof DOMParser === 'undefined') return info;
  const parser = new DOMParser();
  const dom = parser.parseFromString(xml, 'application/xml');
  const root = dom.documentElement;
  if (!root || root.localName === 'parsererror') return info;

  const majorFontEl = findDescendants(root, 'majorFont')[0];
  const minorFontEl = findDescendants(root, 'minorFont')[0];
  const majorLatin = firstChild(majorFontEl, 'latin');
  const minorLatin = firstChild(minorFontEl, 'latin');
  const majorFace = getAttr(majorLatin, 'typeface');
  const minorFace = getAttr(minorLatin, 'typeface');
  if (majorFace) info.majorFont = majorFace;
  if (minorFace) info.minorFont = minorFace;

  const clrScheme = findDescendants(root, 'clrScheme')[0];
  if (clrScheme) {
    for (const child of childElements(clrScheme)) {
      const key = child.localName.toLowerCase();
      const srgb = firstChild(child, 'srgbClr');
      const sysClr = firstChild(child, 'sysClr');
      const hex = normalizeWordHexColor(getAttr(srgb, 'val') || getAttr(sysClr, 'lastClr'));
      if (hex) {
        info.colors[key] = hex;
        if (key === 'dk1') info.colors['text1'] = hex;
        if (key === 'lt1') info.colors['background1'] = hex;
        if (key === 'dk2') info.colors['text2'] = hex;
        if (key === 'lt2') info.colors['background2'] = hex;
      }
    }
  }
  return info;
}

function parseNotesXml(
  xml: string | null,
  noteLocalName: 'footnote' | 'endnote',
  noteRelsMap?: Map<string, { target: string; type: string }>,
  theme?: ParsedThemeInfo,
  charStyles?: Map<string, ParsedCharStyleDef>
): Map<string, string> {
  const map = new Map<string, string>();
  if (!xml || typeof DOMParser === 'undefined') return map;
  const parser = new DOMParser();
  const dom = parser.parseFromString(xml, 'application/xml');
  const root = dom.documentElement;
  if (!root || root.localName === 'parsererror') return map;

  const renderNoteRun = (rEl: Element, insideHyperlink = false): { html: string; wasMarkerOnly: boolean } => {
    const rPr = firstChild(rEl, 'rPr');
    let hasMarker = false;
    let inner = '';
    for (const child of childElements(rEl)) {
      if (child.localName === 'footnoteRef' || child.localName === 'endnoteRef') {
        hasMarker = true;
        continue;
      }
      if (child.localName === 't') {
        inner += escapeHtml(child.textContent || '');
      } else if (child.localName === 'tab') {
        inner += '<span class="ooxml-tab" data-ooxml-tab="1">\t</span>';
      } else if (child.localName === 'br' || child.localName === 'cr') {
        inner += '<br/>';
      }
    }
    if (!inner) return { html: '', wasMarkerOnly: hasMarker };

    const rStyleId = getAttr(firstChild(rPr, 'rStyle'), 'val') || undefined;
    const charStyleDef = charStyles ? resolveCharStyle(rStyleId, charStyles) : undefined;
    const bold = isToggleOn(firstChild(rPr, 'b')) ?? charStyleDef?.bold;
    const italic = isToggleOn(firstChild(rPr, 'i')) ?? charStyleDef?.italic;
    const uEl = firstChild(rPr, 'u');
    const uVal = uEl ? (getAttr(uEl, 'val') || 'single').toLowerCase() : null;
    const underline = uEl ? uVal !== 'none' : charStyleDef?.underline;
    const strike =
      isToggleOn(firstChild(rPr, 'strike')) ??
      isToggleOn(firstChild(rPr, 'dstrike')) ??
      charStyleDef?.strike;
    const vertAlign = (getAttr(firstChild(rPr, 'vertAlign'), 'val') || '').toLowerCase();
    const colorHex = resolveWordColorHex(firstChild(rPr, 'color'), theme) || charStyleDef?.colorHex;
    const hlVal = (getAttr(firstChild(rPr, 'highlight'), 'val') || '').toLowerCase();
    const hlHex = hlVal && hlVal !== 'none' ? WORD_HIGHLIGHT_HEX[hlVal] : charStyleDef?.highlightHex;
    const rShdFill = normalizeWordHexColor(getAttr(firstChild(rPr, 'shd'), 'fill'));
    const rShadingHex = (rShdFill && rShdFill !== 'FFFFFF' ? rShdFill : undefined) || charStyleDef?.shadingHex;
    const runFont = resolveWordFont(firstChild(rPr, 'rFonts'), theme) || charStyleDef?.font;
    const szRaw = getAttr(firstChild(rPr, 'sz'), 'val');
    const szHalfPt = szRaw !== null ? Number(szRaw) : charStyleDef?.sizeHalfPt;
    const caps = isToggleOn(firstChild(rPr, 'caps')) ?? charStyleDef?.caps;
    const smallCaps = isToggleOn(firstChild(rPr, 'smallCaps')) ?? charStyleDef?.smallCaps;

    let out = inner;
    if (bold) out = `<strong>${out}</strong>`;
    if (italic) out = `<em>${out}</em>`;
    if (underline) out = `<u>${out}</u>`;
    if (strike) out = `<s>${out}</s>`;
    if (vertAlign === 'superscript') out = `<sup>${out}</sup>`;
    else if (vertAlign === 'subscript') out = `<sub>${out}</sub>`;

    const styles: string[] = [];
    if (insideHyperlink) {
      styles.push(`color:#${colorHex || '000000'}`);
      if (!underline) styles.push('text-decoration:none');
    } else if (colorHex && colorHex !== '000000') {
      styles.push(`color:#${colorHex}`);
    }
    if (hlHex) styles.push(`background-color:${hlHex}`);
    else if (rShadingHex) styles.push(`background-color:#${rShadingHex}`);
    if (runFont && !/symbol|wingdings/i.test(runFont)) {
      styles.push(`font-family:'${runFont.replace(/['"]/g, '')}'`);
    }
    if (szHalfPt && szHalfPt >= 10) {
      styles.push(`font-size:${szHalfPt / 2}pt`);
    }
    if (caps) styles.push('text-transform:uppercase');
    else if (smallCaps) styles.push('font-variant:small-caps');

    if (styles.length > 0) {
      out = `<span style="${styles.join(';')}">${out}</span>`;
    }
    return { html: out, wasMarkerOnly: false };
  };

  for (const noteEl of childElements(root, noteLocalName)) {
    const id = getAttr(noteEl, 'id');
    const noteType = (getAttr(noteEl, 'type') || '').toLowerCase();
    if (!id || id === '-1' || id === '0' || noteType === 'separator' || noteType === 'continuationseparator') {
      continue;
    }
    const paraEntries: Array<{ html: string; align?: string }> = [];
    for (const p of childElements(noteEl, 'p')) {
      const pPr = firstChild(p, 'pPr');
      const jcVal = (getAttr(firstChild(pPr, 'jc'), 'val') || '').toLowerCase();
      const align =
        jcVal === 'center'
          ? 'center'
          : jcVal === 'right' || jcVal === 'end'
            ? 'right'
            : jcVal === 'both' || jcVal === 'distribute'
              ? 'justify'
              : jcVal === 'left' || jcVal === 'start'
                ? 'left'
                : undefined;

      let lineHtml = '';
      let stripSingleLeadingSpace = false;
      for (const child of childElements(p)) {
        if (child.localName === 'r') {
          const rendered = renderNoteRun(child);
          if (rendered.wasMarkerOnly) {
            stripSingleLeadingSpace = true;
            continue;
          }
          let chunk = rendered.html;
          if (stripSingleLeadingSpace && chunk) {
            chunk = chunk.replace(/^(\s*(?:<[^>]+>)*)\s+/, '$1');
            stripSingleLeadingSpace = false;
          }
          lineHtml += chunk;
        } else if (child.localName === 'hyperlink') {
          const relId = getAttr(child, 'id');
          const anchor = getAttr(child, 'anchor');
          const href = relId ? noteRelsMap?.get(relId)?.target : undefined;
          let linkInner = '';
          for (const r of childElements(child, 'r')) {
            linkInner += renderNoteRun(r, true).html;
          }
          if (linkInner) {
            if (href && /^https?:\/\/|^mailto:/i.test(href)) {
              const fullHref = anchor && !href.includes('#') ? `${href}#${anchor}` : href;
              lineHtml += `<a href="${escapeHtml(fullHref)}" data-ooxml-link="1" target="_blank" rel="noopener noreferrer">${linkInner}</a>`;
            } else if (anchor) {
              lineHtml += `<a href="#${escapeHtml(anchor)}" data-internal-anchor="${escapeHtml(anchor)}" data-ooxml-link="1" class="doc-internal-link">${linkInner}</a>`;
            } else {
              lineHtml += linkInner;
            }
            stripSingleLeadingSpace = false;
          }
        }
      }
      if (stripHtml(lineHtml).trim()) {
        paraEntries.push({ html: lineHtml.trim(), align });
      }
    }
    if (paraEntries.length === 1 && !paraEntries[0].align) {
      map.set(id, paraEntries[0].html);
    } else if (paraEntries.length > 0) {
      const wrapped = paraEntries
        .map((entry) =>
          entry.align ? `<p style="text-align:${entry.align}">${entry.html}</p>` : `<p>${entry.html}</p>`
        )
        .join('');
      map.set(id, wrapped);
    }
  }
  return map;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function getAttr(el: Element | null | undefined, localName: string): string | null {
  if (!el) return null;
  for (let i = 0; i < el.attributes.length; i++) {
    const attr = el.attributes[i];
    if (attr.localName === localName || attr.name === localName || attr.name.endsWith(`:${localName}`)) {
      return attr.value;
    }
  }
  return null;
}

function childElements(parent: Element | null | undefined, localName?: string): Element[] {
  if (!parent) return [];
  const out: Element[] = [];
  for (let i = 0; i < parent.childNodes.length; i++) {
    const node = parent.childNodes[i];
    if (node.nodeType === 1) {
      const el = node as Element;
      if (!localName || el.localName === localName) {
        out.push(el);
      }
    }
  }
  return out;
}

function firstChild(parent: Element | null | undefined, localName: string): Element | null {
  if (!parent) return null;
  for (let i = 0; i < parent.childNodes.length; i++) {
    const node = parent.childNodes[i];
    if (node.nodeType === 1 && (node as Element).localName === localName) {
      return node as Element;
    }
  }
  return null;
}

function findDescendants(parent: Element | null | undefined, localName: string): Element[] {
  if (!parent) return [];
  const out: Element[] = [];
  const stack: Element[] = [parent];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    for (let i = curr.childNodes.length - 1; i >= 0; i--) {
      const node = curr.childNodes[i];
      if (node.nodeType === 1) {
        const el = node as Element;
        if (el.localName === localName) out.push(el);
        stack.push(el);
      }
    }
  }
  return out;
}

function isToggleOn(el: Element | null): boolean | undefined {
  if (!el) return undefined;
  const val = getAttr(el, 'val');
  if (val === null || val === '') return true;
  return val !== '0' && val.toLowerCase() !== 'false' && val.toLowerCase() !== 'none';
}

function inferPaperSize(widthTwips: number, heightTwips: number): PaperSizeKind {
  const shortMm = Math.min(widthTwips, heightTwips) / TWIPS_PER_MM;
  const longMm = Math.max(widthTwips, heightTwips) / TWIPS_PER_MM;

  if (longMm >= 344) return 'Legal';
  if (longMm >= 312) return 'F4';
  if (shortMm <= 185 && longMm <= 260) return 'B5';
  if (longMm <= 286 && shortMm >= 212) return 'Letter';
  return 'A4';
}

function isCustomPaperDimensions(widthTwips: number, heightTwips: number, preset: PaperSizeKind): boolean {
  const shortTwips = Math.min(widthTwips, heightTwips);
  const longTwips = Math.max(widthTwips, heightTwips);
  const dim = getPaperDimensionsMm(preset, 'portrait');
  const presetW = preset === 'Letter' ? 12240 : mmToTwips(dim.widthMm);
  const presetH = preset === 'Letter' ? 15840 : mmToTwips(dim.heightMm);
  return Math.abs(shortTwips - presetW) > 35 || Math.abs(longTwips - presetH) > 35;
}

function normalizeOoxmlPgNumFmt(raw: string | undefined): OoxmlPageNumberFormat | undefined {
  const v = (raw || '').trim();
  if (
    v === 'decimal' ||
    v === 'lowerRoman' ||
    v === 'upperRoman' ||
    v === 'lowerLetter' ||
    v === 'upperLetter'
  ) {
    return v;
  }
  return undefined;
}

function mapBorderVal(val: string | null): PageBorderStyle {
  if (!val) return 'none';
  const v = val.toLowerCase();
  if (v === 'none' || v === 'nil') return 'none';
  if (v.includes('double') || v.includes('triple')) return 'double';
  if (v.includes('dash') || v.includes('dot')) return 'dashed';
  return 'single';
}

function parseSectPrElement(sectPr: Element): ParsedSectionPr {
  const pgSz = firstChild(sectPr, 'pgSz');
  const widthTwips = Number(getAttr(pgSz, 'w')) || 11906;
  const heightTwips = Number(getAttr(pgSz, 'h')) || 16838;
  const orientAttr = (getAttr(pgSz, 'orient') || '').toLowerCase();
  const orientation: PageOrientation =
    orientAttr === 'landscape' || widthTwips > heightTwips ? 'landscape' : 'portrait';

  const pgMar = firstChild(sectPr, 'pgMar');
  const top = Number(getAttr(pgMar, 'top')) || 1440;
  const right = Number(getAttr(pgMar, 'right')) || 1440;
  const bottom = Number(getAttr(pgMar, 'bottom')) || 1440;
  const left = Number(getAttr(pgMar, 'left')) || 1440;
  const headerRaw = getAttr(pgMar, 'header');
  const footerRaw = getAttr(pgMar, 'footer');
  const headerTwips =
    headerRaw !== null && !Number.isNaN(Number(headerRaw)) ? Math.max(0, Number(headerRaw)) : undefined;
  const footerTwips =
    footerRaw !== null && !Number.isNaN(Number(footerRaw)) ? Math.max(0, Number(footerRaw)) : undefined;

  const cols = firstChild(sectPr, 'cols');
  const colNum = Math.max(1, Number(getAttr(cols, 'num')) || 1);
  const colSpace = Number(getAttr(cols, 'space')) || 720;
  const colSepAttr = getAttr(cols, 'sep');
  const columnSep = colSepAttr === '1' || colSepAttr === 'true';

  const typeEl = firstChild(sectPr, 'type');
  const sectionType = (getAttr(typeEl, 'val') || 'nextPage').toLowerCase();

  const titlePgEl = firstChild(sectPr, 'titlePg');
  const titlePg = Boolean(titlePgEl && isToggleOn(titlePgEl));

  const pgNumEl = firstChild(sectPr, 'pgNumType');
  const pgNumFmt = getAttr(pgNumEl, 'fmt') || '';
  const pgNumStartRaw = getAttr(pgNumEl, 'start');
  const pgNumStart = pgNumStartRaw !== null ? Number(pgNumStartRaw) : undefined;

  let headerDefaultRelId: string | undefined;
  let headerFirstRelId: string | undefined;
  let footerDefaultRelId: string | undefined;
  let footerFirstRelId: string | undefined;

  for (const hr of childElements(sectPr, 'headerReference')) {
    const t = (getAttr(hr, 'type') || 'default').toLowerCase();
    const id = getAttr(hr, 'id') || undefined;
    if (t === 'first') headerFirstRelId = id;
    else if (t === 'default') headerDefaultRelId = id;
  }
  for (const fr of childElements(sectPr, 'footerReference')) {
    const t = (getAttr(fr, 'type') || 'default').toLowerCase();
    const id = getAttr(fr, 'id') || undefined;
    if (t === 'first') footerFirstRelId = id;
    else if (t === 'default') footerDefaultRelId = id;
  }

  const pgBorders = firstChild(sectPr, 'pgBorders');
  const topBdr = firstChild(pgBorders, 'top') || firstChild(pgBorders, 'left');
  const pageBorder = mapBorderVal(getAttr(topBdr, 'val'));

  const hasLineNumbers = Boolean(firstChild(sectPr, 'lnNumType'));

  return {
    widthTwips,
    heightTwips,
    orientation,
    marginsCm: {
      top: clamp(twipsToCm(top), 0.5, 8),
      right: clamp(twipsToCm(right), 0.5, 8),
      bottom: clamp(twipsToCm(bottom), 0.5, 8),
      left: clamp(twipsToCm(left), 0.5, 8),
    },
    headerDistanceCm: headerTwips !== undefined ? clamp(twipsToCm(headerTwips), 0, 5) : undefined,
    footerDistanceCm: footerTwips !== undefined ? clamp(twipsToCm(footerTwips), 0, 5) : undefined,
    columns: colNum,
    columnSpaceTwips: colSpace,
    columnSep,
    sectionType,
    titlePg,
    pgNumFmt,
    pgNumStart,
    headerDefaultRelId,
    headerFirstRelId,
    footerDefaultRelId,
    footerFirstRelId,
    pageBorder,
    hasLineNumbers,
  };
}

function parseStylesXml(xml: string | null, theme?: ParsedThemeInfo): {
  defaultFont?: string;
  defaultSizePt?: number;
  defaultColorHex?: string;
  defaultJc?: string;
  defaultLineSpacing?: number;
  defaultBeforePt?: number;
  defaultAfterPt?: number;
  defaultFirstLineCm?: number;
  docDefaultsStyle?: ParsedStyleDef;
  styles: Map<string, ParsedStyleDef>;
  charStyles: Map<string, ParsedCharStyleDef>;
} {
  const styles = new Map<string, ParsedStyleDef>();
  const charStyles = new Map<string, ParsedCharStyleDef>();
  let defaultFont: string | undefined = theme?.minorFont;
  let defaultSizePt: number | undefined;
  let defaultColorHex: string | undefined;
  let defaultJc: string | undefined;
  let defaultLineSpacing: number | undefined;
  let defaultBeforePt: number | undefined;
  let defaultAfterPt: number | undefined;
  let defaultFirstLineCm: number | undefined;
  let docDefaultsStyle: ParsedStyleDef | undefined;

  if (!xml) return { defaultFont, styles, charStyles };

  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'application/xml');
  const root = doc.documentElement;
  if (!root || root.localName === 'parsererror') return { defaultFont, styles, charStyles };

  const docDefaults = firstChild(root, 'docDefaults');
  const rPrDef = firstChild(firstChild(docDefaults, 'rPrDefault'), 'rPr');
  const pPrDef = firstChild(firstChild(docDefaults, 'pPrDefault'), 'pPr');

  if (rPrDef || pPrDef) {
    docDefaultsStyle = { id: '__docDefaults__', name: '__docDefaults__' };
  }

  if (rPrDef) {
    const rFonts = firstChild(rPrDef, 'rFonts');
    const font = resolveWordFont(rFonts, theme);
    if (font) {
      defaultFont = font;
      docDefaultsStyle!.font = font;
    }
    const sz = Number(getAttr(firstChild(rPrDef, 'sz'), 'val'));
    if (sz > 0) {
      defaultSizePt = sz / 2;
      docDefaultsStyle!.sizeHalfPt = sz;
    }
    const clr = resolveWordColorHex(firstChild(rPrDef, 'color'), theme);
    if (clr) {
      defaultColorHex = clr;
      docDefaultsStyle!.colorHex = clr;
    }
    const uDef = firstChild(rPrDef, 'u');
    if (uDef) {
      docDefaultsStyle!.underline = (getAttr(uDef, 'val') || 'single').toLowerCase() !== 'none';
    }
    const strikeDef = isToggleOn(firstChild(rPrDef, 'strike')) ?? isToggleOn(firstChild(rPrDef, 'dstrike'));
    if (strikeDef !== undefined) {
      docDefaultsStyle!.strike = strikeDef;
    }
  }

  if (pPrDef) {
    const jcDef = getAttr(firstChild(pPrDef, 'jc'), 'val');
    if (jcDef) {
      defaultJc = jcDef;
      docDefaultsStyle!.jc = jcDef;
    }
    const indDef = firstChild(pPrDef, 'ind');
    if (indDef) {
      const lRaw = getAttr(indDef, 'left') ?? getAttr(indDef, 'start');
      const rRaw = getAttr(indDef, 'right') ?? getAttr(indDef, 'end');
      const flRaw = getAttr(indDef, 'firstLine');
      const hgRaw = getAttr(indDef, 'hanging');
      if (lRaw !== null && Number.isFinite(Number(lRaw))) docDefaultsStyle!.indLeft = Number(lRaw);
      if (rRaw !== null && Number.isFinite(Number(rRaw))) docDefaultsStyle!.indRight = Number(rRaw);
      if (flRaw !== null && Number.isFinite(Number(flRaw))) {
        docDefaultsStyle!.indFirstLine = Number(flRaw);
        defaultFirstLineCm = twipsToCm(Number(flRaw));
      }
      if (hgRaw !== null && Number.isFinite(Number(hgRaw))) docDefaultsStyle!.indHanging = Number(hgRaw);
    }
    const tabsDef = parseTabsElement(pPrDef);
    if (tabsDef) docDefaultsStyle!.tabs = tabsDef;
    const sp = firstChild(pPrDef, 'spacing');
    if (sp) {
      const before = Number(getAttr(sp, 'before'));
      const after = Number(getAttr(sp, 'after'));
      const line = Number(getAttr(sp, 'line'));
      const lineRule = (getAttr(sp, 'lineRule') || 'auto').toLowerCase();
      if (!Number.isNaN(before) && getAttr(sp, 'before') !== null) {
        defaultBeforePt = Math.round((before / 20) * 10) / 10;
        docDefaultsStyle!.spacingBefore = before;
      }
      if (!Number.isNaN(after) && getAttr(sp, 'after') !== null) {
        defaultAfterPt = Math.round((after / 20) * 10) / 10;
        docDefaultsStyle!.spacingAfter = after;
      }
      if (line > 0) {
        docDefaultsStyle!.lineSpacing = line;
        docDefaultsStyle!.lineRule = lineRule;
        if (lineRule === 'auto') {
          defaultLineSpacing = Math.round((line / 240) * 100) / 100;
        }
      }
    }
  }

  for (const styleEl of childElements(root, 'style')) {
    const type = getAttr(styleEl, 'type');
    const id = getAttr(styleEl, 'styleId');
    if (!id) continue;

    if (type === 'character') {
      const basedOn = getAttr(firstChild(styleEl, 'basedOn'), 'val') || undefined;
      const rPr = firstChild(styleEl, 'rPr');
      const font = resolveWordFont(firstChild(rPr, 'rFonts'), theme);
      const szRaw = getAttr(firstChild(rPr, 'sz'), 'val');
      const sizeHalfPt = szRaw !== null ? Number(szRaw) : undefined;
      const bold = isToggleOn(firstChild(rPr, 'b'));
      const italic = isToggleOn(firstChild(rPr, 'i'));
      const uEl = firstChild(rPr, 'u');
      const underline = uEl ? (getAttr(uEl, 'val') || 'single').toLowerCase() !== 'none' : undefined;
      const strike = isToggleOn(firstChild(rPr, 'strike')) ?? isToggleOn(firstChild(rPr, 'dstrike'));
      const colorHex = resolveWordColorHex(firstChild(rPr, 'color'), theme);
      const hlVal = (getAttr(firstChild(rPr, 'highlight'), 'val') || '').toLowerCase();
      const highlightHex = hlVal && hlVal !== 'none' ? WORD_HIGHLIGHT_HEX[hlVal] : undefined;
      const shdFill = normalizeWordHexColor(getAttr(firstChild(rPr, 'shd'), 'fill'));
      const shadingHex = shdFill && shdFill !== 'FFFFFF' ? shdFill : undefined;
      const caps = isToggleOn(firstChild(rPr, 'caps'));
      const smallCaps = isToggleOn(firstChild(rPr, 'smallCaps'));

      charStyles.set(id, {
        id,
        basedOn,
        font,
        sizeHalfPt,
        bold,
        italic,
        underline,
        strike,
        colorHex,
        highlightHex,
        shadingHex,
        caps,
        smallCaps,
      });
      continue;
    }

    if (type !== 'paragraph') continue;

    const name = getAttr(firstChild(styleEl, 'name'), 'val') || id;
    const basedOn = getAttr(firstChild(styleEl, 'basedOn'), 'val') || undefined;
    const pPr = firstChild(styleEl, 'pPr');
    const rPr = firstChild(styleEl, 'rPr');

    const outlineLvlRaw = getAttr(firstChild(pPr, 'outlineLvl'), 'val');
    const outlineLvl = outlineLvlRaw !== null ? Number(outlineLvlRaw) : undefined;
    const jc = getAttr(firstChild(pPr, 'jc'), 'val') || undefined;

    const ind = firstChild(pPr, 'ind');
    const indLeftRaw = getAttr(ind, 'left') ?? getAttr(ind, 'start');
    const indRightRaw = getAttr(ind, 'right') ?? getAttr(ind, 'end');
    const indLeft = indLeftRaw !== null ? Number(indLeftRaw) : undefined;
    const indRight = indRightRaw !== null ? Number(indRightRaw) : undefined;
    const indFirstLine = getAttr(ind, 'firstLine') !== null ? Number(getAttr(ind, 'firstLine')) : undefined;
    const indHanging = getAttr(ind, 'hanging') !== null ? Number(getAttr(ind, 'hanging')) : undefined;

    const sp = firstChild(pPr, 'spacing');
    const spacingBefore = getAttr(sp, 'before') !== null ? Number(getAttr(sp, 'before')) : undefined;
    const spacingAfter = getAttr(sp, 'after') !== null ? Number(getAttr(sp, 'after')) : undefined;
    const lineSpacing = getAttr(sp, 'line') !== null ? Number(getAttr(sp, 'line')) : undefined;
    const lineRule = getAttr(sp, 'lineRule') || undefined;

    const numPr = firstChild(pPr, 'numPr');
    const numId = getAttr(firstChild(numPr, 'numId'), 'val') || undefined;
    const ilvlRaw = getAttr(firstChild(numPr, 'ilvl'), 'val');
    const ilvl = ilvlRaw !== null ? Number(ilvlRaw) : undefined;

    const shdFill = normalizeWordHexColor(getAttr(firstChild(pPr, 'shd'), 'fill'));
    const shadingHex = shdFill && shdFill !== 'FFFFFF' ? shdFill : undefined;
    const borderCss = parseParagraphBordersCss(pPr);
    const tabs = parseTabsElement(pPr);

    const font = resolveWordFont(firstChild(rPr, 'rFonts'), theme);
    const szRaw = getAttr(firstChild(rPr, 'sz'), 'val');
    const sizeHalfPt = szRaw !== null ? Number(szRaw) : undefined;
    const bold = isToggleOn(firstChild(rPr, 'b'));
    const italic = isToggleOn(firstChild(rPr, 'i'));
    const pStyleU = firstChild(rPr, 'u');
    const underline = pStyleU ? (getAttr(pStyleU, 'val') || 'single').toLowerCase() !== 'none' : undefined;
    const strike = isToggleOn(firstChild(rPr, 'strike')) ?? isToggleOn(firstChild(rPr, 'dstrike'));
    const colorHex = resolveWordColorHex(firstChild(rPr, 'color'), theme);
    const caps = isToggleOn(firstChild(rPr, 'caps'));
    const smallCaps = isToggleOn(firstChild(rPr, 'smallCaps'));

    const def: ParsedStyleDef = {
      id,
      name,
      basedOn,
      outlineLvl,
      jc,
      indLeft,
      indRight,
      indFirstLine,
      indHanging,
      spacingBefore,
      spacingAfter,
      lineSpacing,
      lineRule,
      numId,
      ilvl,
      font,
      sizeHalfPt,
      bold,
      italic,
      underline,
      strike,
      colorHex,
      caps,
      smallCaps,
      shadingHex,
      borderCss: borderCss.length > 0 ? borderCss : undefined,
      tabs,
    };
    styles.set(id, def);

    if (id === 'Normal' || getAttr(styleEl, 'default') === '1') {
      if (font) defaultFont = font;
      if (sizeHalfPt && sizeHalfPt > 0) defaultSizePt = sizeHalfPt / 2;
      if (colorHex) defaultColorHex = colorHex;
      if (jc) defaultJc = jc;
      if (indFirstLine !== undefined) defaultFirstLineCm = twipsToCm(indFirstLine);
      if (spacingBefore !== undefined) defaultBeforePt = Math.round((spacingBefore / 20) * 10) / 10;
      if (spacingAfter !== undefined) defaultAfterPt = Math.round((spacingAfter / 20) * 10) / 10;
      if (lineSpacing && (!lineRule || lineRule === 'auto')) {
        defaultLineSpacing = Math.round((lineSpacing / 240) * 100) / 100;
      }
    }
  }

  return {
    defaultFont,
    defaultSizePt,
    defaultColorHex,
    defaultJc,
    defaultLineSpacing,
    defaultBeforePt,
    defaultAfterPt,
    defaultFirstLineCm,
    docDefaultsStyle,
    styles,
    charStyles,
  };
}

function resolveCharStyle(
  styleId: string | undefined,
  charStyles: Map<string, ParsedCharStyleDef>
): ParsedCharStyleDef | undefined {
  if (!styleId) return undefined;
  const chain: ParsedCharStyleDef[] = [];
  let cursor: string | undefined = styleId;
  const visited = new Set<string>();
  while (cursor && !visited.has(cursor) && chain.length < 6) {
    visited.add(cursor);
    const def = charStyles.get(cursor);
    if (!def) break;
    chain.push(def);
    cursor = def.basedOn;
  }
  if (chain.length === 0) return undefined;
  const merged: ParsedCharStyleDef = { id: chain[0].id };
  for (let i = chain.length - 1; i >= 0; i--) {
    const item = chain[i];
    if (item.font !== undefined) merged.font = item.font;
    if (item.sizeHalfPt !== undefined) merged.sizeHalfPt = item.sizeHalfPt;
    if (item.bold !== undefined) merged.bold = item.bold;
    if (item.italic !== undefined) merged.italic = item.italic;
    if (item.underline !== undefined) merged.underline = item.underline;
    if (item.strike !== undefined) merged.strike = item.strike;
    if (item.colorHex !== undefined) merged.colorHex = item.colorHex;
    if (item.highlightHex !== undefined) merged.highlightHex = item.highlightHex;
    if (item.shadingHex !== undefined) merged.shadingHex = item.shadingHex;
    if (item.caps !== undefined) merged.caps = item.caps;
    if (item.smallCaps !== undefined) merged.smallCaps = item.smallCaps;
  }
  return merged;
}

function resolveStyle(
  styleId: string | undefined,
  styles: Map<string, ParsedStyleDef>,
  fallbackToNormal = true,
  docDefaultsStyle?: ParsedStyleDef
): ParsedStyleDef | undefined {
  const effectiveId = styleId || (fallbackToNormal ? 'Normal' : undefined);
  const chain: ParsedStyleDef[] = [];
  let cursor: string | undefined = effectiveId;
  const visited = new Set<string>();
  while (cursor && !visited.has(cursor) && chain.length < 8) {
    visited.add(cursor);
    const def = styles.get(cursor);
    if (!def) break;
    chain.push(def);
    cursor = def.basedOn;
  }
  // Ensure Normal sits above docDefaults in the inheritance chain when defined.
  if (fallbackToNormal && !visited.has('Normal') && styles.has('Normal')) {
    chain.push(styles.get('Normal')!);
  }
  if (docDefaultsStyle) {
    chain.push(docDefaultsStyle);
  }
  if (chain.length === 0) return undefined;
  const merged: ParsedStyleDef = { id: chain[0].id, name: chain[0].name };
  for (let i = chain.length - 1; i >= 0; i--) {
    const item = chain[i];
    if (item.outlineLvl !== undefined) merged.outlineLvl = item.outlineLvl;
    if (item.jc !== undefined) merged.jc = item.jc;
    if (item.indLeft !== undefined) merged.indLeft = item.indLeft;
    if (item.indRight !== undefined) merged.indRight = item.indRight;
    // ECMA-376 §17.3.1.12: w:firstLine and w:hanging are mutually exclusive in style inheritance.
    if (item.indFirstLine !== undefined && item.indHanging !== undefined) {
      if (item.indHanging > 0) {
        merged.indHanging = item.indHanging;
        merged.indFirstLine = undefined;
      } else {
        merged.indFirstLine = item.indFirstLine;
        merged.indHanging = undefined;
      }
    } else if (item.indFirstLine !== undefined) {
      merged.indFirstLine = item.indFirstLine;
      merged.indHanging = undefined;
    } else if (item.indHanging !== undefined) {
      merged.indHanging = item.indHanging;
      merged.indFirstLine = undefined;
    }
    if (item.spacingBefore !== undefined) merged.spacingBefore = item.spacingBefore;
    if (item.spacingAfter !== undefined) merged.spacingAfter = item.spacingAfter;
    if (item.lineSpacing !== undefined) merged.lineSpacing = item.lineSpacing;
    if (item.lineRule !== undefined) merged.lineRule = item.lineRule;
    if (item.numId !== undefined) merged.numId = item.numId;
    if (item.ilvl !== undefined) merged.ilvl = item.ilvl;
    if (item.font !== undefined) merged.font = item.font;
    if (item.sizeHalfPt !== undefined) merged.sizeHalfPt = item.sizeHalfPt;
    if (item.bold !== undefined) merged.bold = item.bold;
    if (item.italic !== undefined) merged.italic = item.italic;
    if (item.underline !== undefined) merged.underline = item.underline;
    if (item.strike !== undefined) merged.strike = item.strike;
    if (item.colorHex !== undefined) merged.colorHex = item.colorHex;
    if (item.caps !== undefined) merged.caps = item.caps;
    if (item.smallCaps !== undefined) merged.smallCaps = item.smallCaps;
    if (item.shadingHex !== undefined) merged.shadingHex = item.shadingHex;
    if (item.borderCss !== undefined) merged.borderCss = item.borderCss;
    if (item.tabs !== undefined) merged.tabs = mergeTabStops(merged.tabs, item.tabs);
  }
  return merged;
}

function parseNumberingXml(xml: string | null): Map<string, Map<number, NumberingLevelDef>> {
  const numMap = new Map<string, Map<number, NumberingLevelDef>>();
  if (!xml) return numMap;

  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'application/xml');
  const root = doc.documentElement;
  if (!root || root.localName === 'parsererror') return numMap;

  const parseLvlEl = (lvlEl: Element): NumberingLevelDef => {
    const numFmt = getAttr(firstChild(lvlEl, 'numFmt'), 'val') || 'decimal';
    const lvlTextRaw = getAttr(firstChild(lvlEl, 'lvlText'), 'val');
    const lvlText =
      lvlTextRaw !== null ? lvlTextRaw : numFmt === 'none' || numFmt === 'bullet' ? '' : '%1.';
    const start = Number(getAttr(firstChild(lvlEl, 'start'), 'val') || 1);
    const pStyle = getAttr(firstChild(lvlEl, 'pStyle'), 'val') || undefined;
    const ind = firstChild(firstChild(lvlEl, 'pPr'), 'ind');
    const indLeftRaw = getAttr(ind, 'left') ?? getAttr(ind, 'start');
    const indLeft = indLeftRaw !== null ? Number(indLeftRaw) : undefined;
    const indHanging = getAttr(ind, 'hanging') !== null ? Number(getAttr(ind, 'hanging')) : undefined;
    return { numFmt, lvlText, start, pStyle, indLeft, indHanging };
  };

  const abstractMap = new Map<string, Map<number, NumberingLevelDef>>();
  const styleLinkToAbsId = new Map<string, string>();
  const numStyleLinkRefs: Array<{ absId: string; styleName: string }> = [];

  for (const absEl of childElements(root, 'abstractNum')) {
    const absId = getAttr(absEl, 'abstractNumId');
    if (absId === null) continue;
    const levels = new Map<number, NumberingLevelDef>();
    for (const lvlEl of childElements(absEl, 'lvl')) {
      const ilvl = Number(getAttr(lvlEl, 'ilvl') || 0);
      levels.set(ilvl, parseLvlEl(lvlEl));
    }
    abstractMap.set(absId, levels);

    const styleLink = getAttr(firstChild(absEl, 'styleLink'), 'val');
    if (styleLink) styleLinkToAbsId.set(styleLink, absId);
    const numStyleLink = getAttr(firstChild(absEl, 'numStyleLink'), 'val');
    if (numStyleLink) numStyleLinkRefs.push({ absId, styleName: numStyleLink });
  }

  // Resolve <w:numStyleLink> references so Word template-linked numbering definitions never lose their levels.
  for (const ref of numStyleLinkRefs) {
    const targetAbsId = styleLinkToAbsId.get(ref.styleName);
    const targetLevels = targetAbsId ? abstractMap.get(targetAbsId) : undefined;
    if (targetLevels && targetLevels.size > 0) {
      const existing = abstractMap.get(ref.absId);
      if (!existing || existing.size === 0) {
        const copied = new Map<number, NumberingLevelDef>();
        targetLevels.forEach((v, k) => copied.set(k, { ...v }));
        abstractMap.set(ref.absId, copied);
      }
    }
  }

  for (const numEl of childElements(root, 'num')) {
    const numId = getAttr(numEl, 'numId');
    const absId = getAttr(firstChild(numEl, 'abstractNumId'), 'val');
    if (!numId || absId === null) continue;
    const baseLevels = abstractMap.get(absId);
    const cloned = new Map<number, NumberingLevelDef>();
    if (baseLevels) {
      baseLevels.forEach((v, k) => cloned.set(k, { ...v }));
    }

    for (const ov of childElements(numEl, 'lvlOverride')) {
      const ilvl = Number(getAttr(ov, 'ilvl') || 0);
      const inlineLvlEl = firstChild(ov, 'lvl');
      if (inlineLvlEl) {
        cloned.set(ilvl, parseLvlEl(inlineLvlEl));
      }
      const startOv = getAttr(firstChild(ov, 'startOverride'), 'val');
      const existing = cloned.get(ilvl);
      if (existing && startOv !== null) {
        existing.start = Number(startOv) || 1;
      }
    }
    if (cloned.size > 0) {
      numMap.set(numId, cloned);
    }
  }

  return numMap;
}

function parseRelsXml(xml: string | null): Map<string, { target: string; type: string }> {
  const rels = new Map<string, { target: string; type: string }>();
  if (!xml) return rels;
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'application/xml');
  const root = doc.documentElement;
  if (!root || root.localName === 'parsererror') return rels;
  for (const rel of childElements(root, 'Relationship')) {
    const id = getAttr(rel, 'Id');
    const target = getAttr(rel, 'Target');
    const type = getAttr(rel, 'Type') || '';
    if (id && target) {
      rels.set(id, { target, type });
    }
  }
  return rels;
}

function extractHeaderFooterPlainText(xml: string | null): string {
  if (!xml) return '';
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'application/xml');
  const root = doc.documentElement;
  if (!root || root.localName === 'parsererror') return '';

  const parts: string[] = [];
  for (const p of childElements(root, 'p')) {
    // Skip runs belonging to PAGE / NUMPAGES field codes so only user header/footer text is extracted.
    let inFieldCode = false;
    let line = '';
    for (const child of childElements(p)) {
      if (child.localName === 'r') {
        const fldChar = firstChild(child, 'fldChar');
        if (fldChar) {
          const t = getAttr(fldChar, 'fldCharType');
          if (t === 'begin') inFieldCode = true;
          else if (t === 'end') inFieldCode = false;
          continue;
        }
        if (firstChild(child, 'instrText') || inFieldCode) continue;
        for (const tEl of childElements(child, 't')) {
          line += tEl.textContent || '';
        }
      }
    }
    const clean = line.trim();
    if (clean && !/^\d+$/.test(clean) && !/^[ivxlcdm]+$/i.test(clean)) {
      parts.push(clean);
    }
  }
  return parts.join(' ').trim();
}

function toUpperRoman(num: number): string {
  const table: Array<[number, string]> = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let n = Math.max(1, Math.floor(num));
  let out = '';
  for (const [val, sym] of table) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

function formatNumValue(val: number, fmt: string): string {
  switch (fmt) {
    case 'none':
      return '';
    case 'upperRoman':
      return toUpperRoman(val);
    case 'lowerRoman':
      return toUpperRoman(val).toLowerCase();
    case 'upperLetter':
      return String.fromCharCode(64 + (((val - 1) % 26) + 1));
    case 'lowerLetter':
      return String.fromCharCode(96 + (((val - 1) % 26) + 1));
    default:
      return String(val);
  }
}

function mapJcToCss(jc: string | undefined): string | undefined {
  if (!jc) return undefined;
  const v = jc.toLowerCase();
  if (v === 'center') return 'center';
  if (v === 'right' || v === 'end') return 'right';
  if (v === 'left' || v === 'start') return 'left';
  if (v === 'both' || v === 'distribute') return 'justify';
  return undefined;
}

export function computeTableGridPercentages(gridWidthsTwips: number[]): number[] {
  const valid = gridWidthsTwips.map((w) => (Number.isFinite(w) && w > 0 ? w : 0));
  const total = valid.reduce((a, b) => a + b, 0);
  if (total <= 0) return [];
  return valid.map((w) => Math.round((w / total) * 1000) / 10);
}

function renderColgroupHtml(colPcts: number[]): string {
  if (colPcts.length === 0) return '';
  return `<colgroup>${colPcts.map((pct) => `<col style="width:${pct}%" />`).join('')}</colgroup>`;
}

function extractLeadingManualListMarker(
  plainText: string,
  inlineHtml: string
): { kind: 'ul' | 'ol'; contentHtml: string; startNum?: number } | null {
  const clean = plainText.trim();
  if (!clean || clean.length < 3) return null;
  // Never misclassify sub-chapter headings like "1.1 Latar Belakang" as a manual list item.
  if (/^\d+\.\d+/.test(clean)) return null;

  const bulletMatch = clean.match(/^([•◦▪–—\-*])\s+(.+)$/);
  if (bulletMatch) {
    const stripped = inlineHtml.replace(
      /^(\s*(?:<(?:strong|b|em|i|u|span)[^>]*>\s*)*)[•◦▪–—\-*]\s+/i,
      '$1'
    );
    if (stripped === inlineHtml) return null;
    return { kind: 'ul', contentHtml: stripped };
  }

  const numMatch = clean.match(/^(\d{1,2})[.)]\s+(.+)$/);
  if (numMatch) {
    const startNum = Number(numMatch[1]);
    if (!Number.isFinite(startNum) || startNum <= 0) return null;
    const stripped = inlineHtml.replace(
      /^(\s*(?:<(?:strong|b|em|i|u|span)[^>]*>\s*)*)\d{1,2}[.)]\s+/i,
      '$1'
    );
    // Only convert to <ol> when the manual marker was actually stripped cleanly; otherwise keep original text intact.
    if (stripped === inlineHtml) return null;
    return { kind: 'ol', contentHtml: stripped, startNum };
  }

  return null;
}

function inferMimeFromPath(targetPath: string): string {
  const ext = targetPath.split('.').pop()?.toLowerCase() || '';
  if (ext === 'png') return 'image/png';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'svg') return 'image/svg+xml';
  return 'image/png';
}

function normalizeWordHexColor(val: string | null): string | undefined {
  if (!val) return undefined;
  const clean = val.replace(/^#/, '').trim();
  if (clean.toLowerCase() === 'auto' || !/^[0-9a-fA-F]{6}$/.test(clean)) return undefined;
  return clean.toUpperCase();
}

async function parseDocxOpenXml(arrayBuffer: ArrayBuffer): Promise<{
  html: string;
  meta: OpenXmlMetadata;
} | null> {
  const zip = await JSZip.loadAsync(arrayBuffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) return null;

  const docXml = await docFile.async('string');
  const stylesXml = (await zip.file('word/styles.xml')?.async('string')) ?? null;
  const numberingXml = (await zip.file('word/numbering.xml')?.async('string')) ?? null;
  const relsXml = (await zip.file('word/_rels/document.xml.rels')?.async('string')) ?? null;
  const coreXml = (await zip.file('docProps/core.xml')?.async('string')) ?? null;
  const themeXml = (await zip.file('word/theme/theme1.xml')?.async('string')) ?? null;
  const footnotesXml = (await zip.file('word/footnotes.xml')?.async('string')) ?? null;
  const footnotesRelsXml = (await zip.file('word/_rels/footnotes.xml.rels')?.async('string')) ?? null;
  const endnotesXml = (await zip.file('word/endnotes.xml')?.async('string')) ?? null;
  const endnotesRelsXml = (await zip.file('word/_rels/endnotes.xml.rels')?.async('string')) ?? null;

  const parser = new DOMParser();
  const docDom = parser.parseFromString(docXml, 'application/xml');
  const docRoot = docDom.documentElement;
  if (!docRoot || docRoot.localName === 'parsererror') return null;

  const body = firstChild(docRoot, 'body');
  if (!body) return null;

  const themeInfo = parseThemeXml(themeXml);
  const styleInfo = parseStylesXml(stylesXml, themeInfo);
  const numberingMap = parseNumberingXml(numberingXml);
  const relsMap = parseRelsXml(relsXml);
  const footnotesRelsMap = parseRelsXml(footnotesRelsXml);
  const endnotesRelsMap = parseRelsXml(endnotesRelsXml);
  const footnotesMap = parseNotesXml(
    footnotesXml,
    'footnote',
    footnotesRelsMap,
    themeInfo,
    styleInfo.charStyles
  );
  const endnotesMap = parseNotesXml(
    endnotesXml,
    'endnote',
    endnotesRelsMap,
    themeInfo,
    styleInfo.charStyles
  );
  const collectedFootnotes: Record<string, string> = {};
  let footnoteDisplayCounter = 0;

  const isHeaderFooterOrPageNumberSdt = (sdtEl: Element): boolean => {
    const sdtPr = firstChild(sdtEl, 'sdtPr');
    if (!sdtPr) return false;
    const gallery = (
      getAttr(findDescendants(sdtPr, 'docPartGallery')[0], 'val') || ''
    ).toLowerCase();
    const aliasVal = (getAttr(firstChild(sdtPr, 'alias'), 'val') || '').toLowerCase();
    const tagVal = (getAttr(firstChild(sdtPr, 'tag'), 'val') || '').toLowerCase();
    return /\b(page\s*numbers?|headers?|footers?|watermarks?)\b/i.test(`${gallery} ${aliasVal} ${tagVal}`);
  };

  const isStandalonePageNumberText = (txt: string): boolean => {
    const t = txt.trim();
    if (!t) return true;
    return /^(?:[ivxlcdm]{1,5}|\d{1,4})$/i.test(t);
  };

  // Preload embedded raster images referenced by document.xml.rels as data URLs.
  const imageDataMap = new Map<string, string>();
  for (const [relId, rel] of relsMap.entries()) {
    if (!rel.type.includes('/image')) continue;
    const normalizedPath = rel.target.startsWith('/')
      ? rel.target.slice(1)
      : `word/${rel.target.replace(/^\.\//, '')}`;
    const imgFile = zip.file(normalizedPath);
    if (!imgFile) continue;
    try {
      const b64 = await imgFile.async('base64');
      imageDataMap.set(relId, `data:${inferMimeFromPath(normalizedPath)};base64,${b64}`);
    } catch {
      // Skip unreadable media entries.
    }
  }

  let author: string | undefined;
  let docTitle: string | undefined;
  if (coreXml) {
    const coreDom = parser.parseFromString(coreXml, 'application/xml');
    author = findDescendants(coreDom.documentElement, 'creator')[0]?.textContent?.trim() || undefined;
    docTitle = findDescendants(coreDom.documentElement, 'title')[0]?.textContent?.trim() || undefined;
  }

  // Collect all w:sectPr blocks in document order: inline pPr/sectPr first, trailing body/sectPr last.
  const bodyChildren = childElements(body);
  const sectionsPr: ParsedSectionPr[] = [];
  for (const child of bodyChildren) {
    if (child.localName === 'p') {
      const pPr = firstChild(child, 'pPr');
      const inlineSect = firstChild(pPr, 'sectPr');
      if (inlineSect) {
        sectionsPr.push(parseSectPrElement(inlineSect));
      }
    } else if (child.localName === 'sectPr') {
      sectionsPr.push(parseSectPrElement(child));
    }
  }

  if (sectionsPr.length === 0) {
    sectionsPr.push({
      widthTwips: 11906,
      heightTwips: 16838,
      orientation: 'portrait',
      marginsCm: { top: 2.54, right: 2.54, bottom: 2.54, left: 2.54 },
      columns: 1,
      columnSpaceTwips: 720,
      columnSep: false,
      sectionType: 'nextPage',
      titlePg: false,
      pgNumFmt: '',
      pageBorder: 'none',
      hasLineNumbers: false,
    });
  }

  // Extract header & footer text from referenced XML parts.
  let headerText = '';
  let footerText = '';
  for (const sp of sectionsPr) {
    if (!headerText && (sp.headerDefaultRelId || sp.headerFirstRelId)) {
      const rel = relsMap.get(sp.headerDefaultRelId || sp.headerFirstRelId || '');
      if (rel) {
        const hPath = rel.target.startsWith('/') ? rel.target.slice(1) : `word/${rel.target.replace(/^\.\//, '')}`;
        const hXml = (await zip.file(hPath)?.async('string')) ?? null;
        headerText = extractHeaderFooterPlainText(hXml);
      }
    }
    if (!footerText && (sp.footerDefaultRelId || sp.footerFirstRelId)) {
      const rel = relsMap.get(sp.footerDefaultRelId || sp.footerFirstRelId || '');
      if (rel) {
        const fPath = rel.target.startsWith('/') ? rel.target.slice(1) : `word/${rel.target.replace(/^\.\//, '')}`;
        const fXml = (await zip.file(fPath)?.async('string')) ?? null;
        footerText = extractHeaderFooterPlainText(fXml);
      }
    }
  }

  // Track dominant run font in document.xml to backstop theme-only docDefaults.
  const runFontCounts = new Map<string, number>();

  const extractDrawingImageHtml = (drawingOrPict: Element): string => {
    // 1. Detect DrawingML <wp:anchor> (floating) vs <wp:inline> and read wp:extent (cx/cy in EMUs)
    const anchorEl = findDescendants(drawingOrPict, 'anchor')[0];
    const extentEl = firstChild(anchorEl, 'extent') || findDescendants(drawingOrPict, 'extent')[0];
    const cxEmu = Number(getAttr(extentEl, 'cx')) || 0;
    const cyEmu = Number(getAttr(extentEl, 'cy')) || 0;

    // 2. Fallback VML <v:shape style="width:120pt;height:80pt">
    let widthCm = cxEmu > 0 ? emuToCm(cxEmu) : 0;
    let heightCm = cyEmu > 0 ? emuToCm(cyEmu) : 0;
    let widthPx = cxEmu > 0 ? emuToPx(cxEmu) : 0;
    let heightPx = cyEmu > 0 ? emuToPx(cyEmu) : 0;

    if (widthCm <= 0) {
      const vShape = findDescendants(drawingOrPict, 'shape')[0];
      const vStyle = getAttr(vShape, 'style') || '';
      const wPt = vStyle.match(/width\s*:\s*([\d.]+)\s*(pt|in|cm|px)/i);
      const hPt = vStyle.match(/height\s*:\s*([\d.]+)\s*(pt|in|cm|px)/i);
      const toCm = (m: RegExpMatchArray | null) => {
        if (!m) return 0;
        const v = parseFloat(m[1]);
        const u = m[2].toLowerCase();
        if (u === 'cm') return v;
        if (u === 'in') return v * 2.54;
        if (u === 'pt') return (v * 2.54) / 72;
        return (v * 2.54) / 96;
      };
      const cmW = toCm(wPt);
      const cmH = toCm(hPt);
      if (cmW > 0) {
        widthCm = Math.round(cmW * 100) / 100;
        widthPx = Math.max(1, Math.round((cmW * 96) / 2.54));
      }
      if (cmH > 0) {
        heightCm = Math.round(cmH * 100) / 100;
        heightPx = Math.max(1, Math.round((cmH * 96) / 2.54));
      }
    }

    const docPrEl = firstChild(anchorEl, 'docPr') || findDescendants(drawingOrPict, 'docPr')[0];
    const altRaw =
      (getAttr(docPrEl, 'descr') || getAttr(docPrEl, 'title') || getAttr(docPrEl, 'name') || '').trim() ||
      'Gambar dokumen';
    const altSafe = escapeHtml(altRaw);

    // 3. Extract <wp:anchor> floating wrapping, horizontal/vertical positioning, distances, and z-order
    let floatingAttrs = '';
    let floatingCss = '';
    if (anchorEl) {
      const behindDocRaw = (getAttr(anchorEl, 'behindDoc') || '').toLowerCase();
      const behindDoc = behindDocRaw === '1' || behindDocRaw === 'true';
      const relHeightRaw = Number(getAttr(anchorEl, 'relativeHeight') || 0);
      const distT = Math.max(0, Math.round(Number(getAttr(anchorEl, 'distT') || 0)));
      const distR = Math.max(0, Math.round(Number(getAttr(anchorEl, 'distR') || 0)));
      const distB = Math.max(0, Math.round(Number(getAttr(anchorEl, 'distB') || 0)));
      const distL = Math.max(0, Math.round(Number(getAttr(anchorEl, 'distL') || 0)));

      const wrapSquareEl = firstChild(anchorEl, 'wrapSquare');
      const wrapTightEl = firstChild(anchorEl, 'wrapTight') || firstChild(anchorEl, 'wrapThrough');
      const wrapTopBottomEl = firstChild(anchorEl, 'wrapTopAndBottom');
      const wrapMode: 'square' | 'tight' | 'top-bottom' | 'behind' | 'in-front' = wrapSquareEl
        ? 'square'
        : wrapTightEl
          ? 'tight'
          : wrapTopBottomEl
            ? 'top-bottom'
            : behindDoc
              ? 'behind'
              : 'in-front';

      const posHEl = firstChild(anchorEl, 'positionH');
      const posVEl = firstChild(anchorEl, 'positionV');
      const posHRel = (getAttr(posHEl, 'relativeFrom') || 'column').trim();
      const posVRel = (getAttr(posVEl, 'relativeFrom') || 'paragraph').trim();
      const posHAlign = (firstChild(posHEl, 'align')?.textContent || '').trim().toLowerCase();
      const posVAlign = (firstChild(posVEl, 'align')?.textContent || '').trim().toLowerCase();
      const posHOffsetRaw = firstChild(posHEl, 'posOffset')?.textContent?.trim();
      const posVOffsetRaw = firstChild(posVEl, 'posOffset')?.textContent?.trim();
      const posHOffsetEmu =
        posHOffsetRaw !== undefined && posHOffsetRaw !== '' && Number.isFinite(Number(posHOffsetRaw))
          ? Math.round(Number(posHOffsetRaw))
          : undefined;
      const posVOffsetEmu =
        posVOffsetRaw !== undefined && posVOffsetRaw !== '' && Number.isFinite(Number(posVOffsetRaw))
          ? Math.round(Number(posVOffsetRaw))
          : undefined;

      const xPx = posHOffsetEmu !== undefined ? Math.round(posHOffsetEmu / EMU_PER_PX) : 0;
      const yPx = posVOffsetEmu !== undefined ? Math.round(posVOffsetEmu / EMU_PER_PX) : 0;
      const floatSide: 'left' | 'right' =
        posHAlign === 'right' || posHAlign === 'outside'
          ? 'right'
          : posHAlign === 'left' || posHAlign === 'inside'
            ? 'left'
            : posHOffsetEmu !== undefined && posHOffsetEmu > 2000000
              ? 'right'
              : 'left';

      const attrParts = [
        `data-wrap="${wrapMode}"`,
        `data-wrap-mode="${wrapMode}"`,
        `data-behind-doc="${behindDoc ? '1' : '0'}"`,
        `data-float-side="${floatSide}"`,
        `data-pos-h-rel="${escapeHtml(posHRel)}"`,
        `data-pos-v-rel="${escapeHtml(posVRel)}"`,
        `data-x="${xPx}"`,
        `data-y="${yPx}"`,
        `data-pos-x="${xPx}"`,
        `data-pos-y="${yPx}"`,
        `data-dist-emu="${distT},${distR},${distB},${distL}"`,
      ];
      if (posHAlign) attrParts.push(`data-align="${escapeHtml(posHAlign)}"`);
      if (posVAlign) attrParts.push(`data-valign="${escapeHtml(posVAlign)}"`);
      if (posHOffsetEmu !== undefined) attrParts.push(`data-pos-x-emu="${posHOffsetEmu}"`);
      if (posVOffsetEmu !== undefined) attrParts.push(`data-pos-y-emu="${posVOffsetEmu}"`);
      if (Number.isFinite(relHeightRaw) && relHeightRaw > 0) {
        attrParts.push(`data-rel-height="${Math.round(relHeightRaw)}"`);
      }
      floatingAttrs = ` ${attrParts.join(' ')}`;

      if (wrapMode === 'square' || wrapMode === 'tight') {
        floatingCss = `float:${floatSide};margin:${floatSide === 'left' ? '4pt 12pt 6pt 0' : '4pt 0 6pt 12pt'};`;
      } else if (wrapMode === 'top-bottom') {
        const marginCss =
          posHAlign === 'right'
            ? '10pt 0 10pt auto'
            : posHAlign === 'left'
              ? '10pt auto 10pt 0'
              : '10pt auto';
        floatingCss = `display:block;clear:both;margin:${marginCss};`;
      } else {
        const zVal = wrapMode === 'behind' ? 1 : 20;
        floatingCss = `position:absolute;left:${Math.max(0, xPx)}px;top:${Math.max(0, yPx)}px;margin:0;z-index:${zVal};`;
      }
    }

    const blips = [...findDescendants(drawingOrPict, 'blip'), ...findDescendants(drawingOrPict, 'imagedata')];
    const emuAttrs =
      cxEmu > 0 && cyEmu > 0
        ? ` data-width-emu="${Math.round(cxEmu)}" data-height-emu="${Math.round(cyEmu)}"`
        : '';
    let imgHtml = '';
    for (const blip of blips) {
      const embedId = getAttr(blip, 'embed') || getAttr(blip, 'id');
      const dataUrl = embedId ? imageDataMap.get(embedId) : undefined;
      if (!dataUrl) continue;
      if (widthCm > 0 && heightCm > 0) {
        imgHtml += `<img src="${dataUrl}" alt="${altSafe}" width="${widthPx}" height="${heightPx}" data-width-cm="${widthCm}" data-height-cm="${heightCm}"${emuAttrs}${floatingAttrs} style="width:${widthCm}cm;height:${heightCm}cm;max-width:100%;object-fit:contain;${floatingCss}" />`;
      } else if (widthCm > 0) {
        imgHtml += `<img src="${dataUrl}" alt="${altSafe}" width="${widthPx}" data-width-cm="${widthCm}"${emuAttrs}${floatingAttrs} style="width:${widthCm}cm;height:auto;max-width:100%;${floatingCss}" />`;
      } else {
        imgHtml += `<img src="${dataUrl}" alt="${altSafe}"${floatingAttrs} style="max-width:100%;height:auto;${floatingCss}" />`;
      }
    }
    return imgHtml;
  };

  let renderTableFn: (tblEl: Element) => string = () => '';

  const renderRun = (
    runEl: Element,
    inheritedBold?: boolean,
    inheritedItalic?: boolean,
    inheritedCaps?: boolean,
    inheritedSmallCaps?: boolean,
    pendingTextBoxes?: string[],
    styleDef?: ParsedStyleDef,
    insideHyperlink = false
  ): string => {
    const rPr = firstChild(runEl, 'rPr');
    const rStyleId = getAttr(firstChild(rPr, 'rStyle'), 'val') || undefined;
    const charStyle = resolveCharStyle(rStyleId, styleInfo.charStyles);
    const runFont = resolveWordFont(firstChild(rPr, 'rFonts'), themeInfo) || charStyle?.font;
    if (runFont && !/symbol|wingdings/i.test(runFont)) {
      runFontCounts.set(runFont, (runFontCounts.get(runFont) || 0) + 1);
    }

    const processRunChild = (child: Element): string => {
      switch (child.localName) {
        case 't':
          return escapeHtml(child.textContent || '');
        case 'tab':
          return '<span class="ooxml-tab" data-ooxml-tab="1">\t</span>';
        case 'br': {
          const brType = (getAttr(child, 'type') || '').toLowerCase();
          return brType !== 'page' ? '<br/>' : '';
        }
        case 'cr':
          return '<br/>';
        case 'footnoteReference': {
          const fnId = getAttr(child, 'id');
          if (fnId && footnotesMap.has(fnId)) {
            footnoteDisplayCounter += 1;
            const noteText = footnotesMap.get(fnId)!;
            collectedFootnotes[String(footnoteDisplayCounter)] = noteText;
            return `<sup class="doc-footnote-ref" data-footnote-id="${footnoteDisplayCounter}">${footnoteDisplayCounter}</sup>`;
          }
          return '';
        }
        case 'endnoteReference': {
          const enId = getAttr(child, 'id');
          if (enId && endnotesMap.has(enId)) {
            footnoteDisplayCounter += 1;
            const noteText = endnotesMap.get(enId)!;
            collectedFootnotes[String(footnoteDisplayCounter)] = noteText;
            return `<sup class="doc-footnote-ref" data-footnote-id="${footnoteDisplayCounter}">${footnoteDisplayCounter}</sup>`;
          }
          return '';
        }
        case 'AlternateContent': {
          // Prefer mc:Choice over mc:Fallback so shapes/textboxes are never duplicated.
          const choice = firstChild(child, 'Choice');
          const fallback = firstChild(child, 'Fallback');
          const beforeCount = pendingTextBoxes?.length ?? 0;
          const choiceHtml = choice
            ? childElements(choice).map(processRunChild).join('')
            : '';
          const addedByChoice = (pendingTextBoxes?.length ?? 0) > beforeCount;
          if (choiceHtml || addedByChoice) return choiceHtml;
          return fallback ? childElements(fallback).map(processRunChild).join('') : '';
        }
        case 'drawing':
        case 'pict': {
          const txbxList = findDescendants(child, 'txbxContent');
          if (txbxList.length > 0 && pendingTextBoxes) {
            const seenBoxSig = new Set<string>();
            for (const tb of txbxList) {
              const boxParts: string[] = [];
              const boxPlainParts: string[] = [];
              let hasTableInBox = false;
              const processBoxNode = (node: Element) => {
                if (node.localName === 'tbl') {
                  const tblHtml = renderTableFn(node);
                  if (tblHtml) {
                    hasTableInBox = true;
                    boxParts.push(tblHtml);
                    const tblPlain = stripHtml(tblHtml).trim();
                    if (tblPlain) boxPlainParts.push(tblPlain);
                  }
                  return;
                }
                if (node.localName === 'sdt') {
                  if (isHeaderFooterOrPageNumberSdt(node)) return;
                  const sdtContent = firstChild(node, 'sdtContent');
                  for (const inner of childElements(sdtContent)) processBoxNode(inner);
                  return;
                }
                if (node.localName === 'p') {
                  const { html: tbHtml } = renderParagraphInline(node);
                  const tbPlain = stripHtml(tbHtml).trim();
                  if (tbPlain || tbHtml.includes('<img')) {
                    boxParts.push(`<p class="no-indent">${tbHtml}</p>`);
                    if (tbPlain) boxPlainParts.push(tbPlain);
                  }
                }
              };
              for (const tbChild of childElements(tb)) {
                processBoxNode(tbChild);
              }
              const joinedPlain = boxPlainParts.join(' ').trim();
              const sig = hasTableInBox ? `tbl:${joinedPlain}:${boxParts.length}` : joinedPlain;
              // Strictly ignore empty textboxes or floating page-number frames (e.g. "i", "ii", "1"),
              // while always preserving textboxes that contain real tables or text.
              if (
                (hasTableInBox || (joinedPlain && !isStandalonePageNumberText(joinedPlain))) &&
                !seenBoxSig.has(sig)
              ) {
                seenBoxSig.add(sig);
                if (hasTableInBox && boxParts.every((part) => part.startsWith('<table'))) {
                  for (const tblPart of boxParts) pendingTextBoxes.push(tblPart);
                } else {
                  pendingTextBoxes.push(`<aside class="academic-textbox">${boxParts.join('')}</aside>`);
                }
              }
            }
          }
          return extractDrawingImageHtml(child);
        }
        default:
          return '';
      }
    };

    let inner = '';
    for (const child of childElements(runEl)) {
      inner += processRunChild(child);
    }

    if (!inner) return '';

    const bVal = isToggleOn(firstChild(rPr, 'b'));
    const iVal = isToggleOn(firstChild(rPr, 'i'));
    const uEl = firstChild(rPr, 'u');
    const directUVal = uEl ? (getAttr(uEl, 'val') || 'single').toLowerCase() !== 'none' : undefined;
    const uVal =
      directUVal !== undefined
        ? directUVal
        : charStyle?.underline !== undefined
          ? charStyle.underline
          : Boolean(styleDef?.underline);
    const strikeVal = Boolean(
      isToggleOn(firstChild(rPr, 'strike')) ??
        isToggleOn(firstChild(rPr, 'dstrike')) ??
        charStyle?.strike ??
        styleDef?.strike
    );
    const vertAlign = (getAttr(firstChild(rPr, 'vertAlign'), 'val') || '').toLowerCase();
    const colorHex = resolveWordColorHex(firstChild(rPr, 'color'), themeInfo) || charStyle?.colorHex;
    const szHalfPt = Number(getAttr(firstChild(rPr, 'sz'), 'val')) || charStyle?.sizeHalfPt || 0;
    const hlRaw = (getAttr(firstChild(rPr, 'highlight'), 'val') || '').toLowerCase();
    const highlightHex =
      (hlRaw && hlRaw !== 'none' ? WORD_HIGHLIGHT_HEX[hlRaw] : undefined) || charStyle?.highlightHex;
    const runShdFill = normalizeWordHexColor(getAttr(firstChild(rPr, 'shd'), 'fill'));
    const runShadingHex =
      (runShdFill && runShdFill !== 'FFFFFF' ? runShdFill : undefined) || charStyle?.shadingHex;
    const capsVal = isToggleOn(firstChild(rPr, 'caps')) ?? charStyle?.caps ?? inheritedCaps;
    const smallCapsVal =
      isToggleOn(firstChild(rPr, 'smallCaps')) ?? charStyle?.smallCaps ?? inheritedSmallCaps;

    const isBold = bVal !== undefined ? bVal : (charStyle?.bold ?? Boolean(inheritedBold));
    const isItalic = iVal !== undefined ? iVal : (charStyle?.italic ?? Boolean(inheritedItalic));

    let out = inner;
    const isFootnoteRefMarkup = inner.includes('data-footnote-id=');
    if (!isFootnoteRefMarkup) {
      if (vertAlign === 'superscript') out = `<sup>${out}</sup>`;
      else if (vertAlign === 'subscript') out = `<sub>${out}</sub>`;
    }
    if (strikeVal) out = `<s>${out}</s>`;
    if (uVal) out = `<u>${out}</u>`;
    if (isItalic) out = `<em>${out}</em>`;
    if (isBold && !isFootnoteRefMarkup) out = `<strong>${out}</strong>`;

    const spanStyles: string[] = [];
    if (insideHyperlink && !isFootnoteRefMarkup) {
      // Preserve full OOXML cascade (rPr -> rStyle -> pStyle -> docDefaults) without forcing blue/underline.
      const resolvedLinkColor = colorHex || styleDef?.colorHex || styleInfo.defaultColorHex || '000000';
      spanStyles.push(`color:#${resolvedLinkColor}`);
      if (!uVal) {
        spanStyles.push('text-decoration:none');
      }
    } else if (colorHex && colorHex !== '000000' && !isFootnoteRefMarkup) {
      spanStyles.push(`color:#${colorHex}`);
    }
    if (highlightHex && !isFootnoteRefMarkup) {
      spanStyles.push(`background-color:${highlightHex}`);
    } else if (runShadingHex && !isFootnoteRefMarkup) {
      spanStyles.push(`background-color:#${runShadingHex}`);
    }
    if (capsVal && !isFootnoteRefMarkup) {
      spanStyles.push('text-transform:uppercase');
    } else if (smallCapsVal && !isFootnoteRefMarkup) {
      spanStyles.push('font-variant:small-caps');
    }
    if (
      runFont &&
      !/symbol|wingdings/i.test(runFont) &&
      styleInfo.defaultFont &&
      runFont.toLowerCase() !== styleInfo.defaultFont.toLowerCase() &&
      !inner.includes('<img') &&
      !isFootnoteRefMarkup
    ) {
      spanStyles.push(`font-family:'${runFont.replace(/['"]/g, '')}'`);
    }
    const baseHalfPt = (styleInfo.defaultSizePt || 12) * 2;
    if (szHalfPt >= 12 && Math.abs(szHalfPt - baseHalfPt) >= 1 && !inner.includes('<img') && !isFootnoteRefMarkup) {
      spanStyles.push(`font-size:${szHalfPt / 2}pt`);
    }
    if (spanStyles.length > 0) {
      out = `<span style="${spanStyles.join(';')}">${out}</span>`;
    }

    return out;
  };

  const renderParagraphInline = (
    pEl: Element,
    styleDef?: ParsedStyleDef
  ): {
    html: string;
    hasPageBreakBefore: boolean;
    leadingBreaks: Array<'page' | 'column'>;
    trailingBreaks: Array<'page' | 'column'>;
    hadSuppressedPageField: boolean;
    textBoxes: string[];
    paragraphBookmarks: string[];
  } => {
    let html = '';
    let hasPageBreakBefore = false;
    const leadingBreaks: Array<'page' | 'column'> = [];
    const trailingBreaks: Array<'page' | 'column'> = [];
    let hadSuppressedPageField = false;
    const textBoxes: string[] = [];
    const paragraphBookmarks: string[] = [];
    const openInlineBookmarks: Array<{ id: string; name: string; startOffset: number }> = [];

    const pPr = firstChild(pEl, 'pPr');
    if (firstChild(pPr, 'pageBreakBefore') && isToggleOn(firstChild(pPr, 'pageBreakBefore'))) {
      hasPageBreakBefore = true;
    }

    let inPageField = false;
    let suppressFieldResult = false;
    const processInlineNode = (child: Element) => {
      if (child.localName === 'bookmarkStart') {
        const bmId = getAttr(child, 'id') || '';
        const bmNameRaw = (getAttr(child, 'name') || '').trim();
        if (bmNameRaw && !isSystemWordBookmark(bmNameRaw)) {
          const safeBm = sanitizeOoxmlBookmarkName(bmNameRaw);
          openInlineBookmarks.push({ id: bmId, name: safeBm, startOffset: html.length });
        }
        return;
      }
      if (child.localName === 'bookmarkEnd') {
        const bmId = getAttr(child, 'id') || '';
        const idx = openInlineBookmarks.findIndex((b) => b.id === bmId);
        if (idx >= 0) {
          const [bm] = openInlineBookmarks.splice(idx, 1);
          const safe = escapeHtml(bm.name);
          const before = html.slice(0, bm.startOffset);
          const wrapped = html.slice(bm.startOffset);
          const openTag = `<span id="bm-${safe}" data-bookmark="${safe}" data-bookmark-name="${safe}" class="doc-bookmark-anchor">`;
          const closeTag = '</span>';
          html = `${before}${openTag}${wrapped}${closeTag}`;
          const delta = openTag.length + closeTag.length;
          for (const rem of openInlineBookmarks) {
            if (rem.startOffset > bm.startOffset) rem.startOffset += delta;
          }
        }
        return;
      }
      if (child.localName === 'r') {
        const fldChar = firstChild(child, 'fldChar');
        if (fldChar) {
          const ft = getAttr(fldChar, 'fldCharType');
          if (ft === 'begin') {
            inPageField = true;
            suppressFieldResult = false;
          } else if (ft === 'separate') {
            inPageField = false;
          } else if (ft === 'end') {
            inPageField = false;
            suppressFieldResult = false;
          }
          return;
        }
        const instr = firstChild(child, 'instrText');
        if (instr) {
          if (/\b(PAGE|NUMPAGES|TOC|PAGEREF)\b/i.test(instr.textContent || '')) {
            suppressFieldResult = true;
            hadSuppressedPageField = true;
          }
          return;
        }
        if (inPageField || suppressFieldResult) return;

        let hasVisibleSoFar = Boolean(stripHtml(html).trim() || html.includes('<img'));
        for (const rChild of childElements(child)) {
          if (rChild.localName === 't' && (rChild.textContent || '').trim()) {
            hasVisibleSoFar = true;
          } else if (rChild.localName === 'drawing' || rChild.localName === 'pict') {
            hasVisibleSoFar = true;
          } else if (rChild.localName === 'br') {
            const brType = (getAttr(rChild, 'type') || '').toLowerCase();
            if (brType === 'page' || brType === 'column') {
              if (hasVisibleSoFar) {
                trailingBreaks.push(brType);
              } else {
                leadingBreaks.push(brType);
              }
            }
          }
        }
        html += renderRun(
          child,
          styleDef?.bold,
          styleDef?.italic,
          styleDef?.caps,
          styleDef?.smallCaps,
          textBoxes,
          styleDef,
          false
        );
      } else if (child.localName === 'fldSimple') {
        const instrVal = getAttr(child, 'instr') || '';
        if (/\b(PAGE|NUMPAGES|TOC|PAGEREF)\b/i.test(instrVal)) {
          hadSuppressedPageField = true;
          return;
        }
        for (const inner of childElements(child)) {
          processInlineNode(inner);
        }
      } else if (child.localName === 'sdt') {
        if (isHeaderFooterOrPageNumberSdt(child)) {
          hadSuppressedPageField = true;
          return;
        }
        const sdtContent = firstChild(child, 'sdtContent');
        for (const inner of childElements(sdtContent)) {
          processInlineNode(inner);
        }
      } else if (child.localName === 'hyperlink') {
        const relId = getAttr(child, 'id');
        const anchorRaw = (getAttr(child, 'anchor') || '').trim();
        const href = relId ? relsMap.get(relId)?.target : undefined;
        let linkHtml = '';
        for (const r of childElements(child, 'r')) {
          linkHtml += renderRun(
            r,
            styleDef?.bold,
            styleDef?.italic,
            styleDef?.caps,
            styleDef?.smallCaps,
            textBoxes,
            styleDef,
            true
          );
        }
        if (linkHtml) {
          if (href && /^https?:\/\/|^mailto:/i.test(href)) {
            const fullHref = anchorRaw && !href.includes('#') ? `${href}#${anchorRaw}` : href;
            html += `<a href="${escapeHtml(fullHref)}" data-ooxml-link="1" target="_blank" rel="noopener noreferrer">${linkHtml}</a>`;
          } else if (anchorRaw) {
            const safeAnchor = escapeHtml(anchorRaw);
            html += `<a href="#${safeAnchor}" data-internal-anchor="${safeAnchor}" data-ooxml-link="1" class="doc-internal-link">${linkHtml}</a>`;
          } else {
            html += linkHtml;
          }
        }
      } else if (child.localName === 'ins') {
        let insHtml = '';
        for (const r of childElements(child, 'r')) {
          insHtml += renderRun(
            r,
            styleDef?.bold,
            styleDef?.italic,
            styleDef?.caps,
            styleDef?.smallCaps,
            textBoxes,
            styleDef,
            false
          );
        }
        if (insHtml) html += `<ins class="track-ins">${insHtml}</ins>`;
      }
    };

    for (const child of childElements(pEl)) {
      processInlineNode(child);
    }

    // Any bookmarkStart that did not close inside this paragraph (cross-paragraph bookmark) attaches as paragraph anchor.
    for (const unclosed of openInlineBookmarks) {
      if (!paragraphBookmarks.includes(unclosed.name)) {
        paragraphBookmarks.push(unclosed.name);
      }
    }

    return {
      html,
      hasPageBreakBefore,
      leadingBreaks,
      trailingBreaks,
      hadSuppressedPageField,
      textBoxes,
      paragraphBookmarks,
    };
  };

  // Per-numId multi-level counters (ilvl 0..8) for resolving %1.%2.%3 placeholders accurately.
  const multiLevelCounters = new Map<string, Array<number | undefined>>();

  const resolveMultiLevelLabel = (numId: string, ilvl: number): string | null => {
    const levels = numberingMap.get(numId);
    const lvlDef = levels?.get(ilvl);
    if (!levels || !lvlDef || lvlDef.numFmt === 'bullet' || !lvlDef.lvlText.trim()) {
      return null;
    }
    // Word sometimes stores static literal labels like "2.2", "2.3", "2.4" with numFmt="none".
    if (lvlDef.numFmt === 'none') {
      const staticLabel = lvlDef.lvlText.trim();
      return /^\d+(?:\.\d+)+\.?$/.test(staticLabel) ? staticLabel : null;
    }
    let counters = multiLevelCounters.get(numId);
    if (!counters) {
      counters = new Array<number | undefined>(9).fill(undefined);
      multiLevelCounters.set(numId, counters);
    }
    for (let parentLvl = 0; parentLvl < ilvl; parentLvl++) {
      if (counters[parentLvl] === undefined) {
        counters[parentLvl] = levels.get(parentLvl)?.start ?? 1;
      }
    }
    counters[ilvl] = counters[ilvl] === undefined ? lvlDef.start : counters[ilvl]! + 1;
    for (let deeper = ilvl + 1; deeper < 9; deeper++) {
      counters[deeper] = undefined;
    }
    const resolved = lvlDef.lvlText
      .replace(/%([1-9])/g, (_, rawIdx: string) => {
        const targetLvl = Number(rawIdx) - 1;
        const targetDef = levels.get(targetLvl);
        if (!targetDef || targetDef.numFmt === 'none') return '';
        const val = counters![targetLvl] ?? targetDef.start ?? 1;
        return formatNumValue(val, targetDef.numFmt || 'decimal');
      })
      .replace(/%[1-9]/g, '')
      .replace(/^\.+/, '')
      .trim();
    return resolved || null;
  };

  const stripLeadingParagraphTabs = (rawHtml: string): { html: string; hadLeadingTab: boolean } =>
    stripLeadingIndentArtifactsFromHtml(rawHtml, { stripLeadingSpaces: true });

  const countLeadingTabsInHtml = (rawHtml: string): number => {
    let cursor = rawHtml;
    let count = 0;
    for (let i = 0; i < 16; i++) {
      cursor = cursor.replace(
        /^(?:<(?:span\b(?![^>]*data-ooxml-tab)|b|strong|i|em|u|font)[^>]*>[ \r\n]*<\/(?:span|b|strong|i|em|u|font)>)+/i,
        ''
      );
      const spanTabMatch = cursor.match(
        /^((?:<(?:span\b(?![^>]*data-ooxml-tab)|b|strong|i|em|u|font)[^>]*>[ \r\n]*)*)<span\b[^>]*data-ooxml-tab="1"[^>]*>[\s\t\u2003]*<\/span>/i
      );
      if (spanTabMatch) {
        count += 1;
        cursor = spanTabMatch[1] + cursor.slice(spanTabMatch[0].length);
        continue;
      }
      const m = cursor.match(/^((?:<(?:span|b|strong|i|em|u|font)[^>]*>[ \r\n]*)*)([\t\u2003]|&emsp;)/i);
      if (!m) break;
      count += 1;
      cursor = cursor.slice(m[0].length);
      cursor = m[1] + cursor;
    }
    return count;
  };

  const makeOoxmlTabsHtml = (n: number): string =>
    '<span class="ooxml-tab" data-ooxml-tab="1">\t</span>'.repeat(Math.max(0, n));

  const normalizeLeadingTabsWithIndent = (
    rawHtml: string,
    strippedHtml: string,
    opts: {
      hasFirstLine: boolean;
      hasHanging: boolean;
      indLeft?: number;
      effectiveTabs?: ParsedTabStop[];
    }
  ): string => {
    const nonClearTabs = (opts.effectiveTabs || []).filter((t) => t.val !== 'clear');
    if (opts.hasFirstLine) {
      return strippedHtml;
    }
    if (opts.hasHanging && nonClearTabs.length === 0) {
      return strippedHtml;
    }
    const leadingTabs = countLeadingTabsInHtml(rawHtml);
    if (leadingTabs === 0) return rawHtml;

    if (opts.indLeft && opts.indLeft > 0) {
      const stopsAfterLeft = nonClearTabs.filter((t) => t.posTwips > opts.indLeft!);
      if (stopsAfterLeft.length === 0) {
        // Leading tabs merely duplicate w:ind left indentation — strip them to avoid double indent.
        return strippedHtml;
      }
      const maxStops = Math.max(1, stopsAfterLeft.length);
      if (leadingTabs > maxStops) {
        return `${makeOoxmlTabsHtml(maxStops)}${strippedHtml}`;
      }
      return rawHtml;
    }

    if (nonClearTabs.length > 0) {
      const maxAllowed = Math.max(1, nonClearTabs.length);
      if (leadingTabs > maxAllowed) {
        return `${makeOoxmlTabsHtml(maxAllowed)}${strippedHtml}`;
      }
      return rawHtml;
    }

    if (leadingTabs > 1) {
      return `${makeOoxmlTabsHtml(1)}${strippedHtml}`;
    }
    return rawHtml;
  };

  // OOXML ECMA-376 default paragraph after-spacing is 0 when omitted from docDefaults and Normal.
  const effectiveDefaultAfterPt =
    styleInfo.defaultAfterPt !== undefined ? clamp(styleInfo.defaultAfterPt, 0, 24) : 0;

  // When docDefaults/Normal omit w:line, infer the dominant body auto line-spacing before rendering paragraphs.
  let inferredBodyLineSpacing: number | undefined;
  if (styleInfo.defaultLineSpacing === undefined) {
    const autoLineCounts = new Map<number, number>();
    const scanLineSpacing = (el: Element) => {
      if (el.localName === 'sdt') {
        if (isHeaderFooterOrPageNumberSdt(el)) return;
        const sdtContent = firstChild(el, 'sdtContent');
        for (const inner of childElements(sdtContent)) scanLineSpacing(inner);
        return;
      }
      if (el.localName !== 'p') return;
      const pPr = firstChild(el, 'pPr');
      const pStyleId = getAttr(firstChild(pPr, 'pStyle'), 'val') || undefined;
      const stDef = resolveStyle(pStyleId, styleInfo.styles, true, styleInfo.docDefaultsStyle);
      const spEl = firstChild(pPr, 'spacing');
      const lineRaw = getAttr(spEl, 'line');
      const lineVal = lineRaw !== null ? Number(lineRaw) : stDef?.lineSpacing;
      const rule = (getAttr(spEl, 'lineRule') || stDef?.lineRule || 'auto').toLowerCase();
      if (lineVal && lineVal > 0 && rule === 'auto') {
        autoLineCounts.set(lineVal, (autoLineCounts.get(lineVal) || 0) + 1);
      }
    };
    for (const child of bodyChildren) scanLineSpacing(child);
    if (autoLineCounts.size > 0) {
      const [dominantTwips] = Array.from(autoLineCounts.entries()).sort((a, b) => b[1] - a[1])[0];
      inferredBodyLineSpacing = clamp(Math.round((dominantTwips / 240) * 100) / 100, 1, 2.5);
    }
  }
  const effectiveDefaultLineSpacing = styleInfo.defaultLineSpacing ?? inferredBodyLineSpacing;
  const baseDefaultHalfPt = (styleInfo.defaultSizePt || 12) * 2;

  const buildSpacingCssForParagraph = (
    pPr: Element | null | undefined,
    styleDef?: ParsedStyleDef
  ): string[] => {
    const css: string[] = [];
    const spEl = firstChild(pPr, 'spacing');
    const directBeforeRaw = getAttr(spEl, 'before');
    const directAfterRaw = getAttr(spEl, 'after');
    const directLineRaw = getAttr(spEl, 'line');
    const directLineRule = (getAttr(spEl, 'lineRule') || styleDef?.lineRule || 'auto').toLowerCase();

    const beforeTwips =
      directBeforeRaw !== null ? Number(directBeforeRaw) : styleDef?.spacingBefore;
    const afterTwips =
      directAfterRaw !== null ? Number(directAfterRaw) : styleDef?.spacingAfter;
    const lineVal =
      directLineRaw !== null ? Number(directLineRaw) : styleDef?.lineSpacing;

    if (beforeTwips !== undefined && !Number.isNaN(beforeTwips) && beforeTwips >= 0) {
      const beforePt = Math.round((beforeTwips / 20) * 10) / 10;
      if (directBeforeRaw !== null || beforePt !== (styleInfo.defaultBeforePt ?? 0)) {
        css.push(`margin-top:${beforePt}pt`);
      }
    }
    if (afterTwips !== undefined && !Number.isNaN(afterTwips) && afterTwips >= 0) {
      const afterPt = Math.round((afterTwips / 20) * 10) / 10;
      if (directAfterRaw !== null || afterPt !== effectiveDefaultAfterPt) {
        css.push(`margin-bottom:${afterPt}pt`);
      }
    }
    if (lineVal && lineVal > 0) {
      if (directLineRule === 'exact' || directLineRule === 'atleast') {
        // 0.05pt granularity preserves exact 1-twip (1/20 pt) OOXML values on roundtrip.
        const linePt = clamp(Math.round((lineVal / 20) * 20) / 20, 1, 200);
        css.push(`line-height:${linePt}pt`);
      } else {
        const lh = clamp(Math.round((lineVal / 240) * 100) / 100, 1, 3);
        if (
          directLineRaw !== null ||
          Math.abs(lh - (effectiveDefaultLineSpacing || 1.5)) >= 0.05
        ) {
          css.push(`line-height:${lh}`);
        }
      }
    }
    return css;
  };

  const extractEffectiveIndent = (
    pPr: Element | null | undefined,
    styleDef?: ParsedStyleDef,
    numLevelDef?: NumberingLevelDef
  ): {
    indLeft?: number;
    indRight?: number;
    indFirstLine?: number;
    indHanging?: number;
  } => {
    const indEl = firstChild(pPr, 'ind');
    const leftRaw = getAttr(indEl, 'left') ?? getAttr(indEl, 'start');
    const rightRaw = getAttr(indEl, 'right') ?? getAttr(indEl, 'end');
    const firstLineRaw = getAttr(indEl, 'firstLine');
    const hangingRaw = getAttr(indEl, 'hanging');

    const leftNum = leftRaw !== null ? Number(leftRaw) : NaN;
    const rightNum = rightRaw !== null ? Number(rightRaw) : NaN;
    const firstLineNum = firstLineRaw !== null ? Number(firstLineRaw) : NaN;
    const hangingNum = hangingRaw !== null ? Number(hangingRaw) : NaN;

    const indLeft =
      Number.isFinite(leftNum)
        ? leftNum
        : styleDef?.indLeft !== undefined
          ? styleDef.indLeft
          : numLevelDef?.indLeft;
    const indRight = Number.isFinite(rightNum) ? rightNum : styleDef?.indRight;

    // ECMA-376 §17.3.1.12: w:firstLine and w:hanging are strictly mutually exclusive.
    // Direct pPr/w:ind overrides paragraph style, which overrides numbering level.
    let indFirstLine: number | undefined;
    let indHanging: number | undefined;

    if (Number.isFinite(firstLineNum) || Number.isFinite(hangingNum)) {
      if (Number.isFinite(hangingNum) && hangingNum > 0) {
        indHanging = hangingNum;
      } else if (Number.isFinite(firstLineNum)) {
        indFirstLine = firstLineNum;
      } else if (Number.isFinite(hangingNum)) {
        indHanging = hangingNum;
      }
    } else if (styleDef?.indFirstLine !== undefined || styleDef?.indHanging !== undefined) {
      if (styleDef.indHanging !== undefined && styleDef.indHanging > 0) {
        indHanging = styleDef.indHanging;
      } else if (styleDef.indFirstLine !== undefined) {
        indFirstLine = styleDef.indFirstLine;
      } else if (styleDef.indHanging !== undefined) {
        indHanging = styleDef.indHanging;
      }
    } else if (numLevelDef?.indHanging !== undefined) {
      indHanging = numLevelDef.indHanging;
    }

    return { indLeft, indRight, indFirstLine, indHanging };
  };

  /**
   * Maps OOXML w:ind symmetrically to exact CSS lengths (pt = twips / 20, zero rounding loss):
   * - w:hanging > 0   -> margin-left = w:left (default 0), text-indent = -w:hanging
   *   (first line = left - hanging, continuation lines = left per ECMA-376 §17.3.1.12)
   * - w:firstLine > 0 -> text-indent = +w:firstLine, optional margin-left = w:left
   * - neither / 0     -> explicit text-indent:0 (+ no-indent class) so defaults never inject indent
   */
  const appendSymmetricIndentCss = (
    styles: string[],
    ind: { indLeft?: number; indRight?: number; indFirstLine?: number; indHanging?: number },
    classes?: string[],
    fallbackLeftCm?: number
  ): void => {
    const { indLeft, indRight, indFirstLine, indHanging } = ind;
    if (indHanging !== undefined && indHanging > 0) {
      classes?.push('no-indent');
      styles.push(`margin-left:${twipsToPt(indLeft ?? 0)}pt`);
      styles.push(`text-indent:-${twipsToPt(indHanging)}pt`);
    } else if (indFirstLine !== undefined && indFirstLine > 0) {
      styles.push(`text-indent:${twipsToPt(indFirstLine)}pt`);
      if (indLeft !== undefined && indLeft > 0) {
        styles.push(`margin-left:${twipsToPt(indLeft)}pt`);
      }
    } else {
      classes?.push('no-indent');
      styles.push('text-indent:0');
      if (indLeft !== undefined && indLeft > 0) {
        styles.push(`margin-left:${twipsToPt(indLeft)}pt`);
      } else if (fallbackLeftCm && fallbackLeftCm > 0) {
        styles.push(`margin-left:${fallbackLeftCm}cm`);
      }
    }
    if (indRight !== undefined && indRight > 0) {
      styles.push(`margin-right:${twipsToPt(indRight)}pt`);
    }
  };

  const parseCellMarginsCss = (marEl: Element | null | undefined): string[] => {
    if (!marEl) return [];
    const out: string[] = [];
    const sides: Array<[string, string, string?]> = [
      ['top', 'padding-top'],
      ['bottom', 'padding-bottom'],
      ['left', 'padding-left', 'start'],
      ['right', 'padding-right', 'end'],
    ];
    for (const [primary, cssProp, alt] of sides) {
      const sideEl = firstChild(marEl, primary) || (alt ? firstChild(marEl, alt) : null);
      if (!sideEl) continue;
      const wVal = Number(getAttr(sideEl, 'w'));
      const wType = (getAttr(sideEl, 'type') || 'dxa').toLowerCase();
      if (!Number.isFinite(wVal) || wVal < 0) continue;
      if (wType === 'dxa') {
        const pt = Math.round((wVal / 20) * 10) / 10;
        out.push(`${cssProp}:${pt}pt`);
      }
    }
    return out;
  };

  const parseCellBordersCss = (tcBdr: Element | null | undefined): string[] => {
    if (!tcBdr) return [];
    const out: string[] = [];
    const sides: Array<[string, string, string?]> = [
      ['top', 'border-top'],
      ['bottom', 'border-bottom'],
      ['left', 'border-left', 'start'],
      ['right', 'border-right', 'end'],
    ];
    for (const [primary, cssProp, alt] of sides) {
      const sideEl = firstChild(tcBdr, primary) || (alt ? firstChild(tcBdr, alt) : null);
      const rule = parseWordBorderSideCss(sideEl, cssProp);
      if (rule) out.push(rule);
    }
    return out;
  };

  const serializeTableCellMarginsAttr = (marEl: Element | null | undefined): string => {
    if (!marEl) return '';
    const getSide = (primary: string, alt?: string): string => {
      const sideEl = firstChild(marEl, primary) || (alt ? firstChild(marEl, alt) : null);
      if (!sideEl) return '';
      const wVal = Number(getAttr(sideEl, 'w'));
      const wType = (getAttr(sideEl, 'type') || 'dxa').toLowerCase();
      if (!Number.isFinite(wVal) || wVal < 0 || wType !== 'dxa') return '';
      return String(Math.round(wVal));
    };
    const vals = [getSide('top'), getSide('right', 'end'), getSide('bottom'), getSide('left', 'start')];
    return vals.some(Boolean) ? vals.join(',') : '';
  };

  const serializeTableBordersAttr = (bdrEl: Element | null | undefined): string => {
    if (!bdrEl) return '';
    const sideDefs: Array<[string, string?]> = [
      ['top'],
      ['bottom'],
      ['left', 'start'],
      ['right', 'end'],
      ['insideH'],
      ['insideV'],
    ];
    const parts: string[] = [];
    for (const [primary, alt] of sideDefs) {
      const side = firstChild(bdrEl, primary) || (alt ? firstChild(bdrEl, alt) : null);
      if (!side) continue;
      const val = (getAttr(side, 'val') || '').trim();
      if (!val) continue;
      const sz = Number(getAttr(side, 'sz')) || 0;
      const color = normalizeWordHexColor(getAttr(side, 'color')) || (val === 'none' || val === 'nil' ? 'auto' : '000000');
      parts.push(`${primary}:${val}:${sz}:${color}`);
    }
    return parts.join(';');
  };

  const renderTable = (tblEl: Element): string => {
    const tblPr = firstChild(tblEl, 'tblPr');
    const tblBorders = firstChild(tblPr, 'tblBorders');
    const tblCellMarEl = firstChild(tblPr, 'tblCellMar');
    const defaultCellMarginCss = parseCellMarginsCss(tblCellMarEl);
    const tblCellMarSerialized = serializeTableCellMarginsAttr(tblCellMarEl);
    const tblBordersSerialized = serializeTableBordersAttr(tblBorders);

    let tableClass = 'academic-table';
    if (tblBorders) {
      const sideVal = (name: string) => (getAttr(firstChild(tblBorders, name), 'val') || '').toLowerCase();
      const topB = sideVal('top');
      const botB = sideVal('bottom');
      const leftB = sideVal('left') || sideVal('start');
      const rightB = sideVal('right') || sideVal('end');
      const insideH = sideVal('insideH');
      const insideV = sideVal('insideV');
      const isNone = (v: string) => v === 'none' || v === 'nil';
      const hasAnyDefined = Boolean(topB || botB || leftB || rightB || insideH || insideV);
      if (hasAnyDefined) {
        if (isNone(topB) && isNone(botB) && isNone(leftB) && isNone(rightB) && (!insideH || isNone(insideH))) {
          tableClass = 'academic-table borderless';
        } else if ((topB || botB) && !isNone(topB) && isNone(leftB) && isNone(rightB) && (!insideV || isNone(insideV))) {
          tableClass = 'academic-table horizontal-only';
        }
      }
    }

    const tableStyles: string[] = [];
    const tblWEl = firstChild(tblPr, 'tblW');
    if (tblWEl) {
      const wVal = Number(getAttr(tblWEl, 'w')) || 0;
      const wType = (getAttr(tblWEl, 'type') || 'dxa').toLowerCase();
      if (wType === 'pct' && wVal > 0 && wVal <= 5000) {
        const pct = Math.round((wVal / 50) * 10) / 10;
        if (pct > 0 && pct < 100) tableStyles.push(`width:${pct}%`);
      } else if (wType === 'dxa' && wVal > 0) {
        const cm = twipsToCm(wVal);
        if (cm > 0 && cm < 25) tableStyles.push(`width:${cm}cm`);
      }
    }
    const tblIndEl = firstChild(tblPr, 'tblInd');
    if (tblIndEl) {
      const indW = Number(getAttr(tblIndEl, 'w')) || 0;
      const indType = (getAttr(tblIndEl, 'type') || 'dxa').toLowerCase();
      if (indType === 'dxa' && indW !== 0) {
        tableStyles.push(`margin-left:${twipsToCm(indW)}cm`);
      }
    }
    const tblJc = (getAttr(firstChild(tblPr, 'jc'), 'val') || '').toLowerCase();
    if (tblJc === 'center') {
      tableStyles.push('margin-left:auto', 'margin-right:auto');
    } else if (tblJc === 'right' || tblJc === 'end') {
      tableStyles.push('margin-left:auto', 'margin-right:0');
    }

    const tblGrid = firstChild(tblEl, 'tblGrid');
    let gridWidths = childElements(tblGrid, 'gridCol').map((gc) => Number(getAttr(gc, 'w')) || 0);
    let totalGridWidth = gridWidths.reduce((acc, w) => acc + w, 0);

    const trEls = childElements(tblEl, 'tr');
    if (trEls.length === 0) return '';

    // Fallback: if Word omitted w:tblGrid, derive column ratios from the first unmerged row's w:tcW.
    if (totalGridWidth <= 0) {
      for (const tr of trEls) {
        const tcs = childElements(tr, 'tc');
        const hasMerged = tcs.some((tc) => Number(getAttr(firstChild(firstChild(tc, 'tcPr'), 'gridSpan'), 'val') || 1) > 1);
        if (!hasMerged && tcs.length > 0) {
          const derived = tcs.map((tc) => {
            const tcW = firstChild(firstChild(tc, 'tcPr'), 'tcW');
            return Number(getAttr(tcW, 'w')) || 0;
          });
          const derivedSum = derived.reduce((a, b) => a + b, 0);
          if (derivedSum > 0) {
            gridWidths = derived;
            totalGridWidth = derivedSum;
            break;
          }
        }
      }
    }
    const colPcts = computeTableGridPercentages(gridWidths);

    interface CellInfo {
      tag: 'th' | 'td';
      colSpan: number;
      rowSpan: number;
      skip: boolean;
      widthPct?: number;
      bgHex?: string;
      vAlign?: string;
      textAlign?: string;
      borderCss: string[];
      paddingCss: string[];
      innerHtml: string;
    }

    const matrix: CellInfo[][] = [];
    const headerRowFlags: boolean[] = [];
    const rowCantSplitFlags: boolean[] = [];
    const rowHeightsPt: Array<number | undefined> = [];

    for (let rIdx = 0; rIdx < trEls.length; rIdx++) {
      const trEl = trEls[rIdx];
      const trPr = firstChild(trEl, 'trPr');
      const isHeaderRow = Boolean(firstChild(trPr, 'tblHeader'));
      headerRowFlags.push(isHeaderRow);
      const cantSplitEl = firstChild(trPr, 'cantSplit');
      rowCantSplitFlags.push(Boolean(cantSplitEl && isToggleOn(cantSplitEl)));
      const trHeightEl = firstChild(trPr, 'trHeight');
      const trHeightTwips = Number(getAttr(trHeightEl, 'val')) || 0;
      rowHeightsPt.push(trHeightTwips > 0 ? Math.round((trHeightTwips / 20) * 10) / 10 : undefined);

      const rowCells: CellInfo[] = [];
      let colCursor = 0;

      for (const tcEl of childElements(trEl, 'tc')) {
        const tcPr = firstChild(tcEl, 'tcPr');
        const gridSpan = Math.max(1, Number(getAttr(firstChild(tcPr, 'gridSpan'), 'val')) || 1);
        const vMergeEl = firstChild(tcPr, 'vMerge');
        const vMergeVal = vMergeEl ? (getAttr(vMergeEl, 'val') || 'continue').toLowerCase() : null;

        let widthPct: number | undefined;
        const tcW = firstChild(tcPr, 'tcW');
        const tcWVal = Number(getAttr(tcW, 'w')) || 0;
        const tcWType = (getAttr(tcW, 'type') || 'dxa').toLowerCase();
        if (tcWType === 'pct' && tcWVal > 0) {
          widthPct = Math.round((tcWVal / 50) * 10) / 10;
        } else if (totalGridWidth > 0) {
          const spanSum = gridWidths.slice(colCursor, colCursor + gridSpan).reduce((a, b) => a + b, 0);
          if (spanSum > 0) widthPct = Math.round((spanSum / totalGridWidth) * 1000) / 10;
        }

        const shd = firstChild(tcPr, 'shd');
        const fillHex =
          normalizeWordHexColor(getAttr(shd, 'fill')) ||
          (getAttr(shd, 'themeFill') ? themeInfo.colors[(getAttr(shd, 'themeFill') || '').toLowerCase()] : undefined);
        const bgHex = fillHex && fillHex !== 'FFFFFF' ? fillHex : undefined;

        const vAlignRaw = (getAttr(firstChild(tcPr, 'vAlign'), 'val') || '').toLowerCase();
        const vAlign =
          vAlignRaw === 'center'
            ? 'middle'
            : vAlignRaw === 'bottom'
              ? 'bottom'
              : vAlignRaw === 'top'
                ? 'top'
                : undefined;

        const borderCss = parseCellBordersCss(firstChild(tcPr, 'tcBorders'));
        const tcMarginCss = parseCellMarginsCss(firstChild(tcPr, 'tcMar'));
        const paddingCss = tcMarginCss.length > 0 ? tcMarginCss : defaultCellMarginCss;

        const cellParas = childElements(tcEl, 'p');
        let firstAlign: string | undefined;
        const cellParaEntries: Array<{
          html: string;
          hasRichMeta: boolean;
          pHtml: string;
        }> = [];
        for (const cp of cellParas) {
          const cpPr = firstChild(cp, 'pPr');
          const styleId = getAttr(firstChild(cpPr, 'pStyle'), 'val') || undefined;
          const styleDef = resolveStyle(styleId, styleInfo.styles, true, styleInfo.docDefaultsStyle);
          const jc = mapJcToCss(getAttr(firstChild(cpPr, 'jc'), 'val') || styleDef?.jc);
          if (!firstAlign && jc) firstAlign = jc;
          const cpTabs = mergeTabStops(styleDef?.tabs, parseTabsElement(cpPr));
          const cpTabStopsSerialized = serializeTabStopsAttr(cpTabs);
          const cpTabStopsAttr = cpTabStopsSerialized ? ` data-tab-stops="${cpTabStopsSerialized}"` : '';
          const { indLeft: cpIndLeft, indRight: cpIndRight, indFirstLine: cpIndFirstLine, indHanging: cpIndHanging } =
            extractEffectiveIndent(cpPr, styleDef);
          const { html: cpRawHtml } = renderParagraphInline(cp, styleDef);
          const hasExplicitFirstLine = Boolean(cpIndFirstLine && cpIndFirstLine > 0);
          const cpHasNonClearTabs = Boolean(cpTabs && cpTabs.some((t) => t.val !== 'clear'));
          const cpHtml =
            hasExplicitFirstLine && !cpHasNonClearTabs
              ? stripLeadingParagraphTabs(cpRawHtml).html
              : cpRawHtml;
          if (!cpHtml.trim()) continue;

          const cpStyles: string[] = [];
          if (jc) cpStyles.push(`text-align:${jc}`);
          if (styleDef?.sizeHalfPt && styleDef.sizeHalfPt >= 12 && Math.abs(styleDef.sizeHalfPt - baseDefaultHalfPt) >= 1) {
            cpStyles.push(`font-size:${styleDef.sizeHalfPt / 2}pt`);
          }
          if (
            styleDef?.font &&
            styleInfo.defaultFont &&
            styleDef.font.toLowerCase() !== styleInfo.defaultFont.toLowerCase()
          ) {
            cpStyles.push(`font-family:'${styleDef.font.replace(/['"]/g, '')}'`);
          }
          if (styleDef?.colorHex && styleDef.colorHex !== '000000') {
            cpStyles.push(`color:#${styleDef.colorHex}`);
          }
          cpStyles.push(...buildSpacingCssForParagraph(cpPr, styleDef));
          const cpClasses = ['no-indent'];
          appendSymmetricIndentCss(cpStyles, {
            indLeft: cpIndLeft,
            indRight: cpIndRight,
            indFirstLine: cpIndFirstLine,
            indHanging: cpIndHanging,
          });
          if (cpTabStopsSerialized || /\t|\u2003|&emsp;|data-ooxml-tab/.test(cpHtml)) {
            cpClasses.push('tab-preserved');
          }
          const hasRichMeta = Boolean(cpTabStopsSerialized || cpStyles.length > 0);
          const cpStyleAttr = cpStyles.length > 0 ? ` style="${cpStyles.join(';')}"` : '';
          const pHtml = `<p class="${cpClasses.join(' ')}"${cpStyleAttr}${cpTabStopsAttr}>${cpHtml}</p>`;
          cellParaEntries.push({ html: cpHtml, hasRichMeta, pHtml });
        }

        const useWrappedCellParas =
          cellParaEntries.length > 1 || cellParaEntries.some((entry) => entry.hasRichMeta);
        const cellInnerHtml = useWrappedCellParas
          ? cellParaEntries.map((entry) => entry.pHtml).join('')
          : cellParaEntries[0]?.html || '';

        const isContinuation = vMergeEl !== null && vMergeVal !== 'restart';
        if (isContinuation && rIdx > 0) {
          // Walk upward to increment rowSpan on the originating merged cell at the same grid column.
          for (let up = rIdx - 1; up >= 0; up--) {
            let upCol = 0;
            const prevRow = matrix[up];
            let found = false;
            for (const pc of prevRow) {
              if (upCol === colCursor && !pc.skip) {
                pc.rowSpan += 1;
                found = true;
                break;
              }
              upCol += pc.colSpan;
            }
            if (found) break;
          }
        }

        rowCells.push({
          tag: isHeaderRow ? 'th' : 'td',
          colSpan: gridSpan,
          rowSpan: 1,
          skip: isContinuation,
          widthPct,
          bgHex,
          vAlign,
          textAlign: firstAlign,
          borderCss,
          paddingCss,
          innerHtml: cellInnerHtml,
        });

        colCursor += gridSpan;
      }

      matrix.push(rowCells);
    }

    const renderRowHtml = (cells: CellInfo[], heightPt?: number, cantSplit?: boolean) => {
      const cellsHtml = cells
        .filter((c) => !c.skip)
        .map((c) => {
          const attrs: string[] = [];
          if (c.colSpan > 1) attrs.push(`colspan="${c.colSpan}"`);
          if (c.rowSpan > 1) attrs.push(`rowspan="${c.rowSpan}"`);
          const styles: string[] = [];
          if (c.widthPct && c.widthPct > 0 && c.widthPct <= 100) styles.push(`width:${c.widthPct}%`);
          if (c.bgHex) styles.push(`background-color:#${c.bgHex}`);
          if (c.textAlign) styles.push(`text-align:${c.textAlign}`);
          if (c.vAlign) styles.push(`vertical-align:${c.vAlign}`);
          if (c.paddingCss.length > 0) styles.push(...c.paddingCss);
          if (c.borderCss.length > 0) styles.push(...c.borderCss);
          if (styles.length > 0) attrs.push(`style="${styles.join(';')}"`);
          const attrStr = attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
          return `<${c.tag}${attrStr}>${c.innerHtml}</${c.tag}>`;
        })
        .join('');
      const trAttrs: string[] = [];
      if (heightPt && heightPt > 0) trAttrs.push(`style="height:${heightPt}pt"`);
      if (cantSplit) trAttrs.push('data-cant-split="true"');
      const trAttrStr = trAttrs.length > 0 ? ` ${trAttrs.join(' ')}` : '';
      return `<tr${trAttrStr}>${cellsHtml}</tr>`;
    };

    const headRows: string[] = [];
    const bodyRows: string[] = [];
    matrix.forEach((cells, idx) => {
      const rowHtml = renderRowHtml(cells, rowHeightsPt[idx], rowCantSplitFlags[idx]);
      if (headerRowFlags[idx]) headRows.push(rowHtml);
      else bodyRows.push(rowHtml);
    });

    const colgroupHtml = renderColgroupHtml(colPcts);
    const theadHtml = headRows.length > 0 ? `<thead>${headRows.join('')}</thead>` : '';
    const tbodyHtml = bodyRows.length > 0 ? `<tbody>${bodyRows.join('')}</tbody>` : '';
    const tableStyleAttr = tableStyles.length > 0 ? ` style="${tableStyles.join(';')}"` : '';
    const gridWidthAttr = totalGridWidth > 0 ? ` data-grid-width-twips="${totalGridWidth}"` : '';
    const gridColsAttr =
      gridWidths.length > 0 && gridWidths.every((w) => w > 0)
        ? ` data-grid-cols-twips="${gridWidths.map((w) => Math.round(w)).join(',')}"`
        : '';
    const tblCellMarAttr = tblCellMarSerialized ? ` data-tbl-cell-mar="${tblCellMarSerialized}"` : '';
    const tblBordersAttr = tblBordersSerialized ? ` data-tbl-borders="${escapeHtml(tblBordersSerialized)}"` : '';
    return `<table class="${tableClass}"${gridWidthAttr}${gridColsAttr}${tblCellMarAttr}${tblBordersAttr}${tableStyleAttr}>${colgroupHtml}${theadHtml}${tbodyHtml}</table>`;
  };
  renderTableFn = renderTable;

  // Partition body blocks into Word sections so 1-col <-> 2-col transitions are preserved cleanly.
  const sectionBuckets: Array<{ pr: ParsedSectionPr; blocks: string[] }> = sectionsPr.map((pr) => ({
    pr,
    blocks: [],
  }));

  let activeSectionIdx = 0;
  let openList: {
    tag: 'ul' | 'ol';
    numId: string;
    ilvl: number;
    typeAttr?: string;
    numFmt?: string;
    lvlText?: string;
    start?: number;
    leftCm?: number;
    hangingCm?: number;
    leftTwips?: number;
    hangingTwips?: number;
    lastManualNum?: number;
    singleItemFallbackHtml?: string;
    items: string[];
  } | null = null;

  const flushOpenList = (bucketIdx: number) => {
    if (!openList) return;
    if (
      openList.numId === 'manual-ol' &&
      openList.items.length === 1 &&
      openList.singleItemFallbackHtml
    ) {
      sectionBuckets[bucketIdx]?.blocks.push(openList.singleItemFallbackHtml);
      openList = null;
      return;
    }
    const attrs: string[] = [];
    if (openList.tag === 'ol' && openList.typeAttr) attrs.push(`type="${openList.typeAttr}"`);
    if (openList.tag === 'ol' && openList.start && openList.start > 1) attrs.push(`start="${openList.start}"`);
    if (openList.numFmt) attrs.push(`data-num-fmt="${escapeHtml(openList.numFmt)}"`);
    if (openList.lvlText) attrs.push(`data-lvl-text="${escapeHtml(openList.lvlText)}"`);
    if (openList.tag === 'ol' && openList.numFmt) {
      attrs.push(`data-num-start="${openList.start ?? 1}"`);
    }
    if (openList.ilvl > 0 || openList.leftCm !== undefined || openList.hangingCm !== undefined) {
      attrs.push(`data-list-level="${openList.ilvl}"`);
    }
    if (openList.leftCm !== undefined && openList.leftCm > 0) {
      attrs.push(`data-list-left-cm="${openList.leftCm}"`);
    }
    if (openList.hangingCm !== undefined && openList.hangingCm > 0) {
      attrs.push(`data-list-hanging-cm="${openList.hangingCm}"`);
    }
    if (openList.leftTwips !== undefined && openList.leftTwips > 0) {
      attrs.push(`data-list-left-twips="${Math.round(openList.leftTwips)}"`);
    }
    if (openList.hangingTwips !== undefined && openList.hangingTwips > 0) {
      attrs.push(`data-list-hanging-twips="${Math.round(openList.hangingTwips)}"`);
    }
    // ECMA-376 universal list indent mapping:
    // w:left is the text column edge; browser list-style-position:outside places ::marker in the gutter to its left.
    // Apply w:left ONCE on <ol>/<ul> via padding-left (never duplicated on <li> and never with negative text-indent on <li>).
    const resolvedListLeftTwips =
      openList.leftTwips !== undefined && openList.leftTwips > 0
        ? Math.round(openList.leftTwips)
        : openList.leftCm !== undefined && openList.leftCm > 0
          ? Math.round(openList.leftCm * TWIPS_PER_CM)
          : openList.ilvl > 0
            ? (openList.ilvl + 1) * 720
            : undefined;
    if (resolvedListLeftTwips !== undefined && resolvedListLeftTwips > 0) {
      // Ensure minimum gutter (18pt = 360 twips) only if marker would otherwise clip outside left margin when w:left is tiny.
      const visualPadPt = twipsToPt(Math.max(resolvedListLeftTwips, 360));
      attrs.push(`style="padding-left:${visualPadPt}pt;margin-left:0"`);
    }
    const attrStr = attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
    const html = `<${openList.tag}${attrStr}>${openList.items.join('')}</${openList.tag}>`;
    sectionBuckets[bucketIdx]?.blocks.push(html);
    openList = null;
  };

  const pendingBodyBookmarks: string[] = [];

  const processBodyChild = (el: Element) => {
    if (el.localName === 'bookmarkStart') {
      const bmNameRaw = (getAttr(el, 'name') || '').trim();
      if (bmNameRaw && !isSystemWordBookmark(bmNameRaw)) {
        const safeBm = sanitizeOoxmlBookmarkName(bmNameRaw);
        if (!pendingBodyBookmarks.includes(safeBm)) pendingBodyBookmarks.push(safeBm);
      }
      return;
    }
    if (el.localName === 'bookmarkEnd') {
      return;
    }

    if (el.localName === 'sdt') {
      // Never leak Page Number, Header, or Footer SDT building blocks into document body.
      if (isHeaderFooterOrPageNumberSdt(el)) return;
      const sdtContent = firstChild(el, 'sdtContent');
      for (const inner of childElements(sdtContent)) {
        processBodyChild(inner);
      }
      return;
    }

    if (el.localName === 'ins' || el.localName === 'customXml' || el.localName === 'smartTag') {
      for (const inner of childElements(el)) {
        processBodyChild(inner);
      }
      return;
    }

    if (el.localName === 'tbl') {
      flushOpenList(activeSectionIdx);
      const tblHtml = renderTable(el);
      if (tblHtml) sectionBuckets[activeSectionIdx]?.blocks.push(tblHtml);
      return;
    }

    if (el.localName !== 'p') return;

    const pPr = firstChild(el, 'pPr');
    const inlineSect = firstChild(pPr, 'sectPr');
    const pStyleId = getAttr(firstChild(pPr, 'pStyle'), 'val') || undefined;
    const styleDef = resolveStyle(pStyleId, styleInfo.styles, true, styleInfo.docDefaultsStyle);
    const styleNameLowerPre = (styleDef?.name || pStyleId || '').toLowerCase();
    const isHeaderFooterParagraphStyle = /^(?:header|footer|page\s*number|pagenumber)\b/i.test(
      styleNameLowerPre
    );

    const {
      html: rawInlineHtml,
      hasPageBreakBefore,
      leadingBreaks,
      trailingBreaks,
      hadSuppressedPageField,
      textBoxes,
      paragraphBookmarks,
    } = renderParagraphInline(el, styleDef);
    const allBlockBookmarks = [...pendingBodyBookmarks.splice(0), ...paragraphBookmarks];
    const primaryBlockBookmark = allBlockBookmarks[0];
    const blockBookmarkAttr = primaryBlockBookmark
      ? ` id="bm-${escapeHtml(primaryBlockBookmark)}" data-bookmark="${escapeHtml(primaryBlockBookmark)}" data-bookmark-name="${escapeHtml(primaryBlockBookmark)}"`
      : '';
    const extraBookmarkSpans = allBlockBookmarks
      .slice(1)
      .map(
        (bm) =>
          `<span id="bm-${escapeHtml(bm)}" data-bookmark="${escapeHtml(bm)}" data-bookmark-name="${escapeHtml(bm)}" class="doc-bookmark-anchor"></span>`
      )
      .join('');
    const { html: inlineHtml } = stripLeadingParagraphTabs(rawInlineHtml);
    const plainText = stripHtml(inlineHtml).trim();
    const hasVisibleParaContent = Boolean(plainText || inlineHtml.includes('<img'));

    // Never leak header/footer/page-number paragraphs or isolated page numerals on section breaks into body.
    if (
      isHeaderFooterParagraphStyle ||
      (inlineSect && plainText && isStandalonePageNumberText(plainText))
    ) {
      if (inlineSect && activeSectionIdx + 1 < sectionBuckets.length) {
        flushOpenList(activeSectionIdx);
        activeSectionIdx += 1;
      }
      return;
    }

    const emitBreakMarker = (brType: 'page' | 'column') => {
      flushOpenList(activeSectionIdx);
      sectionBuckets[activeSectionIdx]?.blocks.push(
        brType === 'column' ? '<hr class="column-break-marker"/>' : '<hr class="page-break-marker"/>'
      );
    };

    for (const brType of leadingBreaks) {
      emitBreakMarker(brType);
    }
    if (hasPageBreakBefore && !hasVisibleParaContent) {
      emitBreakMarker('page');
    }
    const pageBreakBeforeAttr = hasPageBreakBefore && hasVisibleParaContent ? ' data-page-break-before="1"' : '';

    const buildSpacingCss = (): string[] => buildSpacingCssForParagraph(pPr, styleDef);

    const pShdEl = firstChild(pPr, 'shd');
    const pShadingHex =
      normalizeWordHexColor(getAttr(pShdEl, 'fill')) ||
      (getAttr(pShdEl, 'themeFill')
        ? themeInfo.colors[(getAttr(pShdEl, 'themeFill') || '').toLowerCase()]
        : undefined) ||
      styleDef?.shadingHex;
    const directBorderCss = parseParagraphBordersCss(pPr);
    const effectiveBorderCss =
      directBorderCss.length > 0 ? directBorderCss : styleDef?.borderCss || [];
    const effectiveTabs = mergeTabStops(styleDef?.tabs, parseTabsElement(pPr));
    const hasExplicitTabs = Boolean(effectiveTabs && effectiveTabs.length > 0);
    const tabStopsSerialized = serializeTabStopsAttr(effectiveTabs);
    const tabStopsAttr = tabStopsSerialized ? ` data-tab-stops="${tabStopsSerialized}"` : '';

    if (hasVisibleParaContent) {
      const styleNameLower = (styleDef?.name || pStyleId || '').toLowerCase();
      const isTocStyle = /^toc\s*\d|^tocheading/i.test(styleNameLower) || /^TOC\d/i.test(pStyleId || '');
      const outlineLvl = styleDef?.outlineLvl;
      let headingLevel = 0;
      if (!isTocStyle && !isTocEntryLine(plainText)) {
        if (outlineLvl === 0 || /^heading\s*1$|^title$/.test(styleNameLower)) headingLevel = 1;
        else if (outlineLvl === 1 || /^heading\s*2$|^subtitle$/.test(styleNameLower)) headingLevel = 2;
        else if (outlineLvl === 2 || /^heading\s*3$/.test(styleNameLower)) headingLevel = 3;
      }
      // Demote accidentally Heading-styled long body paragraphs (> 120 chars) back to normal paragraphs.
      if (headingLevel > 0 && plainText.length > 120) {
        headingLevel = 0;
      }

      const directNumPr = firstChild(pPr, 'numPr');
      const directNumId = getAttr(firstChild(directNumPr, 'numId'), 'val');
      const directIlvlRaw = getAttr(firstChild(directNumPr, 'ilvl'), 'val');
      const effectiveNumId = directNumId !== null ? directNumId : styleDef?.numId;
      const effectiveIlvl =
        directIlvlRaw !== null
          ? Number(directIlvlRaw) || 0
          : directNumId !== null
            ? 0
            : styleDef?.ilvl || 0;
      const numLevelsForId =
        effectiveNumId && effectiveNumId !== '0' ? numberingMap.get(effectiveNumId) : undefined;
      const numLevelDef = numLevelsForId?.get(effectiveIlvl);

      const jc = mapJcToCss(getAttr(firstChild(pPr, 'jc'), 'val') || styleDef?.jc);
      const { indLeft, indRight, indFirstLine, indHanging } = extractEffectiveIndent(
        pPr,
        styleDef,
        numLevelDef
      );
      const hasXmlHanging = Boolean(indHanging && indHanging > 0);
      const hasXmlFirstLine = Boolean(indFirstLine && indFirstLine > 0);
      const preserveLeadingTabForExplicitTabs = hasExplicitTabs && !hasXmlFirstLine;

      if (headingLevel > 0) {
        flushOpenList(activeSectionIdx);
        let headingContent = normalizeLeadingTabsWithIndent(rawInlineHtml, inlineHtml, {
          hasFirstLine: hasXmlFirstLine,
          hasHanging: hasXmlHanging,
          indLeft,
          effectiveTabs,
        });
        if (numLevelDef && numLevelDef.numFmt !== 'bullet' && effectiveNumId) {
          const formatted = resolveMultiLevelLabel(effectiveNumId, effectiveIlvl);
          const alreadyHasHeadingPrefix =
            /^(?:BAB|CHAPTER)\s+[IVXLCDM0-9]+\b|^\d+(?:\.\d+)*[.)]?\s+|^[A-Z][.)]\s+|^[IVXLCDM]+\.\s+/i.test(
              plainText
            );
          if (
            formatted &&
            !alreadyHasHeadingPrefix &&
            !plainText.toUpperCase().startsWith(formatted.toUpperCase())
          ) {
            headingContent = `${escapeHtml(formatted)} ${headingContent}`;
          }
        }
        const hTag = headingLevel === 1 ? 'h1' : headingLevel === 2 ? 'h2' : 'h3';
        const headingStyles: string[] = [];
        // Keep original Word heading color; when auto/unspecified, force pure #000000 black so theme accent never tints imported headings.
        const headingColorHex = styleDef?.colorHex || '000000';
        headingStyles.push(`color:#${headingColorHex}`);
        if (jc) headingStyles.push(`text-align:${jc}`);
        const effectiveHeadingHalfPt =
          styleDef?.sizeHalfPt && styleDef.sizeHalfPt >= 12 ? styleDef.sizeHalfPt : baseDefaultHalfPt;
        if (effectiveHeadingHalfPt >= 12) {
          headingStyles.push(`font-size:${effectiveHeadingHalfPt / 2}pt`);
        }
        if (
          styleDef?.font &&
          styleInfo.defaultFont &&
          styleDef.font.toLowerCase() !== styleInfo.defaultFont.toLowerCase()
        ) {
          headingStyles.push(`font-family:'${styleDef.font.replace(/['"]/g, '')}'`);
        }
        if (pShadingHex && pShadingHex !== 'FFFFFF') {
          headingStyles.push(`background-color:#${pShadingHex}`);
        }
        if (effectiveBorderCss.length > 0) {
          headingStyles.push(...effectiveBorderCss);
        }
        headingStyles.push(...buildSpacingCss());
        appendSymmetricIndentCss(headingStyles, { indLeft, indRight, indFirstLine, indHanging });
        const hNumAttrs: string[] = [];
        if (numLevelDef && effectiveNumId) {
          if (numLevelDef.numFmt) hNumAttrs.push(`data-num-fmt="${escapeHtml(numLevelDef.numFmt)}"`);
          if (numLevelDef.lvlText) hNumAttrs.push(`data-lvl-text="${escapeHtml(numLevelDef.lvlText)}"`);
          if (numLevelDef.start) hNumAttrs.push(`data-num-start="${numLevelDef.start}"`);
        }
        const hNumAttrStr = hNumAttrs.length > 0 ? ` ${hNumAttrs.join(' ')}` : '';
        const hStyleAttr = headingStyles.length > 0 ? ` style="${headingStyles.join(';')}"` : '';
        sectionBuckets[activeSectionIdx]?.blocks.push(
          `<${hTag}${hStyleAttr}${tabStopsAttr}${hNumAttrStr}${pageBreakBeforeAttr}${blockBookmarkAttr}>${extraBookmarkSpans}${headingContent}</${hTag}>`
        );
      } else if (numLevelDef && effectiveNumId) {
        const hasStaticMultiNum =
          numLevelDef.numFmt === 'none' && /^\d+(?:\.\d+)*[.)]?$/.test((numLevelDef.lvlText || '').trim());
        const isBullet = numLevelDef.numFmt === 'bullet' || (numLevelDef.numFmt === 'none' && !hasStaticMultiNum);
        const isMultiLevelPattern =
          hasStaticMultiNum || /%[1-9].*%[1-9]|^\d+\.%[1-9]/.test(numLevelDef.lvlText || '');

        if (!isBullet && isMultiLevelPattern) {
          // Render explicit multi-level numbers (e.g. 1.1, 2.2, 3.4) accurately without losing parent levels.
          flushOpenList(activeSectionIdx);
          const formatted = resolveMultiLevelLabel(effectiveNumId, effectiveIlvl);
          const prefix = formatted ? `${escapeHtml(formatted)} ` : '';
          const itemContent = preserveLeadingTabForExplicitTabs ? rawInlineHtml : inlineHtml;
          const isShortSubHeading = plainText.length <= 120 && effectiveIlvl <= 2;
          if (isShortSubHeading && /^\d+\.\d+/.test(formatted || '')) {
            const subStyles = [`color:#${styleDef?.colorHex || '000000'}`];
            if (jc) subStyles.push(`text-align:${jc}`);
            const subHalfPt =
              styleDef?.sizeHalfPt && styleDef.sizeHalfPt >= 12 ? styleDef.sizeHalfPt : baseDefaultHalfPt;
            if (subHalfPt >= 12) {
              subStyles.push(`font-size:${subHalfPt / 2}pt`);
            }
            subStyles.push(...buildSpacingCss());
            appendSymmetricIndentCss(subStyles, { indLeft, indRight, indFirstLine, indHanging });
            sectionBuckets[activeSectionIdx]?.blocks.push(
              `<h2 style="${subStyles.join(';')}"${tabStopsAttr}${pageBreakBeforeAttr}${blockBookmarkAttr}>${extraBookmarkSpans}${prefix}${itemContent}</h2>`
            );
          } else {
            const pStyles: string[] = [];
            appendSymmetricIndentCss(
              pStyles,
              { indLeft, indRight, indFirstLine, indHanging },
              undefined,
              effectiveIlvl > 0 ? effectiveIlvl * 0.75 : undefined
            );
            if (jc) pStyles.push(`text-align:${jc}`);
            if (
              styleDef?.sizeHalfPt &&
              styleDef.sizeHalfPt >= 12 &&
              Math.abs(styleDef.sizeHalfPt - baseDefaultHalfPt) >= 1
            ) {
              pStyles.push(`font-size:${styleDef.sizeHalfPt / 2}pt`);
            }
            if (pShadingHex && pShadingHex !== 'FFFFFF') pStyles.push(`background-color:#${pShadingHex}`);
            if (effectiveBorderCss.length > 0) pStyles.push(...effectiveBorderCss);
            pStyles.push(...buildSpacingCss());
            const styleStr = pStyles.length > 0 ? ` style="${pStyles.join(';')}"` : '';
            sectionBuckets[activeSectionIdx]?.blocks.push(
              `<p class="no-indent"${styleStr}${tabStopsAttr}${pageBreakBeforeAttr}><strong>${prefix}</strong>${itemContent}</p>`
            );
          }
        } else {
          let currentCounterVal: number | undefined;
          if (!isBullet) {
            resolveMultiLevelLabel(effectiveNumId, effectiveIlvl);
            currentCounterVal = multiLevelCounters.get(effectiveNumId)?.[effectiveIlvl];
          }
          const listTag: 'ul' | 'ol' = isBullet ? 'ul' : 'ol';
          const typeAttr =
            numLevelDef.numFmt === 'lowerLetter'
              ? 'a'
              : numLevelDef.numFmt === 'upperLetter'
                ? 'A'
                : numLevelDef.numFmt === 'lowerRoman'
                  ? 'i'
                  : numLevelDef.numFmt === 'upperRoman'
                    ? 'I'
                    : undefined;

          const effectiveLeftCm = indLeft && indLeft > 0 ? twipsToCm(indLeft) : undefined;
          const effectiveHangingCm = indHanging && indHanging > 0 ? twipsToCm(indHanging) : undefined;
          const effectiveLeftTwips = indLeft && indLeft > 0 ? Math.round(indLeft) : undefined;
          const effectiveHangingTwips = indHanging && indHanging > 0 ? Math.round(indHanging) : undefined;

          if (
            !openList ||
            openList.tag !== listTag ||
            openList.numId !== effectiveNumId ||
            openList.ilvl !== effectiveIlvl ||
            openList.typeAttr !== typeAttr ||
            openList.numFmt !== numLevelDef.numFmt ||
            openList.lvlText !== numLevelDef.lvlText ||
            openList.leftTwips !== effectiveLeftTwips ||
            openList.hangingTwips !== effectiveHangingTwips
          ) {
            flushOpenList(activeSectionIdx);
            openList = {
              tag: listTag,
              numId: effectiveNumId,
              ilvl: effectiveIlvl,
              typeAttr,
              numFmt: numLevelDef.numFmt,
              lvlText: numLevelDef.lvlText,
              start:
                !isBullet && currentCounterVal && currentCounterVal > 1
                  ? currentCounterVal
                  : !isBullet && numLevelDef.start > 1
                    ? numLevelDef.start
                    : undefined,
              leftCm: effectiveLeftCm,
              hangingCm: effectiveHangingCm,
              leftTwips: effectiveLeftTwips,
              hangingTwips: effectiveHangingTwips,
              items: [],
            };
          }
          const liStyles: string[] = [];
          // Do NOT duplicate w:left as margin-left on <li> (already applied once on parent <ol>/<ul>),
          // and NEVER apply negative text-indent on <li> because browser list-style-position:outside
          // renders ::marker in the left gutter (negative text-indent pulls text onto the marker!).
          if (hasXmlFirstLine && indFirstLine && indFirstLine > 0) {
            liStyles.push(`text-indent:${twipsToPt(indFirstLine)}pt`);
          }
          if (indRight && indRight > 0) {
            liStyles.push(`margin-right:${twipsToPt(indRight)}pt`);
          }
          if (jc) liStyles.push(`text-align:${jc}`);
          if (
            styleDef?.sizeHalfPt &&
            styleDef.sizeHalfPt >= 12 &&
            Math.abs(styleDef.sizeHalfPt - baseDefaultHalfPt) >= 1
          ) {
            liStyles.push(`font-size:${styleDef.sizeHalfPt / 2}pt`);
          }
          if (
            styleDef?.font &&
            styleInfo.defaultFont &&
            styleDef.font.toLowerCase() !== styleInfo.defaultFont.toLowerCase()
          ) {
            liStyles.push(`font-family:'${styleDef.font.replace(/['"]/g, '')}'`);
          }
          if (styleDef?.colorHex && styleDef.colorHex !== '000000') {
            liStyles.push(`color:#${styleDef.colorHex}`);
          }
          liStyles.push(...buildSpacingCss());
          let liContent = normalizeLeadingTabsWithIndent(rawInlineHtml, inlineHtml, {
            hasFirstLine: hasXmlFirstLine,
            hasHanging: hasXmlHanging,
            indLeft,
            effectiveTabs,
          });
          // Avoid double bullets when a bulleted list item's text also contains a literal leading bullet character.
          if (isBullet) {
            liContent = liContent.replace(
              /^(\s*(?:<(?:span|b|strong|i|em|u)[^>]*>\s*)*)[•◦▪●○–—]\s+/i,
              '$1'
            );
          }
          const liStyleAttr = liStyles.length > 0 ? ` style="${liStyles.join(';')}"` : '';
          openList.items.push(`<li${liStyleAttr}${tabStopsAttr}${pageBreakBeforeAttr}${blockBookmarkAttr}>${extraBookmarkSpans}${liContent}</li>`);
        }
      } else {
        const buildPlainParagraphHtml = (): string => {
          const classes: string[] = [];
          const styles: string[] = [];
          const effectiveJc = jc || mapJcToCss(styleInfo.defaultJc);
          if (effectiveJc) styles.push(`text-align:${effectiveJc}`);
          const effectiveColor = styleDef?.colorHex || styleInfo.defaultColorHex;
          if (effectiveColor && effectiveColor !== '000000') {
            styles.push(`color:#${effectiveColor}`);
          }
          if (
            styleDef?.font &&
            styleInfo.defaultFont &&
            styleDef.font.toLowerCase() !== styleInfo.defaultFont.toLowerCase()
          ) {
            styles.push(`font-family:'${styleDef.font.replace(/['"]/g, '')}'`);
          }
          if (
            styleDef?.sizeHalfPt &&
            styleDef.sizeHalfPt >= 12 &&
            Math.abs(styleDef.sizeHalfPt - baseDefaultHalfPt) >= 1
          ) {
            styles.push(`font-size:${styleDef.sizeHalfPt / 2}pt`);
          }
          if (pShadingHex && pShadingHex !== 'FFFFFF') {
            styles.push(`background-color:#${pShadingHex}`);
          }
          if (effectiveBorderCss.length > 0) {
            styles.push(...effectiveBorderCss);
          }
          styles.push(...buildSpacingCss());

          appendSymmetricIndentCss(styles, { indLeft, indRight, indFirstLine, indHanging }, classes);

          const paragraphHtml = normalizeLeadingTabsWithIndent(rawInlineHtml, inlineHtml, {
            hasFirstLine: hasXmlFirstLine,
            hasHanging: hasXmlHanging,
            indLeft,
            effectiveTabs,
          });
          const hasInternalTab = /\t|\u2003|&emsp;|data-ooxml-tab/.test(paragraphHtml);
          if (hasInternalTab || tabStopsSerialized) {
            classes.push('tab-preserved');
          }
          const classAttr = classes.length > 0 ? ` class="${classes.join(' ')}"` : '';
          const styleAttr = styles.length > 0 ? ` style="${styles.join(';')}"` : '';
          return `<p${classAttr}${styleAttr}${tabStopsAttr}${pageBreakBeforeAttr}${blockBookmarkAttr}>${extraBookmarkSpans}${paragraphHtml}</p>`;
        };

        // Detect manual bullet or numbered list paragraphs (not headings/TOC) and group them cleanly into <ul>/<ol>.
        // Never strip a manual number (1., 2., 3., ...) from an isolated paragraph that is not part of a 2+ item sequence.
        const rawManualList =
          !isTocStyle && !isTocEntryLine(plainText) && jc !== 'center' && jc !== 'right'
            ? extractLeadingManualListMarker(plainText, inlineHtml)
            : null;
        const canAcceptManualList =
          rawManualList !== null &&
          (rawManualList.kind === 'ul' ||
            rawManualList.startNum === 1 ||
            (openList !== null &&
              openList.numId === 'manual-ol' &&
              openList.lastManualNum !== undefined &&
              rawManualList.startNum === openList.lastManualNum + 1));
        const manualList = canAcceptManualList ? rawManualList : null;
        if (manualList) {
          const syntheticNumId = `manual-${manualList.kind}`;
          const isConsecutiveManualNumber =
            manualList.kind !== 'ol' ||
            (openList !== null &&
              openList.numId === syntheticNumId &&
              openList.lastManualNum !== undefined &&
              manualList.startNum === openList.lastManualNum + 1);

          const effectiveLeftCm = indLeft && indLeft > 0 ? twipsToCm(indLeft) : undefined;
          const effectiveHangingCm = indHanging && indHanging > 0 ? twipsToCm(indHanging) : undefined;
          const effectiveLeftTwips = indLeft && indLeft > 0 ? Math.round(indLeft) : undefined;
          const effectiveHangingTwips = indHanging && indHanging > 0 ? Math.round(indHanging) : undefined;

          if (
            !openList ||
            openList.tag !== manualList.kind ||
            openList.numId !== syntheticNumId ||
            !isConsecutiveManualNumber
          ) {
            flushOpenList(activeSectionIdx);
            openList = {
              tag: manualList.kind,
              numId: syntheticNumId,
              ilvl: 0,
              start:
                manualList.kind === 'ol' && manualList.startNum && manualList.startNum > 1
                  ? manualList.startNum
                  : undefined,
              leftCm: effectiveLeftCm,
              hangingCm: effectiveHangingCm,
              leftTwips: effectiveLeftTwips,
              hangingTwips: effectiveHangingTwips,
              lastManualNum: manualList.startNum,
              singleItemFallbackHtml:
                manualList.kind === 'ol' && manualList.startNum === 1
                  ? buildPlainParagraphHtml()
                  : undefined,
              items: [],
            };
          } else {
            openList.lastManualNum = manualList.startNum;
          }
          const liStyles: string[] = [];
          if (jc) liStyles.push(`text-align:${jc}`);
          if (
            styleDef?.sizeHalfPt &&
            styleDef.sizeHalfPt >= 12 &&
            Math.abs(styleDef.sizeHalfPt - baseDefaultHalfPt) >= 1
          ) {
            liStyles.push(`font-size:${styleDef.sizeHalfPt / 2}pt`);
          }
          if (indRight && indRight > 0) liStyles.push(`margin-right:${twipsToCm(indRight)}cm`);
          liStyles.push(...buildSpacingCss());
          const liStyleAttr = liStyles.length > 0 ? ` style="${liStyles.join(';')}"` : '';
          openList.items.push(`<li${liStyleAttr}${tabStopsAttr}${pageBreakBeforeAttr}>${manualList.contentHtml}</li>`);
        } else {
          flushOpenList(activeSectionIdx);
          sectionBuckets[activeSectionIdx]?.blocks.push(buildPlainParagraphHtml());
        }
      }
    } else if (
      !hasPageBreakBefore &&
      leadingBreaks.length === 0 &&
      trailingBreaks.length === 0 &&
      !hadSuppressedPageField &&
      textBoxes.length === 0
    ) {
      // Preserve explicit empty <w:p/> spacer paragraphs (e.g. Cover, Pengesahan, signature blocks).
      flushOpenList(activeSectionIdx);
      const spacerStyles: string[] = [...buildSpacingCss()];
      if (effectiveBorderCss.length > 0) spacerStyles.push(...effectiveBorderCss);
      if (pShadingHex && pShadingHex !== 'FFFFFF') spacerStyles.push(`background-color:#${pShadingHex}`);
      const spacerStyleAttr = spacerStyles.length > 0 ? ` style="${spacerStyles.join(';')}"` : '';
      sectionBuckets[activeSectionIdx]?.blocks.push(
        `<p class="no-indent empty-spacer"${spacerStyleAttr}><br/></p>`
      );
    }

    if (textBoxes.length > 0) {
      flushOpenList(activeSectionIdx);
      for (const tb of textBoxes) {
        sectionBuckets[activeSectionIdx]?.blocks.push(tb);
      }
    }

    for (const brType of trailingBreaks) {
      emitBreakMarker(brType);
    }

    if (inlineSect && activeSectionIdx + 1 < sectionBuckets.length) {
      flushOpenList(activeSectionIdx);
      activeSectionIdx += 1;
    }
  };

  for (const child of bodyChildren) {
    processBodyChild(child);
  }
  flushOpenList(activeSectionIdx);

  // Assemble HTML across Word sections, preserving per-section mixed columns, orientation, margins, and continuous/nextPage breaks.
  const nonEmptyBuckets = sectionBuckets.filter((b) => b.blocks.length > 0);
  const firstBucketPr = nonEmptyBuckets[0]?.pr;
  const marginsDiffer = (
    a: ParsedSectionPr['marginsCm'],
    b: ParsedSectionPr['marginsCm']
  ): boolean =>
    Math.abs(a.top - b.top) > 0.05 ||
    Math.abs(a.right - b.right) > 0.05 ||
    Math.abs(a.bottom - b.bottom) > 0.05 ||
    Math.abs(a.left - b.left) > 0.05;

  const pageSizeDiffers = (a: ParsedSectionPr, b: ParsedSectionPr): boolean => {
    const aShort = Math.min(a.widthTwips, a.heightTwips);
    const aLong = Math.max(a.widthTwips, a.heightTwips);
    const bShort = Math.min(b.widthTwips, b.heightTwips);
    const bLong = Math.max(b.widthTwips, b.heightTwips);
    return Math.abs(aShort - bShort) > 35 || Math.abs(aLong - bLong) > 35;
  };

  const hasDistinctSectionLayouts =
    nonEmptyBuckets.length > 1 &&
    nonEmptyBuckets.some(
      (b, idx) =>
        idx > 0 &&
        (b.pr.columns !== firstBucketPr.columns ||
          b.pr.orientation !== firstBucketPr.orientation ||
          marginsDiffer(b.pr.marginsCm, firstBucketPr.marginsCm) ||
          pageSizeDiffers(b.pr, firstBucketPr) ||
          b.pr.pgNumFmt !== firstBucketPr.pgNumFmt ||
          b.pr.pgNumStart !== undefined ||
          b.pr.titlePg !== firstBucketPr.titlePg ||
          b.pr.sectionType === 'continuous')
    );

  const hasTwoColSection = sectionsPr.some((s) => s.columns >= 2);
  const hasOneColSection = sectionsPr.some((s) => s.columns === 1);
  const hasMultiColumnTransition = hasTwoColSection && hasOneColSection;

  const assembledHtmlParts: string[] = [];
  if (hasDistinctSectionLayouts) {
    nonEmptyBuckets.forEach((bucket, bIdx) => {
      const chunkHtml = bucket.blocks.join('');
      const breakAttr =
        bIdx === 0 ? '' : bucket.pr.sectionType === 'continuous' ? 'continuous' : 'nextPage';
      const marginsAttr = `${bucket.pr.marginsCm.top},${bucket.pr.marginsCm.right},${bucket.pr.marginsCm.bottom},${bucket.pr.marginsCm.left}`;
      const portraitW = Math.min(bucket.pr.widthTwips, bucket.pr.heightTwips);
      const portraitH = Math.max(bucket.pr.widthTwips, bucket.pr.heightTwips);
      const pgNumFmt = normalizeOoxmlPgNumFmt(bucket.pr.pgNumFmt);
      const extraAttrs = [
        pgNumFmt ? `data-sect-pgnum-fmt="${pgNumFmt}"` : '',
        bucket.pr.pgNumStart !== undefined && Number.isFinite(bucket.pr.pgNumStart)
          ? `data-sect-pgnum-start="${Math.floor(bucket.pr.pgNumStart)}"`
          : '',
        portraitW > 0 && portraitH > 0
          ? `data-sect-width-twips="${Math.round(portraitW)}" data-sect-height-twips="${Math.round(portraitH)}"`
          : '',
        bucket.pr.titlePg ? 'data-sect-title-pg="1"' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const extraAttrStr = extraAttrs ? ` ${extraAttrs}` : '';
      assembledHtmlParts.push(
        `<section class="ooxml-section-bucket" data-sect-cols="${bucket.pr.columns}" data-sect-col-space="${bucket.pr.columnSpaceTwips}" data-sect-col-sep="${bucket.pr.columnSep ? '1' : '0'}" data-sect-break="${breakAttr}" data-sect-orient="${bucket.pr.orientation}" data-sect-margins="${marginsAttr}"${extraAttrStr}>${chunkHtml}</section>`
      );
    });
  } else {
    for (const bucket of nonEmptyBuckets) {
      const chunkHtml = bucket.blocks.join('');
      if (
        assembledHtmlParts.length > 0 &&
        bucket.pr.sectionType !== 'continuous' &&
        !/<hr[^>]*class=["'][^"']*page-break-marker[^"']*["'][^>]*>\s*$/i.test(
          assembledHtmlParts[assembledHtmlParts.length - 1]
        ) &&
        !/^\s*<hr[^>]*class=["'][^"']*page-break-marker[^"']*["'][^>]*>/i.test(chunkHtml)
      ) {
        assembledHtmlParts.push('<hr class="page-break-marker" data-break-origin="section-nextpage"/>');
      }
      assembledHtmlParts.push(chunkHtml);
    }
  }

  // Pick primary section properties: when mixed layouts exist, use the first section as document base
  // while individual sections preserve their exact column/orientation/margin overrides via pageSetupOverride.
  const primarySection = hasDistinctSectionLayouts
    ? nonEmptyBuckets[0].pr
    : sectionsPr.find((s) => s.columns >= 2) ||
      sectionsPr[sectionsPr.length - 1] ||
      sectionsPr[0];

  const hasRoman = sectionsPr.some((s) => /roman/i.test(s.pgNumFmt));
  const hasDecimal = sectionsPr.some((s) => /decimal/i.test(s.pgNumFmt));
  const pageNumberingScheme: PageNumberingScheme =
    hasRoman && hasDecimal ? 'academic' : hasRoman ? 'roman' : 'arabic';

  let dominantFont = styleInfo.defaultFont;
  if (!dominantFont && runFontCounts.size > 0) {
    dominantFont = Array.from(runFontCounts.entries()).sort((a, b) => b[1] - a[1])[0][0];
  }

  const baseCols = hasDistinctSectionLayouts
    ? primarySection.columns || 1
    : Math.max(1, ...sectionsPr.map((s) => s.columns || 1));
  const multiColSections = sectionsPr.filter((s) => (s.columns || 1) > 1);
  const importedColumnSep =
    multiColSections.length > 0 ? multiColSections.some((s) => s.columnSep) : undefined;
  const inferredPrimaryPaper = inferPaperSize(primarySection.widthTwips, primarySection.heightTwips);
  const hasCustomPrimaryPaper = isCustomPaperDimensions(
    primarySection.widthTwips,
    primarySection.heightTwips,
    inferredPrimaryPaper
  );
  const pageSetup: Partial<PageSetupConfig> = {
    paperSize: inferredPrimaryPaper,
    ...(hasCustomPrimaryPaper
      ? {
          customWidthTwips: Math.round(Math.min(primarySection.widthTwips, primarySection.heightTwips)),
          customHeightTwips: Math.round(Math.max(primarySection.widthTwips, primarySection.heightTwips)),
        }
      : {}),
    orientation: primarySection.orientation,
    margins: primarySection.marginsCm,
    headerDistanceCm: primarySection.headerDistanceCm,
    footerDistanceCm: primarySection.footerDistanceCm,
    columns: (baseCols >= 3 ? 3 : baseCols === 2 ? 2 : 1) as ColumnLayout,
    ...(importedColumnSep !== undefined ? { columnSep: importedColumnSep } : {}),
    pageNumberingScheme,
    pageBorder: primarySection.pageBorder,
    showLineNumbers: sectionsPr.some((s) => s.hasLineNumbers),
    paragraphSpacingAfterPt: effectiveDefaultAfterPt,
    paragraphFirstLineIndentCm:
      styleInfo.defaultFirstLineCm !== undefined ? clamp(styleInfo.defaultFirstLineCm, 0, 5) : 0,
  };

  if (dominantFont) pageSetup.defaultFontFamily = dominantFont;
  if (styleInfo.defaultSizePt) {
    pageSetup.defaultFontSizePt = clamp(Math.round(styleInfo.defaultSizePt * 2) / 2, 9, 16);
  }
  if (effectiveDefaultLineSpacing !== undefined) {
    pageSetup.defaultLineSpacing = clamp(effectiveDefaultLineSpacing, 1, 2.5);
  }
  if (styleInfo.defaultBeforePt !== undefined) {
    pageSetup.paragraphSpacingBeforePt = clamp(styleInfo.defaultBeforePt, 0, 24);
  }

  return {
    html: assembledHtmlParts.join(''),
    meta: {
      pageSetup,
      headerText,
      footerText,
      author,
      docTitle,
      hasTitlePg: sectionsPr.some((s) => s.titlePg),
      sectionsPr,
      hasMultiColumnTransition,
      footnotes: Object.keys(collectedFootnotes).length > 0 ? collectedFootnotes : undefined,
    },
  };
}

export function isTocEntryLine(text: string): boolean {
  const clean = text.trim();
  if (!clean) return false;
  if (/(?:\.{2,}|\u2026|\t)\s*(?:[ivxlcdm]+|\d+)\s*$/i.test(clean)) return true;
  // Also catch Word/old-export TOC rows where trailing page number(s) follow text directly (e.g. "1.1 Latar belakang masalah 4" or "3.8 ...13" or "4   6").
  if (/^(?:BAB\s+[IVXLCDM0-9]+\b|\d+\.\d+\s+|KATA PENGANTAR|DAFTAR ISI|DAFTAR PUSTAKA)/i.test(clean)) {
    if (/(?:\s+\d{1,3}){1,2}\s*$/.test(clean) && !/\b(?:19|20)\d{2}\s*$/.test(clean)) {
      return true;
    }
    if (/[a-zA-Z]\d{1,2}\s*$/.test(clean)) {
      return true;
    }
  }
  return false;
}

function isAuthenticCoverContent(html: string, title = ''): boolean {
  const text = `${title} ${stripHtml(html)}`.toUpperCase();
  if (isSyntheticPlaceholderCover({ id: '', title, kind: 'cover', region: 'cover', contentHtml: html, removable: false })) {
    return false;
  }
  const hasCoverType = /\b(MAKALAH|SKRIPSI|TESIS|DISERTASI|PROPOSAL|LAPORAN|TUGAS\s+AKHIR)\b/.test(text);
  const hasUniOrAuthor = /\b(UNIVERSITAS|FAKULTAS|PROGRAM STUDI|PRODI|DI\s*SUSUN\s*OLEH|DISUSUN\s*OLEH|KELOMPOK\s*\d+|OLEH\s*:|INSTITUT|POLITEKNIK|NIM|NPM)\b/.test(text);
  const hasMultiAuthorList = (text.match(/\b(?:NIM|NPM)\b/g) || []).length >= 2;
  return (hasCoverType && hasUniOrAuthor) || hasMultiAuthorList;
}

function stripTrailingSyntheticSignatureFromPreface(html: string): string {
  const plain = stripHtml(html);
  // If the preface already contains an authentic closing signature ("Penyusun"), strip a duplicate trailing synthetic "Penulis," block.
  if (/\bPenyusun\b/i.test(plain) && /\bPenulis,?\b/i.test(plain)) {
    return html
      .replace(/<p[^>]*>\s*[A-Z][a-z]+,\s*\d{1,2}\s+[A-Z][a-z]+\s+\d{4}\s*<\/p>\s*(?=<p[^>]*>\s*(?:<strong>)?\s*Penulis,?\s*(?:<\/strong>)?\s*<\/p>)/gi, '')
      .replace(/<p[^>]*>\s*(?:<strong>)?\s*Penulis,?\s*(?:<\/strong>)?\s*<\/p>\s*$/gi, '');
  }
  return html;
}

function isStandaloneBabLabel(text: string): boolean {
  const clean = text.trim().replace(/^\d+\.\s+/, '');
  return /^BAB\s+[IVXLCDM0-9]+\s*$/i.test(clean) || /^CHAPTER\s+[IVXLCDM0-9]+\s*$/i.test(clean);
}

function isBabHeadingText(text: string): boolean {
  const clean = text.trim();
  if (!clean || clean.length > 140 || isTocEntryLine(clean)) return false;
  return (
    /^BAB\s+[IVXLCDM0-9]+\b/i.test(clean) ||
    /^CHAPTER\s+[IVXLCDM0-9]+\b/i.test(clean) ||
    /^PART\s+[IVXLCDM0-9]+\b/i.test(clean) ||
    /^(DAFTAR PUSTAKA|REFERENSI|REFERENCES|BIBLIOGRAPHY|DAFTAR ISI|DAFTAR GAMBAR|DAFTAR TABEL|LEMBAR PERSETUJUAN|LEMBAR PENGESAHAN|ABSTRAK|ABSTRACT|KATA PENGANTAR|LAMPIRAN|APPENDIX)$/i.test(
      clean
    )
  );
}

function isSubbabHeadingText(text: string): boolean {
  const clean = text.trim();
  if (!clean || clean.length > 140 || isTocEntryLine(clean)) return false;
  return /^\d+\.\d+(\.\d+)?\s+\S+/.test(clean);
}

function isSyntheticPlaceholderCover(sec: DocSection): boolean {
  const bodyUpper = stripHtml(sec.contentHtml).toUpperCase();
  const titleUpper = (sec.title || '').toUpperCase();
  const text = `${titleUpper} ${bodyUpper}`;
  const hasSyntheticMarker =
    text.includes('DOKUMEN IMPOR') ||
    text.includes('UNIVERSITAS NUSANTARA TEKNOLOGI') ||
    text.includes('210411100142') ||
    /DISUSUN OLEH\s*:?\s*USER\b/.test(text);
  return hasSyntheticMarker;
}

export function deduplicateImportedFrontMatter(
  sections: DocSection[],
  preserveExactOrder = false
): DocSection[] {
  if (preserveExactOrder || sections.length <= 1) return sections;
  let cleaned = [...sections];

  // 1. Reclassify authentic cover blocks that were captured as an untitled initial body section or standalone "MAKALAH" bab.
  cleaned = cleaned.map((sec, idx) => {
    if (
      sec.kind !== 'cover' &&
      !isBabHeadingText(sec.title) &&
      isAuthenticCoverContent(sec.contentHtml, sec.title)
    ) {
      const hasHeadingInside = /<h1/i.test(sec.contentHtml) || stripHtml(sec.contentHtml).toUpperCase().includes(sec.title.toUpperCase());
      const fullCoverHtml = hasHeadingInside
        ? sec.contentHtml
        : `<p class="no-indent" style="text-align:center;"><strong>${escapeHtml(sec.title)}</strong></p>${sec.contentHtml}`;
      return {
        ...sec,
        id: `cover-authentic-${idx}`,
        title: 'HALAMAN SAMPUL (COVER)',
        kind: 'cover' as const,
        region: 'cover' as const,
        contentHtml: fullCoverHtml,
        manualOverride: true,
        removable: false,
      };
    }
    return sec;
  });

  // 2. Drop leading synthetic placeholder cover(s) from prior exports.
  while (cleaned.length > 1 && isSyntheticPlaceholderCover(cleaned[0])) {
    cleaned.shift();
  }
  cleaned = cleaned.filter((s) => !isSyntheticPlaceholderCover(s));

  // 3. Drop ghost TOC-as-heading sections (empty content whose title ends with a page number like "1.1 Latar belakang masalah 4").
  cleaned = cleaned.filter((s) => {
    if (s.kind === 'subbab' || s.kind === 'bab') {
      const bodyLen = stripHtml(s.contentHtml).trim().length;
      if (bodyLen === 0 && isTocEntryLine(s.title)) {
        return false;
      }
      if (s.kind === 'bab' && bodyLen === 0 && /^BAB\s+[IVXLCDM0-9]+/i.test(s.title)) {
        const hasChildren = cleaned.some((c) => c.parentId === s.id && stripHtml(c.contentHtml).trim().length > 0);
        const hasAnyRealNext = cleaned.some(
          (other) => other.id !== s.id && other.title.toUpperCase().startsWith(s.title.toUpperCase().replace(/\s+\d+$/, '')) && (stripHtml(other.contentHtml).trim().length > 0 || cleaned.some((c) => c.parentId === other.id && stripHtml(c.contentHtml).trim().length > 0))
        );
        if (!hasChildren && hasAnyRealNext) return false;
      }
    }
    return true;
  });

  // 4. Deduplicate repeated Cover sections, preferring the authentic cover, and move it to the very front.
  const coverIndices = cleaned
    .map((s, idx) => (s.kind === 'cover' || /^HALAMAN SAMPUL|^COVER$/i.test(s.title) ? idx : -1))
    .filter((idx) => idx >= 0);
  if (coverIndices.length > 0) {
    const keepIdx =
      coverIndices.find((idx) => !isSyntheticPlaceholderCover(cleaned[idx])) ??
      coverIndices[coverIndices.length - 1];
    const keptCover = {
      ...cleaned[keepIdx],
      kind: 'cover' as const,
      region: 'cover' as const,
      manualOverride: true,
      removable: false,
    };
    const dropSet = new Set(coverIndices);
    cleaned = [keptCover, ...cleaned.filter((_, idx) => !dropSet.has(idx))];
  }

  // 5. Deduplicate Kata Pengantar (strip trailing synthetic signature) and Daftar Isi (keep 1 clean auto TOC).
  const prefaceIndices = cleaned
    .map((s, idx) => (s.kind === 'kata_pengantar' || /^KATA PENGANTAR$/i.test(s.title.trim()) ? idx : -1))
    .filter((idx) => idx >= 0);
  if (prefaceIndices.length > 0) {
    const keepIdx = prefaceIndices.reduce((best, idx) =>
      stripHtml(cleaned[idx].contentHtml).length >= stripHtml(cleaned[best].contentHtml).length ? idx : best
    , prefaceIndices[0]);
    cleaned[keepIdx] = {
      ...cleaned[keepIdx],
      contentHtml: stripTrailingSyntheticSignatureFromPreface(cleaned[keepIdx].contentHtml),
    };
    const dropSet = new Set(prefaceIndices.filter((idx) => idx !== keepIdx));
    cleaned = cleaned.filter((_, idx) => !dropSet.has(idx));
  }

  const tocIndices = cleaned
    .map((s, idx) => (s.kind === 'daftar_isi' || /^DAFTAR ISI$/i.test(s.title.trim()) ? idx : -1))
    .filter((idx) => idx >= 0);
  if (tocIndices.length > 1) {
    const keepIdx = tocIndices[0];
    const dropSet = new Set(tocIndices.filter((idx) => idx !== keepIdx));
    cleaned = cleaned.filter((_, idx) => !dropSet.has(idx));
  }
  cleaned = cleaned.map((s) => (s.kind === 'daftar_isi' ? { ...s, contentHtml: '' } : s));

  // 6. Ensure front-matter sections (cover -> kata_pengantar -> daftar_isi) stay in clean order before body.
  const covers = cleaned.filter((s) => s.region === 'cover');
  const fronts = cleaned.filter((s) => s.region === 'front');
  let bodies = cleaned.filter((s) => s.region === 'body');

  // Drop leaked TOC-as-BAB blocks that precede the authentic BAB I (with real sub-babs/content).
  const babOneIndices = bodies
    .map((s, idx) => (s.kind === 'bab' && /^BAB\s+(?:I|1)\b/i.test(s.title) ? idx : -1))
    .filter((idx) => idx >= 0);
  if (babOneIndices.length > 0) {
    // Pick the authentic BAB I (prefer one that owns child sub-babs or substantial text).
    const realBabOneIdx =
      babOneIndices.find((idx) => {
        const babId = bodies[idx].id;
        const hasSubs = bodies.some((c) => c.parentId === babId && stripHtml(c.contentHtml).length > 100);
        return hasSubs || stripHtml(bodies[idx].contentHtml).length > 350;
      }) ?? babOneIndices[babOneIndices.length - 1];

    if (realBabOneIdx > 0) {
      // Drop leaked TOC fragments before the authentic BAB I (e.g. stray BAB III or old exported TOC BAB I..IV).
      bodies = bodies.filter((s, idx) => {
        if (idx >= realBabOneIdx) return true;
        if (s.kind === 'bab' && /^BAB\s+[IVXLCDM0-9]+/i.test(s.title)) return false;
        if (s.kind === 'subbab') return false;
        return stripHtml(s.contentHtml).length > 350;
      });
    }
  }

  // Remove orphaned subbabs whose parentId was dropped during deduplication.
  const validBabIds = new Set(bodies.filter((s) => s.kind === 'bab').map((s) => s.id));
  const cleanBodies = bodies.filter((s) => s.kind !== 'subbab' || (s.parentId && validBabIds.has(s.parentId)));

  return [...covers, ...fronts, ...cleanBodies];
}

function extractHeadingTextWithLineBreaks(el: HTMLElement): string {
  const withSentinel = (el.innerHTML || '').replace(/<br\b[^>]*>/gi, '\n');
  return withSentinel
    .split('\n')
    .map((line) => stripHtml(line).trim())
    .filter(Boolean)
    .join('\n');
}

export function splitHtmlIntoSections(
  html: string,
  fallbackTitle: string,
  isWordImport = false
): DocSection[] {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(`<div>${html}</div>`, 'text/html');
  const root = parsed.body.firstElementChild;
  if (!root) {
    return [
      {
        id: 'bab-1',
        title: isWordImport ? fallbackTitle : fallbackTitle.toUpperCase(),
        kind: 'bab',
        region: 'body',
        contentHtml: html || '<p><br/></p>',
        removable: true,
        ...(isWordImport ? { preserveOriginalStyle: true } : {}),
      },
    ];
  }

  const sections: DocSection[] = [];
  let currentSection: DocSection | null = null;
  let currentBabId: string | undefined;
  let babCounter = 0;
  let subCounter = 0;

  const ensureBodySection = (customTitle?: string) => {
    if (!currentSection) {
      babCounter += 1;
      currentSection = {
        id: `bab-import-${babCounter}`,
        title:
          customTitle ||
          (babCounter === 1
            ? isWordImport
              ? fallbackTitle
              : fallbackTitle.toUpperCase()
            : `BAB ${babCounter}`),
        kind: 'bab',
        region: 'body',
        contentHtml: '',
        removable: true,
        ...(isWordImport ? { preserveOriginalStyle: true, headingInContent: true } : {}),
      };
      currentBabId = currentSection.id;
      sections.push(currentSection);
    }
    return currentSection;
  };

  const nodes = Array.from(root.childNodes);
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = (node.textContent || '').trim();
      if (txt) {
        const target = ensureBodySection();
        target.contentHtml += `<p class="no-indent">${escapeHtml(txt)}</p>`;
      }
      continue;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) continue;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    const plainText = stripHtml(el.innerHTML).trim();
    const isEmptySpacer =
      tag === 'p' &&
      !plainText &&
      !el.querySelector('img, table, hr') &&
      (el.classList.contains('empty-spacer') || Boolean(el.querySelector('br')));

    if (isEmptySpacer) {
      // Preserve intentional vertical blank spacer lines inside active sections (including imported Daftar Isi).
      if (currentSection && (isWordImport || currentSection.kind !== 'daftar_isi')) {
        const spacerStyle = el.getAttribute('style');
        const styleAttr = spacerStyle ? ` style="${spacerStyle}"` : '';
        currentSection.contentHtml += `<p class="no-indent empty-spacer"${styleAttr}><br/></p>`;
      }
      continue;
    }

    if (!plainText && !el.querySelector('img, table, hr') && tag !== 'hr' && tag !== 'table') continue;

    // Dedicated OOXML section bucket carrying explicit per-section columns, break type, orientation, and margins.
    if (tag === 'section' && el.classList.contains('ooxml-section-bucket')) {
      babCounter += 1;
      const colCount = Math.max(1, Number(el.getAttribute('data-sect-cols') || 1));
      const colSpaceTwips = Number(el.getAttribute('data-sect-col-space') || 720) || 720;
      const colSep = el.getAttribute('data-sect-col-sep') === '1';
      const rawBreak = (el.getAttribute('data-sect-break') || '').trim();
      const sectionBreakType: SectionPageSetupOverride['sectionBreakType'] =
        rawBreak === 'continuous' ? 'continuous' : rawBreak === 'nextPage' ? 'nextPage' : undefined;
      const rawOrient = (el.getAttribute('data-sect-orient') || '').trim().toLowerCase();
      const orientation: PageOrientation = rawOrient === 'landscape' ? 'landscape' : 'portrait';
      const rawMargins = (el.getAttribute('data-sect-margins') || '')
        .split(',')
        .map((n) => parseFloat(n));
      const marginsCm =
        rawMargins.length === 4 && rawMargins.every((n) => Number.isFinite(n) && n > 0)
          ? {
              top: rawMargins[0],
              right: rawMargins[1],
              bottom: rawMargins[2],
              left: rawMargins[3],
            }
          : undefined;
      const rawPgNumFmt = (el.getAttribute('data-sect-pgnum-fmt') || '').trim();
      const pageNumberFormat = normalizeOoxmlPgNumFmt(rawPgNumFmt);
      const rawPgNumStart = el.getAttribute('data-sect-pgnum-start');
      const parsedPgNumStart = rawPgNumStart !== null && rawPgNumStart !== '' ? Number(rawPgNumStart) : NaN;
      const pageNumberStart =
        Number.isFinite(parsedPgNumStart) && parsedPgNumStart >= 0 ? Math.floor(parsedPgNumStart) : undefined;
      const parsedWidthTwips = Number(el.getAttribute('data-sect-width-twips') || 0);
      const parsedHeightTwips = Number(el.getAttribute('data-sect-height-twips') || 0);
      const titlePage = el.getAttribute('data-sect-title-pg') === '1' ? true : undefined;
      const pageSetupOverride: SectionPageSetupOverride = {
        columnCount: colCount,
        columnSpaceTwips: colSpaceTwips,
        ...(colCount > 1 ? { columnSep: colSep } : colSep ? { columnSep: true } : {}),
        ...(sectionBreakType ? { sectionBreakType } : {}),
        orientation,
        ...(marginsCm ? { marginsCm } : {}),
        ...(parsedWidthTwips > 0 && parsedHeightTwips > 0
          ? { pageWidthTwips: Math.round(parsedWidthTwips), pageHeightTwips: Math.round(parsedHeightTwips) }
          : {}),
        ...(pageNumberFormat ? { pageNumberFormat } : {}),
        ...(pageNumberStart !== undefined ? { pageNumberStart } : {}),
        ...(titlePage ? { titlePage } : {}),
      };
      const firstHeadingEl = el.querySelector('h1, h2, h3') as HTMLElement | null;
      const derivedLabel =
        (firstHeadingEl ? stripHtml(firstHeadingEl.innerHTML).trim() : '') ||
        plainText.slice(0, 48).trim() ||
        `Bagian ${babCounter}`;
      currentSection = {
        id: `sect-import-${babCounter}`,
        title: derivedLabel,
        kind: 'bab',
        region: 'body',
        contentHtml: el.innerHTML,
        headingInContent: true,
        preserveOriginalStyle: true,
        pageSetupOverride,
        removable: true,
      };
      currentBabId = currentSection.id;
      sections.push(currentSection);
      continue;
    }

    // Leading 1-column Kop / Exam Header block becomes its own dedicated top bab section.
    // Always keep headingInContent: true so synthetic sidebar labels never print into the document or DOCX export.
    if (tag === 'div' && el.classList.contains('exam-header-block')) {
      babCounter += 1;
      currentSection = {
        id: `kop-import-${babCounter}`,
        title: 'KOP & HEADER DOKUMEN',
        kind: 'bab',
        region: 'body',
        contentHtml: el.outerHTML,
        headingInContent: true,
        preserveOriginalStyle: isWordImport || undefined,
        removable: true,
      };
      currentBabId = currentSection.id;
      sections.push(currentSection);
      continue;
    }

    if (tag === 'div' && el.classList.contains('column-span-all')) {
      babCounter += 1;
      currentSection = {
        id: `bagian-import-${babCounter}`,
        title: `BAGIAN ${babCounter} (1 KOLOM)`,
        kind: 'bab',
        region: 'body',
        contentHtml: el.outerHTML,
        headingInContent: true,
        preserveOriginalStyle: isWordImport || undefined,
        removable: true,
      };
      currentBabId = currentSection.id;
      sections.push(currentSection);
      continue;
    }

    if (tag === 'h1' || (tag === 'p' && isBabHeadingText(plainText))) {
      let upper = plainText.toUpperCase();
      let originalHeadingText = extractHeadingTextWithLineBreaks(el) || plainText;
      const headingStyleCss = el.getAttribute('style') || undefined;
      if (isTocEntryLine(plainText) || plainText.length > 120) {
        if (isWordImport && currentSection?.kind === 'daftar_isi') {
          currentSection.contentHtml += el.outerHTML;
        } else if (!isTocEntryLine(plainText)) {
          const target = ensureBodySection();
          const { html: cleanBodyHtml } = stripLeadingIndentArtifactsFromHtml(el.innerHTML, {
            stripLeadingSpaces: true,
          });
          target.contentHtml += `<p>${cleanBodyHtml}</p>`;
        }
        continue;
      }

      // If we are inside an authentic cover block, keep institution/program lines (e.g. PROGRAM STUDI / FAKULTAS / UNIVERSITAS) inside the Cover!
      if (
        currentSection?.kind === 'cover' &&
        /^(PROGRAM STUDI|PRODI|FAKULTAS|UNIVERSITAS|INSTITUT|POLITEKNIK|JURUSAN)\b/i.test(upper)
      ) {
        const existingCoverLineStyle = el.getAttribute('style') || '';
        const coverLineStyles = [
          existingCoverLineStyle.replace(/;+$/, ''),
          !/\bcolor\s*:/i.test(existingCoverLineStyle) ? 'color:#000000' : '',
          !/\btext-align\s*:/i.test(existingCoverLineStyle) ? 'text-align:center' : '',
        ]
          .filter(Boolean)
          .join(';');
        currentSection.contentHtml += `<p class="no-indent" style="${coverLineStyles}"><strong>${el.innerHTML}</strong></p>`;
        continue;
      }

      // Recognize explicit cover title heading ("MAKALAH", "SKRIPSI", "PROPOSAL", "LAPORAN") so all following cover lines & logo stay unified!
      if (/^(MAKALAH|SKRIPSI|TESIS|DISERTASI|PROPOSAL|LAPORAN PRAKTIKUM|LAPORAN)$/i.test(upper)) {
        const existingStyle = el.getAttribute('style') || '';
        const coverHeadingStyles = [
          existingStyle.replace(/;+$/, ''),
          !/\bcolor\s*:/i.test(existingStyle) ? 'color:#000000' : '',
          !/\btext-align\s*:/i.test(existingStyle) ? 'text-align:center' : '',
          !/\bfont-size\s*:/i.test(existingStyle) ? 'font-size:14pt' : '',
          'font-weight:bold',
        ]
          .filter(Boolean)
          .join(';');
        currentSection = {
          id: `cover-import-${sections.length}`,
          title: 'HALAMAN SAMPUL (COVER)',
          kind: 'cover',
          region: 'cover',
          contentHtml: `<h1 style="${coverHeadingStyles}">${el.innerHTML}</h1>`,
          manualOverride: true,
          removable: false,
        };
        currentBabId = undefined;
        sections.push(currentSection);
        continue;
      }

      // While inside DAFTAR ISI on non-Word imports, ignore stray TOC lines until BAB I / front section.
      // For imported Word (.docx), keep the original TOC rows verbatim inside daftar_isi unless a real non-TOC heading starts.
      if (
        !isWordImport &&
        currentSection?.kind === 'daftar_isi' &&
        !/^(BAB\s+(?:I|1)\b|CHAPTER\s+(?:I|1)\b|DAFTAR GAMBAR|DAFTAR TABEL|KATA PENGANTAR|ABSTRAK|ABSTRACT|MAKALAH|SKRIPSI)/i.test(upper)
      ) {
        continue;
      }
      if (
        isWordImport &&
        currentSection?.kind === 'daftar_isi' &&
        isTocEntryLine(plainText)
      ) {
        currentSection.contentHtml += el.outerHTML;
        continue;
      }

      // Merge 2-line Bab headings (e.g. "BAB II" followed directly by "METODE KAJIAN") into a single Bab section, preserving exact original HTML & newline break.
      let initialHeadingHtml = el.outerHTML;
      if (isStandaloneBabLabel(upper)) {
        let peekIdx = i + 1;
        while (peekIdx < nodes.length) {
          const nextNode = nodes[peekIdx];
          if (nextNode.nodeType === Node.ELEMENT_NODE) {
            const nextEl = nextNode as HTMLElement;
            const nextTag = nextEl.tagName.toLowerCase();
            const nextPlain = stripHtml(nextEl.innerHTML).trim();
            if (!nextPlain && nextTag !== 'hr' && !nextEl.querySelector('img, table')) {
              peekIdx++;
              continue;
            }
            const canMergeSubtitle =
              Boolean(nextPlain) &&
              nextPlain.length <= 120 &&
              (nextTag === 'h1' || nextTag === 'h2' || nextTag === 'p') &&
              !isBabHeadingText(nextPlain) &&
              !isSubbabHeadingText(nextPlain) &&
              !/[.!?]$/.test(nextPlain) &&
              !nextEl.innerHTML.includes('data-footnote-id') &&
              !nextEl.querySelector('table, ul, ol, img');
            if (canMergeSubtitle) {
              const nextWithBreaks = extractHeadingTextWithLineBreaks(nextEl) || nextPlain;
              upper = `${upper} ${nextPlain.toUpperCase()}`;
              originalHeadingText = `${originalHeadingText}\n${nextWithBreaks}`;
              initialHeadingHtml += nextEl.outerHTML;
              i = peekIdx;
            }
            break;
          }
          peekIdx++;
        }
      }

      const stylePreserveProps = isWordImport
        ? { preserveOriginalStyle: true, headingInContent: true, headingStyleCss }
        : {};
      const tocPreserveProps = isWordImport
        ? { preserveOriginalStyle: true, headingInContent: true, manualOverride: true, headingStyleCss }
        : {};
      // For imported Word documents, if body content already appeared before Abstrak/Kata Pengantar/etc., keep it in body so it never jumps above the title.
      const hasBodySectionAlready = sections.some((s) => s.region === 'body');
      const frontRegion: DocSection['region'] = isWordImport && hasBodySectionAlready ? 'body' : 'front';

      if (/^LEMBAR PERSETUJUAN$/i.test(upper)) {
        currentSection = {
          id: `persetujuan-import-${sections.length}`,
          title: isWordImport ? originalHeadingText : 'LEMBAR PERSETUJUAN',
          kind: 'persetujuan',
          region: frontRegion,
          contentHtml: isWordImport ? initialHeadingHtml : '',
          manualOverride: true,
          removable: true,
          ...stylePreserveProps,
        };
        currentBabId = undefined;
        sections.push(currentSection);
        continue;
      }
      if (/^LEMBAR PENGESAHAN$/i.test(upper)) {
        currentSection = {
          id: `pengesahan-import-${sections.length}`,
          title: isWordImport ? originalHeadingText : 'LEMBAR PENGESAHAN',
          kind: 'pengesahan',
          region: frontRegion,
          contentHtml: isWordImport ? initialHeadingHtml : '',
          manualOverride: true,
          removable: true,
          ...stylePreserveProps,
        };
        currentBabId = undefined;
        sections.push(currentSection);
        continue;
      }
      if (/^DAFTAR ISI$/i.test(upper)) {
        currentSection = {
          id: `daftar-isi-import-${sections.length}`,
          title: isWordImport ? originalHeadingText : 'DAFTAR ISI',
          kind: 'daftar_isi',
          region: frontRegion,
          contentHtml: isWordImport ? initialHeadingHtml : '',
          removable: true,
          ...tocPreserveProps,
        };
        currentBabId = undefined;
        sections.push(currentSection);
        continue;
      }
      if (/^DAFTAR GAMBAR$/i.test(upper)) {
        currentSection = {
          id: `daftar-gambar-import-${sections.length}`,
          title: isWordImport ? originalHeadingText : 'DAFTAR GAMBAR',
          kind: 'daftar_gambar',
          region: frontRegion,
          contentHtml: isWordImport ? initialHeadingHtml : '',
          removable: true,
          ...tocPreserveProps,
        };
        currentBabId = undefined;
        sections.push(currentSection);
        continue;
      }
      if (/^DAFTAR TABEL$/i.test(upper)) {
        currentSection = {
          id: `daftar-tabel-import-${sections.length}`,
          title: isWordImport ? originalHeadingText : 'DAFTAR TABEL',
          kind: 'daftar_tabel',
          region: frontRegion,
          contentHtml: isWordImport ? initialHeadingHtml : '',
          removable: true,
          ...tocPreserveProps,
        };
        currentBabId = undefined;
        sections.push(currentSection);
        continue;
      }
      if (/^ABSTRAK$/i.test(upper)) {
        currentSection = {
          id: `abstrak-import-${sections.length}`,
          title: isWordImport ? originalHeadingText : 'ABSTRAK',
          kind: 'abstrak',
          region: frontRegion,
          contentHtml: isWordImport ? initialHeadingHtml : '',
          removable: true,
          ...stylePreserveProps,
        };
        currentBabId = undefined;
        sections.push(currentSection);
        continue;
      }
      if (/^ABSTRACT$/i.test(upper)) {
        currentSection = {
          id: `abstract-import-${sections.length}`,
          title: isWordImport ? originalHeadingText : 'ABSTRACT',
          kind: 'abstract',
          region: frontRegion,
          contentHtml: isWordImport ? initialHeadingHtml : '',
          removable: true,
          ...stylePreserveProps,
        };
        currentBabId = undefined;
        sections.push(currentSection);
        continue;
      }
      if (/^KATA PENGANTAR$/i.test(upper)) {
        currentSection = {
          id: `kata-pengantar-import-${sections.length}`,
          title: isWordImport ? originalHeadingText : 'KATA PENGANTAR',
          kind: 'kata_pengantar',
          region: frontRegion,
          contentHtml: isWordImport ? initialHeadingHtml : '',
          manualOverride: true,
          removable: true,
          ...stylePreserveProps,
        };
        currentBabId = undefined;
        sections.push(currentSection);
        continue;
      }
      if (/^(DAFTAR PUSTAKA|REFERENSI|REFERENCES|BIBLIOGRAPHY)$/i.test(upper)) {
        currentSection = {
          id: `daftar-pustaka-import-${sections.length}`,
          title: isWordImport ? originalHeadingText : upper,
          kind: 'daftar_pustaka',
          region: 'body',
          contentHtml: isWordImport ? initialHeadingHtml : '',
          manualOverride: true,
          removable: true,
          ...stylePreserveProps,
        };
        currentBabId = undefined;
        sections.push(currentSection);
        continue;
      }

      babCounter += 1;
      currentSection = {
        id: `bab-import-${babCounter}`,
        title: isWordImport ? originalHeadingText : upper,
        kind: 'bab',
        region: 'body',
        contentHtml: isWordImport ? initialHeadingHtml : '',
        removable: true,
        ...stylePreserveProps,
      };
      currentBabId = currentSection.id;
      sections.push(currentSection);
      continue;
    }

    if ((tag === 'h2' || (tag === 'p' && isSubbabHeadingText(plainText))) && currentBabId) {
      if (isTocEntryLine(plainText) || plainText.length > 120) {
        const target = ensureBodySection();
        if (!isTocEntryLine(plainText)) {
          const { html: cleanBodyHtml } = stripLeadingIndentArtifactsFromHtml(el.innerHTML, {
            stripLeadingSpaces: true,
          });
          target.contentHtml += `<p>${cleanBodyHtml}</p>`;
        }
        continue;
      }
      subCounter += 1;
      currentSection = {
        id: `subbab-import-${subCounter}`,
        title: extractHeadingTextWithLineBreaks(el) || plainText,
        kind: 'subbab',
        region: 'body',
        parentId: currentBabId,
        contentHtml: isWordImport ? el.outerHTML : '',
        removable: true,
        ...(isWordImport
          ? {
              preserveOriginalStyle: true,
              headingInContent: true,
              headingStyleCss: el.getAttribute('style') || undefined,
            }
          : {}),
      };
      sections.push(currentSection);
      continue;
    }

    // Never allow stray isolated lowercase Roman page numbers (e.g. "i", "ii") leaked at Cover/front boundaries into body HTML.
    if (
      isWordImport &&
      tag === 'p' &&
      /^(?:i|ii|iii|iv|v|vi|vii|viii|ix|x)$/i.test(plainText) &&
      (!currentSection || currentSection.kind === 'cover' || currentSection.region === 'front')
    ) {
      continue;
    }

    // If current section is an exam-header-block and a 2-col body element follows, attach it as a child subbab.
    // Always keep headingInContent: true so the sidebar label "ISI DOKUMEN (2 KOLOM)" never renders or exports as document text.
    if (currentSection && /exam-header-block/i.test(currentSection.contentHtml) && currentBabId) {
      subCounter += 1;
      currentSection = {
        id: `subbab-import-${subCounter}`,
        title: 'ISI DOKUMEN (2 KOLOM)',
        kind: 'subbab',
        region: 'body',
        parentId: currentBabId,
        contentHtml: '',
        headingInContent: true,
        preserveOriginalStyle: isWordImport || undefined,
        removable: true,
      };
      sections.push(currentSection);
    }

    const target = ensureBodySection();
    if (tag === 'table') {
      el.classList.add('academic-table');
      target.contentHtml += el.outerHTML;
    } else if (tag === 'p') {
      target.contentHtml += normalizeParagraphFirstLineHtml(el, target.kind, isWordImport);
    } else {
      target.contentHtml += el.outerHTML;
    }
  }

  if (sections.length === 0) {
    sections.push({
      id: 'bab-import-1',
      title: isWordImport ? fallbackTitle : fallbackTitle.toUpperCase(),
      kind: 'bab',
      region: 'body',
      contentHtml: '<p><br/></p>',
      ...(isWordImport ? { preserveOriginalStyle: true, headingInContent: true } : {}),
      removable: true,
    });
  }

  return deduplicateImportedFrontMatter(sections, isWordImport);
}

function buildDocumentFromParsedSections(
  title: string,
  parsedSections: DocSection[],
  _includeAcademicFront: boolean,
  openXmlMeta?: OpenXmlMetadata
): AwanDocument {
  const base = createDocumentFromTemplate('kosong');
  // Preserve exact 1:1 imported top-to-bottom order without reordering or injecting dummy Cover/TOC/front sections.
  const sections = deduplicateImportedFrontMatter(parsedSections, Boolean(openXmlMeta));
  const looksLikeAcademic =
    sections.some((s) => s.region === 'front') ||
    openXmlMeta?.pageSetup.pageNumberingScheme === 'academic';

  const mergedPageSetup: PageSetupConfig = {
    ...DEFAULT_PAGE_SETUP_CONFIG,
    // Imported Word documents default to pure #000000 black headings unless the original XML explicitly sets a color.
    docAccentColor: 'classic-black',
    pageNumberingScheme: looksLikeAcademic ? 'academic' : 'arabic',
    ...(openXmlMeta ? { paragraphFirstLineIndentCm: 0 } : {}),
    ...(openXmlMeta?.pageSetup || {}),
    margins: {
      top: openXmlMeta?.pageSetup.margins?.top ?? 3,
      left: openXmlMeta?.pageSetup.margins?.left ?? 3,
      bottom: openXmlMeta?.pageSetup.margins?.bottom ?? 3,
      right: openXmlMeta?.pageSetup.margins?.right ?? 3,
    },
  };

  const resolvedTitle = openXmlMeta?.docTitle || title;

  return {
    ...base,
    id: `doc-import-${Date.now()}`,
    templateKind: openXmlMeta?.hasMultiColumnTransition ? 'soal_ujian' : 'kosong',
    importedFromWord: Boolean(openXmlMeta),
    updatedAt: new Date().toISOString(),
    metadata: {
      ...base.metadata,
      projectTitle: resolvedTitle,
      documentTitle: resolvedTitle,
      documentType: '',
      purposeStatement: '',
      authorName: openXmlMeta?.author || '',
      nim: '',
      studyProgram: '',
      faculty: '',
      university: '',
      city: '',
      year: '',
      approvalDate: '',
    },
    pageSetup: mergedPageSetup,
    headerText: openXmlMeta?.headerText || '',
    footerText: openXmlMeta?.footerText || '',
    footnotes: openXmlMeta?.footnotes,
    sections: sections.length > 0 ? sections : base.sections,
  };
}

function markdownInlineToHtml(raw: string): string {
  return escapeHtml(raw)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
    );
}

function markdownToHtml(mdText: string): string {
  const lines = mdText.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      out.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      out.push('</ol>');
      inOl = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeLists();
      continue;
    }
    if (/^---+$/.test(line)) {
      closeLists();
      continue;
    }

    const h1 = line.match(/^#\s+(.+)$/);
    if (h1) {
      closeLists();
      out.push(`<h1>${markdownInlineToHtml(h1[1])}</h1>`);
      continue;
    }
    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) {
      closeLists();
      const titleText = h2[1].trim();
      const tag = isBabHeadingText(titleText) ? 'h1' : 'h2';
      out.push(`<${tag}>${markdownInlineToHtml(titleText)}</${tag}>`);
      continue;
    }
    const h3 = line.match(/^###\s+(.+)$/);
    if (h3) {
      closeLists();
      out.push(`<h2>${markdownInlineToHtml(h3[1])}</h2>`);
      continue;
    }
    const quote = line.match(/^>\s+(.+)$/);
    if (quote) {
      closeLists();
      out.push(`<blockquote><p>${markdownInlineToHtml(quote[1])}</p></blockquote>`);
      continue;
    }
    const ul = line.match(/^[-*•]\s+(.+)$/);
    if (ul) {
      if (inOl) {
        out.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        out.push('<ul>');
        inUl = true;
      }
      out.push(`<li>${markdownInlineToHtml(ul[1])}</li>`);
      continue;
    }
    const ol = line.match(/^\d+\.\s+(.+)$/);
    if (ol) {
      if (inUl) {
        out.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        out.push('<ol>');
        inOl = true;
      }
      out.push(`<li>${markdownInlineToHtml(ol[1])}</li>`);
      continue;
    }

    closeLists();
    out.push(`<p>${markdownInlineToHtml(line)}</p>`);
  }

  closeLists();
  return out.join('');
}

function plainTextToHtml(text: string): string {
  const blocks = text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks
    .map((block) => {
      if (isBabHeadingText(block)) {
        return `<h1>${escapeHtml(block)}</h1>`;
      }
      if (isSubbabHeadingText(block)) {
        return `<h2>${escapeHtml(block)}</h2>`;
      }
      return `<p>${escapeHtml(block).replace(/\n/g, '<br/>')}</p>`;
    })
    .join('');
}

export function normalizeImportedProjectJson(rawJson: string): AwanDocument {
  const parsed = JSON.parse(rawJson) as Partial<AwanDocument>;
  if (!parsed || !parsed.metadata || !Array.isArray(parsed.sections) || parsed.sections.length === 0) {
    throw new Error('Berkas JSON bukan format proyek AwanDocs yang valid.');
  }

  const base = createDocumentFromTemplate('kosong');
  return {
    ...base,
    ...(parsed as AwanDocument),
    updatedAt: new Date().toISOString(),
    metadata: {
      ...base.metadata,
      ...parsed.metadata,
    },
    pageSetup: {
      ...DEFAULT_PAGE_SETUP_CONFIG,
      ...(parsed.pageSetup || {}),
      margins: {
        ...DEFAULT_PAGE_SETUP_CONFIG.margins,
        ...(parsed.pageSetup?.margins || {}),
      },
      columns:
        parsed.pageSetup?.columns === 3 ? 3 : parsed.pageSetup?.columns === 2 ? 2 : 1,
      ...(typeof parsed.pageSetup?.columnSep === 'boolean'
        ? { columnSep: parsed.pageSetup.columnSep }
        : {}),
      paragraphSpacingBeforePt:
        typeof parsed.pageSetup?.paragraphSpacingBeforePt === 'number'
          ? parsed.pageSetup.paragraphSpacingBeforePt
          : DEFAULT_PAGE_SETUP_CONFIG.paragraphSpacingBeforePt,
      paragraphSpacingAfterPt:
        typeof parsed.pageSetup?.paragraphSpacingAfterPt === 'number'
          ? parsed.pageSetup.paragraphSpacingAfterPt
          : DEFAULT_PAGE_SETUP_CONFIG.paragraphSpacingAfterPt,
      paragraphIndentLeftCm:
        typeof parsed.pageSetup?.paragraphIndentLeftCm === 'number'
          ? parsed.pageSetup.paragraphIndentLeftCm
          : 0,
      paragraphIndentRightCm:
        typeof parsed.pageSetup?.paragraphIndentRightCm === 'number'
          ? parsed.pageSetup.paragraphIndentRightCm
          : 0,
      watermarkText:
        typeof parsed.pageSetup?.watermarkText === 'string' ? parsed.pageSetup.watermarkText : '',
    },
    citationStyle: parsed.citationStyle === 'IEEE' ? 'IEEE' : 'APA',
    headerText: typeof parsed.headerText === 'string' ? parsed.headerText : '',
    footerText: typeof parsed.footerText === 'string' ? parsed.footerText : '',
    footnotes:
      parsed.footnotes && typeof parsed.footnotes === 'object' ? parsed.footnotes : undefined,
    bibliography: Array.isArray(parsed.bibliography) ? parsed.bibliography : [],
    comments: Array.isArray(parsed.comments) ? parsed.comments : [],
    trackChangesEnabled: Boolean(parsed.trackChangesEnabled),
    mailMergeRecipients:
      Array.isArray(parsed.mailMergeRecipients) && parsed.mailMergeRecipients.length > 0
        ? parsed.mailMergeRecipients
        : base.mailMergeRecipients,
  };
}

export async function importDocxArrayBuffer(
  arrayBuffer: ArrayBuffer,
  fileName: string
): Promise<ImportDocumentResult> {
  const baseTitle = formatBaseName(fileName);
  let html = '';
  let openXmlMeta: OpenXmlMetadata | undefined;

  try {
    const parsed = await parseDocxOpenXml(arrayBuffer);
    if (parsed && parsed.html.trim()) {
      html = parsed.html;
      openXmlMeta = parsed.meta;
    }
  } catch {
    // Fall back to mammoth when an archive uses non-standard OOXML layout.
  }

  if (!html) {
    const result = await mammoth.convertToHtml({ arrayBuffer });
    html = result.value;
  }

  const sections = splitHtmlIntoSections(html, baseTitle, true);
  const document = buildDocumentFromParsedSections(baseTitle, sections, true, openXmlMeta);
  const babCount = document.sections.filter((s) => s.kind === 'bab' || s.kind === 'daftar_pustaka').length;
  const colInfo = document.pageSetup.columns === 2 ? ' • 2 kolom' : '';
  const sizeInfo = `${document.pageSetup.paperSize} ${document.pageSetup.orientation}`;

  return {
    document,
    summary: `Berkas Word "${fileName}" berhasil diimpor (${babCount} bagian, ${sizeInfo}${colInfo}).`,
  };
}

export async function importLegacyDocArrayBuffer(
  arrayBuffer: ArrayBuffer,
  fileName: string
): Promise<ImportDocumentResult> {
  const { parseLegacyDocArrayBuffer } = await import('./docLegacyImporter');
  const parsed = await parseLegacyDocArrayBuffer(arrayBuffer);

  if (parsed.redirectToDocx) {
    return importDocxArrayBuffer(arrayBuffer, fileName);
  }

  const baseTitle = formatBaseName(fileName);
  const html = parsed.html || '';
  const sections = splitHtmlIntoSections(html, baseTitle, true);
  const document: AwanDocument = {
    ...buildDocumentFromParsedSections(baseTitle, sections, false),
    importedFromWord: true,
  };
  const formatLabel =
    parsed.format === 'ole2'
      ? 'Word 97–2003 (.doc)'
      : parsed.format === 'rtf'
        ? 'RTF (.doc)'
        : 'HTML/MHTML (.doc)';

  return {
    document,
    summary: `${formatLabel} "${fileName}" berhasil dikonversi (${document.sections.length} bagian) · Siap diedit atau diekspor ke DOCX.`,
  };
}

export async function importPdfArrayBuffer(
  arrayBuffer: ArrayBuffer,
  fileName: string
): Promise<ImportDocumentResult> {
  const { parsePdfArrayBuffer } = await import('./pdfImporter');
  const parsed = await parsePdfArrayBuffer(arrayBuffer);
  const baseTitle = formatBaseName(fileName);
  const sections = splitHtmlIntoSections(parsed.html, baseTitle, true);
  const document: AwanDocument = {
    ...buildDocumentFromParsedSections(baseTitle, sections, false),
    importedFromWord: true,
  };

  return {
    document,
    summary: `PDF berhasil dikonversi (${parsed.pageCount} halaman) · Siap diedit atau diekspor ke DOCX.`,
  };
}

export async function importDocumentFile(file: File): Promise<ImportDocumentResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const baseTitle = formatBaseName(fileNameOrFallback(file.name));

  if (ext === 'json' || ext === 'awandocs') {
    const raw = await file.text();
    const document = normalizeImportedProjectJson(raw);
    return {
      document,
      summary: `Proyek JSON "${file.name}" dimuat (${document.sections.length} bagian).`,
    };
  }

  if (ext === 'docx') {
    const arrayBuffer = await file.arrayBuffer();
    return importDocxArrayBuffer(arrayBuffer, file.name);
  }

  if (ext === 'doc' || ext === 'rtf') {
    const arrayBuffer = await file.arrayBuffer();
    return importLegacyDocArrayBuffer(arrayBuffer, file.name);
  }

  if (ext === 'pdf') {
    const arrayBuffer = await file.arrayBuffer();
    return importPdfArrayBuffer(arrayBuffer, file.name);
  }

  if (ext === 'md' || ext === 'markdown') {
    const raw = await file.text();
    const html = markdownToHtml(raw);
    const sections = splitHtmlIntoSections(html, baseTitle);
    const document = buildDocumentFromParsedSections(baseTitle, sections, true);
    return {
      document,
      summary: `Markdown "${file.name}" berhasil diimpor (${document.sections.length} bagian).`,
    };
  }

  if (ext === 'txt') {
    const raw = await file.text();
    const html = plainTextToHtml(raw);
    const sections = splitHtmlIntoSections(html, baseTitle);
    const document = buildDocumentFromParsedSections(baseTitle, sections, false);
    return {
      document,
      summary: `Teks "${file.name}" berhasil diimpor (${document.sections.length} bagian).`,
    };
  }

  throw new Error('Format berkas tidak didukung. Pilih file .docx, .doc, .pdf, .md, .txt, atau .json.');
}

function fileNameOrFallback(name: string): string {
  return name && name.trim() ? name : 'Dokumen';
}

export function exportDocumentToJsonFile(doc: AwanDocument): string {
  const payload = JSON.stringify(doc, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const safeBase = (doc.metadata.projectTitle || 'AwanDocs-Proyek')
    .replace(/[^a-zA-Z0-9\s\-_]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  const fileName = `${safeBase || 'AwanDocs'}.json`;
  saveAs(blob, fileName);
  return fileName;
}
