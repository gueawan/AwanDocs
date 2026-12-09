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

const NOTE_INLINE_BLOCK_SELECTOR = 'p, li, td, th, h1, h2, h3, h4, h5, h6, blockquote, div.academic-footnote, div.academic-endnote';

function findClosestBlockWithin(node: Node, rootEl: HTMLElement): HTMLElement | null {
  let cursor: Node | null = node;
  while (cursor && cursor !== rootEl) {
    if (cursor.nodeType === Node.ELEMENT_NODE) {
      const el = cursor as HTMLElement;
      if (el.matches(NOTE_INLINE_BLOCK_SELECTOR)) return el;
    }
    cursor = cursor.parentNode;
  }
  return null;
}

/**
 * Inserts a Footnote or Endnote superscript reference into `editorEl` WITHOUT deleting or overwriting
 * any selected text range.
 * - If a non-collapsed text range is selected within a single block, wraps the selected text in a subtle
 *   annotated span (`data-footnote-anchor` / `data-endnote-anchor`) and places the `<sup>` marker right after it.
 * - If a selection spans multiple blocks, collapses to the end of the selection and appends `<sup>` safely.
 * - If collapsed (caret only), inserts `<sup>` directly at the caret.
 */
export function insertNoteReferencePreservingSelection(
  editorEl: HTMLElement,
  savedRange: Range | null | undefined,
  opts: {
    kind: 'footnote' | 'endnote';
    refId: string;
    refLabel: string;
    tooltip?: string;
  }
): boolean {
  if (typeof document === 'undefined' || !editorEl) return false;
  const doc = editorEl.ownerDocument || document;
  const sel = doc.defaultView?.getSelection?.() ?? (typeof window !== 'undefined' ? window.getSelection() : null);

  let range: Range | null = null;
  if (savedRange && editorEl.contains(savedRange.commonAncestorContainer)) {
    range = savedRange.cloneRange();
  } else if (sel && sel.rangeCount > 0 && editorEl.contains(sel.getRangeAt(0).commonAncestorContainer)) {
    range = sel.getRangeAt(0).cloneRange();
  }

  const sup = doc.createElement('sup');
  if (opts.kind === 'footnote') {
    sup.className = 'doc-footnote-ref';
    sup.setAttribute('data-footnote-id', opts.refId);
  } else {
    sup.className = 'doc-endnote-ref';
    sup.setAttribute('data-endnote-id', opts.refId);
  }
  if (opts.tooltip) {
    sup.setAttribute('title', opts.tooltip);
  }
  sup.textContent = opts.refLabel;

  if (!range) {
    // Fallback: append cleanly to the last paragraph/block (or create one)
    const lastBlock =
      (editorEl.querySelector('p:last-of-type, li:last-of-type') as HTMLElement | null) ||
      (editorEl.lastElementChild as HTMLElement | null);
    if (lastBlock && lastBlock.matches('p, li, h1, h2, h3, blockquote')) {
      lastBlock.appendChild(sup);
    } else {
      const p = doc.createElement('p');
      p.appendChild(sup);
      editorEl.appendChild(p);
    }
    return true;
  }

  const hasSelection = !range.collapsed && range.toString().length > 0;
  if (hasSelection) {
    const startBlock = findClosestBlockWithin(range.startContainer, editorEl);
    const endBlock = findClosestBlockWithin(range.endContainer, editorEl);
    const isSingleBlock = Boolean(startBlock && endBlock && startBlock === endBlock);

    if (isSingleBlock) {
      try {
        const frag = range.extractContents();
        const span = doc.createElement('span');
        if (opts.kind === 'footnote') {
          span.className = 'doc-footnote-annotated';
          span.setAttribute('data-footnote-anchor', opts.refId);
        } else {
          span.className = 'doc-endnote-annotated';
          span.setAttribute('data-endnote-anchor', opts.refId);
        }
        span.appendChild(frag);
        range.insertNode(span);
        // Insert superscript marker immediately AFTER the annotated span (never replacing text)
        span.parentNode?.insertBefore(sup, span.nextSibling);
      } catch {
        // Fallback for complex DOM boundaries: collapse strictly to end of selection so zero text is lost
        range.collapse(false);
        range.insertNode(sup);
      }
    } else {
      // Cross-block selection: collapse strictly to the end of selection so no block/text is ever overwritten
      range.collapse(false);
      range.insertNode(sup);
    }
  } else {
    range.collapse(false);
    range.insertNode(sup);
  }

  // Place caret right after the newly inserted superscript reference
  if (sel) {
    const afterRange = doc.createRange();
    afterRange.setStartAfter(sup);
    afterRange.collapse(true);
    sel.removeAllRanges();
    sel.addRange(afterRange);
  }
  return true;
}

/**
 * Unwraps `<span data-footnote-anchor="id">...</span>` (or endnote equivalent) back into its inner HTML
 * when a footnote/endnote is deleted, preserving all user text cleanly.
 */
export function unwrapNoteAnnotationSpans(
  html: string,
  kind: 'footnote' | 'endnote',
  refId: string
): string {
  if (!html) return html;
  const attrName = kind === 'footnote' ? 'data-footnote-anchor' : 'data-endnote-anchor';
  const escapedId = refId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(
    `<span\\b[^>]*\\b${attrName}=["']${escapedId}["'][^>]*>([\\s\\S]*?)<\\/span>`,
    'gi'
  );
  return html.replace(re, '$1');
}

/**
 * Triggers a smooth, brief visual highlight pulse animation on a jump target element
 * (footnote row, endnote block, superscript marker, or annotated text span).
 */
export function triggerHighlightPulse(el: HTMLElement | null | undefined): void {
  if (!el || typeof window === 'undefined') return;
  el.classList.remove('doc-jump-highlight-pulse');
  // Force reflow so rapid consecutive clicks restart the CSS keyframe animation cleanly
  void el.offsetWidth;
  el.classList.add('doc-jump-highlight-pulse');
  const existingTimer = Number(el.getAttribute('data-pulse-timer') || 0);
  if (existingTimer) window.clearTimeout(existingTimer);
  const timerId = window.setTimeout(() => {
    el.classList.remove('doc-jump-highlight-pulse');
    el.removeAttribute('data-pulse-timer');
  }, 1650);
  el.setAttribute('data-pulse-timer', String(timerId));
}
