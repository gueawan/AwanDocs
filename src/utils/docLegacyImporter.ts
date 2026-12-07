/**
 * 100% client-side legacy Microsoft Word (.doc) importer.
 * Detects real file format via magic bytes (renamed DOCX, RTF, HTML/MHTML, or binary OLE2 Word 97–2003)
 * and dynamically lazy-loads `cfb` only when parsing genuine OLE2 binary `.doc` files.
 */

export type LegacyDocFormat = 'docx' | 'rtf' | 'html' | 'ole2' | 'unknown';

export interface LegacyDocParseResult {
  format: Exclude<LegacyDocFormat, 'unknown'>;
  /** Present when format is 'rtf' | 'html' | 'ole2' */
  html?: string;
  /** Present when format is 'docx' (a .docx renamed to .doc) */
  redirectToDocx?: boolean;
}

const CP1252_HIGH: Record<number, number> = {
  0x80: 0x20ac,
  0x82: 0x201a,
  0x83: 0x0192,
  0x84: 0x201e,
  0x85: 0x2026,
  0x86: 0x2020,
  0x87: 0x2021,
  0x88: 0x02c6,
  0x89: 0x2030,
  0x8a: 0x0160,
  0x8b: 0x2039,
  0x8c: 0x0152,
  0x8e: 0x017d,
  0x91: 0x2018,
  0x92: 0x2019,
  0x93: 0x201c,
  0x94: 0x201d,
  0x95: 0x2022,
  0x96: 0x2013,
  0x97: 0x2014,
  0x98: 0x02dc,
  0x99: 0x2122,
  0x9a: 0x0161,
  0x9b: 0x203a,
  0x9c: 0x0153,
  0x9e: 0x017e,
  0x9f: 0x0178,
};

function decodeCp1252Byte(b: number): string {
  const mapped = CP1252_HIGH[b];
  return String.fromCharCode(mapped ?? b);
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Inspects file magic bytes and header prefix to classify a `.doc` file accurately.
 */
export function detectLegacyDocFormat(bytes: Uint8Array): LegacyDocFormat {
  if (!bytes || bytes.length < 4) return 'unknown';

  // ZIP / OOXML (.docx renamed to .doc): PK\x03\x04
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    return 'docx';
  }

  // OLE2 Compound File Binary (Word 97–2003 .doc): D0 CF 11 E0 A1 B1 1A E1
  if (
    bytes.length >= 8 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0 &&
    bytes[4] === 0xa1 &&
    bytes[5] === 0xb1 &&
    bytes[6] === 0x1a &&
    bytes[7] === 0xe1
  ) {
    return 'ole2';
  }

  const headLen = Math.min(bytes.length, 2048);
  let headStr = '';
  for (let i = 0; i < headLen; i++) {
    headStr += String.fromCharCode(bytes[i]);
  }
  const trimmedHead = headStr.replace(/^\uFEFF|\xEF\xBB\xBF/, '').trimStart();

  if (/^\{\\rtf/i.test(trimmedHead)) {
    return 'rtf';
  }

  if (
    /^<!doctype\s+html/i.test(trimmedHead) ||
    /^<html\b/i.test(trimmedHead) ||
    /<html\b/i.test(trimmedHead) ||
    /^\s*MIME-Version\s*:/im.test(trimmedHead) ||
    /^\s*Content-Type\s*:\s*text\/html/im.test(trimmedHead)
  ) {
    return 'html';
  }

  return 'unknown';
}

interface RtfState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  skip: boolean;
  uc: number;
}

const RTF_SKIP_DESTINATIONS = new Set([
  'fonttbl',
  'colortbl',
  'stylesheet',
  'info',
  'pict',
  'object',
  'datafield',
  'fldinst',
  'header',
  'headerl',
  'headerr',
  'headerf',
  'footer',
  'footerl',
  'footerr',
  'footerf',
  'listtable',
  'listoverridetable',
  'revtbl',
  'rsidtbl',
  'generator',
  'themedata',
  'colorschememapping',
  'latentstyles',
  'datastore',
  'xmlnstbl',
]);

/**
 * Parses RTF content saved as `.doc` into clean HTML paragraphs with bold, italic, underline, and escaped characters.
 */
export function parseRtfToHtml(rawRtf: string): string {
  const stack: RtfState[] = [{ bold: false, italic: false, underline: false, skip: false, uc: 1 }];
  let state: RtfState = { ...stack[0] };

  interface StyledChunk {
    text: string;
    bold: boolean;
    italic: boolean;
    underline: boolean;
  }

  const paragraphs: StyledChunk[][] = [[]];
  let currentPara = paragraphs[0];

  const pushText = (txt: string) => {
    if (state.skip || !txt) return;
    const prev = currentPara[currentPara.length - 1];
    if (
      prev &&
      prev.bold === state.bold &&
      prev.italic === state.italic &&
      prev.underline === state.underline
    ) {
      prev.text += txt;
    } else {
      currentPara.push({
        text: txt,
        bold: state.bold,
        italic: state.italic,
        underline: state.underline,
      });
    }
  };

  const newParagraph = () => {
    if (state.skip) return;
    currentPara = [];
    paragraphs.push(currentPara);
  };

  let i = 0;
  const len = rawRtf.length;
  let ignorableGroupPending = false;

  while (i < len) {
    const ch = rawRtf[i];

    if (ch === '{') {
      stack.push({ ...state });
      state = { ...state };
      ignorableGroupPending = false;
      i++;
      continue;
    }

    if (ch === '}') {
      const popped = stack.pop();
      state = popped ?? { bold: false, italic: false, underline: false, skip: false, uc: 1 };
      ignorableGroupPending = false;
      i++;
      continue;
    }

    if (ch === '\r' || ch === '\n') {
      i++;
      continue;
    }

    if (ch === '\\') {
      i++;
      if (i >= len) break;
      const next = rawRtf[i];

      if (next === '\\' || next === '{' || next === '}') {
        pushText(next);
        i++;
        continue;
      }
      if (next === '*') {
        ignorableGroupPending = true;
        state.skip = true;
        i++;
        continue;
      }
      if (next === '~') {
        pushText('\u00A0');
        i++;
        continue;
      }
      if (next === '_') {
        pushText('-');
        i++;
        continue;
      }
      if (next === '-') {
        i++;
        continue;
      }
      if (next === '\r' || next === '\n') {
        newParagraph();
        i++;
        continue;
      }
      if (next === "'") {
        const hex = rawRtf.slice(i + 1, i + 3);
        if (/^[0-9a-fA-F]{2}$/.test(hex)) {
          pushText(decodeCp1252Byte(parseInt(hex, 16)));
          i += 3;
        } else {
          i++;
        }
        continue;
      }

      // Control word: [a-zA-Z]+ followed by optional signed integer and optional space delimiter
      const wordMatch = rawRtf.slice(i).match(/^([a-zA-Z]+)(-?\d+)? ?/);
      if (!wordMatch) {
        i++;
        continue;
      }
      const word = wordMatch[1].toLowerCase();
      const paramStr = wordMatch[2];
      const param = paramStr !== undefined ? parseInt(paramStr, 10) : undefined;
      i += wordMatch[0].length;

      if (ignorableGroupPending || RTF_SKIP_DESTINATIONS.has(word)) {
        state.skip = true;
        ignorableGroupPending = false;
        continue;
      }

      switch (word) {
        case 'b':
          state.bold = param !== 0;
          break;
        case 'i':
          state.italic = param !== 0;
          break;
        case 'ul':
          state.underline = param !== 0;
          break;
        case 'ulnone':
          state.underline = false;
          break;
        case 'plain':
          state.bold = false;
          state.italic = false;
          state.underline = false;
          break;
        case 'par':
          newParagraph();
          break;
        case 'line':
          pushText('\n');
          break;
        case 'tab':
          pushText('\t');
          break;
        case 'emdash':
          pushText('—');
          break;
        case 'endash':
          pushText('–');
          break;
        case 'lquote':
          pushText('‘');
          break;
        case 'rquote':
          pushText('’');
          break;
        case 'ldblquote':
          pushText('“');
          break;
        case 'rdblquote':
          pushText('”');
          break;
        case 'bullet':
          pushText('•');
          break;
        case 'uc':
          if (param !== undefined && param >= 0) state.uc = param;
          break;
        case 'u':
          if (param !== undefined) {
            const codeUnit = param < 0 ? param + 65536 : param;
            pushText(String.fromCharCode(codeUnit));
            // Skip `state.uc` fallback replacement characters (e.g. '?' or \'xx)
            let skipped = 0;
            while (skipped < state.uc && i < len) {
              if (rawRtf[i] === '\\' && rawRtf[i + 1] === "'") {
                i += 4;
              } else if (rawRtf[i] === '{' || rawRtf[i] === '}') {
                break;
              } else {
                i += 1;
              }
              skipped += 1;
            }
          }
          break;
        default:
          break;
      }
      continue;
    }

    pushText(ch);
    i++;
  }

  const outHtml: string[] = [];
  for (const para of paragraphs) {
    const inner = para
      .map((chunk) => {
        let h = escapeHtmlText(chunk.text).replace(/\n/g, '<br/>');
        if (chunk.underline) h = `<u>${h}</u>`;
        if (chunk.italic) h = `<em>${h}</em>`;
        if (chunk.bold) h = `<strong>${h}</strong>`;
        return h;
      })
      .join('');
    const plain = inner.replace(/<[^>]+>/g, '').trim();
    if (!plain) continue;
    if (/^(?:BAB\s+[IVXLCDM0-9]+\b|CHAPTER\s+[IVXLCDM0-9]+\b)/i.test(plain) && plain.length <= 120) {
      outHtml.push(`<h1>${inner}</h1>`);
    } else if (/^\d+\.\d+\s+\S+/.test(plain) && plain.length <= 120) {
      outHtml.push(`<h2>${inner}</h2>`);
    } else {
      outHtml.push(`<p class="no-indent">${inner}</p>`);
    }
  }

  return outHtml.join('');
}

function decodeQuotedPrintable(raw: string): string {
  const unfolded = raw.replace(/=\r?\n/g, '');
  const bytes: number[] = [];
  for (let i = 0; i < unfolded.length; i++) {
    if (unfolded[i] === '=' && /^[0-9a-fA-F]{2}$/.test(unfolded.slice(i + 1, i + 3))) {
      bytes.push(parseInt(unfolded.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(unfolded.charCodeAt(i) & 0xff);
    }
  }
  try {
    return new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(bytes));
  } catch {
    return bytes.map((b) => String.fromCharCode(b)).join('');
  }
}

/**
 * Extracts and cleans HTML or MHTML documents that were saved with a `.doc` extension.
 */
export function parseHtmlOrMhtmlToHtml(rawText: string): string {
  let html = rawText.replace(/^\uFEFF/, '');

  // Handle MHTML multipart archives saved by Word / web exporters
  if (/^\s*MIME-Version\s*:/im.test(html) && /Content-Type\s*:\s*multipart\//im.test(html)) {
    const boundaryMatch = html.match(/boundary\s*=\s*"?([^"\r\n;]+)"?/i);
    if (boundaryMatch) {
      const parts = html.split(`--${boundaryMatch[1]}`);
      for (const part of parts) {
        if (/Content-Type\s*:\s*text\/html/i.test(part)) {
          const splitIdx = part.search(/\r?\n\r?\n/);
          if (splitIdx >= 0) {
            const headers = part.slice(0, splitIdx);
            const body = part.slice(splitIdx).replace(/^\r?\n\r?\n/, '');
            if (/Content-Transfer-Encoding\s*:\s*quoted-printable/i.test(headers)) {
              html = decodeQuotedPrintable(body);
            } else if (/Content-Transfer-Encoding\s*:\s*base64/i.test(headers)) {
              try {
                const cleanB64 = body.replace(/\s+/g, '');
                html = atob(cleanB64);
              } catch {
                html = body;
              }
            } else {
              html = body;
            }
            break;
          }
        }
      }
    }
  }

  // Strip MSO conditional comments, scripts, styles, and XML islands
  html = html
    .replace(/<!--\[if[^\]]*\]>[\s\S]*?<!\[endif\]-->/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<xml\b[\s\S]*?<\/xml>/gi, '')
    .replace(/<o:p\b[^>]*>[\s\S]*?<\/o:p>/gi, '');

  const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  if (bodyMatch) {
    html = bodyMatch[1];
  } else {
    html = html
      .replace(/<!doctype[^>]*>/gi, '')
      .replace(/<\/?(?:html|head|meta|title|link)[^>]*>/gi, '');
  }

  return html.trim();
}

function readUint16LE(buf: Uint8Array, offset: number): number {
  return buf[offset] | (buf[offset + 1] << 8);
}

function readUint32LE(buf: Uint8Array, offset: number): number {
  return (
    (buf[offset] |
      (buf[offset + 1] << 8) |
      (buf[offset + 2] << 16) |
      (buf[offset + 3] << 24)) >>>
    0
  );
}

/**
 * Strips Word binary field code sequences (\x13 ... \x14 display \x15 -> display)
 * and cleans internal non-printable control characters while preserving \r, \x0b, \x0c, \x07, \t.
 */
function cleanWordBinaryText(raw: string): string {
  let out = '';
  let fieldDepth = 0;
  let inFieldInstr = false;
  const instrStack: boolean[] = [];

  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if (code === 0x13) {
      // Field begin
      instrStack.push(inFieldInstr);
      fieldDepth += 1;
      inFieldInstr = true;
      continue;
    }
    if (code === 0x14) {
      // Field separator -> visible display result follows
      if (fieldDepth > 0) inFieldInstr = false;
      continue;
    }
    if (code === 0x15) {
      // Field end
      if (fieldDepth > 0) {
        fieldDepth -= 1;
        inFieldInstr = instrStack.pop() ?? false;
      }
      continue;
    }
    if (inFieldInstr) continue;

    // Preserve structural Word characters: \t (0x09), \x07 (cell/row), \x0b (soft break), \x0c (page break), \r (para)
    if (
      code === 0x09 ||
      code === 0x07 ||
      code === 0x0b ||
      code === 0x0c ||
      code === 0x0d ||
      code >= 0x20
    ) {
      // Skip Word's embedded object/picture/footnote placeholder glyphs
      if (code === 0xfffc || code === 0xfeff) continue;
      out += raw[i];
    }
  }
  return out;
}

/**
 * Converts extracted Word 97–2003 plain/structural text (with \r paragraphs, \x0b line breaks,
 * \x0c page breaks, and \x07 table cell/row markers) into clean AwanDocs HTML.
 */
export function wordBinaryTextToHtml(rawText: string): string {
  const cleaned = cleanWordBinaryText(rawText);
  const tokens = cleaned.split(/\r/);
  const blocks: string[] = [];

  let currentTableRows: string[][] = [];
  let currentRowCells: string[] = [];

  const flushTable = () => {
    if (currentRowCells.length > 0) {
      currentTableRows.push(currentRowCells);
      currentRowCells = [];
    }
    if (currentTableRows.length === 0) return;
    const maxCols = Math.max(1, ...currentTableRows.map((r) => r.length));
    const rowsHtml = currentTableRows
      .map((row, rIdx) => {
        const padded = [...row];
        while (padded.length < maxCols) padded.push('');
        const tag = rIdx === 0 && currentTableRows.length > 1 ? 'th' : 'td';
        return `<tr>${padded.map((cell) => `<${tag}>${cell}</${tag}>`).join('')}</tr>`;
      })
      .join('');
    blocks.push(`<table class="academic-table"><tbody>${rowsHtml}</tbody></table>`);
    currentTableRows = [];
  };

  for (const token of tokens) {
    // Check if this segment carries Word's \x07 table cell / row terminator
    if (token.includes('\x07')) {
      const parts = token.split('\x07');
      for (let p = 0; p < parts.length; p++) {
        const piece = parts[p];
        const cellHtml = escapeHtmlText(piece.replace(/\x0c/g, '').trim()).replace(/\x0b/g, '<br/>');
        if (p < parts.length - 1) {
          // Each \x07 closes a cell, or an empty trailing \x07 closes the row
          if (!cellHtml && currentRowCells.length > 0) {
            currentTableRows.push(currentRowCells);
            currentRowCells = [];
          } else {
            currentRowCells.push(cellHtml);
          }
        } else if (cellHtml) {
          currentRowCells.push(cellHtml);
        }
      }
      continue;
    }

    flushTable();

    if (token.includes('\x0c')) {
      const segments = token.split('\x0c');
      segments.forEach((seg, idx) => {
        if (idx > 0) blocks.push('<hr class="page-break-marker"/>');
        const trimmed = seg.trim();
        if (!trimmed) return;
        const inner = escapeHtmlText(trimmed).replace(/\x0b/g, '<br/>');
        blocks.push(formatParagraphOrHeadingHtml(trimmed, inner));
      });
      continue;
    }

    const trimmed = token.trim();
    if (!trimmed) continue;
    const inner = escapeHtmlText(trimmed).replace(/\x0b/g, '<br/>');
    blocks.push(formatParagraphOrHeadingHtml(trimmed, inner));
  }

  flushTable();
  return blocks.join('');
}

function formatParagraphOrHeadingHtml(plain: string, escapedHtml: string): string {
  const singleLine = plain.replace(/\s+/g, ' ').trim();
  if (
    singleLine.length <= 120 &&
    (/^(?:BAB|CHAPTER)\s+[IVXLCDM0-9]+\b/i.test(singleLine) ||
      /^(?:DAFTAR ISI|DAFTAR PUSTAKA|KATA PENGANTAR|ABSTRAK|ABSTRACT)$/i.test(singleLine))
  ) {
    return `<h1>${escapedHtml}</h1>`;
  }
  if (singleLine.length <= 120 && /^\d+\.\d+(?:\.\d+)?\s+\S+/.test(singleLine)) {
    return `<h2>${escapedHtml}</h2>`;
  }
  if (
    singleLine.length >= 4 &&
    singleLine.length <= 72 &&
    singleLine === singleLine.toUpperCase() &&
    /[A-Z]/.test(singleLine) &&
    !/[.!?]$/.test(singleLine)
  ) {
    return `<h2>${escapedHtml}</h2>`;
  }
  return `<p class="no-indent">${escapedHtml}</p>`;
}

/**
 * Parses a genuine Word 97–2003 OLE2 binary `.doc` file using lazy-loaded `cfb`
 * by reading the FIB (File Information Block) and Piece Table (`Clx` / `PlcPcd`).
 */
async function parseOle2WordDocToHtml(bytes: Uint8Array): Promise<string> {
  const cfbImport = await import('cfb');
  const CFB = (cfbImport as unknown as { default?: typeof cfbImport }).default ?? cfbImport;

  let container: ReturnType<typeof CFB.read>;
  try {
    container = CFB.read(bytes, { type: 'array' });
  } catch {
    throw new Error('Berkas .doc biner tidak valid atau rusak (gagal membaca struktur OLE2).');
  }

  const wordEntry = CFB.find(container, 'WordDocument') || CFB.find(container, '/WordDocument');
  if (!wordEntry || !wordEntry.content || wordEntry.content.length < 0x01aa) {
    throw new Error('Stream WordDocument tidak ditemukan di dalam berkas .doc ini.');
  }

  const wordStream =
    wordEntry.content instanceof Uint8Array
      ? wordEntry.content
      : new Uint8Array(wordEntry.content as number[]);

  const wIdent = readUint16LE(wordStream, 0x00);
  if (wIdent !== 0xa5ec && wIdent !== 0xa5dc) {
    throw new Error('Berkas OLE2 ini bukan dokumen Microsoft Word (.doc) yang dikenali.');
  }

  const flags = readUint16LE(wordStream, 0x0a);
  const fEncrypted = (flags & 0x0100) !== 0;
  if (fEncrypted) {
    throw new Error('Berkas .doc ini terenkripsi / dilindungi kata sandi sehingga tidak dapat dibuka.');
  }

  const tableStreamName = (flags & 0x0200) !== 0 ? '1Table' : '0Table';
  const tableEntry =
    CFB.find(container, tableStreamName) ||
    CFB.find(container, `/${tableStreamName}`) ||
    CFB.find(container, '1Table') ||
    CFB.find(container, '0Table');

  const ccpText = readUint32LE(wordStream, 0x004c);
  const fcClx = readUint32LE(wordStream, 0x01a2);
  const lcbClx = readUint32LE(wordStream, 0x01a6);

  let extractedText = '';

  if (tableEntry && tableEntry.content && lcbClx > 0) {
    const tableStream =
      tableEntry.content instanceof Uint8Array
        ? tableEntry.content
        : new Uint8Array(tableEntry.content as number[]);

    if (fcClx + lcbClx <= tableStream.length) {
      let pos = fcClx;
      const clxEnd = fcClx + lcbClx;

      // Skip optional Prc entries (clxt === 0x01) until we reach Pcdt (clxt === 0x02)
      while (pos < clxEnd && tableStream[pos] === 0x01) {
        if (pos + 3 > clxEnd) break;
        const cbGrpprl = readUint16LE(tableStream, pos + 1);
        pos += 3 + cbGrpprl;
      }

      if (pos + 5 <= clxEnd && tableStream[pos] === 0x02) {
        const plcPcdSize = readUint32LE(tableStream, pos + 1);
        const plcStart = pos + 5;
        if (plcPcdSize >= 16 && plcStart + plcPcdSize <= tableStream.length) {
          const pieceCount = Math.floor((plcPcdSize - 4) / 12);
          const pcdArrayStart = plcStart + (pieceCount + 1) * 4;
          const maxCp = ccpText > 0 ? ccpText : Number.MAX_SAFE_INTEGER;

          const pieces: string[] = [];
          for (let i = 0; i < pieceCount; i++) {
            const cpStart = readUint32LE(tableStream, plcStart + i * 4);
            const cpEnd = readUint32LE(tableStream, plcStart + (i + 1) * 4);
            if (cpStart >= maxCp) break;
            const effectiveEnd = Math.min(cpEnd, maxCp);
            const charCount = effectiveEnd > cpStart ? effectiveEnd - cpStart : 0;
            if (charCount === 0) continue;

            const pcdOffset = pcdArrayStart + i * 8;
            if (pcdOffset + 6 > tableStream.length) break;
            const fcRaw = readUint32LE(tableStream, pcdOffset + 2);
            const isCompressed = (fcRaw & 0x40000000) !== 0;
            const fcVal = fcRaw & 0x3fffffff;

            if (isCompressed) {
              const byteStart = fcVal >> 1;
              const byteEnd = Math.min(wordStream.length, byteStart + charCount);
              let chunk = '';
              for (let b = byteStart; b < byteEnd; b++) {
                chunk += decodeCp1252Byte(wordStream[b]);
              }
              pieces.push(chunk);
            } else {
              const byteStart = fcVal;
              const byteEnd = Math.min(wordStream.length, byteStart + charCount * 2);
              let chunk = '';
              for (let b = byteStart; b + 1 < byteEnd; b += 2) {
                chunk += String.fromCharCode(readUint16LE(wordStream, b));
              }
              pieces.push(chunk);
            }
          }
          extractedText = pieces.join('');
        }
      }
    }
  }

  // Fallback for Word 6.0 / 95 files without FibRgFcLcb97 Piece Table
  if (!extractedText.trim()) {
    const fcMin = readUint32LE(wordStream, 0x0018);
    const fcMac = readUint32LE(wordStream, 0x001c);
    if (fcMac > fcMin && fcMac <= wordStream.length) {
      let chunk = '';
      for (let b = fcMin; b < fcMac; b++) {
        chunk += decodeCp1252Byte(wordStream[b]);
      }
      extractedText = chunk;
    }
  }

  const html = wordBinaryTextToHtml(extractedText);
  if (!html.trim()) {
    throw new Error('Tidak ditemukan teks yang dapat dibaca dari berkas .doc ini.');
  }
  return html;
}

/**
 * Entry point for parsing any `.doc` file buffer locally in the browser.
 */
export async function parseLegacyDocArrayBuffer(
  arrayBuffer: ArrayBuffer
): Promise<LegacyDocParseResult> {
  const bytes = new Uint8Array(arrayBuffer);
  const format = detectLegacyDocFormat(bytes);

  if (format === 'docx') {
    return { format: 'docx', redirectToDocx: true };
  }

  if (format === 'rtf') {
    const rawText = new TextDecoder('latin1').decode(bytes);
    const html = parseRtfToHtml(rawText);
    if (!html.trim()) {
      throw new Error('Berkas RTF (.doc) kosong atau tidak memiliki teks yang dapat dibaca.');
    }
    return { format: 'rtf', html };
  }

  if (format === 'html') {
    const rawText = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    const html = parseHtmlOrMhtmlToHtml(rawText);
    if (!html.trim()) {
      throw new Error('Berkas HTML/MHTML (.doc) tidak memiliki konten yang dapat dibaca.');
    }
    return { format: 'html', html };
  }

  if (format === 'ole2') {
    const html = await parseOle2WordDocToHtml(bytes);
    return { format: 'ole2', html };
  }

  throw new Error(
    'Format berkas .doc tidak dikenali atau berkas rusak. Pastikan file merupakan dokumen Microsoft Word (.doc/.docx), RTF, atau HTML yang valid.'
  );
}
