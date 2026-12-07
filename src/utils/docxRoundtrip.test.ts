import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { createDocumentFromTemplate } from '../data/templates';
import type { AwanDocument, DocSection } from '../types/document';
import {
  applyBibliographyHangingIndentHtml,
  computeTableGridPercentages,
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
import { buildDocxUint8Array, computeDocxColumnWidthsDxa } from './docxExporter';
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

test('DOCX table column widths (tblGrid -> colgroup -> DXA) and multi-line cells preserve ratios accurately', async () => {
  // 1. Importer tblGrid twips -> percentage ratios
  const gridTwips = [1587, 3969, 2381]; // 20% / 50% / 30% on 7937 twips (A4 4-4-3-3 usable width)
  const pcts = computeTableGridPercentages(gridTwips);
  assert.deepEqual(pcts, [20, 50, 30]);

  // 2. Exporter colgroup pct -> exact DXA columnWidths summing to usable width
  const usableA4Twips = 11906 - 2268 - 1701; // 7937 twips
  const dxaWidths = computeDocxColumnWidthsDxa(usableA4Twips, pcts, 3);
  assert.equal(dxaWidths.length, 3);
  assert.equal(
    dxaWidths.reduce((a, b) => a + b, 0),
    usableA4Twips,
    'Sum of exported columnWidths must match usable page width exactly'
  );
  assert.ok(dxaWidths[1] > dxaWidths[2] && dxaWidths[2] > dxaWidths[0], 'Column ratio 50% > 30% > 20% preserved');

  // 3. Verify exported styles.xml locks default document font, size (half-pt), black color, and line spacing
  const base = createDocumentFromTemplate('skripsi');
  const doc: AwanDocument = {
    ...base,
    pageSetup: {
      ...base.pageSetup,
      defaultFontFamily: 'Times New Roman',
      defaultFontSizePt: 12,
      defaultLineSpacing: 1.5,
      paragraphSpacingBeforePt: 0,
      paragraphSpacingAfterPt: 6,
    },
  };
  const bytes = await buildDocxUint8Array(doc);
  const zip = await JSZip.loadAsync(bytes);
  const stylesXml = await zip.file('word/styles.xml')?.async('string');
  assert.ok(stylesXml, 'word/styles.xml must exist');
  assert.ok(stylesXml.includes('Times New Roman'), 'styles.xml must lock default font family');
  assert.ok(/w:sz\s+w:val="24"/.test(stylesXml), 'styles.xml must lock 12pt as 24 half-points');
  assert.ok(/w:line="360"/.test(stylesXml), 'styles.xml must lock 1.5 line spacing as 360 twips');
  assert.ok(/w:color\s+w:val="000000"/.test(stylesXml), 'styles.xml must lock default black text color');
});

test('Internal tabs in Cover/TOC survive intact while leading double tabs on body paragraphs normalize cleanly', () => {
  // Cover multi-author key-value lines with raw tabs must keep every internal tab
  const coverRow1 = stripLeadingIndentArtifactsFromHtml('Nama\t: Aulia Rahman &amp; Budi Santoso');
  assert.equal(coverRow1.hadLeadingTab, false);
  assert.equal(coverRow1.html, 'Nama\t: Aulia Rahman &amp; Budi Santoso');

  const coverRow2 = stripLeadingIndentArtifactsFromHtml('NIM\t: 210411100142 / 210411100143');
  assert.equal(coverRow2.hadLeadingTab, false);
  assert.equal(coverRow2.html, 'NIM\t: 210411100142 / 210411100143');

  // TOC entry with internal tab is recognized and keeps internal tab
  assert.equal(isTocEntryLine('BAB I PENDAHULUAN\t1'), true);
  assert.equal(isTocEntryLine('1.1 Latar Belakang\t2'), true);

  // Leading raw tab + spaces on body paragraph are cleanly stripped (prevents double-indent with w:firstLine)
  const bodyDoubleIndent = stripLeadingIndentArtifactsFromHtml('\t  \tParagraf isi dengan tab ganda di awal.');
  assert.equal(bodyDoubleIndent.hadLeadingTab, true);
  assert.equal(bodyDoubleIndent.html, 'Paragraf isi dengan tab ganda di awal.');
});

test('Daftar Pustaka hanging indent (720/720 twips) and Unicode diacritics/superscripts remain intact in DOCX roundtrip', async () => {
  const diacriticTitle = 'Kajian Al-Qur’ān, Ḥadīth Ṣaḥīḥ, dan ḍamīr pada Naskah Klasik¹²';
  const diacriticAuthor = 'Al-Bukhārī, M. I.';

  // 1. HTML bibliography helper applies 1.27cm hanging indent without corrupting Unicode diacritics or superscripts
  const bibHtml = applyBibliographyHangingIndentHtml(
    `<p>\t${diacriticAuthor} (2024). <em>${diacriticTitle}</em><sup>1</sup>. Pustaka Ṣāliḥ.</p>`
  );
  assert.ok(bibHtml.includes('bib-hanging'), 'Bibliography paragraph must receive bib-hanging class');
  assert.ok(bibHtml.includes('margin-left:1.27cm'), 'Bibliography paragraph must set 1.27cm left margin');
  assert.ok(bibHtml.includes('text-indent:-1.27cm'), 'Bibliography paragraph must set -1.27cm hanging indent');
  assert.ok(bibHtml.includes('Al-Qur’ān'), 'Unicode ā diacritic must be preserved');
  assert.ok(bibHtml.includes('Ḥadīth Ṣaḥīḥ'), 'Unicode Ḥ, ī, Ṣ, ḥ diacritics must be preserved');
  assert.ok(bibHtml.includes('ḍamīr'), 'Unicode ḍ diacritic must be preserved');
  assert.ok(bibHtml.includes('¹²') && bibHtml.includes('<sup>1</sup>'), 'Superscripts must be preserved');

  // 2. Smart Paste sanitizer also preserves Unicode diacritics & superscripts untouched
  const sanitized = plainTextToSanitizedHtml(`${diacriticTitle} (Catatan ṭālib & ẓāhir).`);
  assert.ok(sanitized.includes('Al-Qur’ān') && sanitized.includes('ṭālib') && sanitized.includes('ẓāhir') && sanitized.includes('¹²'));

  // 3. Export real .docx with diacritics/superscripts in bibliography and verify exact hanging indent 720/720 in XML
  const base = createDocumentFromTemplate('skripsi');
  const doc: AwanDocument = {
    ...base,
    citationStyle: 'APA',
    bibliography: [
      {
        id: 'bib-uni-1',
        author: diacriticAuthor,
        year: '2024',
        title: diacriticTitle,
        publisher: 'Pustaka Ṣāliḥ',
      },
    ],
  };

  const bytes = await buildDocxUint8Array(doc);
  const zip = await JSZip.loadAsync(bytes);
  const docXml = await zip.file('word/document.xml')?.async('string');
  assert.ok(docXml, 'word/document.xml must exist');

  // Verify Unicode diacritics & superscripts survived UTF-8 OOXML packaging
  assert.ok(docXml.includes('Al-Qur’ān'), 'DOCX XML must preserve ā diacritic');
  assert.ok(docXml.includes('Ḥadīth Ṣaḥīḥ'), 'DOCX XML must preserve Ḥ, ī, Ṣ, ḥ diacritics');
  assert.ok(docXml.includes('ḍamīr'), 'DOCX XML must preserve ḍ diacritic');
  assert.ok(docXml.includes('¹²'), 'DOCX XML must preserve Unicode superscripts ¹²');

  // Verify bibliography paragraph carries exact hanging indent w:left="720" w:hanging="720" (1.27 cm)
  const paragraphs = extractParagraphXmlBlocks(docXml);
  const bibPara = paragraphs.find((p) => getParagraphPlainText(p).includes('Al-Bukhārī'));
  assert.ok(bibPara, 'Exported DOCX must contain the bibliography entry paragraph');
  assert.ok(
    /w:left="720"[^>]*w:hanging="720"|w:hanging="720"[^>]*w:left="720"/.test(bibPara),
    `Daftar Pustaka entry must have exact 720/720 twips hanging indent, got: ${bibPara.slice(0, 260)}`
  );
});
