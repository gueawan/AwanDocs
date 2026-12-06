/**
 * Smart Paste Sanitizer for AwanDocs
 * Cleans HTML copied from PDFs, web pages, and MS Word by removing foreign fonts,
 * stray background highlights, Mso* garbage classes, scripts/styles, and broken PDF line wraps.
 */

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Joins accidental mid-sentence single line breaks commonly introduced when copying from PDFs,
 * while preserving genuine paragraph breaks (blank lines) and numbered/bulleted lines.
 */
export function normalizePdfLineBreaks(rawText: string): string {
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const paragraphs = normalized.split(/\n{2,}/);

  const cleanedParagraphs = paragraphs
    .map((block) => {
      const lines = block
        .split('\n')
        .map((l) => l.replace(/^\t+/, '').trim())
        .filter(Boolean);
      if (lines.length <= 1) return lines[0] || '';

      let merged = lines[0];
      for (let i = 1; i < lines.length; i++) {
        const prev = merged;
        const curr = lines[i];
        const isListOrHeading =
          /^(\d+[.)]|[a-zA-Z][.)]|[-•*▪●]|BAB\s+[IVXLCDM0-9]+|\d+\.\d+)/.test(curr);
        const endsWithHyphen = /[a-zA-Z]-$/.test(prev) && /^[a-z]/.test(curr);
        const endsSentence = /[.!?:;]$/.test(prev);

        if (endsWithHyphen) {
          merged = prev.slice(0, -1) + curr;
        } else if (!isListOrHeading && !endsSentence) {
          merged = `${prev} ${curr}`;
        } else {
          merged = `${prev}\n${curr}`;
        }
      }
      return merged;
    })
    .filter(Boolean);

  return cleanedParagraphs.join('\n\n');
}

/**
 * Converts raw plain text into clean HTML suitable for pasting into AwanDocs.
 * Single-line snippets stay inline; multi-paragraph text becomes clean <p> blocks.
 */
export function plainTextToSanitizedHtml(rawPlain: string): string {
  const cleaned = normalizePdfLineBreaks(rawPlain).trim();
  if (!cleaned) return '';

  const blocks = cleaned.split(/\n{2,}/).filter(Boolean);
  if (blocks.length === 1 && !blocks[0].includes('\n')) {
    return escapeHtml(blocks[0]);
  }

  return blocks
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br/>')}</p>`)
    .join('');
}

const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'sub',
  'sup',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'blockquote',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'a',
]);

function sanitizeDomNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeHtml(node.textContent || '');
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return '';

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  // Strip dangerous or noisy non-content elements completely
  if (
    ['script', 'style', 'meta', 'link', 'title', 'head', 'xml', 'noscript', 'iframe', 'object', 'svg'].includes(
      tag
    )
  ) {
    return '';
  }

  if (tag === 'br') return '<br/>';

  const childrenHtml = Array.from(el.childNodes).map(sanitizeDomNode).join('');

  // Unwrap spans, fonts, divs without structure, and unsupported wrappers
  if (!ALLOWED_TAGS.has(tag)) {
    if (tag === 'div' || tag === 'section' || tag === 'article' || tag === 'header' || tag === 'footer') {
      const trimmed = childrenHtml.trim();
      if (!trimmed) return '';
      if (/^<(p|h[1-3]|ul|ol|table|blockquote)\b/i.test(trimmed)) return trimmed;
      return `<p>${trimmed}</p>`;
    }
    return childrenHtml;
  }

  if (tag === 'a') {
    const href = (el.getAttribute('href') || '').trim();
    if (/^(https?:|mailto:|#)/i.test(href)) {
      return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${childrenHtml}</a>`;
    }
    return childrenHtml;
  }

  if (tag === 'table') {
    return `<table class="academic-table">${childrenHtml}</table>`;
  }

  if (tag === 'td' || tag === 'th') {
    const colspan = el.getAttribute('colspan');
    const rowspan = el.getAttribute('rowspan');
    const attrs = [
      colspan && Number(colspan) > 1 ? ` colspan="${Number(colspan)}"` : '',
      rowspan && Number(rowspan) > 1 ? ` rowspan="${Number(rowspan)}"` : '',
    ].join('');
    return `<${tag}${attrs}>${childrenHtml}</${tag}>`;
  }

  if (tag === 'p') {
    const stripped = childrenHtml.replace(/^(\s|&nbsp;|&#160;|\u00A0|\t|&emsp;)+/gi, '');
    if (!stripped.trim()) return '';
    return `<p>${stripped}</p>`;
  }

  // Normalize <b> -> <strong> and <i> -> <em>
  const normalizedTag = tag === 'b' ? 'strong' : tag === 'i' ? 'em' : tag;
  return `<${normalizedTag}>${childrenHtml}</${normalizedTag}>`;
}

/**
 * Sanitizes HTML from clipboard paste (PDF, web, MS Word, Google Docs) so pasted text
 * inherits AwanDocs academic typography cleanly without foreign fonts, weird highlight colors,
 * or broken PDF line wraps.
 */
export function sanitizePastedHtml(rawHtml: string, plainFallback = ''): string {
  const cleanedRaw = (rawHtml || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<xml[\s\S]*?<\/xml>/gi, '')
    .trim();

  if (!cleanedRaw || typeof DOMParser === 'undefined') {
    return plainTextToSanitizedHtml(plainFallback || cleanedRaw.replace(/<[^>]+>/g, ''));
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(cleanedRaw, 'text/html');
    const out = Array.from(doc.body.childNodes).map(sanitizeDomNode).join('').trim();
    if (!out) {
      return plainTextToSanitizedHtml(plainFallback);
    }
    // Collapse consecutive empty <br/> inside paragraphs from PDF copies
    return out.replace(/(?:<br\s*\/?>\s*){3,}/gi, '<br/><br/>');
  } catch {
    return plainTextToSanitizedHtml(plainFallback);
  }
}
