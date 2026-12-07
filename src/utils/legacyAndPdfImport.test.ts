import assert from 'node:assert/strict';
import test from 'node:test';
import {
  detectLegacyDocFormat,
  parseHtmlOrMhtmlToHtml,
  parseLegacyDocArrayBuffer,
  parseRtfToHtml,
  wordBinaryTextToHtml,
} from './docLegacyImporter';
import {
  detectPdfFontStyle,
  reconstructPdfPagesToHtml,
  type PdfExtractedPage,
} from './pdfImporter';

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

test('Legacy .doc magic-byte detection handles DOCX-as-DOC, RTF-as-DOC, HTML/MHTML-as-DOC, OLE2, and corrupted bytes', async () => {
  // 1. Renamed .docx (PK\x03\x04)
  const pkBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00]);
  assert.equal(detectLegacyDocFormat(pkBytes), 'docx');
  const docxRes = await parseLegacyDocArrayBuffer(toArrayBuffer(pkBytes));
  assert.equal(docxRes.format, 'docx');
  assert.equal(docxRes.redirectToDocx, true);

  // 2. RTF saved as .doc
  const rtfSrc =
    '{\\rtf1\\ansi{\\fonttbl{\\f0 Times New Roman;}}\\b BAB I PENDAHULUAN\\b0\\par Paragraf dengan \\i miring\\i0 dan \\\'93kutipan\\\'94 serta \\u233?l\\\'e8ve.\\par}';
  const rtfBytes = new TextEncoder().encode(rtfSrc);
  assert.equal(detectLegacyDocFormat(rtfBytes), 'rtf');
  const rtfRes = await parseLegacyDocArrayBuffer(toArrayBuffer(rtfBytes));
  assert.equal(rtfRes.format, 'rtf');
  assert.ok(rtfRes.html?.includes('<h1><strong>BAB I PENDAHULUAN</strong></h1>'));
  assert.ok(rtfRes.html?.includes('<em>miring</em>'));
  assert.ok(rtfRes.html?.includes('“kutipan”'));
  assert.ok(rtfRes.html?.includes('élève'));

  // 3. HTML / MHTML saved as .doc
  const htmlSrc =
    '<!DOCTYPE html><html><head><style>body{color:red}</style></head><body><h1>LAPORAN</h1><p>Isi dokumen HTML.</p><table><tr><td>Sel A</td><td>Sel B</td></tr></table></body></html>';
  const htmlBytes = new TextEncoder().encode(htmlSrc);
  assert.equal(detectLegacyDocFormat(htmlBytes), 'html');
  const htmlRes = await parseLegacyDocArrayBuffer(toArrayBuffer(htmlBytes));
  assert.equal(htmlRes.format, 'html');
  assert.ok(htmlRes.html?.includes('<h1>LAPORAN</h1>'));
  assert.ok(htmlRes.html?.includes('Sel A'));
  assert.equal(htmlRes.html?.includes('color:red'), false, '<style> blocks must be stripped');

  const mhtmlSrc = [
    'MIME-Version: 1.0',
    'Content-Type: multipart/related; boundary="----=_Part_1"',
    '',
    '------=_Part_1',
    'Content-Type: text/html; charset="utf-8"',
    'Content-Transfer-Encoding: quoted-printable',
    '',
    '<html><body><p>Halo =E2=80=94 MHTML Word</p></body></html>',
    '------=_Part_1--',
  ].join('\r\n');
  const mhtmlBytes = new TextEncoder().encode(mhtmlSrc);
  assert.equal(detectLegacyDocFormat(mhtmlBytes), 'html');
  const mhtmlClean = parseHtmlOrMhtmlToHtml(mhtmlSrc);
  assert.ok(mhtmlClean.includes('Halo — MHTML Word'));

  // 4. OLE2 signature detection
  const oleBytes = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0x00, 0x00]);
  assert.equal(detectLegacyDocFormat(oleBytes), 'ole2');

  // 5. Corrupted / unknown bytes throw clear error
  const garbageBytes = new Uint8Array([0x01, 0x02, 0x03, 0x04, 0x99, 0xaa, 0xbb, 0xcc]);
  assert.equal(detectLegacyDocFormat(garbageBytes), 'unknown');
  await assert.rejects(
    () => parseLegacyDocArrayBuffer(toArrayBuffer(garbageBytes)),
    /tidak dikenali|rusak/i
  );
});

test('Word 97–2003 binary text converter extracts paragraphs, field display values, page breaks, and \\x07 tables', () => {
  const rawBinaryText = [
    'BAB I PENDAHULUAN',
    'Paragraf dengan \x13 HYPERLINK "https://example.com" \x14Tautan Terlihat\x15 dan baris\x0bbaru.',
    'Kolom 1\x07Kolom 2\x07\x07',
    'Nilai A\x07Nilai B\x07\x07',
    'Paragraf sebelum pindah halaman.\x0cParagraf halaman kedua.',
  ].join('\r');

  const html = wordBinaryTextToHtml(rawBinaryText);
  assert.ok(html.includes('<h1>BAB I PENDAHULUAN</h1>'));
  assert.ok(html.includes('Tautan Terlihat'), 'Field display text between \\x14 and \\x15 must survive');
  assert.equal(html.includes('HYPERLINK'), false, 'Field instruction between \\x13 and \\x14 must be stripped');
  assert.ok(html.includes('<br/>baru.'), 'Vertical tab \\x0b must become <br/>');
  assert.ok(html.includes('<table class="academic-table">'), '\\x07 cell delimiters must become HTML <table>');
  assert.ok(html.includes('<th>Kolom 1</th>') && html.includes('<td>Nilai B</td>'));
  assert.ok(html.includes('<hr class="page-break-marker"/>'), 'Form feed \\x0c must become page-break-marker');

  // Direct RTF helper sanity check
  const rtf = parseRtfToHtml('{\\rtf1\\ansi\\ul Garis Bawah\\ulnone\\par}');
  assert.ok(rtf.includes('<u>Garis Bawah</u>'));
});

test('PDF layout reconstructor groups lines, merges paragraphs, detects headings & styles, and flags scanned PDFs', () => {
  assert.deepEqual(detectPdfFontStyle('ABCDEE+TimesNewRomanPS-BoldItalicMT'), { bold: true, italic: true });
  assert.deepEqual(detectPdfFontStyle('g_d0_f1', 'Times New Roman Bold'), { bold: true, italic: false });

  const pages: PdfExtractedPage[] = [
    {
      pageNumber: 1,
      width: 595,
      height: 842,
      items: [
        // Title (18pt bold -> h1)
        { str: 'ANALISIS', x: 72, y: 760, width: 90, fontSize: 18, fontName: 'F1-Bold', bold: true, italic: false },
        { str: 'SISTEM', x: 170, y: 760.5, width: 70, fontSize: 18, fontName: 'F1-Bold', bold: true, italic: false },
        // Subheading (13.5pt bold -> h2)
        { str: '1.1 Latar Belakang', x: 72, y: 720, width: 140, fontSize: 13.5, fontName: 'F1-Bold', bold: true, italic: false },
        // Paragraph 1 (2 lines close together at y=696 & y=680 -> merged into one <p>)
        { str: 'Ini adalah kalimat pertama dengan', x: 72, y: 696, width: 210, fontSize: 11, fontName: 'F2', bold: false, italic: false },
        { str: 'penekanan miring', x: 288, y: 696, width: 100, fontSize: 11, fontName: 'F2-Italic', bold: false, italic: true },
        { str: 'yang berlanjut rapi pada baris berikutnya.', x: 72, y: 680, width: 240, fontSize: 11, fontName: 'F2', bold: false, italic: false },
        // Paragraph 2 (larger vertical gap y=645 -> new <p>)
        { str: 'Paragraf kedua membahas', x: 72, y: 645, width: 150, fontSize: 11, fontName: 'F2', bold: false, italic: false },
        { str: 'hasil penting', x: 228, y: 645, width: 80, fontSize: 11, fontName: 'F2-Bold', bold: true, italic: false },
        // Isolated footer page number near bottom edge (should be filtered out)
        { str: '1', x: 295, y: 36, width: 8, fontSize: 10, fontName: 'F2', bold: false, italic: false },
      ],
    },
    {
      pageNumber: 2,
      width: 595,
      height: 842,
      items: [
        { str: 'Paragraf pada halaman kedua setelah page break.', x: 72, y: 760, width: 260, fontSize: 11, fontName: 'F2', bold: false, italic: false },
      ],
    },
  ];

  const res = reconstructPdfPagesToHtml(pages);
  assert.equal(res.isScannedLikely, false);
  assert.equal(res.pageCount, 2);
  assert.ok(res.html.includes('<h1>ANALISIS SISTEM</h1>'), `Expected merged <h1>, got: ${res.html}`);
  assert.ok(res.html.includes('<h2>1.1 Latar Belakang</h2>'), `Expected <h2>, got: ${res.html}`);
  assert.ok(
    res.html.includes('Ini adalah kalimat pertama dengan <em>penekanan miring</em> yang berlanjut rapi pada baris berikutnya.'),
    `Adjacent lines should merge into 1 paragraph with <em>, got: ${res.html}`
  );
  assert.ok(res.html.includes('<strong>hasil penting</strong>'), 'Inline bold runs should survive');
  assert.ok(res.html.includes('<hr class="page-break-marker"/>'), 'Page break between PDF pages must be preserved');
  assert.ok(res.html.includes('Paragraf pada halaman kedua'), 'Page 2 content must be included');

  // Scanned / image-only PDF detection
  const scannedRes = reconstructPdfPagesToHtml([
    { pageNumber: 1, width: 595, height: 842, items: [] },
    { pageNumber: 2, width: 595, height: 842, items: [{ str: ' ', x: 0, y: 0, width: 0, fontSize: 10, fontName: 'F1', bold: false, italic: false }] },
  ]);
  assert.equal(scannedRes.isScannedLikely, true, 'Empty/image-only PDF must be flagged as scanned');
});
