/**
 * 100% client-side PDF importer & HTML layout reconstructor.
 * Dynamically lazy-loads `pdfjs-dist` and its Vite-bundled worker asset only when a user opens a `.pdf`.
 */

export interface PdfTextRunItem {
  str: string;
  x: number;
  y: number;
  width: number;
  fontSize: number;
  fontName: string;
  bold: boolean;
  italic: boolean;
}

export interface PdfExtractedPage {
  pageNumber: number;
  width: number;
  height: number;
  items: PdfTextRunItem[];
}

export interface PdfParseResult {
  html: string;
  pageCount: number;
  isScannedLikely: boolean;
  totalChars: number;
}

interface PdfVisualLine {
  y: number;
  minX: number;
  maxX: number;
  avgFontSize: number;
  allBold: boolean;
  items: PdfTextRunItem[];
  plainText: string;
  inlineHtml: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function detectPdfFontStyle(
  fontName: string,
  fontFamily?: string
): { bold: boolean; italic: boolean } {
  const combined = `${fontName || ''} ${fontFamily || ''}`;
  const bold = /(?:bold|black|heavy|semibold|demibold|demi|medi|(?<![a-z])bd(?![a-z])|[-,]b(?![a-z]))/i.test(
    combined
  );
  const italic = /(?:italic|oblique|slant|[-,]it(?![a-z])|[-,]i(?![a-z]))/i.test(combined);
  return { bold, italic };
}

function renderLineInlineHtml(items: PdfTextRunItem[], avgFontSize: number): {
  plainText: string;
  inlineHtml: string;
} {
  if (items.length === 0) return { plainText: '', inlineHtml: '' };

  interface Segment {
    text: string;
    bold: boolean;
    italic: boolean;
  }

  const segments: Segment[] = [];
  let prevEndX: number | null = null;

  const appendText = (text: string, bold: boolean, italic: boolean) => {
    const prev = segments[segments.length - 1];
    if (prev && prev.bold === bold && prev.italic === italic) {
      prev.text += text;
    } else {
      segments.push({ text, bold, italic });
    }
  };

  for (const item of items) {
    if (!item.str) continue;
    let prefix = '';
    if (prevEndX !== null) {
      const gap = item.x - prevEndX;
      if (gap > avgFontSize * 2.2) {
        prefix = '\t';
      } else if (gap > avgFontSize * 0.2 && !item.str.startsWith(' ')) {
        const lastText = segments[segments.length - 1]?.text || '';
        if (lastText && !lastText.endsWith(' ') && !lastText.endsWith('\t')) {
          prefix = ' ';
        }
      }
    }
    if (prefix) {
      appendText(prefix, false, false);
    }
    appendText(item.str, item.bold, item.italic);
    prevEndX = item.x + Math.max(0, item.width);
  }

  const plainText = segments.map((s) => s.text).join('').replace(/\s+/g, ' ').trim();
  const inlineHtml = segments
    .map((seg) => {
      let out = escapeHtml(seg.text);
      if (seg.italic && seg.text.trim()) out = `<em>${out}</em>`;
      if (seg.bold && seg.text.trim()) out = `<strong>${out}</strong>`;
      return out;
    })
    .join('')
    .trim();

  return { plainText, inlineHtml };
}

function groupPageItemsIntoLines(items: PdfTextRunItem[]): PdfVisualLine[] {
  const valid = items.filter((it) => it.str && it.str.trim().length > 0);
  if (valid.length === 0) return [];

  // PDF coordinate system has y increasing upward; sort top-to-bottom (y desc), then left-to-right (x asc).
  const sorted = [...valid].sort((a, b) => {
    if (Math.abs(a.y - b.y) > 2) return b.y - a.y;
    return a.x - b.x;
  });

  const rawLines: Array<{ y: number; fontSizeSum: number; count: number; items: PdfTextRunItem[] }> = [];

  for (const item of sorted) {
    const fs = item.fontSize > 0 ? item.fontSize : 11;
    let matched: (typeof rawLines)[number] | null = null;
    for (let i = rawLines.length - 1; i >= 0; i--) {
      const candidate = rawLines[i];
      const avgFs = candidate.fontSizeSum / candidate.count;
      const tolerance = Math.max(2.5, Math.min(avgFs, fs) * 0.45);
      if (Math.abs(candidate.y - item.y) <= tolerance) {
        matched = candidate;
        break;
      }
      if (candidate.y - item.y > Math.max(24, avgFs * 2.5)) {
        break;
      }
    }

    if (matched) {
      matched.items.push(item);
      matched.fontSizeSum += fs;
      matched.count += 1;
    } else {
      rawLines.push({
        y: item.y,
        fontSizeSum: fs,
        count: 1,
        items: [item],
      });
    }
  }

  rawLines.sort((a, b) => b.y - a.y);

  const lines: PdfVisualLine[] = [];
  for (const rl of rawLines) {
    rl.items.sort((a, b) => a.x - b.x);
    const avgFontSize = rl.fontSizeSum / rl.count;
    const { plainText, inlineHtml } = renderLineInlineHtml(rl.items, avgFontSize);
    if (!plainText) continue;

    const minX = rl.items[0].x;
    const last = rl.items[rl.items.length - 1];
    const maxX = last.x + Math.max(0, last.width);
    const nonSpaceItems = rl.items.filter((it) => it.str.trim().length > 0);
    const allBold = nonSpaceItems.length > 0 && nonSpaceItems.every((it) => it.bold);

    lines.push({
      y: rl.y,
      minX,
      maxX,
      avgFontSize,
      allBold,
      items: rl.items,
      plainText,
      inlineHtml,
    });
  }

  return lines;
}

function computeDominantBodyFontSize(pages: PdfExtractedPage[]): number {
  const bucketCounts = new Map<number, number>();
  for (const page of pages) {
    for (const item of page.items) {
      const len = item.str.trim().length;
      if (len === 0 || item.fontSize <= 4) continue;
      const rounded = Math.round(item.fontSize * 2) / 2;
      bucketCounts.set(rounded, (bucketCounts.get(rounded) || 0) + len);
    }
  }
  if (bucketCounts.size === 0) return 11;
  return Array.from(bucketCounts.entries()).sort((a, b) => b[1] - a[1])[0][0];
}

function classifyPdfLineHeading(
  line: PdfVisualLine,
  bodyFontSize: number,
  nextGap: number | null,
  medianGap: number
): 0 | 1 | 2 {
  const text = line.plainText.trim();
  if (!text || text.length > 150) return 0;

  // Standalone page number at very top/bottom is never a heading
  if (/^(?:\d{1,4}|[ivxlcdm]{1,6})$/i.test(text)) return 0;

  if (
    /^(?:BAB\s+[IVXLCDM0-9]+\b|CHAPTER\s+[IVXLCDM0-9]+\b|DAFTAR ISI|DAFTAR PUSTAKA|KATA PENGANTAR|ABSTRAK|ABSTRACT)$/i.test(
      text
    )
  ) {
    return 1;
  }

  if (line.avgFontSize >= bodyFontSize * 1.28 && text.length <= 130) {
    return 1;
  }

  if (line.avgFontSize >= bodyFontSize * 1.12 && text.length <= 120) {
    return 2;
  }

  if (/^\d+\.\d+(?:\.\d+)?\s+\S+/.test(text) && text.length <= 110) {
    return 2;
  }

  if (
    line.allBold &&
    text.length >= 3 &&
    text.length <= 95 &&
    !/[.!?;:]$/.test(text) &&
    (nextGap === null || nextGap >= medianGap * 1.15)
  ) {
    return 2;
  }

  return 0;
}

/**
 * Pure, deterministic PDF text-item -> structured HTML converter.
 * Groups nearby y-coordinates into lines, merges flowing lines into paragraphs,
 * detects headings from relative fontSize/boldness, preserves bold/italic runs,
 * and flags likely scanned/image-only PDFs.
 */
export function reconstructPdfPagesToHtml(pages: PdfExtractedPage[]): PdfParseResult {
  const pageCount = pages.length;
  let totalChars = 0;
  for (const page of pages) {
    for (const item of page.items) {
      totalChars += item.str.replace(/\s+/g, '').length;
    }
  }

  const minExpectedChars = Math.min(20, Math.max(10, pageCount * 6));
  const isScannedLikely = pageCount > 0 && totalChars < minExpectedChars;
  if (isScannedLikely || totalChars === 0) {
    return {
      html: '',
      pageCount,
      isScannedLikely: pageCount > 0,
      totalChars,
    };
  }

  const bodyFontSize = computeDominantBodyFontSize(pages);
  const pageHtmlParts: string[] = [];

  for (const page of pages) {
    const lines = groupPageItemsIntoLines(page.items);
    if (lines.length === 0) continue;

    // Filter isolated page-number headers/footers near extreme top/bottom edges
    const contentLines = lines.filter((line) => {
      const isIsolatedPageNum = /^(?:\d{1,4}|[ivxlcdm]{1,6})$/i.test(line.plainText.trim());
      if (!isIsolatedPageNum) return true;
      const nearBottom = line.y < page.height * 0.09;
      const nearTop = line.y > page.height * 0.92;
      return !(nearBottom || nearTop);
    });

    if (contentLines.length === 0) continue;

    // Estimate typical vertical line spacing on this page
    const positiveGaps: number[] = [];
    for (let i = 1; i < contentLines.length; i++) {
      const g = contentLines[i - 1].y - contentLines[i].y;
      if (g > 2 && g < bodyFontSize * 3.5) positiveGaps.push(g);
    }
    positiveGaps.sort((a, b) => a - b);
    const medianGap =
      positiveGaps.length > 0
        ? positiveGaps[Math.floor(positiveGaps.length / 2)]
        : bodyFontSize * 1.35;

    const blocks: string[] = [];
    let paraLines: PdfVisualLine[] = [];

    const flushPara = () => {
      if (paraLines.length === 0) return;
      let mergedHtml = '';
      for (let idx = 0; idx < paraLines.length; idx++) {
        const ln = paraLines[idx];
        if (idx === 0) {
          mergedHtml = ln.inlineHtml;
        } else {
          const prevPlain = paraLines[idx - 1].plainText;
          if (/[a-zA-Z]-$/.test(prevPlain) && /^[a-z]/.test(ln.plainText)) {
            mergedHtml = mergedHtml.replace(/-(<\/(?:strong|em)>)*$/, '$1') + ln.inlineHtml;
          } else {
            mergedHtml += ` ${ln.inlineHtml}`;
          }
        }
      }
      const hasTab = mergedHtml.includes('\t');
      blocks.push(`<p class="no-indent${hasTab ? ' tab-preserved' : ''}">${mergedHtml}</p>`);
      paraLines = [];
    };

    for (let i = 0; i < contentLines.length; i++) {
      const line = contentLines[i];
      const prevLine = i > 0 ? contentLines[i - 1] : null;
      const nextLine = i + 1 < contentLines.length ? contentLines[i + 1] : null;
      const gapFromPrev = prevLine ? prevLine.y - line.y : 0;
      const gapToNext = nextLine ? line.y - nextLine.y : null;

      const headingLvl = classifyPdfLineHeading(line, bodyFontSize, gapToNext, medianGap);
      if (headingLvl > 0) {
        flushPara();
        const tag = headingLvl === 1 ? 'h1' : 'h2';
        const cleanHeadingInner = line.inlineHtml.replace(/<\/?strong>/gi, '');
        blocks.push(`<${tag}>${cleanHeadingInner}</${tag}>`);
        continue;
      }

      const startsListItem = /^(?:[•◦▪●\-*]|\d{1,2}[.)]|[a-zA-Z][.)])\s+/.test(line.plainText);
      const isNewParagraph =
        paraLines.length === 0 ||
        startsListItem ||
        gapFromPrev > medianGap * 1.38 ||
        line.inlineHtml.includes('\t') ||
        (prevLine && prevLine.inlineHtml.includes('\t'));

      if (isNewParagraph) {
        flushPara();
      }
      paraLines.push(line);
    }

    flushPara();

    if (blocks.length > 0) {
      pageHtmlParts.push(blocks.join(''));
    }
  }

  return {
    html: pageHtmlParts.join('<hr class="page-break-marker"/>'),
    pageCount,
    isScannedLikely: false,
    totalChars,
  };
}

/**
 * Loads `pdfjs-dist` dynamically (lazy-loaded chunk) and extracts structured HTML from a PDF ArrayBuffer.
 */
export async function parsePdfArrayBuffer(arrayBuffer: ArrayBuffer): Promise<PdfParseResult> {
  const [workerMod, pdfjs] = await Promise.all([
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    import('pdfjs-dist'),
  ]);

  if (pdfjs.GlobalWorkerOptions && workerMod?.default) {
    pdfjs.GlobalWorkerOptions.workerSrc = workerMod.default;
  }

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(arrayBuffer),
    useSystemFonts: true,
  });

  const pdfDoc = await loadingTask.promise;
  const pageCount = pdfDoc.numPages;
  const extractedPages: PdfExtractedPage[] = [];

  try {
    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1 });
      const textContent = await page.getTextContent();
      const stylesMap = (textContent.styles || {}) as Record<
        string,
        { fontFamily?: string }
      >;

      const items: PdfTextRunItem[] = [];
      for (const rawItem of textContent.items) {
        if (!('str' in rawItem) || typeof rawItem.str !== 'string') continue;
        const transform = Array.isArray(rawItem.transform) ? rawItem.transform : [11, 0, 0, 11, 0, 0];
        const scaleX = Number(transform[0]) || 0;
        const skewY = Number(transform[1]) || 0;
        const skewX = Number(transform[2]) || 0;
        const scaleY = Number(transform[3]) || 0;
        const x = Number(transform[4]) || 0;
        const y = Number(transform[5]) || 0;
        const fontSize =
          Math.hypot(skewX, scaleY) || Math.hypot(scaleX, skewY) || Number(rawItem.height) || 11;
        const fontName = rawItem.fontName || '';
        const fontFamily = stylesMap[fontName]?.fontFamily;
        const { bold, italic } = detectPdfFontStyle(fontName, fontFamily);

        items.push({
          str: rawItem.str,
          x,
          y,
          width: Number(rawItem.width) || 0,
          fontSize,
          fontName,
          bold,
          italic,
        });
      }

      extractedPages.push({
        pageNumber: pageNum,
        width: viewport.width || 595,
        height: viewport.height || 842,
        items,
      });
    }
  } finally {
    await loadingTask.destroy();
  }

  const result = reconstructPdfPagesToHtml(extractedPages);
  if (result.isScannedLikely || !result.html.trim()) {
    throw new Error(
      `PDF ini (${pageCount} halaman) tampaknya berupa hasil scan atau gambar tanpa lapisan teks. Gunakan aplikasi OCR terlebih dahulu agar teks dapat diedit di AwanDocs.`
    );
  }

  return result;
}
