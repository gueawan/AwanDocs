import type { DocSection } from '../types/document';
import { stripHtml } from './documentLogic';

export interface DocumentBookmarkTarget {
  name: string;
  sectionId: string;
  sectionTitle: string;
}

export interface DocumentHeadingTarget {
  anchorName: string;
  title: string;
  level: 1 | 2 | 3;
  sectionId: string;
  sectionTitle: string;
  existingBookmarkName?: string;
}

/**
 * Normalizes a bookmark name to conform strictly to ECMA-376 WordprocessingML rules:
 * 1..40 characters, starts with ASCII letter or underscore, contains only letters, digits, or underscore.
 */
export function sanitizeOoxmlBookmarkName(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^A-Za-z0-9_]/g, '_')
    .replace(/_+/g, '_');
  if (!cleaned) return 'Bookmark_1';
  const prefixed = /^[0-9]/.test(cleaned) ? `_${cleaned}` : cleaned;
  return prefixed.slice(0, 40);
}

/**
 * Filters out ephemeral Word system cursor bookmarks (`_GoBack`, `_Hlk...`) on import
 * while preserving user bookmarks and cross-reference anchors (`_Toc...`, `_Ref...`).
 */
export function isSystemWordBookmark(name: string): boolean {
  return /^_(?:GoBack|Hlk[0-9a-zA-Z]*)$/i.test(name.trim());
}

const SAFE_FOOTNOTE_STYLE_PROPS = new Set([
  'color',
  'background-color',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'text-decoration',
  'text-align',
  'text-transform',
  'font-variant',
]);

function sanitizeInlineStyle(rawStyle: string): string {
  const safeParts: string[] = [];
  for (const decl of rawStyle.split(';')) {
    const colon = decl.indexOf(':');
    if (colon < 0) continue;
    const prop = decl.slice(0, colon).trim().toLowerCase();
    const val = decl.slice(colon + 1).trim();
    if (!SAFE_FOOTNOTE_STYLE_PROPS.has(prop)) continue;
    if (!val || /url\s*\(|expression\s*\(|javascript\s*:/i.test(val)) continue;
    safeParts.push(`${prop}:${val}`);
  }
  return safeParts.join(';');
}

function escapeAttr(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Sanitizes rich HTML stored inside `doc.footnotes[id]` so it can be safely rendered
 * in the paper footnote area and edited inside the rich footnote editor modal.
 * Plain text strings pass through cleanly.
 */
export function sanitizeFootnoteHtml(raw: string): string {
  if (!raw || !raw.trim()) return '';
  if (!/[<>]/.test(raw)) {
    return raw
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
  if (typeof DOMParser === 'undefined') {
    return raw
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  }

  const parser = new DOMParser();
  const parsed = parser.parseFromString(`<div>${raw}</div>`, 'text/html');
  const root = parsed.body.firstElementChild;
  if (!root) return '';

  const ALLOWED_TAGS = new Set([
    'p',
    'div',
    'br',
    'strong',
    'b',
    'em',
    'i',
    'u',
    's',
    'strike',
    'sup',
    'sub',
    'span',
    'a',
    'font',
  ]);

  const serializeNode = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return (node.textContent || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object') return '';
    const inner = Array.from(el.childNodes).map(serializeNode).join('');
    if (!ALLOWED_TAGS.has(tag)) return inner;
    if (tag === 'br') return '<br/>';

    const attrs: string[] = [];
    const safeStyle = sanitizeInlineStyle(el.getAttribute('style') || '');
    if (safeStyle) attrs.push(`style="${escapeAttr(safeStyle)}"`);

    if (tag === 'a') {
      const internalAnchor = (el.getAttribute('data-internal-anchor') || '').trim();
      const hrefRaw = (el.getAttribute('href') || '').trim();
      const isOoxmlLink = el.getAttribute('data-ooxml-link') === '1';
      if (internalAnchor) {
        attrs.push(`href="#${escapeAttr(internalAnchor)}"`);
        attrs.push(`data-internal-anchor="${escapeAttr(internalAnchor)}"`);
        attrs.push('class="doc-internal-link"');
      } else if (/^https?:\/\/|^mailto:/i.test(hrefRaw)) {
        attrs.push(`href="${escapeAttr(hrefRaw)}"`);
        attrs.push('target="_blank"');
        attrs.push('rel="noopener noreferrer"');
      } else if (hrefRaw.startsWith('#') && hrefRaw.length > 1) {
        const anchor = hrefRaw.slice(1);
        attrs.push(`href="#${escapeAttr(anchor)}"`);
        attrs.push(`data-internal-anchor="${escapeAttr(anchor)}"`);
        attrs.push('class="doc-internal-link"');
      }
      if (isOoxmlLink) {
        attrs.push('data-ooxml-link="1"');
      }
    } else if (tag === 'font') {
      const color = (el.getAttribute('color') || '').trim();
      const face = (el.getAttribute('face') || '').trim();
      const size = (el.getAttribute('size') || '').trim();
      if (color) attrs.push(`color="${escapeAttr(color)}"`);
      if (face) attrs.push(`face="${escapeAttr(face)}"`);
      if (size) attrs.push(`size="${escapeAttr(size)}"`);
    }

    const outTag = tag === 'div' ? 'p' : tag;
    const attrStr = attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
    return `<${outTag}${attrStr}>${inner}</${outTag}>`;
  };

  return Array.from(root.childNodes).map(serializeNode).join('');
}

/**
 * Extracts plain text preview from a rich footnote HTML string.
 */
export function footnoteHtmlToPlainText(raw: string): string {
  return stripHtml(raw || '').replace(/\s+/g, ' ').trim();
}

/**
 * Collects all unique bookmarks across all document sections (both `data-bookmark-name` and `data-bookmark`).
 */
export function extractDocumentBookmarks(sections: DocSection[]): DocumentBookmarkTarget[] {
  const results: DocumentBookmarkTarget[] = [];
  const seen = new Set<string>();
  const attrRe = /\bdata-bookmark(?:-name)?=["']([^"']+)["']/gi;

  for (const sec of sections) {
    const html = sec.contentHtml || '';
    let m: RegExpExecArray | null;
    while ((m = attrRe.exec(html)) !== null) {
      const name = m[1].trim();
      if (!name || seen.has(name)) continue;
      seen.add(name);
      results.push({
        name,
        sectionId: sec.id,
        sectionTitle: sec.title,
      });
    }
  }
  return results;
}

/**
 * Collects all heading targets across all document sections for internal anchor linking.
 */
export function extractDocumentHeadingTargets(sections: DocSection[]): DocumentHeadingTarget[] {
  const results: DocumentHeadingTarget[] = [];
  const usedAnchors = new Set<string>();
  const headingRe = /<(h[1-3])\b([^>]*)>([\s\S]*?)<\/\1>/gi;

  const uniqueAnchor = (preferred: string): string => {
    const base = sanitizeOoxmlBookmarkName(preferred);
    if (!usedAnchors.has(base)) {
      usedAnchors.add(base);
      return base;
    }
    let idx = 2;
    while (usedAnchors.has(`${base.slice(0, 36)}_${idx}`)) idx += 1;
    const next = `${base.slice(0, 36)}_${idx}`;
    usedAnchors.add(next);
    return next;
  };

  for (const sec of sections) {
    const html = sec.contentHtml || '';
    let foundInContent = false;
    let m: RegExpExecArray | null;
    while ((m = headingRe.exec(html)) !== null) {
      const level = Number(m[1].slice(1)) as 1 | 2 | 3;
      const attrs = m[2] || '';
      const text = stripHtml(m[3]).replace(/\s+/g, ' ').trim();
      if (!text) continue;
      foundInContent = true;
      const bmMatch = attrs.match(/\bdata-bookmark(?:-name)?=["']([^"']+)["']/i);
      const existingBookmarkName = bmMatch?.[1]?.trim() || undefined;
      const anchorName = existingBookmarkName
        ? (usedAnchors.add(existingBookmarkName), existingBookmarkName)
        : uniqueAnchor(`hdg_${text}`);
      results.push({
        anchorName,
        title: text,
        level,
        sectionId: sec.id,
        sectionTitle: sec.title,
        existingBookmarkName,
      });
    }

    // For template sections whose heading lives in `sec.title` rather than inside `contentHtml`
    if (!foundInContent && !sec.headingInContent && sec.kind !== 'cover' && sec.title.trim()) {
      const level: 1 | 2 = sec.kind === 'subbab' ? 2 : 1;
      const anchorName = uniqueAnchor(`sec_${sec.id}`);
      results.push({
        anchorName,
        title: sec.title.replace(/\n/g, ' ').trim(),
        level,
        sectionId: sec.id,
        sectionTitle: sec.title,
      });
    }
  }

  return results;
}
