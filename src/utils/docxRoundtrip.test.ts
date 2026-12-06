import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { createDocumentFromTemplate } from '../data/templates';
import type { AwanDocument, DocSection } from '../types/document';
import {
  deduplicateImportedFrontMatter,
  isTocEntryLine,
  stripLeadingIndentArtifactsFromHtml,
} from './documentImporter';
import {
  computePageNumbers,
  extractCaptions,
  generateTocEntries,
  stripLeadingParagraphWhitespaceAndTabs,
} from './documentLogic';
import { buildDocxUint8Array } from './docxExporter';
import { normalizePdfLineBreaks, plainTextToSanitizedHtml } from './pasteSanitizer';

function extractParagraphXmlBlocks(documentXml: string): string[] {
  return documentXml.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [];
}

function getParagraphPlainText(pXml: string): string {
  const texts = pXml.match(/<w:t(?:\s+[^>]*)?>([\s\S]*?)<\/w:t>/g) || [];
  return texts
    .map((t) =>
      t
        .replace(/^<w:t(?:\s+[^>]*)?>/, '')
        .replace(/<\/w:t>$/, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
    )
    .join('');
}

test('DOCX export keeps Cover free of dummy/garbage headers and enables titlePg separation', async () => {
  const base = createDocumentFromTemplate('skripsi');
  const doc: AwanDocument = {
    ...base,
    headerText: 'Skripsi Teknik Informatika - Running Header',
    pageSetup: {
      ...base.pageSetup,
      differentFirstPage: true,
    },
    metadata: {
      ...base.metadata,
      documentTitle: 'RANCANG BANGUN SISTEM AKADEMIK',
      authorName: 'Aulia Rahman',
      university: 'UNIVERSITAS GADJAH MADA',
    },
  };

  const bytes = await buildDocxUint8Array(doc);
  const zip = await JSZip.loadAsync(bytes);
  const docXml = await zip.file('word/document.xml')?.async('string');
  assert.ok(docXml, 'word/document.xml must exist in exported .docx');

  // Must not contain synthetic dummy cover markers
  assert.equal(docXml.includes('DOKUMEN IMPOR'), false);
  assert.equal(docXml.includes('DISUSUN OLEH: USER'), false);

  // First section must declare <w:titlePg/> so running header never appears on Cover
  assert.ok(/<w:titlePg\b/.test(docXml), 'Cover section should declare <w:titlePg/>');

  // Importer deduplication must also strip any synthetic placeholder cover from older files
  const noisySections: DocSection[] = [
    {
      id: 'dummy-cover',
      title: 'HALAMAN SAMPUL (COVER)',
      kind: 'cover',
      region: 'cover',
      contentHtml:
        '<p class="no-indent">DOKUMEN IMPOR</p><p class="no-indent">UNIVERSITAS NUSANTARA TEKNOLOGI</p><p class="no-indent">210411100142</p>',
    },
    {
      id: 'real-cover',
      title: 'HALAMAN SAMPUL (COVER)',
      kind: 'cover',
      region: 'cover',
      contentHtml:
        '<p class="no-indent">SKRIPSI</p><p class="no-indent">RANCANG BANGUN SISTEM AKADEMIK</p><p class="no-indent">UNIVERSITAS GADJAH MADA</p>',
      manualOverride: true,
    },
    {
      id: 'bab-1',
      title: 'BAB I PENDAHULUAN',
      kind: 'bab',
      region: 'body',
      contentHtml: '<p>Latar belakang penelitian.</p>',
    },
  ];
  const deduped = deduplicateImportedFrontMatter(noisySections);
  const covers = deduped.filter((s) => s.kind === 'cover');
  assert.equal(covers.length, 1);
  assert.equal(covers[0].contentHtml.includes('UNIVERSITAS NUSANTARA TEKNOLOGI'), false);
  assert.equal(covers[0].contentHtml.includes('UNIVERSITAS GADJAH MADA'), true);
});

test('DOCX TOC structure never leaks as ghost headings and never duplicates page numbers', async () => {
  const doc = createDocumentFromTemplate('skripsi');
  const pageMap = computePageNumbers(doc.sections, 'academic');
  const tocEntries = generateTocEntries(doc.sections, pageMap);

  // Cover must never appear in Daftar Isi
  assert.equal(
    tocEntries.some((e) => e.title.toUpperCase().includes('SAMPUL') || e.title.toUpperCase().includes('COVER')),
    false
  );

  // Every TOC entry must have a clean single page label
  for (const entry of tocEntries) {
    assert.ok(entry.pageLabel.length > 0, `TOC entry "${entry.title}" must have a page label`);
    assert.equal(
      /\b(\d+|[ivxlcdm]+)\s+\1\b/i.test(entry.pageLabel),
      false,
      `TOC page label must not duplicate page number: "${entry.pageLabel}"`
    );
  }

  // Export to real .docx and verify TOC paragraphs contain a tab + single page number without duplication
  const bytes = await buildDocxUint8Array(doc);
  const zip = await JSZip.loadAsync(bytes);
  const docXml = await zip.file('word/document.xml')?.async('string');
  assert.ok(docXml);

  const paragraphs = extractParagraphXmlBlocks(docXml);
  const tocDotLeaderParagraphs = paragraphs.filter((p) => p.includes('w:leader="dot"'));
  assert.ok(tocDotLeaderParagraphs.length >= tocEntries.length, 'Exported DOCX must contain dot-leader TOC lines');

  for (const tocP of tocDotLeaderParagraphs) {
    assert.ok(tocP.includes('<w:tab/>') || tocP.includes('\t'), 'TOC line must preserve internal tab before page number');
    const txt = getParagraphPlainText(tocP).trim();
    assert.equal(
      /\s(\d+|[ivxlcdm]+)\s+\1$/i.test(txt),
      false,
      `TOC paragraph must not end with duplicated page number: "${txt}"`
    );
  }

  // Ghost TOC lines imported as empty headings must be stripped by deduplicateImportedFrontMatter
  assert.equal(isTocEntryLine('1.1 Latar Belakang Masalah ........ 4'), true);
  const withGhostToc: DocSection[] = [
    ...doc.sections,
    {
      id: 'ghost-toc-sub',
      title: '1.1 Latar Belakang Masalah 4',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-1',
      contentHtml: '',
    },
  ];
  const cleaned = deduplicateImportedFrontMatter(withGhostToc);
  assert.equal(
    cleaned.some((s) => s.id === 'ghost-toc-sub'),
    false,
    'Ghost TOC heading section must be removed'
  );
});

test('Sub-bab numbering (1.1, 1.2, 2.1, 3.1) remains intact after DOCX export', async () => {
  const base = createDocumentFromTemplate('skripsi');
  const expectedSubbabs = [
    '1.1 Latar Belakang',
    '1.2 Rumusan Masalah',
    '2.1 Tinjauan Pustaka',
    '3.1 Metodologi Penelitian',
  ];

  const customSections: DocSection[] = [
    base.sections[0], // cover
    {
      id: 'toc-1',
      title: 'DAFTAR ISI',
      kind: 'daftar_isi',
      region: 'front',
      contentHtml: '',
    },
    {
      id: 'bab-1',
      title: 'BAB I PENDAHULUAN',
      kind: 'bab',
      region: 'body',
      contentHtml: '',
    },
    {
      id: 'sub-1-1',
      title: '1.1 Latar Belakang',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-1',
      contentHtml: '<p>Paragraf latar belakang penelitian yang terstruktur.</p>',
    },
    {
      id: 'sub-1-2',
      title: '1.2 Rumusan Masalah',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-1',
      contentHtml: '<p>Paragraf rumusan masalah utama.</p>',
    },
    {
      id: 'bab-2',
      title: 'BAB II LANDASAN TEORI',
      kind: 'bab',
      region: 'body',
      contentHtml: '',
    },
    {
      id: 'sub-2-1',
      title: '2.1 Tinjauan Pustaka',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-2',
      contentHtml: '<p>Uraian literatur terkait.</p>',
    },
    {
      id: 'bab-3',
      title: 'BAB III METODOLOGI PENELITIAN',
      kind: 'bab',
      region: 'body',
      contentHtml: '',
    },
    {
      id: 'sub-3-1',
      title: '3.1 Metodologi Penelitian',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-3',
      contentHtml: '<p>Tahapan metode penelitian dan evaluasi.</p>',
    },
  ];

  const doc: AwanDocument = { ...base, sections: customSections };
  const bytes = await buildDocxUint8Array(doc);
  const zip = await JSZip.loadAsync(bytes);
  const docXml = await zip.file('word/document.xml')?.async('string');
  assert.ok(docXml);

  for (const heading of expectedSubbabs) {
    assert.ok(
      docXml.includes(heading),
      `Exported word/document.xml must preserve exact sub-bab numbering "${heading}"`
    );
  }
});

test('No leading double tabs on firstLine-indented body paragraphs while preserving internal tabs on Cover and TOC', async () => {
  // 1. Importer HTML tab cleaner handles multi-span tabs, space+tab, and keeps internal tabs
  const bab3SpanTabs = stripLeadingIndentArtifactsFromHtml(
    '<span>&emsp;</span><span>&emsp;</span>Berdasarkan pengujian di Bab III.'
  );
  assert.equal(bab3SpanTabs.hadLeadingTab, true);
  assert.equal(bab3SpanTabs.html, 'Berdasarkan pengujian di Bab III.');

  const bab3SpaceThenTab = stripLeadingIndentArtifactsFromHtml('  &nbsp;\t\tMetode evaluasi sistem.');
  assert.equal(bab3SpaceThenTab.hadLeadingTab, true);
  assert.equal(bab3SpaceThenTab.html, 'Metode evaluasi sistem.');

  // Cover colon alignment internal tabs must remain intact
  const coverColonLine = stripLeadingIndentArtifactsFromHtml('Nama&emsp;&emsp;:&emsp;Aulia Rahman');
  assert.equal(coverColonLine.hadLeadingTab, false);
  assert.equal(coverColonLine.html, 'Nama&emsp;&emsp;:&emsp;Aulia Rahman');

  // Exporter leading tab + excess space cleaner preserves internal tabs
  assert.equal(
    stripLeadingParagraphWhitespaceAndTabs('\t\t   \u2003\u00A0Paragraf Bab III seragam.'),
    'Paragraf Bab III seragam.'
  );
  assert.equal(
    stripLeadingParagraphWhitespaceAndTabs('NIM\t: 210411100142'),
    'NIM\t: 210411100142'
  );

  // 2. Verify exported DOCX XML has zero paragraphs combining w:firstLine with a leading <w:tab/>
  const doc = createDocumentFromTemplate('skripsi');
  const bytes = await buildDocxUint8Array(doc);
  const zip = await JSZip.loadAsync(bytes);
  const docXml = await zip.file('word/document.xml')?.async('string');
  assert.ok(docXml);

  const paragraphs = extractParagraphXmlBlocks(docXml);
  for (const pXml of paragraphs) {
    const hasFirstLine = /<w:ind\b[^>]*w:firstLine="(?!0")\d+"/.test(pXml);
    if (!hasFirstLine) continue;
    // Strip pPr and check the very first run content inside this paragraph
    const bodyWithoutPr = pXml.replace(/<w:pPr[\s\S]*?<\/w:pPr>/, '');
    const startsWithTabElement = /^<w:p\b[^>]*>\s*<w:r\b[^>]*>(?:\s*<w:rPr[\s\S]*?<\/w:rPr>)?\s*<w:tab\s*\/>/.test(
      bodyWithoutPr
    );
    const plain = getParagraphPlainText(pXml);
    assert.equal(
      startsWithTabElement || /^\t+/.test(plain),
      false,
      `Indented paragraph must not start with leading tab: "${plain.slice(0, 60)}"`
    );
  }
});

test('Auto Daftar Gambar/Tabel captions and Smart Paste PDF sanitizer work cleanly', () => {
  const doc = createDocumentFromTemplate('skripsi');
  const enriched: AwanDocument = {
    ...doc,
    sections: doc.sections.map((s) =>
      s.id === 'bab-1' || s.parentId === 'bab-1'
        ? {
            ...s,
            contentHtml:
              `${s.contentHtml}<figure><figcaption>Gambar 1.1 Arsitektur AwanDocs</figcaption></figure>` +
              `<p class="table-caption">Tabel 1.1 Perbandingan Performa</p><table class="academic-table"><thead><tr><th>Fitur</th><th>Skor</th></tr></thead><tbody><tr><td>Kecepatan</td><td>60fps</td></tr></tbody></table>`,
          }
        : s
    ),
  };

  const pageMap = computePageNumbers(enriched.sections, 'academic');
  const { figures, tables } = extractCaptions(enriched.sections, pageMap);
  assert.ok(figures.some((f) => f.label.includes('Gambar 1.1 Arsitektur AwanDocs')));
  assert.ok(tables.some((t) => t.label.includes('Tabel 1.1 Perbandingan Performa')));

  // Smart Paste PDF sanitizer merges broken mid-sentence wraps & de-hyphenates while keeping paragraphs
  const pdfCopy = 'Penelitian ini membahas opti-\nmasi performa pada aplikasi\npengolah kata berbasis web.\n\nParagraf kedua dimulai di sini.';
  const normalized = normalizePdfLineBreaks(pdfCopy);
  assert.equal(
    normalized,
    'Penelitian ini membahas optimasi performa pada aplikasi pengolah kata berbasis web.\n\nParagraf kedua dimulai di sini.'
  );
  assert.equal(
    plainTextToSanitizedHtml(pdfCopy),
    '<p>Penelitian ini membahas optimasi performa pada aplikasi pengolah kata berbasis web.</p><p>Paragraf kedua dimulai di sini.</p>'
  );
});
