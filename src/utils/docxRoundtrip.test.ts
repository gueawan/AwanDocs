import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { createDocumentFromTemplate } from '../data/templates';
import type { AwanDocument, DocSection } from '../types/document';
import {
  applyBibliographyHangingIndentHtml,
  computeTableGridPercentages,
  deduplicateImportedFrontMatter,
  emuToCm,
  emuToPx,
  importDocxArrayBuffer,
  isTocEntryLine,
  serializeTabStopsAttr,
  splitHtmlIntoSections,
  stripLeadingIndentArtifactsFromHtml,
} from './documentImporter';
import {
  computePageNumbers,
  extractCaptions,
  generateTocEntries,
  stripLeadingParagraphWhitespaceAndTabs,
} from './documentLogic';
import {
  buildDocxUint8Array,
  computeDocxColumnWidthsDxa,
  parseTabStopsAttr,
  readImageBinaryDimensions,
} from './docxExporter';
import { normalizePdfLineBreaks, plainTextToSanitizedHtml } from './pasteSanitizer';
import { computeTabVisualWidthPx, parseOoxmlTabStopsAttr } from './ooxmlTabLayout';
import { unwrapNoteAnnotationSpans } from './richFootnoteAndBookmark';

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

/* Lightweight HTML DOMParser shim for Node.js unit testing of real htmlToDocxBlocks & splitHtmlIntoSections */
interface MiniNode {
  nodeType: number;
  textContent: string;
  parentElement: MiniElement | null;
  childNodes: MiniNode[];
  cloneNode(deep?: boolean): MiniNode;
}

class MiniTextNode implements MiniNode {
  nodeType = 3;
  parentElement: MiniElement | null = null;
  childNodes: MiniNode[] = [];
  constructor(public textContent: string) {}
  cloneNode(): MiniTextNode {
    return new MiniTextNode(this.textContent);
  }
}

class MiniElement implements MiniNode {
  nodeType = 1;
  tagName: string;
  localName: string;
  parentElement: MiniElement | null = null;
  childNodes: MiniNode[] = [];
  attrs = new Map<string, string>();
  rawAttrs = new Map<string, { name: string; localName: string; value: string }>();
  style: Record<string, string> = {};
  naturalWidth = 0;
  naturalHeight = 0;

  constructor(tag: string, preserveCase = false) {
    this.tagName = tag.toUpperCase();
    const colon = tag.indexOf(':');
    this.localName = colon >= 0 ? tag.slice(colon + 1) : preserveCase ? tag : tag.toLowerCase();
  }

  get attributes(): Array<{ name: string; localName: string; value: string }> {
    return Array.from(this.rawAttrs.values());
  }

  get children(): MiniElement[] {
    return this.childNodes.filter((n): n is MiniElement => n.nodeType === 1);
  }

  get firstElementChild(): MiniElement | null {
    return this.children[0] || null;
  }

  get textContent(): string {
    return this.childNodes.map((n) => n.textContent).join('');
  }

  set textContent(val: string) {
    this.childNodes = val ? [new MiniTextNode(val)] : [];
  }

  get innerHTML(): string {
    return this.childNodes
      .map((n) => (n.nodeType === 3 ? n.textContent : (n as MiniElement).outerHTML))
      .join('');
  }

  set innerHTML(val: string) {
    const parsed = parseMiniHtmlFragment(val);
    this.childNodes = parsed;
    for (const c of this.childNodes) c.parentElement = this;
  }

  get outerHTML(): string {
    const tag = this.localName;
    const styleEntries = Object.entries(this.style).filter(([, v]) => Boolean(v));
    if (styleEntries.length > 0 && !this.attrs.has('style')) {
      const css = styleEntries
        .map(([k, v]) => `${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}:${v}`)
        .join(';');
      this.attrs.set('style', css);
    }
    const attrStr = Array.from(this.attrs.entries())
      .map(([k, v]) => ` ${k}="${v.replace(/"/g, '&quot;')}"`)
      .join('');
    if (tag === 'br' || tag === 'hr' || tag === 'img' || tag === 'col') {
      return `<${tag}${attrStr}/>`;
    }
    return `<${tag}${attrStr}>${this.innerHTML}</${tag}>`;
  }

  get classList() {
    const tokens = () => (this.attrs.get('class') || '').split(/\s+/).filter(Boolean);
    return {
      contains: (cls: string) => tokens().includes(cls),
      add: (...clsList: string[]) => {
        const set = new Set(tokens());
        clsList.forEach((c) => set.add(c));
        this.attrs.set('class', Array.from(set).join(' '));
      },
    };
  }

  getAttribute(name: string): string | null {
    return this.attrs.has(name.toLowerCase()) ? this.attrs.get(name.toLowerCase())! : null;
  }

  setAttribute(name: string, value: string): void {
    const key = name.toLowerCase();
    const colon = name.indexOf(':');
    const local = colon >= 0 ? name.slice(colon + 1) : name;
    this.attrs.set(key, value);
    this.rawAttrs.set(name, { name, localName: local, value });
    if (key === 'style') {
      this.style = {};
      for (const decl of value.split(';')) {
        const idx = decl.indexOf(':');
        if (idx <= 0) continue;
        const prop = decl.slice(0, idx).trim().toLowerCase().replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
        const val = decl.slice(idx + 1).trim();
        if (prop && val) this.style[prop] = val;
      }
    }
  }

  appendChild(node: MiniNode): MiniNode {
    node.parentElement = this;
    this.childNodes.push(node);
    return node;
  }

  remove(): void {
    if (!this.parentElement) return;
    this.parentElement.childNodes = this.parentElement.childNodes.filter((n) => n !== this);
    this.parentElement = null;
  }

  closest(selector: string): MiniElement | null {
    const target = selector.trim().toLowerCase();
    let cur: MiniElement | null = this;
    while (cur) {
      if (cur.localName === target) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  matchesSingle(sel: string): boolean {
    const s = sel.trim();
    if (!s) return false;
    if (s.includes('>')) {
      const [pSel, cSel] = s.split('>').map((x) => x.trim());
      return Boolean(this.matchesSingle(cSel) && this.parentElement?.matchesSingle(pSel));
    }
    if (s.startsWith('.')) return this.classList.contains(s.slice(1));
    return this.localName === s.toLowerCase();
  }

  querySelectorAll(selector: string): MiniElement[] {
    const selectors = selector.split(',').map((s) => s.trim()).filter(Boolean);
    const out: MiniElement[] = [];
    const walk = (el: MiniElement) => {
      for (const child of el.children) {
        if (selectors.some((s) => child.matchesSingle(s))) out.push(child);
        walk(child);
      }
    };
    walk(this);
    return out;
  }

  querySelector(selector: string): MiniElement | null {
    return this.querySelectorAll(selector)[0] || null;
  }

  cloneNode(deep = false): MiniElement {
    const copy = new MiniElement(this.localName);
    for (const [k, v] of this.attrs.entries()) copy.setAttribute(k, v);
    if (deep) {
      for (const ch of this.childNodes) copy.appendChild(ch.cloneNode(true));
    }
    return copy;
  }
}

function decodeBasicEntities(raw: string): string {
  return raw
    .replace(/&nbsp;/g, '\u00a0')
    .replace(/&emsp;/g, '\u2003')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&');
}

function parseMiniHtmlFragment(html: string, isXml = false): MiniNode[] {
  const cleaned = html.replace(/<\?[\s\S]*?\?>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  const root = new MiniElement('root');
  const stack: MiniElement[] = [root];
  const voidTags = new Set(['br', 'hr', 'img', 'col', 'input', 'meta', 'link']);
  const tokenRe = /<(\/?)([a-zA-Z0-9:_-]+)([^>]*?)(\/?)>|([^<]+)/g;
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(cleaned)) !== null) {
    if (match[5] !== undefined) {
      stack[stack.length - 1].appendChild(new MiniTextNode(decodeBasicEntities(match[5])));
      continue;
    }
    const isClose = match[1] === '/';
    const rawTag = match[2];
    const colon = rawTag.indexOf(':');
    const localTag = colon >= 0 ? rawTag.slice(colon + 1) : isXml ? rawTag : rawTag.toLowerCase();
    const rawAttrs = match[3] || '';
    const isSelfClose = match[4] === '/' || (!isXml && voidTags.has(localTag));

    if (isClose) {
      for (let i = stack.length - 1; i >= 1; i--) {
        if (stack[i].localName === localTag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }

    const el = new MiniElement(rawTag, isXml);
    const attrRe = /([a-zA-Z0-9:_-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
    let aMatch: RegExpExecArray | null;
    while ((aMatch = attrRe.exec(rawAttrs)) !== null) {
      const aName = aMatch[1];
      const aVal = decodeBasicEntities(aMatch[2] ?? aMatch[3] ?? aMatch[4] ?? '');
      el.setAttribute(aName, aVal);
    }
    stack[stack.length - 1].appendChild(el);
    if (!isSelfClose) stack.push(el);
  }
  return root.childNodes;
}

class MiniDOMParser {
  parseFromString(input: string, mimeType = 'text/html'): { body: MiniElement; documentElement: MiniElement | null } {
    const isXml = /xml/i.test(mimeType);
    const nodes = parseMiniHtmlFragment(input, isXml);
    const body = new MiniElement('body');
    for (const n of nodes) body.appendChild(n);
    return { body, documentElement: body.firstElementChild };
  }
}

async function withDomShim<T>(fn: () => Promise<T> | T): Promise<T> {
  const g = globalThis as Record<string, unknown>;
  const prevDOMParser = g.DOMParser;
  const prevNode = g.Node;
  g.DOMParser = MiniDOMParser;
  g.Node = { ELEMENT_NODE: 1, TEXT_NODE: 3 };
  try {
    return await fn();
  } finally {
    if (prevDOMParser === undefined) delete g.DOMParser;
    else g.DOMParser = prevDOMParser;
    if (prevNode === undefined) delete g.Node;
    else g.Node = prevNode;
  }
}

function makeSyntheticPngBytes(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(24);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const view = new DataView(bytes.buffer);
  view.setUint32(8, 13, false); // IHDR length
  bytes.set([0x49, 0x48, 0x44, 0x52], 12); // "IHDR"
  view.setUint32(16, width, false);
  view.setUint32(20, height, false);
  return bytes;
}

function makeSyntheticJpegBytes(width: number, height: number): Uint8Array {
  // Minimal SOI + SOF0 segment with exact height & width
  const bytes = new Uint8Array(15);
  bytes[0] = 0xff;
  bytes[1] = 0xd8; // SOI
  bytes[2] = 0xff;
  bytes[3] = 0xc0; // SOF0
  const view = new DataView(bytes.buffer);
  view.setUint16(4, 11, false); // segment length
  bytes[6] = 8; // precision
  view.setUint16(7, height, false);
  view.setUint16(9, width, false);
  return bytes;
}

test('Square and portrait images preserve exact natural aspect ratios (no 0.62 distortion)', async () => {
  // 1. EMU conversion accuracy (1 inch = 914400 EMU = 2.54 cm = 96 px)
  assert.equal(emuToCm(914400), 2.54);
  assert.equal(emuToPx(914400), 96);

  // 2. Binary header dimension decoding for PNG (1:1 & 1:2) and JPEG (2:3)
  const squarePng = makeSyntheticPngBytes(200, 200);
  const portraitPng = makeSyntheticPngBytes(150, 300);
  const portraitJpg = makeSyntheticJpegBytes(400, 600);
  assert.deepEqual(readImageBinaryDimensions(squarePng, 'png'), { width: 200, height: 200 });
  assert.deepEqual(readImageBinaryDimensions(portraitPng, 'png'), { width: 150, height: 300 });
  assert.deepEqual(readImageBinaryDimensions(portraitJpg, 'jpg'), { width: 400, height: 600 });

  // 3. Real DOCX export computes wp:extent cx/cy from true aspect ratio instead of 0.62
  const squareUrl = `data:image/png;base64,${Buffer.from(squarePng).toString('base64')}`;
  const portraitUrl = `data:image/png;base64,${Buffer.from(portraitPng).toString('base64')}`;
  const base = createDocumentFromTemplate('kosong');
  const doc: AwanDocument = {
    ...base,
    sections: [
      {
        id: 'bab-img',
        title: 'Uji Gambar',
        kind: 'bab',
        region: 'body',
        preserveOriginalStyle: true,
        contentHtml:
          `<p class="no-indent"><img src="${squareUrl}" style="width:4cm" alt="Logo Persegi"/></p>` +
          `<p class="no-indent"><img src="${portraitUrl}" style="width:3cm" alt="Foto Potret"/></p>`,
      },
    ],
  };

  const docXml = await withDomShim(async () => {
    const bytes = await buildDocxUint8Array(doc);
    const zip = await JSZip.loadAsync(bytes);
    return (await zip.file('word/document.xml')?.async('string')) || '';
  });

  const extents = Array.from(docXml.matchAll(/<wp:extent\s+cx="(\d+)"\s+cy="(\d+)"/g)).map((m) => ({
    cx: Number(m[1]),
    cy: Number(m[2]),
  }));
  assert.equal(extents.length, 2, 'Exported DOCX must contain two wp:extent image entries');

  // Square logo (200x200): ratio must be 1.00 (never 0.62)
  const sqRatio = extents[0].cy / extents[0].cx;
  assert.ok(Math.abs(sqRatio - 1) < 0.02, `Square image ratio must stay ~1.0, got ${sqRatio.toFixed(3)}`);

  // Portrait image (150x300): ratio must be 2.00 (never 0.62)
  const portRatio = extents[1].cy / extents[1].cx;
  assert.ok(Math.abs(portRatio - 2) < 0.02, `Portrait image ratio must stay ~2.0, got ${portRatio.toFixed(3)}`);
});

test('Empty spacer paragraphs (<p><br/></p> / <w:p/>) survive both import section splitting and DOCX export', async () => {
  const html =
    '<p class="no-indent">Hormat kami,</p>' +
    '<p class="no-indent empty-spacer"><br/></p>' +
    '<p class="no-indent empty-spacer"><br/></p>' +
    '<p class="no-indent"><strong>Aulia Rahman</strong></p>';

  const docXml = await withDomShim(async () => {
    const sections = splitHtmlIntoSections(html, 'Surat Resmi', true);
    assert.equal(sections.length, 1);
    const spacerCount = (sections[0].contentHtml.match(/empty-spacer/g) || []).length;
    assert.equal(spacerCount, 2, 'Importer splitHtmlIntoSections must keep both empty spacer paragraphs');

    const base = createDocumentFromTemplate('kosong');
    const doc: AwanDocument = { ...base, sections };
    const bytes = await buildDocxUint8Array(doc);
    const zip = await JSZip.loadAsync(bytes);
    return (await zip.file('word/document.xml')?.async('string')) || '';
  });

  const paragraphs = extractParagraphXmlBlocks(docXml);
  const startIdx = paragraphs.findIndex((p) => getParagraphPlainText(p).includes('Hormat kami,'));
  const endIdx = paragraphs.findIndex((p) => getParagraphPlainText(p).includes('Aulia Rahman'));
  assert.ok(startIdx >= 0 && endIdx > startIdx, 'Start and signature paragraphs must exist in exported XML');
  const betweenEmpty = paragraphs
    .slice(startIdx + 1, endIdx)
    .filter((p) => getParagraphPlainText(p).trim() === '');
  assert.equal(betweenEmpty.length, 2, 'Exported DOCX must preserve both empty spacer <w:p/> paragraphs');
});

test('Coordinate tab stops, highlight, paragraph shading/border, exact line-height, and <font> tag export cleanly to OOXML', async () => {
  // 1. Roundtrip serialization of tab stops
  const serialized = serializeTabStopsAttr([
    { posTwips: 2835, val: 'left', leader: 'none' },
    { posTwips: 7937, val: 'right', leader: 'dot' },
  ]);
  const parsedTabs = parseTabStopsAttr(serialized);
  assert.equal(parsedTabs.length, 2);
  assert.equal(parsedTabs[0].type, 'left');
  assert.equal(parsedTabs[1].type, 'right');
  assert.equal(parsedTabs[1].leader, 'dot');

  // 2. Full export of tab stops + highlight + shading + border + exact pt line-height + allCaps + <font>
  const base = createDocumentFromTemplate('kosong');
  const doc: AwanDocument = {
    ...base,
    sections: [
      {
        id: 'bab-props',
        title: 'Properti Paragraf',
        kind: 'bab',
        region: 'body',
        preserveOriginalStyle: true,
        contentHtml:
          `<p class="no-indent tab-preserved" data-tab-stops="${serialized}" ` +
          `style="background-color:#FEF9C3;border-bottom:1.5pt solid #0B57D0;line-height:18pt">` +
          `Item\t<mark>Penting</mark>\t<font face="Georgia" size="4" color="#B91C1C">Merah</font> ` +
          `<span style="text-transform:uppercase">kapital</span></p>`,
      },
    ],
  };

  const docXml = await withDomShim(async () => {
    const bytes = await buildDocxUint8Array(doc);
    const zip = await JSZip.loadAsync(bytes);
    return (await zip.file('word/document.xml')?.async('string')) || '';
  });

  const targetP = extractParagraphXmlBlocks(docXml).find((p) => getParagraphPlainText(p).includes('Penting'));
  assert.ok(targetP, 'Target styled paragraph must exist in word/document.xml');
  assert.ok(/<w:tab\b[^>]*w:val="right"[^>]*w:leader="dot"/.test(targetP), 'Coordinate right dot-leader tab stop must export');
  assert.ok(/<w:shd\b[^>]*w:fill="FEF9C3"/.test(targetP), 'Paragraph shading #FEF9C3 must export');
  assert.ok(/<w:pBdr>[\s\S]*?<w:bottom\b[^>]*w:color="0B57D0"/.test(targetP), 'Paragraph bottom border must export');
  assert.ok(/w:line="360"[^>]*w:lineRule="exact"|w:lineRule="exact"[^>]*w:line="360"/.test(targetP), 'Exact 18pt line-height must export as 360 twips exact');
  assert.ok(/<w:shd\b[^>]*w:fill="FFFF00"/.test(targetP), '<mark> highlight must export yellow run shading');
  assert.ok(targetP.includes('Georgia'), '<font face="Georgia"> must export font family');
  assert.ok(/w:sz\s+w:val="28"/.test(targetP), '<font size="4"> must export as 14pt (28 half-pt)');
  assert.ok(/w:color\s+w:val="B91C1C"/.test(targetP), '<font color="#B91C1C"> must export text color');
  assert.ok(/<w:caps\b/.test(targetP), 'text-transform:uppercase must export <w:caps/>');
});

test('Table properties (vertical-align top, custom width, cell border, full font size, no forced cantSplit on long rows, no extra blank paragraph)', async () => {
  const longText = 'Penjelasan sangat panjang untuk baris tabel multi-baris. '.repeat(8); // > 400 chars
  const base = createDocumentFromTemplate('kosong');
  const doc: AwanDocument = {
    ...base,
    pageSetup: {
      ...base.pageSetup,
      defaultFontSizePt: 12,
    },
    sections: [
      {
        id: 'bab-tbl',
        title: 'Tabel Standar',
        kind: 'bab',
        region: 'body',
        preserveOriginalStyle: true,
        contentHtml:
          `<table class="academic-table" style="width:80%;margin-left:auto;margin-right:auto">` +
          `<colgroup><col style="width:30%"/><col style="width:70%"/></colgroup>` +
          `<thead><tr><th>Kolom A</th><th>Kolom B</th></tr></thead>` +
          `<tbody>` +
          `<tr><td style="border-bottom:2pt double #111111">Sel Pendek</td><td>Ringkas</td></tr>` +
          `<tr><td>Uraian Panjang</td><td>${longText}</td></tr>` +
          `</tbody></table>` +
          `<p class="no-indent">Langsung setelah tabel.</p>`,
      },
    ],
  };

  const docXml = await withDomShim(async () => {
    const bytes = await buildDocxUint8Array(doc);
    const zip = await JSZip.loadAsync(bytes);
    return (await zip.file('word/document.xml')?.async('string')) || '';
  });

  const tblMatch = docXml.match(/<w:tbl>[\s\S]*?<\/w:tbl>/);
  assert.ok(tblMatch, 'Exported DOCX must contain a <w:tbl>');
  const tblXml = tblMatch[0];

  // Center alignment and 80% custom width (less than full 11906 - 2268 - 1701 = 7937 twips)
  assert.ok(/<w:jc\s+w:val="center"\s*\/>/.test(tblXml), 'Table must preserve centered alignment');
  const tblWMatch = tblXml.match(/<w:tblW\b[^>]*w:w="(\d+)"/);
  assert.ok(tblWMatch && Number(tblWMatch[1]) < 7800, `80% table width must be smaller than full page width, got ${tblWMatch?.[1]}`);

  // Default vertical-align must be top (matching browser CSS)
  assert.ok(/<w:vAlign\s+w:val="top"\s*\/>/.test(tblXml), 'Table cells must default to vertical-align: top');

  // Cell font size must stay full 12pt (24 half-pt), not shrunk to 11pt (22)
  assert.ok(/w:sz\s+w:val="24"/.test(tblXml), 'Table cell text must keep full 12pt (24 half-pt)');
  assert.equal(/w:sz\s+w:val="22"/.test(tblXml), false, 'Table cell text must not shrink by 1pt to 22 half-pt');

  // Custom double bottom border on cell
  assert.ok(/<w:tcBorders>[\s\S]*?<w:bottom\b[^>]*w:val="double"/.test(tblXml), 'Per-cell double bottom border must export');

  // Long multi-line row (> 280 chars) must NOT force <w:cantSplit/>
  const trBlocks = tblXml.match(/<w:tr\b[\s\S]*?<\/w:tr>/g) || [];
  assert.equal(trBlocks.length, 3);
  assert.equal(/<w:cantSplit\b/.test(trBlocks[2]), false, 'Long multi-line table row must not force <w:cantSplit/>');

  // No synthetic empty paragraph injected immediately after </w:tbl>
  const afterTable = docXml.slice(docXml.indexOf('</w:tbl>') + '</w:tbl>'.length);
  const firstParaAfterTable = extractParagraphXmlBlocks(afterTable)[0] || '';
  assert.equal(
    getParagraphPlainText(firstParaAfterTable).trim(),
    'Langsung setelah tabel.',
    'Must not append an extra synthetic empty paragraph after a table'
  );
});

test('Imported Word heading (12pt left-aligned mixed-case) is preserved and NOT forced to 14pt CENTER UPPERCASE', async () => {
  const importedHtml =
    '<h1 style="text-align:left;font-size:12pt;color:#1E3A8A">Ringkasan Eksekutif Proyek</h1>' +
    '<p class="no-indent">Isi laporan eksekutif standar perusahaan.</p>';

  const { sections, docXml } = await withDomShim(async () => {
    const secs = splitHtmlIntoSections(importedHtml, 'Laporan', true);
    const base = createDocumentFromTemplate('kosong');
    const doc: AwanDocument = {
      ...base,
      importedFromWord: true,
      sections: secs,
    };
    const bytes = await buildDocxUint8Array(doc);
    const zip = await JSZip.loadAsync(bytes);
    const xml = (await zip.file('word/document.xml')?.async('string')) || '';
    return { sections: secs, docXml: xml };
  });

  assert.equal(sections[0].title, 'Ringkasan Eksekutif Proyek', 'Imported heading must keep mixed casing');
  assert.equal(sections[0].preserveOriginalStyle, true, 'Imported heading must mark preserveOriginalStyle=true');
  assert.ok(sections[0].headingStyleCss?.includes('text-align:left'));
  assert.ok(sections[0].headingStyleCss?.includes('font-size:12pt'));

  const headingP = extractParagraphXmlBlocks(docXml).find((p) =>
    getParagraphPlainText(p).includes('Ringkasan Eksekutif Proyek')
  );
  assert.ok(headingP, 'Exported DOCX must contain mixed-case heading text');
  assert.equal(docXml.includes('RINGKASAN EKSEKUTIF PROYEK'), false, 'Heading must NOT be forced to UPPERCASE');
  assert.ok(/<w:jc\s+w:val="left"\s*\/>/.test(headingP), 'Heading must remain left-aligned (not CENTER)');
  assert.ok(/<w:sz\s+w:val="24"\s*\/>/.test(headingP), 'Heading must remain 12pt / 24 half-pt (not 14pt / 28)');
  assert.ok(/<w:color\s+w:val="1E3A8A"\s*\/>/.test(headingP), 'Heading must keep original color #1E3A8A');
});

async function buildMinimalDocxArrayBuffer(files: Record<string, string>): Promise<ArrayBuffer> {
  const zip = new JSZip();
  for (const [path, content] of Object.entries(files)) {
    zip.file(path, content);
  }
  return zip.generateAsync({ type: 'arraybuffer' });
}

test('Regression 1: Footnotes export natively to word/footnotes.xml (never injected mid-paragraph and no raw [1] brackets)', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p>
            <w:pPr><w:pStyle w:val="Heading1"/></w:pPr>
            <w:r><w:t>BAB I</w:t></w:r>
          </w:p>
          <w:p>
            <w:r><w:t>Pendapat utama ini merujuk pada sumber primer</w:t></w:r>
            <w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:footnoteReference w:id="1"/></w:r>
            <w:r><w:t> serta kajian lanjutan</w:t></w:r>
            <w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:footnoteReference w:id="2"/></w:r>
            <w:r><w:t>.</w:t></w:r>
          </w:p>
          <w:p><w:r><w:t>Paragraf kedua harus langsung menyambung tanpa disisipi isi catatan kaki.</w:t></w:r></w:p>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
    'word/footnotes.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:footnotes xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:footnote w:type="separator" w:id="-1"><w:p><w:r><w:separator/></w:r></w:p></w:footnote>
        <w:footnote w:type="continuationSeparator" w:id="0"><w:p><w:r><w:continuationSeparator/></w:r></w:p></w:footnote>
        <w:footnote w:id="1"><w:p><w:r><w:t>Ahmad, Metodologi Penelitian Modern, Jakarta: Pustaka Ilmu, 2023, hlm. 45.</w:t></w:r></w:p></w:footnote>
        <w:footnote w:id="2"><w:p><w:r><w:t>Siti Rahma, Analisis Data Kualitatif, Bandung: Media Edu, 2024, hlm. 112.</w:t></w:r></w:p></w:footnote>
      </w:footnotes>`,
    'word/styles.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:pPr><w:outlineLvl w:val="0"/></w:pPr></w:style>
      </w:styles>`,
  });

  const { importedDoc, exportedDocXml, exportedFootnotesXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UjiFootnote.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      importedDoc: imported.document,
      exportedDocXml: (await outZip.file('word/document.xml')?.async('string')) || '',
      exportedFootnotesXml: (await outZip.file('word/footnotes.xml')?.async('string')) || '',
    };
  });

  // 1. Importer keeps footnotes in structured doc.footnotes map, NOT inside body HTML, and without [1] brackets
  assert.ok(importedDoc.footnotes?.['1']?.includes('Metodologi Penelitian Modern'));
  assert.ok(importedDoc.footnotes?.['2']?.includes('Analisis Data Kualitatif'));
  const combinedBodyHtml = importedDoc.sections.map((s) => s.contentHtml).join('');
  assert.ok(combinedBodyHtml.includes('data-footnote-id="1"'), 'Body HTML must embed structured data-footnote-id="1"');
  assert.ok(combinedBodyHtml.includes('data-footnote-id="2"'), 'Body HTML must embed structured data-footnote-id="2"');
  assert.equal(combinedBodyHtml.includes('[1]'), false, 'Body HTML must NOT contain raw [1] bracket text');
  assert.equal(combinedBodyHtml.includes('[2]'), false, 'Body HTML must NOT contain raw [2] bracket text');
  assert.equal(combinedBodyHtml.includes('Metodologi Penelitian Modern'), false, 'Footnote body must NOT be injected into main paragraphs');
  assert.equal(combinedBodyHtml.includes('academic-footnote'), false, 'No mid-body academic-footnote div should be emitted');

  // 2. Exporter creates native word/footnotes.xml + <w:footnoteReference> in word/document.xml
  assert.ok(exportedFootnotesXml.includes('Metodologi Penelitian Modern'), 'Native word/footnotes.xml must contain footnote 1');
  assert.ok(exportedFootnotesXml.includes('Analisis Data Kualitatif'), 'Native word/footnotes.xml must contain footnote 2');
  assert.ok(/<w:footnoteReference\s+w:id="1"\s*\/>/.test(exportedDocXml), 'word/document.xml must emit native footnoteReference id=1');
  assert.ok(/<w:footnoteReference\s+w:id="2"\s*\/>/.test(exportedDocXml), 'word/document.xml must emit native footnoteReference id=2');
  assert.equal(exportedDocXml.includes('Metodologi Penelitian Modern'), false, 'Footnote text must NOT leak into word/document.xml body');
  assert.equal(exportedDocXml.includes('[1]'), false, 'Exported word/document.xml must NOT contain raw [1]');
});

test('Regression 2: Footer and page-number text ("i") never leak into document body paragraphs', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
                  xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"
                  xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"
                  xmlns:v="urn:schemas-microsoft-com:vml"
                  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
        <w:body>
          <w:p><w:r><w:t>MAKALAH</w:t></w:r></w:p>
          <w:p><w:r><w:t>UNIVERSITAS CONTOH NUSANTARA</w:t></w:r></w:p>
          <w:sdt>
            <w:sdtPr><w:docPartObj><w:docPartGallery w:val="Page Numbers (Bottom of Page)"/></w:docPartObj></w:sdtPr>
            <w:sdtContent><w:p><w:r><w:t>i</w:t></w:r></w:p></w:sdtContent>
          </w:sdt>
          <w:p>
            <w:r>
              <mc:AlternateContent>
                <mc:Choice><w:drawing><wps:txbx><w:txbxContent><w:p><w:r><w:t>i</w:t></w:r></w:p></w:txbxContent></wps:txbx></w:drawing></mc:Choice>
                <mc:Fallback><w:pict><v:textbox><w:txbxContent><w:p><w:r><w:t>i</w:t></w:r></w:p></w:txbxContent></v:textbox></w:pict></mc:Fallback>
              </mc:AlternateContent>
            </w:r>
          </w:p>
          <w:p><w:fldSimple w:instr=" PAGE "><w:r><w:t>i</w:t></w:r></w:fldSimple></w:p>
          <w:p><w:pPr><w:pStyle w:val="Footer"/></w:pPr><w:r><w:t>i</w:t></w:r></w:p>
          <w:p><w:r><w:t>KATA PENGANTAR</w:t></w:r></w:p>
          <w:p><w:r><w:t>Puji syukur ke hadirat Tuhan Yang Maha Esa atas terselesaikannya makalah ini.</w:t></w:r></w:p>
          <w:sectPr>
            <w:footerReference w:type="default" r:id="rIdF1"/>
            <w:pgSz w:w="11906" w:h="16838"/>
            <w:pgNumType w:fmt="lowerRoman"/>
          </w:sectPr>
        </w:body>
      </w:document>`,
    'word/_rels/document.xml.rels': `<?xml version="1.0" encoding="UTF-8"?>
      <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rIdF1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
      </Relationships>`,
    'word/footer1.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:p><w:r><w:t>i</w:t></w:r></w:p>
      </w:ftr>`,
    'word/styles.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:style w:type="paragraph" w:styleId="Footer"><w:name w:val="footer"/></w:style>
      </w:styles>`,
  });

  const { importedDoc, exportedDocXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UjiNoLeak.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      importedDoc: imported.document,
      exportedDocXml: (await outZip.file('word/document.xml')?.async('string')) || '',
    };
  });

  const bodyParagraphs = extractParagraphXmlBlocks(exportedDocXml);
  const leakedRomanParas = bodyParagraphs.filter((p) => getParagraphPlainText(p).trim().toLowerCase() === 'i');
  assert.equal(leakedRomanParas.length, 0, 'No standalone Roman page number "i" may leak into document body');
  assert.equal(importedDoc.footerText, '', 'Standalone Roman numeral in footer.xml must not pollute footerText');
});

test('Regression 3: Numbered lists (1., 2., 3.) keep full numbering sequence without losing 2. and 3. across roundtrip', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Rumusan Masalah</w:t></w:r></w:p>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="5"/></w:numPr></w:pPr><w:r><w:t>Pertanyaan kesatu tentang sistem.</w:t></w:r></w:p>
          <w:p/>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="5"/></w:numPr></w:pPr><w:r><w:t>Pertanyaan kedua tentang evaluasi.</w:t></w:r></w:p>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="5"/></w:numPr></w:pPr><w:r><w:t>Pertanyaan ketiga tentang rekomendasi.</w:t></w:r></w:p>
          <w:p><w:r><w:t>Daftar manual berikut:</w:t></w:r></w:p>
          <w:p><w:r><w:t>1. Langkah manual pertama.</w:t></w:r></w:p>
          <w:p><w:r><w:t>2. Langkah manual kedua.</w:t></w:r></w:p>
          <w:p><w:r><w:t>3. Langkah manual ketiga.</w:t></w:r></w:p>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
    'word/numbering.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:abstractNum w:abstractNumId="1">
          <w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/></w:lvl>
        </w:abstractNum>
        <w:num w:numId="5"><w:abstractNumId w:val="1"/></w:num>
      </w:numbering>`,
    'word/styles.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:pPr><w:outlineLvl w:val="0"/></w:pPr></w:style>
      </w:styles>`,
  });

  const { importedDoc, exportedDocXml, exportedNumXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UjiList.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      importedDoc: imported.document,
      exportedDocXml: (await outZip.file('word/document.xml')?.async('string')) || '',
      exportedNumXml: (await outZip.file('word/numbering.xml')?.async('string')) || '',
    };
  });

  // 1. Importer preserves start="2" when an OOXML numbered list resumes after a spacer, and groups manual 1., 2., 3.
  const bodyHtml = importedDoc.sections.map((s) => s.contentHtml).join('');
  assert.ok(bodyHtml.includes('start="2"'), 'Resumed OOXML numbered list after spacer must preserve start="2"');
  assert.ok(bodyHtml.includes('<li>Pertanyaan kedua tentang evaluasi.</li>'));
  assert.ok(bodyHtml.includes('<li>Pertanyaan ketiga tentang rekomendasi.</li>'));
  assert.ok(bodyHtml.includes('<li>Langkah manual kedua.</li>'));
  assert.ok(bodyHtml.includes('<li>Langkah manual ketiga.</li>'));

  // 2. Exporter emits valid <w:numPr> on ALL items (1., 2., 3.) and start="2" in word/numbering.xml
  const paragraphs = extractParagraphXmlBlocks(exportedDocXml);
  const checkHasNumPr = (needle: string) => {
    const p = paragraphs.find((blk) => getParagraphPlainText(blk).includes(needle));
    assert.ok(p, `Paragraph "${needle}" must exist in exported DOCX`);
    assert.ok(/<w:numPr>[\s\S]*?<w:numId\s+w:val="\d+"/.test(p), `Paragraph "${needle}" must retain <w:numPr> numbering`);
    return p;
  };
  checkHasNumPr('Pertanyaan kesatu');
  const p2 = checkHasNumPr('Pertanyaan kedua');
  const p3 = checkHasNumPr('Pertanyaan ketiga');
  const p2NumId = p2.match(/<w:numId\s+w:val="(\d+)"/)?.[1];
  const p3NumId = p3.match(/<w:numId\s+w:val="(\d+)"/)?.[1];
  assert.equal(p2NumId, p3NumId, 'Items 2. and 3. must share the same numId');
  assert.ok(/w:start\s+w:val="2"/.test(exportedNumXml), 'word/numbering.xml must declare start="2" for resumed list');

  const m1 = checkHasNumPr('Langkah manual pertama');
  const m2 = checkHasNumPr('Langkah manual kedua');
  const m3 = checkHasNumPr('Langkah manual ketiga');
  const m1Id = m1.match(/<w:numId\s+w:val="(\d+)"/)?.[1];
  assert.equal(m2.match(/<w:numId\s+w:val="(\d+)"/)?.[1], m1Id, 'Manual item 2 must share numId with item 1');
  assert.equal(m3.match(/<w:numId\s+w:val="(\d+)"/)?.[1], m1Id, 'Manual item 3 must share numId with item 1');
});

test('Regression 4: Line breaks (<w:br/> / 2-line headings) inside headings are preserved 2-way', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p>
            <w:pPr><w:pStyle w:val="Heading1"/><w:jc w:val="center"/></w:pPr>
            <w:r><w:t>BAB I</w:t><w:br/><w:t>PENDAHULUAN</w:t></w:r>
          </w:p>
          <w:p><w:r><w:t>Isi pendahuluan.</w:t></w:r></w:p>
          <w:p>
            <w:pPr><w:pStyle w:val="Heading1"/><w:jc w:val="center"/></w:pPr>
            <w:r><w:t>BAB II</w:t></w:r>
          </w:p>
          <w:p>
            <w:pPr><w:pStyle w:val="Heading1"/><w:jc w:val="center"/></w:pPr>
            <w:r><w:t>TINJAUAN PUSTAKA</w:t></w:r>
          </w:p>
          <w:p><w:r><w:t>Isi tinjauan pustaka.</w:t></w:r></w:p>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
    'word/styles.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:pPr><w:outlineLvl w:val="0"/></w:pPr></w:style>
      </w:styles>`,
  });

  const { importedDoc, exportedDocXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UjiHeadingBreak.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      importedDoc: imported.document,
      exportedDocXml: (await outZip.file('word/document.xml')?.async('string')) || '',
    };
  });

  assert.equal(importedDoc.sections[0].title, 'BAB I\nPENDAHULUAN', 'Inline <w:br/> inside heading must preserve newline');
  assert.equal(importedDoc.sections[1].title, 'BAB II\nTINJAUAN PUSTAKA', '2-line merged Bab heading must preserve newline');

  const paragraphs = extractParagraphXmlBlocks(exportedDocXml);
  const bab1P = paragraphs.find((p) => getParagraphPlainText(p).includes('BAB I') && getParagraphPlainText(p).includes('PENDAHULUAN'));
  const bab2Line1 = paragraphs.find((p) => getParagraphPlainText(p).trim() === 'BAB II');
  const bab2Line2 = paragraphs.find((p) => getParagraphPlainText(p).trim() === 'TINJAUAN PUSTAKA');
  assert.ok(bab1P && /<w:br\s*\/>/.test(bab1P), 'Exported BAB I heading must contain <w:br/> line break between lines');
  assert.ok(bab2Line1 && bab2Line2, '2-paragraph imported BAB II + TINJAUAN PUSTAKA must stay 2 distinct paragraphs (never glued)');
  assert.equal(exportedDocXml.includes('BAB IPENDAHULUAN'), false, 'Must never glue BAB I and PENDAHULUAN');
  assert.equal(exportedDocXml.includes('BAB IITINJAUAN PUSTAKA'), false, 'Must never glue BAB II and TINJAUAN PUSTAKA');
});

test('XML Audit: BAB II\\nMETODE KAJIAN exports <w:br/> (never glued BAB IIMETODE KAJIAN) and TOC keeps space', async () => {
  const base = createDocumentFromTemplate('kosong');
  const doc: AwanDocument = {
    ...base,
    importedFromWord: true,
    sections: [
      {
        id: 'toc-audit',
        title: 'DAFTAR ISI',
        kind: 'daftar_isi',
        region: 'front',
        contentHtml: '',
      },
      {
        id: 'bab-2-preserved',
        title: 'BAB II\nMETODE KAJIAN',
        kind: 'bab',
        region: 'body',
        preserveOriginalStyle: true,
        headingStyleCss: 'text-align:center;font-size:12pt;color:#000000',
        contentHtml: '<p class="no-indent">Uraian metode kajian.</p>',
      },
      {
        id: 'bab-3-verbatim',
        title: 'BAB III\nPEMBAHASAN',
        kind: 'bab',
        region: 'body',
        preserveOriginalStyle: true,
        headingInContent: true,
        contentHtml:
          '<h1 style="text-align:center;font-size:12pt;color:#000000">BAB III<br/>PEMBAHASAN</h1>' +
          '<p class="no-indent">Uraian pembahasan.</p>',
      },
      {
        id: 'bab-4-verbatim',
        title: 'BAB IV\nKESIMPULAN',
        kind: 'bab',
        region: 'body',
        preserveOriginalStyle: true,
        headingInContent: true,
        contentHtml:
          '<h1 style="text-align:center;font-size:12pt;color:#000000">BAB IV<br/>KESIMPULAN</h1>' +
          '<p class="no-indent">Uraian kesimpulan.</p>',
      },
    ],
  };

  const docXml = await withDomShim(async () => {
    const bytes = await buildDocxUint8Array(doc);
    const zip = await JSZip.loadAsync(bytes);
    return (await zip.file('word/document.xml')?.async('string')) || '';
  });

  // Never glued anywhere in XML
  assert.equal(docXml.includes('BAB IIMETODE KAJIAN'), false);
  assert.equal(docXml.includes('BAB IIIPEMBAHASAN'), false);
  assert.equal(docXml.includes('BAB IVKESIMPULAN'), false);

  // Every heading paragraph must have an explicit <w:br/> between BAB label and title
  const paragraphs = extractParagraphXmlBlocks(docXml);
  const checkBrBetween = (line1: string, line2: string) => {
    const p = paragraphs.find(
      (blk) =>
        !blk.includes('w:leader="dot"') &&
        blk.includes(line1) &&
        blk.includes(line2)
    );
    assert.ok(p, `Heading paragraph for "${line1} / ${line2}" must exist`);
    assert.ok(
      new RegExp(`${line1}[\\s\\S]*?<w:br\\s*/>[\\s\\S]*?${line2}`).test(p),
      `Heading "${line1}" and "${line2}" must be separated by <w:br/> in word/document.xml`
    );
  };
  checkBrBetween('BAB II', 'METODE KAJIAN');
  checkBrBetween('BAB III', 'PEMBAHASAN');
  checkBrBetween('BAB IV', 'KESIMPULAN');

  // TOC lines must have at least one separating space ("BAB II METODE KAJIAN")
  const tocLines = paragraphs.filter((p) => p.includes('w:leader="dot"')).map(getParagraphPlainText);
  assert.ok(tocLines.some((t) => t.includes('BAB II METODE KAJIAN')), 'TOC must keep separating space in BAB II METODE KAJIAN');
  assert.ok(tocLines.some((t) => t.includes('BAB III PEMBAHASAN')), 'TOC must keep separating space in BAB III PEMBAHASAN');
  assert.ok(tocLines.some((t) => t.includes('BAB IV KESIMPULAN')), 'TOC must keep separating space in BAB IV KESIMPULAN');
});

test('XML Audit: 3-item <ol> has matching w:numPr & word/numbering.xml definition, and isolated manual 2./3. prefixes are never stripped', async () => {
  // 1. Direct export of a 3-item <ol> verifies exact numId <-> abstractNumId <-> decimal definition in word/numbering.xml
  const base = createDocumentFromTemplate('kosong');
  const doc: AwanDocument = {
    ...base,
    importedFromWord: true,
    sections: [
      {
        id: 'bab-ol-audit',
        title: 'Daftar Bernomor',
        kind: 'bab',
        region: 'body',
        headingInContent: true,
        contentHtml:
          '<h1 style="text-align:left;font-size:12pt;color:#000000">Daftar Bernomor</h1>' +
          '<ol><li>Butir kesatu daftar.</li><li>Butir kedua daftar.</li><li>Butir ketiga daftar.</li></ol>',
      },
    ],
  };

  const { docXml, numXml } = await withDomShim(async () => {
    const bytes = await buildDocxUint8Array(doc);
    const zip = await JSZip.loadAsync(bytes);
    return {
      docXml: (await zip.file('word/document.xml')?.async('string')) || '',
      numXml: (await zip.file('word/numbering.xml')?.async('string')) || '',
    };
  });

  const paras = extractParagraphXmlBlocks(docXml);
  const item1 = paras.find((p) => getParagraphPlainText(p).includes('Butir kesatu daftar.')) || '';
  const item2 = paras.find((p) => getParagraphPlainText(p).includes('Butir kedua daftar.')) || '';
  const item3 = paras.find((p) => getParagraphPlainText(p).includes('Butir ketiga daftar.')) || '';
  const id1 = item1.match(/<w:numPr>[\s\S]*?<w:numId\s+w:val="(\d+)"/)?.[1];
  const id2 = item2.match(/<w:numPr>[\s\S]*?<w:numId\s+w:val="(\d+)"/)?.[1];
  const id3 = item3.match(/<w:numPr>[\s\S]*?<w:numId\s+w:val="(\d+)"/)?.[1];
  assert.ok(id1 && id2 && id3, 'All 3 <ol> items must have valid <w:numPr><w:numId>');
  assert.equal(id2, id1, 'Item 2 must share exact numId with Item 1');
  assert.equal(id3, id1, 'Item 3 must share exact numId with Item 1');

  // Verify word/numbering.xml actually defines that exact numId -> abstractNumId -> decimal %1.
  const numEntryRe = new RegExp(`<w:num\\s+w:numId="${id1}"[^>]*>[\\s\\S]*?<w:abstractNumId\\s+w:val="(\\d+)"`);
  const absId = numXml.match(numEntryRe)?.[1];
  assert.ok(absId, `word/numbering.xml must define <w:num w:numId="${id1}"> pointing to an abstractNumId`);
  const absEntryRe = new RegExp(`<w:abstractNum\\s+w:abstractNumId="${absId}"[\\s\\S]*?</w:abstractNum>`);
  const absBlock = numXml.match(absEntryRe)?.[0] || '';
  assert.ok(/<w:numFmt\s+w:val="decimal"\s*\/>/.test(absBlock), 'Referenced abstractNum must use decimal format');
  assert.ok(/<w:lvlText\s+w:val="%1\."\s*\/>/.test(absBlock), 'Referenced abstractNum must use "%1." level text');

  // 2. Roundtrip import of numStyleLink OOXML list + isolated manual "2." / "3." paragraphs (not inside <ol>)
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p><w:r><w:t>Paragraf pengantar.</w:t></w:r></w:p>
          <w:p><w:r><w:t>2. Poin kedua terpisah tanpa 1.</w:t></w:r></w:p>
          <w:p><w:r><w:t>3. Poin ketiga terpisah tanpa 1.</w:t></w:r></w:p>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="9"/></w:numPr></w:pPr><w:r><w:t>Linked item satu</w:t></w:r></w:p>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="9"/></w:numPr></w:pPr><w:r><w:t>Linked item dua</w:t></w:r></w:p>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="9"/></w:numPr></w:pPr><w:r><w:t>Linked item tiga</w:t></w:r></w:p>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
    'word/numbering.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:abstractNum w:abstractNumId="10">
          <w:styleLink w:val="CustomNumStyle"/>
          <w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/></w:lvl>
        </w:abstractNum>
        <w:abstractNum w:abstractNumId="11">
          <w:numStyleLink w:val="CustomNumStyle"/>
        </w:abstractNum>
        <w:num w:numId="9"><w:abstractNumId w:val="11"/></w:num>
      </w:numbering>`,
  });

  const { importedHtml, roundtripXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UjiNumStyleLink.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      importedHtml: imported.document.sections.map((s) => s.contentHtml).join(''),
      roundtripXml: (await outZip.file('word/document.xml')?.async('string')) || '',
    };
  });

  // Isolated manual "2." and "3." must NEVER have their prefix stripped
  assert.ok(importedHtml.includes('2. Poin kedua terpisah tanpa 1.'), 'Isolated manual "2." must keep its prefix');
  assert.ok(importedHtml.includes('3. Poin ketiga terpisah tanpa 1.'), 'Isolated manual "3." must keep its prefix');
  assert.ok(roundtripXml.includes('2. Poin kedua terpisah tanpa 1.'), 'Exported XML must preserve isolated manual "2."');
  assert.ok(roundtripXml.includes('3. Poin ketiga terpisah tanpa 1.'), 'Exported XML must preserve isolated manual "3."');

  // numStyleLink-resolved OOXML list items 1, 2, 3 must all keep <w:numPr>
  const rtParas = extractParagraphXmlBlocks(roundtripXml);
  for (const label of ['Linked item satu', 'Linked item dua', 'Linked item tiga']) {
    const p = rtParas.find((blk) => getParagraphPlainText(blk).includes(label)) || '';
    assert.ok(/<w:numPr>[\s\S]*?<w:numId\s+w:val="\d+"/.test(p), `numStyleLink item "${label}" must keep <w:numPr>`);
  }
});

test('DOCX export omits <w:updateFields> and raw TOC/PAGEREF/HYPERLINK field codes to prevent MS Word security prompt', async () => {
  const base = createDocumentFromTemplate('skripsi');
  const doc: AwanDocument = {
    ...base,
    sections: base.sections.map((s) =>
      s.kind === 'bab'
        ? {
            ...s,
            contentHtml: `${s.contentHtml}<p>Lihat referensi di <a href="https://example.org/docs">Dokumentasi Resmi</a>.</p>`,
          }
        : s
    ),
  };

  const { settingsXml, docXml, relsXml } = await withDomShim(async () => {
    const bytes = await buildDocxUint8Array(doc);
    const zip = await JSZip.loadAsync(bytes);
    return {
      settingsXml: (await zip.file('word/settings.xml')?.async('string')) || '',
      docXml: (await zip.file('word/document.xml')?.async('string')) || '',
      relsXml: (await zip.file('word/_rels/document.xml.rels')?.async('string')) || '',
    };
  });

  // 1. word/settings.xml must NOT contain <w:updateFields>
  assert.equal(/<w:updateFields\b/i.test(settingsXml), false, 'word/settings.xml must not emit <w:updateFields>');

  // 2. word/document.xml must NOT contain raw TOC / PAGEREF / HYPERLINK field instructions
  assert.equal(/<w:instrText[^>]*>[^<]*(?:TOC|PAGEREF|HYPERLINK)/i.test(docXml), false, 'Must not emit raw TOC/PAGEREF/HYPERLINK field codes');

  // 3. TOC uses clean right tab stop with dot leader, and URLs use standard OOXML ExternalHyperlink relationship
  assert.ok(/w:val="right"[^>]*w:leader="dot"/.test(docXml), 'TOC must use TabStopType.RIGHT with dot leader');
  assert.ok(/<w:hyperlink\b[^>]*r:id="[^"]+"/.test(docXml), 'Links must export via native <w:hyperlink r:id="...">');
  assert.ok(relsXml.includes('https://example.org/docs'), 'Hyperlink target must be stored in document.xml.rels');
});

test('OOXML Fidelity #1: styles.xml spacing inheritance (after=0, dominant auto line, exact lineRule) & inherited sizeHalfPt', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/styles.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:docDefaults>
          <w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="22"/></w:rPr></w:rPrDefault>
          <w:pPrDefault><w:pPr/></w:pPrDefault>
        </w:docDefaults>
        <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
          <w:name w:val="Normal"/>
        </w:style>
        <w:style w:type="paragraph" w:styleId="BodyText">
          <w:name w:val="Body Text"/>
          <w:basedOn w:val="Normal"/>
          <w:rPr><w:sz w:val="24"/></w:rPr>
        </w:style>
        <w:style w:type="paragraph" w:styleId="Heading1">
          <w:name w:val="heading 1"/>
          <w:basedOn w:val="Normal"/>
          <w:pPr><w:outlineLvl w:val="0"/></w:pPr>
          <w:rPr><w:b/><w:sz w:val="24"/></w:rPr>
        </w:style>
      </w:styles>`,
    'word/numbering.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:abstractNum w:abstractNumId="1">
          <w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/></w:lvl>
        </w:abstractNum>
        <w:num w:numId="1"><w:abstractNumId w:val="1"/></w:num>
      </w:numbering>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>BAB I PENDAHULUAN</w:t></w:r></w:p>
          <w:p><w:pPr><w:pStyle w:val="BodyText"/><w:spacing w:line="276" w:lineRule="auto"/></w:pPr><w:r><w:t>Paragraf isi pertama dengan spasi 1.15.</w:t></w:r></w:p>
          <w:p><w:pPr><w:pStyle w:val="BodyText"/><w:spacing w:line="276" w:lineRule="auto"/></w:pPr><w:r><w:t>Paragraf isi kedua dengan spasi 1.15.</w:t></w:r></w:p>
          <w:p><w:pPr><w:spacing w:line="221" w:lineRule="exact"/></w:pPr><w:r><w:t>Paragraf exact line height 221 twips.</w:t></w:r></w:p>
          <w:p><w:pPr><w:pStyle w:val="BodyText"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>Item list warisan 12pt</w:t></w:r></w:p>
          <w:tbl>
            <w:tblGrid><w:gridCol w:w="4500"/><w:gridCol w:w="4500"/></w:tblGrid>
            <w:tr>
              <w:tc><w:p><w:pPr><w:pStyle w:val="BodyText"/></w:pPr><w:r><w:t>Sel tabel warisan 12pt</w:t></w:r></w:p></w:tc>
              <w:tc><w:p><w:pPr><w:pStyle w:val="BodyText"/></w:pPr><w:r><w:t>Kolom kanan</w:t></w:r></w:p></w:tc>
            </w:tr>
          </w:tbl>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { pageSetup, docXml, stylesXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UjiStylesInheritance.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      pageSetup: imported.document.pageSetup,
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
      stylesXml: (await outZip.file('word/styles.xml')?.async('string')) || '',
    };
  });

  assert.equal(pageSetup.paragraphSpacingAfterPt, 0, 'Omitted w:after in docDefaults/Normal must resolve to 0pt, not 6pt');
  assert.equal(pageSetup.defaultLineSpacing, 1.15, 'Omitted w:line in docDefaults/Normal must infer dominant body auto w:line (276 -> 1.15)');
  assert.ok(/w:line="276"/.test(stylesXml), 'styles.xml should carry inferred dominant line spacing 276');
  assert.ok(!/w:styleId="Heading1"[\s\S]*?<w:sz w:val="26"/.test(stylesXml), 'Imported Heading1 style must not force defaultHalfPt + 4 (26)');

  const paras = extractParagraphXmlBlocks(docXml);
  const exactP = paras.find((p) => getParagraphPlainText(p).includes('Paragraf exact line height 221 twips')) || '';
  assert.ok(/w:line="221"[^>]*w:lineRule="exact"/.test(exactP), `Expected exact 221 twips lineRule, got: ${exactP}`);

  const headingP = paras.find((p) => getParagraphPlainText(p).includes('BAB I PENDAHULUAN')) || '';
  assert.ok(/w:sz w:val="24"/.test(headingP), 'Heading1 must preserve 12pt (24 half-pt)');
  assert.ok(!/w:sz w:val="26"/.test(headingP), 'Heading1 must not inflate to 13pt (26 half-pt)');

  const listP = paras.find((p) => getParagraphPlainText(p).includes('Item list warisan 12pt')) || '';
  assert.ok(/w:sz w:val="24"/.test(listP), 'List item must inherit BodyText 12pt (24 half-pt)');

  const cellP = paras.find((p) => getParagraphPlainText(p).includes('Sel tabel warisan 12pt')) || '';
  assert.ok(/w:sz w:val="24"/.test(cellP), 'Table cell paragraph must inherit BodyText 12pt (24 half-pt)');
});

test('OOXML Fidelity #2: <w:ind> (>0 twips) on headings & paragraphs and dynamic multi-level numbering.xml indents', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/styles.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
        <w:style w:type="paragraph" w:styleId="Heading1">
          <w:name w:val="heading 1"/><w:pPr><w:outlineLvl w:val="0"/><w:ind w:left="434" w:right="997"/></w:pPr>
        </w:style>
        <w:style w:type="paragraph" w:styleId="Heading2">
          <w:name w:val="heading 2"/><w:pPr><w:outlineLvl w:val="1"/><w:ind w:left="1288" w:hanging="720"/></w:pPr>
        </w:style>
      </w:styles>`,
    'word/numbering.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:abstractNum w:abstractNumId="5">
          <w:lvl w:ilvl="0">
            <w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/>
            <w:pPr><w:ind w:left="1228" w:hanging="660"/></w:pPr>
          </w:lvl>
          <w:lvl w:ilvl="1">
            <w:start w:val="1"/><w:numFmt w:val="lowerLetter"/><w:lvlText w:val="%2."/>
            <w:pPr><w:ind w:left="2008" w:hanging="450"/></w:pPr>
          </w:lvl>
        </w:abstractNum>
        <w:num w:numId="5"><w:abstractNumId w:val="5"/></w:num>
      </w:numbering>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>BAB I INDENTASI HEADING</w:t></w:r></w:p>
          <w:p><w:pPr><w:pStyle w:val="Heading2"/></w:pPr><w:r><w:t>1.1 Subbab Hanging Indent</w:t></w:r></w:p>
          <w:p><w:pPr><w:ind w:firstLine="78"/></w:pPr><w:r><w:t>Paragraf dengan indent kecil 78 twips.</w:t></w:r></w:p>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="5"/></w:numPr></w:pPr><w:r><w:t>List level nol custom indent</w:t></w:r></w:p>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="1"/><w:numId w:val="5"/></w:numPr></w:pPr><w:r><w:t>List level satu custom indent</w:t></w:r></w:p>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { docXml, numberingXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UjiIndentDanNumbering.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
      numberingXml: (await outZip.file('word/numbering.xml')?.async('string')) || '',
    };
  });

  const paras = extractParagraphXmlBlocks(docXml);
  const h1P = paras.find((p) => getParagraphPlainText(p).includes('BAB I INDENTASI HEADING')) || '';
  const h1Left = Number(h1P.match(/<w:ind[^>]*w:left="(\d+)"/)?.[1] || 0);
  const h1Right = Number(h1P.match(/<w:ind[^>]*w:right="(\d+)"/)?.[1] || 0);
  assert.ok(Math.abs(h1Left - 434) <= 10, `Heading1 left indent should stay near 434 twips, got ${h1Left}`);
  assert.ok(Math.abs(h1Right - 997) <= 10, `Heading1 right indent should stay near 997 twips, got ${h1Right}`);

  const h2P = paras.find((p) => getParagraphPlainText(p).includes('1.1 Subbab Hanging Indent')) || '';
  const h2Left = Number(h2P.match(/<w:ind[^>]*w:left="(\d+)"/)?.[1] || 0);
  const h2Hang = Number(h2P.match(/<w:ind[^>]*w:hanging="(\d+)"/)?.[1] || 0);
  assert.ok(Math.abs(h2Left - 1288) <= 10, `Heading2 left indent should stay near 1288 twips, got ${h2Left}`);
  assert.ok(Math.abs(h2Hang - 720) <= 10, `Heading2 hanging indent should stay near 720 twips, got ${h2Hang}`);

  const smallIndP = paras.find((p) => getParagraphPlainText(p).includes('Paragraf dengan indent kecil 78 twips')) || '';
  const smallFirstLine = Number(smallIndP.match(/<w:ind[^>]*w:firstLine="(\d+)"/)?.[1] || 0);
  assert.ok(smallFirstLine >= 65 && smallFirstLine <= 90, `Small firstLine (78 twips) must not be dropped, got ${smallFirstLine}`);

  const lvl0P = paras.find((p) => getParagraphPlainText(p).includes('List level nol custom indent')) || '';
  const lvl1P = paras.find((p) => getParagraphPlainText(p).includes('List level satu custom indent')) || '';
  assert.ok(/<w:ilvl w:val="0"/.test(lvl0P), 'Level 0 list item must keep ilvl=0');
  assert.ok(/<w:ilvl w:val="1"/.test(lvl1P), 'Level 1 list item must keep ilvl=1');

  const indMatches = Array.from(numberingXml.matchAll(/<w:ind[^>]*w:left="(\d+)"[^>]*w:hanging="(\d+)"/g)).map((m) => ({
    left: Number(m[1]),
    hanging: Number(m[2]),
  }));
  assert.ok(
    indMatches.some((x) => Math.abs(x.left - 1228) <= 10 && Math.abs(x.hanging - 660) <= 10),
    `numbering.xml must contain dynamic level-0 indent ~1228/660, found: ${JSON.stringify(indMatches)}`
  );
  assert.ok(
    indMatches.some((x) => Math.abs(x.left - 2008) <= 10 && Math.abs(x.hanging - 450) <= 10),
    `numbering.xml must contain dynamic level-1 indent ~2008/450, found: ${JSON.stringify(indMatches)}`
  );
});

test('OOXML Fidelity #3: pgMar header/footer distances preserved and no synthetic PageBreak on imported sections', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/styles.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
        <w:style w:type="paragraph" w:styleId="Heading1">
          <w:name w:val="heading 1"/><w:pPr><w:outlineLvl w:val="0"/></w:pPr>
        </w:style>
      </w:styles>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>BAB I PERTAMA</w:t></w:r></w:p>
          <w:p><w:r><w:t>Isi bab pertama tanpa page break sesudahnya.</w:t></w:r></w:p>
          <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>BAB II KEDUA KONTINU</w:t></w:r></w:p>
          <w:p><w:r><w:t>Isi bab kedua yang mengalir kontinu.</w:t></w:r></w:p>
          <w:p><w:pPr><w:pStyle w:val="Heading1"/><w:pageBreakBefore/></w:pPr><w:r><w:t>BAB III HALAMAN BARU EKSPLISIT</w:t></w:r></w:p>
          <w:p><w:r><w:t>Isi bab ketiga sesudah pageBreakBefore eksplisit.</w:t></w:r></w:p>
          <w:sectPr>
            <w:pgSz w:w="11906" w:h="16838"/>
            <w:pgMar w:top="1600" w:right="1440" w:bottom="1200" w:left="1800" w:header="294" w:footer="1014" w:gutter="0"/>
          </w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { docXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UjiSectPrDanPageBreak.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
    };
  });

  const headerDist = Number(docXml.match(/<w:pgMar[^>]*w:header="(\d+)"/)?.[1] || 0);
  const footerDist = Number(docXml.match(/<w:pgMar[^>]*w:footer="(\d+)"/)?.[1] || 0);
  assert.ok(Math.abs(headerDist - 294) <= 10, `pgMar header distance should stay near 294, got ${headerDist}`);
  assert.ok(Math.abs(footerDist - 1014) <= 10, `pgMar footer distance should stay near 1014, got ${footerDist}`);

  const explicitPageBreaks =
    (docXml.match(/<w:br\s+w:type="page"/g) || []).length +
    (docXml.match(/<w:pageBreakBefore\b/g) || []).length;
  assert.equal(explicitPageBreaks, 1, `Expected exactly 1 explicit page break (from pageBreakBefore), got ${explicitPageBreaks}`);
  assert.equal(
    (docXml.match(/<w:pageBreakBefore\b/g) || []).length,
    1,
    'w:pageBreakBefore must round-trip natively without inserting an extra break paragraph'
  );
});

test('OOXML Fidelity #4: <w:tabs> preserved on <li> & table cells, and leading tab preserved when explicit <w:tabs> has no firstLine', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/numbering.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:abstractNum w:abstractNumId="2">
          <w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/></w:lvl>
        </w:abstractNum>
        <w:num w:numId="2"><w:abstractNumId w:val="2"/></w:num>
      </w:numbering>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p>
            <w:pPr><w:tabs><w:tab w:val="left" w:pos="2835"/></w:tabs></w:pPr>
            <w:r><w:tab/><w:t>Baris diawali tab eksplisit tanpa firstLine indent sama sekali sehingga tidak boleh dihapus.</w:t></w:r>
          </w:p>
          <w:p>
            <w:pPr>
              <w:numPr><w:ilvl w:val="0"/><w:numId w:val="2"/></w:numPr>
              <w:tabs><w:tab w:val="right" w:leader="dot" w:pos="8505"/></w:tabs>
            </w:pPr>
            <w:r><w:t>List dengan tab stop kanan</w:t><w:tab/><w:t>99</w:t></w:r>
          </w:p>
          <w:tbl>
            <w:tblGrid><w:gridCol w:w="5000"/><w:gridCol w:w="4000"/></w:tblGrid>
            <w:tr>
              <w:tc>
                <w:p>
                  <w:pPr><w:tabs><w:tab w:val="left" w:pos="1701"/></w:tabs></w:pPr>
                  <w:r><w:t>LabelSel</w:t><w:tab/><w:t>NilaiSel</w:t></w:r>
                </w:p>
              </w:tc>
              <w:tc><w:p><w:r><w:t>KolomB</w:t></w:r></w:p></w:tc>
            </w:tr>
          </w:tbl>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { docXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UjiTabStopsListTabel.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
    };
  });

  const paras = extractParagraphXmlBlocks(docXml);

  const leadTabP = paras.find((p) => getParagraphPlainText(p).includes('Baris diawali tab eksplisit')) || '';
  assert.ok(/<w:tabs>[\s\S]*?<w:tab[^>]*w:pos="283\d"/.test(leadTabP), `Explicit tab stop ~2835 must survive on paragraph: ${leadTabP}`);
  assert.ok(/<w:tab\/>/.test(leadTabP), `Leading <w:tab/> must not be stripped when explicit <w:tabs> has no firstLine: ${leadTabP}`);

  const listTabP = paras.find((p) => getParagraphPlainText(p).includes('List dengan tab stop kanan')) || '';
  assert.ok(
    /<w:tabs>[\s\S]*?<w:tab\b[^>]*w:val="right"[^>]*>/.test(listTabP) &&
      /<w:tabs>[\s\S]*?<w:tab\b[^>]*w:leader="dot"[^>]*>/.test(listTabP) &&
      /<w:tabs>[\s\S]*?<w:tab\b[^>]*w:pos="850\d"[^>]*>/.test(listTabP),
    `List item must preserve right dot-leader tab stop ~8505: ${listTabP}`
  );
  assert.ok(/<w:tab\/>/.test(listTabP), 'List item must emit real <w:tab/> run');

  const cellTabP = paras.find((p) => getParagraphPlainText(p).includes('LabelSel')) || '';
  assert.ok(/<w:tabs>[\s\S]*?<w:tab[^>]*w:pos="170\d"/.test(cellTabP), `Table cell paragraph must preserve tab stop ~1701: ${cellTabP}`);
});

test('OOXML Fidelity #5: negative <w:tblInd> keeps gridSum width and <w:cantSplit/> is emitted only when explicit or in <thead>', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:tbl>
            <w:tblPr>
              <w:tblW w:w="0" w:type="auto"/>
              <w:tblInd w:w="-668" w:type="dxa"/>
            </w:tblPr>
            <w:tblGrid>
              <w:gridCol w:w="5151"/>
              <w:gridCol w:w="5151"/>
            </w:tblGrid>
            <w:tr>
              <w:trPr><w:tblHeader/></w:trPr>
              <w:tc><w:p><w:r><w:t>Header Kiri</w:t></w:r></w:p></w:tc>
              <w:tc><w:p><w:r><w:t>Header Kanan</w:t></w:r></w:p></w:tc>
            </w:tr>
            <w:tr>
              <w:tc><w:p><w:r><w:t>Baris pendek tanpa cantSplit</w:t></w:r></w:p></w:tc>
              <w:tc><w:p><w:r><w:t>OK</w:t></w:r></w:p></w:tc>
            </w:tr>
            <w:tr>
              <w:trPr><w:cantSplit/></w:trPr>
              <w:tc><w:p><w:r><w:t>Baris dengan cantSplit eksplisit</w:t></w:r></w:p></w:tc>
              <w:tc><w:p><w:r><w:t>KEEP</w:t></w:r></w:p></w:tc>
            </w:tr>
          </w:tbl>
          <w:sectPr>
            <w:pgSz w:w="11906" w:h="16838"/>
            <w:pgMar w:top="1440" w:right="1134" w:bottom="1440" w:left="1134"/>
          </w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { docXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UjiTabelNegatifDanCantSplit.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
    };
  });

  const tblIndVal = Number(docXml.match(/<w:tblInd[^>]*w:w="(-?\d+)"/)?.[1] || 0);
  assert.ok(tblIndVal <= -655 && tblIndVal >= -680, `Negative <w:tblInd> (-668) must be preserved, got ${tblIndVal}`);

  const tblWVal = Number(docXml.match(/<w:tblW[^>]*w:w="(\d+)"/)?.[1] || 0);
  assert.ok(Math.abs(tblWVal - 10302) <= 10, `Table with negative tblInd must preserve gridSum width ~10302, got ${tblWVal}`);

  const trBlocks = docXml.match(/<w:tr\b[\s\S]*?<\/w:tr>/g) || [];
  assert.equal(trBlocks.length, 3, 'Expected 3 table rows');
  assert.ok(/<w:cantSplit\s*\/>/.test(trBlocks[0]), '<thead> header row keeps <w:cantSplit/>');
  assert.equal(
    /<w:cantSplit\s*\/>/.test(trBlocks[1]),
    false,
    'Short body row without original <w:cantSplit/> must NOT get synthetic <w:cantSplit/>'
  );
  assert.ok(/<w:cantSplit\s*\/>/.test(trBlocks[2]), 'Row with explicit original <w:cantSplit/> must keep <w:cantSplit/>');
});

test('Stress-Test Fix #1: imported DOCX keeps exact top-to-bottom order (Title before Abstrak) & emits zero synthetic section titles', async () => {
  const inputDocx = await makeMultiSectionDocx();
  async function makeMultiSectionDocx(): Promise<ArrayBuffer> {
    return buildMinimalDocxArrayBuffer({
      'word/styles.xml': `<?xml version="1.0" encoding="UTF-8"?>
        <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
          <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
          <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:pPr><w:outlineLvl w:val="0"/></w:pPr></w:style>
        </w:styles>`,
      'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
        <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
          <w:body>
            <w:p><w:r><w:b/><w:t>JUDUL ARTIKEL ASLI DI ATAS ABSTRAK</w:t></w:r></w:p>
            <w:p><w:r><w:t>Nama Penulis Artikel</w:t></w:r></w:p>
            <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>ABSTRAK</w:t></w:r></w:p>
            <w:p>
              <w:pPr><w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:cols w:num="1"/></w:sectPr></w:pPr>
              <w:r><w:t>Ringkasan abstrak penelitian ini berada tepat di bawah judul.</w:t></w:r>
            </w:p>
            <w:p><w:r><w:t>Paragraf isi dua kolom pertama pada naskah.</w:t></w:r></w:p>
            <w:p>
              <w:pPr><w:sectPr><w:type w:val="continuous"/><w:pgSz w:w="11906" w:h="16838"/><w:cols w:num="2" w:space="450"/></w:sectPr></w:pPr>
              <w:r><w:t>Paragraf isi dua kolom kedua pada naskah.</w:t></w:r>
            </w:p>
            <w:p><w:r><w:t>Penutup satu kolom di bagian bawah dokumen.</w:t></w:r></w:p>
            <w:sectPr><w:type w:val="continuous"/><w:pgSz w:w="11906" w:h="16838"/><w:cols w:num="1"/></w:sectPr>
          </w:body>
        </w:document>`,
    });
  }

  const { docXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'ArtikelJurnal2Kolom.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
    };
  });

  const idxTitle = docXml.indexOf('JUDUL ARTIKEL ASLI DI ATAS ABSTRAK');
  const idxAbstrak = docXml.indexOf('ABSTRAK');
  const idxTwoCol = docXml.indexOf('Paragraf isi dua kolom pertama');
  const idxClosing = docXml.indexOf('Penutup satu kolom di bagian bawah dokumen');

  assert.ok(idxTitle > 0, 'Original title must be present in exported XML');
  assert.ok(idxAbstrak > idxTitle, 'ABSTRAK must stay BELOW the title (never hoisted to top)');
  assert.ok(idxTwoCol > idxAbstrak, '2-column body must stay below ABSTRAK');
  assert.ok(idxClosing > idxTwoCol, '1-column closing must stay at the bottom');

  assert.equal(docXml.includes('ISI DOKUMEN (2 KOLOM)'), false, 'Must NEVER inject synthetic "ISI DOKUMEN (2 KOLOM)" title into exported XML');
  assert.equal(docXml.includes('KOP &amp; HEADER DOKUMEN'), false, 'Must NEVER inject synthetic "KOP & HEADER DOKUMEN" title');
  assert.equal(docXml.includes('(1 KOLOM)'), false, 'Must NEVER inject synthetic "BAGIAN N (1 KOLOM)" title');
});

test('Stress-Test Fix #2: imported Daftar Isi is preserved verbatim (not overwritten) and unnumbered headings get zero synthetic 1.1/1. prefixes', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/styles.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
        <w:style w:type="paragraph" w:styleId="Heading1">
          <w:name w:val="heading 1"/><w:pPr><w:outlineLvl w:val="0"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="7"/></w:numPr></w:pPr>
        </w:style>
        <w:style w:type="paragraph" w:styleId="Heading2">
          <w:name w:val="heading 2"/><w:pPr><w:outlineLvl w:val="1"/><w:numPr><w:ilvl w:val="1"/><w:numId w:val="7"/></w:numPr></w:pPr>
        </w:style>
      </w:styles>`,
    'word/numbering.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:abstractNum w:abstractNumId="7">
          <w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="none"/><w:lvlText w:val=""/></w:lvl>
          <w:lvl w:ilvl="1"><w:start w:val="1"/><w:numFmt w:val="none"/><w:lvlText w:val=""/></w:lvl>
        </w:abstractNum>
        <w:num w:numId="7"><w:abstractNumId w:val="7"/></w:num>
      </w:numbering>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>DAFTAR ISI</w:t></w:r></w:p>
          <w:p>
            <w:pPr><w:tabs><w:tab w:val="right" w:leader="dot" w:pos="8505"/></w:tabs></w:pPr>
            <w:r><w:t>BAB I PENDAHULUAN</w:t><w:tab/><w:t>7</w:t></w:r>
          </w:p>
          <w:p>
            <w:pPr><w:tabs><w:tab w:val="right" w:leader="dot" w:pos="8505"/></w:tabs></w:pPr>
            <w:r><w:t>BAB II PEMBAHASAN</w:t><w:tab/><w:t>15</w:t></w:r>
          </w:p>
          <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>BAB I PENDAHULUAN</w:t></w:r></w:p>
          <w:p><w:pPr><w:pStyle w:val="Heading2"/></w:pPr><w:r><w:t>Latar Belakang Tanpa Nomor</w:t></w:r></w:p>
          <w:p><w:r><w:t>Isi bab pertama.</w:t></w:r></w:p>
          <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>BAB II PEMBAHASAN</w:t></w:r></w:p>
          <w:p><w:pPr><w:pStyle w:val="Heading2"/></w:pPr><w:r><w:t>Analisis Data Tanpa Nomor</w:t></w:r></w:p>
          <w:p><w:r><w:t>Isi bab kedua.</w:t></w:r></w:p>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { docXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'DokumenDenganTocAsli.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
    };
  });

  const paras = extractParagraphXmlBlocks(docXml);
  const tocBab1 = paras.find((p) => getParagraphPlainText(p).includes('BAB I PENDAHULUAN') && getParagraphPlainText(p).includes('7'));
  const tocBab2 = paras.find((p) => getParagraphPlainText(p).includes('BAB II PEMBAHASAN') && getParagraphPlainText(p).includes('15'));
  assert.ok(tocBab1, 'Original TOC row "BAB I PENDAHULUAN ... 7" must be preserved verbatim');
  assert.ok(tocBab2, 'Original TOC row "BAB II PEMBAHASAN ... 15" must be preserved verbatim');

  const sub1 = paras.find((p) => getParagraphPlainText(p).includes('Latar Belakang Tanpa Nomor')) || '';
  const sub2 = paras.find((p) => getParagraphPlainText(p).includes('Analisis Data Tanpa Nomor')) || '';
  assert.equal(getParagraphPlainText(sub1).trim(), 'Latar Belakang Tanpa Nomor', 'Unnumbered subheading must NOT receive synthetic prefix (e.g. 1.1 or 1.)');
  assert.equal(getParagraphPlainText(sub2).trim(), 'Analisis Data Tanpa Nomor', 'Unnumbered subheading must NOT receive synthetic prefix (e.g. 2.1 or 2.)');
});

test('Stress-Test Fix #3: tables inside <w:txbxContent> and floating <w:tblpPr> survive export, and isolated "1." is never stripped', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document
        xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
        xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
        xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape">
        <w:body>
          <w:p><w:r><w:t>1. Pertanyaan nomor satu yang berdiri sendiri sebelum tabel.</w:t></w:r></w:p>
          <w:p>
            <w:r>
              <w:drawing>
                <wp:anchor>
                  <wps:txbx>
                    <w:txbxContent>
                      <w:p><w:r><w:t>Judul Kotak Teks</w:t></w:r></w:p>
                      <w:tbl>
                        <w:tblGrid><w:gridCol w:w="4000"/><w:gridCol w:w="4000"/></w:tblGrid>
                        <w:tr>
                          <w:tc><w:p><w:r><w:t>SelDalamTextBoxA</w:t></w:r></w:p></w:tc>
                          <w:tc><w:p><w:r><w:t>SelDalamTextBoxB</w:t></w:r></w:p></w:tc>
                        </w:tr>
                      </w:tbl>
                    </w:txbxContent>
                  </wps:txbx>
                </wp:anchor>
              </w:drawing>
            </w:r>
          </w:p>
          <w:tbl>
            <w:tblPr>
              <w:tblpPr w:horzAnchor="margin" w:vertAnchor="text"/>
              <w:tblW w:w="8000" w:type="dxa"/>
            </w:tblPr>
            <w:tblGrid><w:gridCol w:w="4000"/><w:gridCol w:w="4000"/></w:tblGrid>
            <w:tr>
              <w:tc><w:p><w:r><w:t>SelFloatingTbl1</w:t></w:r></w:p></w:tc>
              <w:tc><w:p><w:r><w:t>SelFloatingTbl2</w:t></w:r></w:p></w:tc>
            </w:tr>
          </w:tbl>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { docXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UjiTextBoxTableDanItemSatu.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
    };
  });

  assert.ok(
    docXml.includes('1. Pertanyaan nomor satu yang berdiri sendiri sebelum tabel.'),
    'Isolated manual "1." paragraph must keep its "1." prefix intact'
  );
  const tblBlocks = docXml.match(/<w:tbl\b[\s\S]*?<\/w:tbl>/g) || [];
  assert.equal(tblBlocks.length, 2, `Both textbox table and floating table must export as <w:tbl>, got ${tblBlocks.length}`);
  assert.ok(tblBlocks.some((t) => t.includes('SelDalamTextBoxA') && t.includes('SelDalamTextBoxB')), 'Table inside <w:txbxContent> must survive export');
  assert.ok(tblBlocks.some((t) => t.includes('SelFloatingTbl1') && t.includes('SelFloatingTbl2')), 'Floating <w:tblpPr> table must survive export');
});

test('Stress-Test Fix #4: repeated leading tabs combined with <w:ind> and <w:tabs> are normalized without triple-tab stacking', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p>
            <w:pPr>
              <w:ind w:firstLine="720"/>
              <w:tabs><w:tab w:val="left" w:pos="1440"/></w:tabs>
            </w:pPr>
            <w:r><w:tab/><w:tab/><w:tab/><w:t>Paragraf firstLine dengan tab awal ganda.</w:t></w:r>
          </w:p>
          <w:p>
            <w:pPr>
              <w:ind w:left="720"/>
              <w:tabs><w:tab w:val="left" w:pos="720"/></w:tabs>
            </w:pPr>
            <w:r><w:tab/><w:tab/><w:tab/><w:t>Paragraf left indent dengan tab duplikat.</w:t></w:r>
          </w:p>
          <w:p>
            <w:pPr>
              <w:ind w:left="720"/>
              <w:tabs><w:tab w:val="left" w:pos="2835"/></w:tabs>
            </w:pPr>
            <w:r><w:tab/><w:tab/><w:tab/><w:t>Paragraf left indent dengan tab stop jauh.</w:t></w:r>
          </w:p>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { docXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UjiLeadingTabsGanda.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
    };
  });

  const paras = extractParagraphXmlBlocks(docXml);
  const pA = paras.find((p) => getParagraphPlainText(p).includes('Paragraf firstLine dengan tab awal ganda')) || '';
  const pB = paras.find((p) => getParagraphPlainText(p).includes('Paragraf left indent dengan tab duplikat')) || '';
  const pC = paras.find((p) => getParagraphPlainText(p).includes('Paragraf left indent dengan tab stop jauh')) || '';

  assert.equal((pA.match(/<w:tab\/>/g) || []).length, 0, 'Paragraph with w:firstLine must strip redundant leading tabs');
  assert.equal((pB.match(/<w:tab\/>/g) || []).length, 0, 'Paragraph with w:left and no tab stop past w:left must strip duplicate leading tabs');
  assert.equal((pC.match(/<w:tab\/>/g) || []).length, 1, 'Paragraph with w:left and 1 tab stop past w:left must collapse triple leading tabs to at most 1');
});

test('Tahap 2 A.1a: 1-column + continuous 2-column section break roundtrips <w:type w:val="continuous"/> and <w:cols w:num="2"/>', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p><w:r><w:b/><w:t>JUDUL SATU KOLOM DI BAGIAN ATAS</w:t></w:r></w:p>
          <w:p>
            <w:pPr>
              <w:sectPr>
                <w:pgSz w:w="11906" w:h="16838"/>
                <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
                <w:cols w:num="1" w:space="720"/>
              </w:sectPr>
            </w:pPr>
            <w:r><w:t>Abstrak satu kolom sebelum pergantian kontinu.</w:t></w:r>
          </w:p>
          <w:p><w:r><w:t>Paragraf isi dua kolom pertama mengalir pada halaman yang sama.</w:t></w:r></w:p>
          <w:p><w:r><w:t>Paragraf isi dua kolom kedua.</w:t></w:r></w:p>
          <w:sectPr>
            <w:type w:val="continuous"/>
            <w:pgSz w:w="11906" w:h="16838"/>
            <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
            <w:cols w:num="2" w:space="567"/>
          </w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { importedDoc, docXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UjiMixedColsContinuous.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      importedDoc: imported.document,
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
    };
  });

  assert.equal(importedDoc.sections.length, 2, 'Should split into 2 sections with distinct column overrides');
  assert.equal(importedDoc.sections[0].pageSetupOverride?.columnCount, 1);
  assert.equal(importedDoc.sections[1].pageSetupOverride?.columnCount, 2);
  assert.equal(importedDoc.sections[1].pageSetupOverride?.columnSpaceTwips, 567);
  assert.equal(importedDoc.sections[1].pageSetupOverride?.sectionBreakType, 'continuous');

  const sectPrBlocks = docXml.match(/<w:sectPr\b[\s\S]*?<\/w:sectPr>/g) || [];
  assert.equal(sectPrBlocks.length, 2, `Expected 2 <w:sectPr> blocks in exported XML, got ${sectPrBlocks.length}`);
  assert.ok(/<w:cols\b[^>]*w:num="1"/.test(sectPrBlocks[0]), 'First section must be 1 column');
  assert.ok(/<w:type\b[^>]*w:val="continuous"/.test(sectPrBlocks[1]), 'Second section must carry <w:type w:val="continuous"/>');
  assert.ok(/<w:cols\b[^>]*w:num="2"/.test(sectPrBlocks[1]), 'Second section must carry <w:cols w:num="2"/>');
  assert.ok(/<w:cols\b[^>]*w:space="567"/.test(sectPrBlocks[1]), 'Second section must preserve column space 567 twips');
});

test('Tahap 2 A.1b: mixed Portrait + Landscape sections export 2 <w:sectPr> blocks with accurate orientations and margins', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p>
            <w:pPr>
              <w:sectPr>
                <w:pgSz w:w="11906" w:h="16838"/>
                <w:pgMar w:top="1701" w:right="1701" w:bottom="1701" w:left="2268"/>
              </w:sectPr>
            </w:pPr>
            <w:r><w:t>Halaman pertama berorientasi potret.</w:t></w:r>
          </w:p>
          <w:p><w:r><w:t>Halaman kedua berorientasi lanskap untuk tabel lebar.</w:t></w:r></w:p>
          <w:sectPr>
            <w:type w:val="nextPage"/>
            <w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>
            <w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/>
          </w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { importedDoc, docXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UjiPortraitLandscape.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      importedDoc: imported.document,
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
    };
  });

  assert.equal(importedDoc.sections.length, 2);
  assert.equal(importedDoc.sections[0].pageSetupOverride?.orientation, 'portrait');
  assert.equal(importedDoc.sections[1].pageSetupOverride?.orientation, 'landscape');
  assert.equal(importedDoc.sections[1].pageSetupOverride?.sectionBreakType, 'nextPage');

  const sectPrBlocks = docXml.match(/<w:sectPr\b[\s\S]*?<\/w:sectPr>/g) || [];
  assert.equal(sectPrBlocks.length, 2, `Expected 2 <w:sectPr> blocks, got ${sectPrBlocks.length}`);
  assert.ok(!/w:orient="landscape"/.test(sectPrBlocks[0]), 'First sectPr must remain portrait');
  assert.ok(/<w:pgSz\b[^>]*w:w="1683\d"[^>]*w:h="1190\d"[^>]*w:orient="landscape"/.test(sectPrBlocks[1]), `Second sectPr must be landscape 16838x11906, got: ${sectPrBlocks[1]}`);
  assert.ok(/<w:type\b[^>]*w:val="nextPage"/.test(sectPrBlocks[1]), 'Landscape transition must use nextPage break');
});

test('Tahap 2 A.2: custom auto-numbering (upperRoman "%1.", decimal "[%1]", and deduplicated bullet) exports intact to word/numbering.xml', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/numbering.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:abstractNum w:abstractNumId="20">
          <w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="upperRoman"/><w:lvlText w:val="%1."/></w:lvl>
        </w:abstractNum>
        <w:abstractNum w:abstractNumId="21">
          <w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="[%1]"/></w:lvl>
        </w:abstractNum>
        <w:abstractNum w:abstractNumId="22">
          <w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/></w:lvl>
        </w:abstractNum>
        <w:num w:numId="20"><w:abstractNumId w:val="20"/></w:num>
        <w:num w:numId="21"><w:abstractNumId w:val="21"/></w:num>
        <w:num w:numId="22"><w:abstractNumId w:val="22"/></w:num>
      </w:numbering>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="20"/></w:numPr></w:pPr><w:r><w:t>Poin Romawi Pertama</w:t></w:r></w:p>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="20"/></w:numPr></w:pPr><w:r><w:t>Poin Romawi Kedua</w:t></w:r></w:p>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="21"/></w:numPr></w:pPr><w:r><w:t>Referensi Kurung Siku Satu</w:t></w:r></w:p>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="21"/></w:numPr></w:pPr><w:r><w:t>Referensi Kurung Siku Dua</w:t></w:r></w:p>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="22"/></w:numPr></w:pPr><w:r><w:t>• Butir tanpa bullet ganda</w:t></w:r></w:p>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { importedHtml, docXml, numberingXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UjiCustomNumbering.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      importedHtml: imported.document.sections.map((s) => s.contentHtml).join(''),
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
      numberingXml: (await outZip.file('word/numbering.xml')?.async('string')) || '',
    };
  });

  assert.ok(importedHtml.includes('data-num-fmt="upperRoman"'), 'Importer must capture data-num-fmt="upperRoman"');
  assert.ok(importedHtml.includes('data-lvl-text="[%1]"'), 'Importer must capture data-lvl-text="[%1]"');
  assert.equal(importedHtml.includes('• Butir tanpa bullet ganda'), false, 'Leading duplicate bullet glyph must be stripped inside <ul><li>');
  assert.ok(importedHtml.includes('Butir tanpa bullet ganda'), 'Bullet item text must remain intact');

  assert.ok(
    /<w:numFmt\s+w:val="upperRoman"\s*\/>[\s\S]*?<w:lvlText\s+w:val="%1\."\s*\/>/.test(numberingXml),
    'word/numbering.xml must preserve upperRoman "%1."'
  );
  assert.ok(
    /<w:numFmt\s+w:val="decimal"\s*\/>[\s\S]*?<w:lvlText\s+w:val="\[%1\]"\s*\/>/.test(numberingXml),
    'word/numbering.xml must preserve decimal "[%1]"'
  );
  assert.equal(docXml.includes('• Butir tanpa bullet ganda'), false, 'Exported XML must not duplicate bullet character');
});

test('Column divider (columnSep) syncs OOXML <w:cols w:sep> on export and import', async () => {
  const baseDoc = createDocumentFromTemplate('kosong');
  const buildXmlForColumnSep = async (columnSep: boolean): Promise<{ xml: string; bytes: Uint8Array }> => {
    const doc: AwanDocument = {
      ...baseDoc,
      pageSetup: {
        ...baseDoc.pageSetup,
        columns: 2,
        columnSep,
      },
      sections: [
        {
          id: 'sec-col-1',
          title: 'Bagian Dua Kolom',
          kind: 'bab',
          region: 'body',
          contentHtml: '<p>Paragraf kolom pertama.</p><p>Paragraf kolom kedua.</p>',
          headingInContent: true,
        },
      ],
    };
    const bytes = await buildDocxUint8Array(doc);
    const zip = await JSZip.loadAsync(bytes);
    const xml = (await zip.file('word/document.xml')?.async('string')) || '';
    return { xml, bytes };
  };

  const withRule = await buildXmlForColumnSep(true);
  const colsWithRule = withRule.xml.match(/<w:cols\b[^>]*\/>/)?.[0] || '';
  assert.ok(colsWithRule.includes('w:num="2"'), '2-col export must emit w:num="2"');
  assert.ok(/w:sep="(1|true)"/.test(colsWithRule), `Expected w:sep="1" when columnSep=true, got: ${colsWithRule}`);

  const withoutRule = await buildXmlForColumnSep(false);
  const colsWithoutRule = withoutRule.xml.match(/<w:cols\b[^>]*\/>/)?.[0] || '';
  assert.ok(colsWithoutRule.includes('w:num="2"'), '2-col export without rule must keep w:num="2"');
  assert.equal(/w:sep="(1|true)"/.test(colsWithoutRule), false, `Expected no w:sep when columnSep=false, got: ${colsWithoutRule}`);

  const toArrayBuffer = (bytes: Uint8Array): ArrayBuffer => {
    const ab = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(ab).set(bytes);
    return ab;
  };

  const { withSepImported, withoutSepImported } = await withDomShim(async () => ({
    withSepImported: await importDocxArrayBuffer(toArrayBuffer(withRule.bytes), 'with-rule.docx'),
    withoutSepImported: await importDocxArrayBuffer(toArrayBuffer(withoutRule.bytes), 'without-rule.docx'),
  }));
  assert.equal(withSepImported.document.pageSetup.columnSep, true, 'Re-importing w:sep="1" must set pageSetup.columnSep=true');
  assert.equal(withoutSepImported.document.pageSetup.columnSep, false, 'Re-importing without w:sep must set pageSetup.columnSep=false');
});

test('Universal OOXML #1: exact twip tab stops, w:val="clear" inheritance, leaders, hanging+tab, and EMU image extent survive roundtrip', async () => {
  const png1x1Base64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const pngBytes = Uint8Array.from(Buffer.from(png1x1Base64, 'base64'));
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8"?>
     <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
       <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
       <Default Extension="xml" ContentType="application/xml"/>
       <Default Extension="png" ContentType="image/png"/>
     </Types>`
  );
  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8"?>
     <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
       <Relationship Id="rIdImg1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/img1.png"/>
     </Relationships>`
  );
  zip.file('word/media/img1.png', pngBytes);
  zip.file(
    'word/styles.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
     <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
       <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
         <w:name w:val="Normal"/>
         <w:pPr>
           <w:tabs>
             <w:tab w:val="left" w:pos="1440"/>
             <w:tab w:val="left" w:pos="2835"/>
           </w:tabs>
         </w:pPr>
       </w:style>
     </w:styles>`
  );
  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
     <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
                 xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
                 xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
                 xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
                 xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
       <w:body>
         <w:p>
           <w:pPr>
             <w:pStyle w:val="Normal"/>
             <w:tabs>
               <w:tab w:val="clear" w:pos="1440"/>
               <w:tab w:val="center" w:pos="6421" w:leader="hyphen"/>
               <w:tab w:val="right" w:pos="9026" w:leader="dot"/>
             </w:tabs>
           </w:pPr>
           <w:r><w:t>Item</w:t><w:tab/><w:t>Tengah</w:t><w:tab/><w:t>Rp 50.000</w:t></w:r>
         </w:p>
         <w:p>
           <w:pPr>
             <w:ind w:left="1440" w:hanging="720"/>
             <w:tabs>
               <w:tab w:val="clear" w:pos="2835"/>
               <w:tab w:val="left" w:pos="3600"/>
             </w:tabs>
           </w:pPr>
           <w:r><w:tab/><w:t>HangingTabBarisPertama</w:t></w:r>
         </w:p>
         <w:p>
           <w:r>
             <w:drawing>
               <wp:inline>
                 <wp:extent cx="2857500" cy="1905000"/>
                 <a:graphic><a:graphicData><pic:pic><pic:blipFill><a:blip r:embed="rIdImg1"/></pic:blipFill></pic:pic></a:graphicData></a:graphic>
               </wp:inline>
             </w:drawing>
           </w:r>
         </w:p>
         <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
       </w:body>
     </w:document>`
  );
  const inputBuf = await zip.generateAsync({ type: 'arraybuffer' });

  const { docXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputBuf, 'UniversalTabsAndEmu.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return { docXml: (await outZip.file('word/document.xml')?.async('string')) || '' };
  });

  const paras = extractParagraphXmlBlocks(docXml);
  const pItem = paras.find((p) => getParagraphPlainText(p).includes('Rp 50.000')) || '';
  assert.equal(/w:pos="1440"/.test(pItem), false, 'Cleared inherited tab stop at 1440 must be removed');
  assert.ok(/w:pos="2835"/.test(pItem), `Inherited non-cleared tab stop at exact 2835 twips must survive: ${pItem}`);
  assert.ok(
    /<w:tab\b[^>]*w:val="center"[^>]*w:pos="6421"[^>]*w:leader="hyphen"/.test(pItem) ||
      (/w:val="center"/.test(pItem) && /w:pos="6421"/.test(pItem) && /w:leader="hyphen"/.test(pItem)),
    `Center hyphen tab stop at exact 6421 twips must survive: ${pItem}`
  );
  assert.ok(
    /w:pos="9026"/.test(pItem) && /w:val="right"/.test(pItem) && /w:leader="dot"/.test(pItem),
    `Right dot-leader tab stop at exact 9026 twips must survive: ${pItem}`
  );
  assert.equal((pItem.match(/<w:tab\/>/g) || []).length, 2, 'Both internal <w:tab/> characters must survive');

  const pHang = paras.find((p) => getParagraphPlainText(p).includes('HangingTabBarisPertama')) || '';
  assert.ok(/w:hanging="720"/.test(pHang), `Hanging indent 720 must survive: ${pHang}`);
  assert.equal((pHang.match(/<w:tab\/>/g) || []).length, 1, 'Leading <w:tab/> on hanging paragraph with explicit w:tabs must not be stripped');

  const extentMatch = docXml.match(/<wp:extent\s+cx="(\d+)"\s+cy="(\d+)"/);
  assert.ok(extentMatch, 'Exported image must emit <wp:extent>');
  const outCx = Number(extentMatch[1]);
  const outCy = Number(extentMatch[2]);
  assert.ok(Math.abs(outCx - 2857500) <= 9525, `Image width EMU should stay within 1px of 2857500, got ${outCx}`);
  assert.ok(Math.abs(outCy - 1905000) <= 9525, `Image height EMU should stay within 1px of 1905000, got ${outCy}`);
});

test('Universal OOXML #2: imported document style isolation honors docDefaults/basedOn cascade without forcing justify or 1.27cm indent', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/styles.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:docDefaults>
          <w:rPrDefault>
            <w:rPr>
              <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>
              <w:sz w:val="22"/>
            </w:rPr>
          </w:rPrDefault>
          <w:pPrDefault>
            <w:pPr>
              <w:spacing w:after="0" w:line="276" w:lineRule="auto"/>
            </w:pPr>
          </w:pPrDefault>
        </w:docDefaults>
        <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
          <w:name w:val="Normal"/>
        </w:style>
        <w:style w:type="paragraph" w:styleId="CompactNote">
          <w:name w:val="Compact Note"/>
          <w:basedOn w:val="Normal"/>
          <w:pPr><w:spacing w:line="280" w:lineRule="exact"/></w:pPr>
          <w:rPr><w:sz w:val="20"/></w:rPr>
        </w:style>
      </w:styles>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p><w:r><w:t>Paragraf surat biasa tanpa jc eksplisit harus tetap rata kiri dan tanpa firstLine 1.27cm.</w:t></w:r></w:p>
          <w:p><w:pPr><w:pStyle w:val="CompactNote"/></w:pPr><w:r><w:t>Catatan kompak mewarisi font Calibri dengan lineRule exact 14pt dan ukuran 10pt.</w:t></w:r></w:p>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { docXml, importedDoc } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'SuratBisnisIsolasi.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      importedDoc: imported.document,
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
    };
  });

  assert.equal(importedDoc.pageSetup.defaultFontFamily, 'Calibri');
  assert.equal(importedDoc.pageSetup.defaultFontSizePt, 11);
  assert.equal(importedDoc.pageSetup.paragraphFirstLineIndentCm, 0);

  const paras = extractParagraphXmlBlocks(docXml);
  const pLetter = paras.find((p) => getParagraphPlainText(p).includes('Paragraf surat biasa')) || '';
  assert.equal(/w:jc\s+w:val="both"/.test(pLetter), false, `Imported left-default paragraph must NOT be forced to justify: ${pLetter}`);
  assert.equal(/w:firstLine="720"/.test(pLetter), false, `Imported paragraph must NOT receive synthetic 1.27cm firstLine: ${pLetter}`);
  assert.ok(/w:after="0"/.test(pLetter), `docDefaults after=0 must survive: ${pLetter}`);

  const pCompact = paras.find((p) => getParagraphPlainText(p).includes('Catatan kompak')) || '';
  assert.ok(/w:line="280"/.test(pCompact) && /w:lineRule="exact"/.test(pCompact), `Exact lineRule 280 twips must survive: ${pCompact}`);
  assert.ok(/w:sz\s+w:val="20"/.test(pCompact), `Inherited style 10pt (20 half-pt) must survive: ${pCompact}`);
});

test('Universal OOXML #3: breaks (page, column, pageBreakBefore) and per-section sectPr (pgNumType Roman->Decimal + custom pgSz) survive roundtrip', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p><w:r><w:t>Akhir halaman satu</w:t><w:br w:type="page"/></w:r></w:p>
          <w:p><w:r><w:t>Awal halaman dua</w:t></w:r></w:p>
          <w:p>
            <w:pPr>
              <w:pageBreakBefore/>
              <w:sectPr>
                <w:pgSz w:w="10440" w:h="15120"/>
                <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
                <w:pgNumType w:fmt="lowerRoman" w:start="1"/>
                <w:titlePg/>
              </w:sectPr>
            </w:pPr>
            <w:r><w:t>Halaman tiga dengan pageBreakBefore</w:t></w:r>
          </w:p>
          <w:p><w:r><w:t>Teks Kolom Kiri</w:t><w:br w:type="column"/></w:r></w:p>
          <w:p><w:r><w:t>Teks Kolom Kanan</w:t></w:r></w:p>
          <w:sectPr>
            <w:type w:val="nextPage"/>
            <w:pgSz w:w="11906" w:h="16838"/>
            <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
            <w:cols w:num="2" w:space="720"/>
            <w:pgNumType w:fmt="decimal" w:start="1"/>
          </w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { docXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UniversalBreaksAndSections.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return { docXml: (await outZip.file('word/document.xml')?.async('string')) || '' };
  });

  // Trailing page break must appear AFTER "Akhir halaman satu" and BEFORE "Awal halaman dua"
  const idxPage1End = docXml.indexOf('Akhir halaman satu');
  const idxPageBr = docXml.indexOf('<w:br w:type="page"');
  const idxPage2Start = docXml.indexOf('Awal halaman dua');
  assert.ok(idxPage1End > 0 && idxPageBr > idxPage1End && idxPage2Start > idxPageBr, 'Trailing <w:br w:type="page"/> must preserve order after text');

  // Native pageBreakBefore on paragraph
  const paras = extractParagraphXmlBlocks(docXml);
  const pBefore = paras.find((p) => getParagraphPlainText(p).includes('Halaman tiga dengan pageBreakBefore')) || '';
  assert.ok(/<w:pageBreakBefore\b/.test(pBefore), `Paragraph must preserve native <w:pageBreakBefore/>: ${pBefore}`);

  // Column break between left and right column text
  const idxColLeft = docXml.indexOf('Teks Kolom Kiri');
  const idxColBr = docXml.indexOf('<w:br w:type="column"');
  const idxColRight = docXml.indexOf('Teks Kolom Kanan');
  assert.ok(idxColLeft > 0 && idxColBr > idxColLeft && idxColRight > idxColBr, 'Column break <w:br w:type="column"/> must survive in order');

  // Per-section sectPr properties: custom pgSz + lowerRoman start=1 + titlePg on sect 1, decimal start=1 + 2 cols on sect 2
  const sectBlocks: string[] = docXml.match(/<w:sectPr\b[\s\S]*?<\/w:sectPr>/g) || [];
  assert.equal(sectBlocks.length, 2, `Expected 2 <w:sectPr> blocks, got ${sectBlocks.length}`);
  assert.ok(/w:w="10440"/.test(sectBlocks[0]) && /w:h="15120"/.test(sectBlocks[0]), `Section 1 must preserve exact custom pgSz 10440x15120: ${sectBlocks[0]}`);
  assert.ok(/<w:pgNumType[^>]*w:fmt="lowerRoman"/.test(sectBlocks[0]) && /w:start="1"/.test(sectBlocks[0]), `Section 1 must preserve lowerRoman start=1: ${sectBlocks[0]}`);
  assert.ok(/<w:titlePg\b/.test(sectBlocks[0]), `Section 1 must preserve <w:titlePg/>: ${sectBlocks[0]}`);
  assert.ok(/<w:pgNumType[^>]*w:fmt="decimal"/.test(sectBlocks[1]) && /w:start="1"/.test(sectBlocks[1]), `Section 2 must preserve decimal start=1: ${sectBlocks[1]}`);
  assert.ok(/<w:cols[^>]*w:num="2"/.test(sectBlocks[1]), `Section 2 must preserve 2-column layout: ${sectBlocks[1]}`);
});

test('Universal OOXML #4: native w:numPr exact twips and complex tables (tblGrid, tcW with vMerge+gridSpan, tblCellMar, tblBorders) survive roundtrip', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/numbering.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:abstractNum w:abstractNumId="7">
          <w:lvl w:ilvl="0">
            <w:start w:val="1"/>
            <w:numFmt w:val="decimal"/>
            <w:lvlText w:val="%1)"/>
            <w:pPr><w:ind w:left="907" w:hanging="454"/></w:pPr>
          </w:lvl>
        </w:abstractNum>
        <w:num w:numId="7"><w:abstractNumId w:val="7"/></w:num>
      </w:numbering>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="7"/></w:numPr></w:pPr><w:r><w:t>Butir daftar presisi satu</w:t></w:r></w:p>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="7"/></w:numPr></w:pPr><w:r><w:t>Butir daftar presisi dua</w:t></w:r></w:p>
          <w:tbl>
            <w:tblPr>
              <w:tblW w:w="8100" w:type="dxa"/>
              <w:tblBorders>
                <w:top w:val="double" w:sz="12" w:color="1D4ED8"/>
                <w:bottom w:val="double" w:sz="12" w:color="1D4ED8"/>
                <w:left w:val="single" w:sz="6" w:color="334155"/>
                <w:right w:val="single" w:sz="6" w:color="334155"/>
                <w:insideH w:val="single" w:sz="4" w:color="94A3B8"/>
                <w:insideV w:val="single" w:sz="4" w:color="94A3B8"/>
              </w:tblBorders>
              <w:tblCellMar>
                <w:top w:w="100" w:type="dxa"/>
                <w:left w:w="140" w:type="dxa"/>
                <w:bottom w:w="100" w:type="dxa"/>
                <w:right w:w="140" w:type="dxa"/>
              </w:tblCellMar>
            </w:tblPr>
            <w:tblGrid>
              <w:gridCol w:w="1800"/>
              <w:gridCol w:w="3600"/>
              <w:gridCol w:w="2700"/>
            </w:tblGrid>
            <w:tr>
              <w:tc><w:tcPr><w:tcW w:w="1800" w:type="dxa"/><w:vMerge w:val="restart"/></w:tcPr><w:p><w:r><w:t>MergedVert</w:t></w:r></w:p></w:tc>
              <w:tc><w:tcPr><w:tcW w:w="6300" w:type="dxa"/><w:gridSpan w:val="2"/></w:tcPr><w:p><w:r><w:t>MergedHoriz</w:t></w:r></w:p></w:tc>
            </w:tr>
            <w:tr>
              <w:tc><w:tcPr><w:tcW w:w="1800" w:type="dxa"/><w:vMerge/></w:tcPr><w:p/></w:tc>
              <w:tc><w:tcPr><w:tcW w:w="3600" w:type="dxa"/></w:tcPr><w:p><w:r><w:t>Row2Col2Exact</w:t></w:r></w:p></w:tc>
              <w:tc><w:tcPr><w:tcW w:w="2700" w:type="dxa"/></w:tcPr><w:p><w:r><w:t>Row2Col3Exact</w:t></w:r></w:p></w:tc>
            </w:tr>
          </w:tbl>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { docXml, numberingXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UniversalListAndMergedTable.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
      numberingXml: (await outZip.file('word/numbering.xml')?.async('string')) || '',
    };
  });

  // Native list exact twip indents without cm-rounding drift or double numbering
  assert.ok(/w:left="907"/.test(numberingXml) && /w:hanging="454"/.test(numberingXml), `word/numbering.xml must preserve exact 907/454 twips: ${numberingXml}`);
  assert.equal(docXml.includes('1) Butir daftar'), false, 'Native numbered list must not double-number');

  // Exact tblGrid widths
  assert.ok(
    docXml.includes('<w:gridCol w:w="1800"/>') &&
      docXml.includes('<w:gridCol w:w="3600"/>') &&
      docXml.includes('<w:gridCol w:w="2700"/>'),
    'Exact <w:tblGrid> gridCol widths (1800, 3600, 2700) must survive'
  );

  // Row 2 cells offset by Row 1's vMerge must receive TRUE column widths (3600 and 2700, NOT 1800!)
  const tcBlocks: string[] = docXml.match(/<w:tc\b[\s\S]*?<\/w:tc>/g) || [];
  const row2Col2 = tcBlocks.find((tc) => tc.includes('Row2Col2Exact')) || '';
  const row2Col3 = tcBlocks.find((tc) => tc.includes('Row2Col3Exact')) || '';
  assert.ok(/<w:tcW[^>]*w:w="3600"/.test(row2Col2), `Row 2 Col 2 after vMerge must have w:tcW 3600, got: ${row2Col2}`);
  assert.ok(/<w:tcW[^>]*w:w="2700"/.test(row2Col3), `Row 2 Col 3 after vMerge must have w:tcW 2700, got: ${row2Col3}`);

  // Merged cell markers + custom table borders + tblCellMar
  assert.ok(/<w:gridSpan\s+w:val="2"/.test(docXml), 'Horizontal gridSpan="2" must survive');
  assert.ok(/<w:vMerge\s+w:val="restart"/.test(docXml) && /<w:vMerge(?:\s+w:val="continue")?\/>/.test(docXml), 'Vertical vMerge restart + continue must survive');
  assert.ok(/w:color="1D4ED8"/.test(docXml) && /w:val="double"/.test(docXml), 'Custom table border color 1D4ED8 and double style must survive');
  assert.ok(/<w:tblCellMar\b[\s\S]*?w:w="140"/.test(docXml) && /<w:tblCellMar\b[\s\S]*?w:w="100"/.test(docXml), 'Table cell margins (100/140 dxa) must survive');
});

test('Tahap 3A.1: Rich Footnotes (bold, italic, underline, strike, sup/sub, font, size, color, hyperlink, multi-paragraph) round-trip 2-way with valid FootnoteReference', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p>
            <w:r><w:t>Pernyataan penting dengan catatan kaki kaya format</w:t></w:r>
            <w:r><w:rPr><w:rStyle w:val="FootnoteReference"/></w:rPr><w:footnoteReference w:id="1"/></w:r>
            <w:r><w:t>.</w:t></w:r>
          </w:p>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
    'word/footnotes.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:footnotes xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
                   xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
        <w:footnote w:type="separator" w:id="-1"><w:p><w:r><w:separator/></w:r></w:p></w:footnote>
        <w:footnote w:type="continuationSeparator" w:id="0"><w:p><w:r><w:continuationSeparator/></w:r></w:p></w:footnote>
        <w:footnote w:id="1">
          <w:p>
            <w:r><w:rPr><w:rStyle w:val="FootnoteReference"/></w:rPr><w:footnoteRef/></w:r>
            <w:r><w:t xml:space="preserve"> Lihat </w:t></w:r>
            <w:r><w:rPr><w:b/><w:i/></w:rPr><w:t>Buku Referensi</w:t></w:r>
            <w:r><w:t xml:space="preserve">, </w:t></w:r>
            <w:r><w:rPr><w:u w:val="single"/><w:strike/></w:rPr><w:t>edisi lama</w:t></w:r>
            <w:r><w:t xml:space="preserve"> H</w:t></w:r>
            <w:r><w:rPr><w:vertAlign w:val="subscript"/></w:rPr><w:t>2</w:t></w:r>
            <w:r><w:t>O dan 10</w:t></w:r>
            <w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:t>3</w:t></w:r>
            <w:r><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia"/><w:sz w:val="22"/><w:color w:val="1D4ED8"/></w:rPr><w:t> catatan biru</w:t></w:r>
            <w:r><w:t xml:space="preserve"> </w:t></w:r>
            <w:hyperlink r:id="rIdFnLink1"><w:r><w:t>DOI Resmi</w:t></w:r></w:hyperlink>
          </w:p>
          <w:p>
            <w:r><w:rPr><w:i/></w:rPr><w:t>Paragraf kedua catatan kaki.</w:t></w:r>
          </w:p>
        </w:footnote>
      </w:footnotes>`,
    'word/_rels/footnotes.xml.rels': `<?xml version="1.0" encoding="UTF-8"?>
      <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rIdFnLink1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://doi.org/10.1000/xyz" TargetMode="External"/>
      </Relationships>`,
  });

  const { importedDoc, exportedFootnotesXml, exportedFootnotesRels } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UjiRichFootnotes.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      importedDoc: imported.document,
      exportedFootnotesXml: (await outZip.file('word/footnotes.xml')?.async('string')) || '',
      exportedFootnotesRels: (await outZip.file('word/_rels/footnotes.xml.rels')?.async('string')) || '',
    };
  });

  const fn1Html = importedDoc.footnotes?.['1'] || '';
  assert.ok(fn1Html.includes('<strong>') && fn1Html.includes('<em>'), `Imported footnote must retain bold & italic: ${fn1Html}`);
  assert.ok(fn1Html.includes('<u>') && fn1Html.includes('<s>'), `Imported footnote must retain underline & strike: ${fn1Html}`);
  assert.ok(fn1Html.includes('<sub>2</sub>') && fn1Html.includes('<sup>3</sup>'), `Imported footnote must retain sub & sup: ${fn1Html}`);
  assert.ok(fn1Html.includes('Georgia') && fn1Html.includes('11pt') && fn1Html.includes('#1D4ED8'), `Imported footnote must retain font, size, and color: ${fn1Html}`);
  assert.ok(fn1Html.includes('https://doi.org/10.1000/xyz'), `Imported footnote must retain external link URL: ${fn1Html}`);
  assert.ok(fn1Html.includes('Paragraf kedua catatan kaki'), `Imported footnote must retain second paragraph: ${fn1Html}`);

  const fn1Block = exportedFootnotesXml.match(/<w:footnote\b[^>]*w:id="1"[^>]*>[\s\S]*?<\/w:footnote>/)?.[0] || '';
  assert.ok(fn1Block.length > 0, 'Exported word/footnotes.xml must contain <w:footnote w:id="1">');
  assert.ok(
    fn1Block.includes('<w:rStyle w:val="FootnoteReference"/>') && fn1Block.includes('<w:footnoteRef/>'),
    `Exported footnote must include valid FootnoteReference + <w:footnoteRef/>: ${fn1Block}`
  );
  assert.ok(fn1Block.includes('<w:b/>') && fn1Block.includes('<w:i/>'), 'Exported footnote must emit <w:b/> and <w:i/>');
  assert.ok(/<w:u\b/.test(fn1Block) && fn1Block.includes('<w:strike/>'), 'Exported footnote must emit <w:u> and <w:strike/>');
  assert.ok(
    fn1Block.includes('<w:vertAlign w:val="subscript"/>') && fn1Block.includes('<w:vertAlign w:val="superscript"/>'),
    'Exported footnote must emit subscript and superscript vertAlign'
  );
  assert.ok(fn1Block.includes('Georgia') && fn1Block.includes('w:val="22"') && fn1Block.includes('1D4ED8'), 'Exported footnote must emit Georgia font, 11pt (22 half-pt), and #1D4ED8 color');
  assert.ok((fn1Block.match(/<w:p\b/g) || []).length >= 2, 'Exported multi-paragraph footnote must keep 2 <w:p> elements');
  assert.ok(fn1Block.includes('<w:hyperlink') && exportedFootnotesRels.includes('https://doi.org/10.1000/xyz'), 'Exported footnote hyperlink must bind cleanly via word/_rels/footnotes.xml.rels');
});

test('Tahap 3A.2: Internal Bookmarks (w:bookmarkStart/End) and Anchor Links (w:hyperlink w:anchor) round-trip cleanly without bogus rels', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/styles.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:pPr><w:outlineLvl w:val="0"/></w:pPr></w:style>
      </w:styles>`,
    'word/_rels/document.xml.rels': `<?xml version="1.0" encoding="UTF-8"?>
      <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rIdExt1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://awandocs.example.org" TargetMode="External"/>
      </Relationships>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
                  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
        <w:body>
          <w:p>
            <w:r><w:t xml:space="preserve">Silakan lompat ke </w:t></w:r>
            <w:hyperlink w:anchor="Bagian_Hasil" w:history="1">
              <w:r><w:t>Lihat Hasil</w:t></w:r>
            </w:hyperlink>
            <w:r><w:t xml:space="preserve"> atau kunjungi </w:t></w:r>
            <w:hyperlink r:id="rIdExt1" w:history="1">
              <w:r><w:t>Situs Resmi</w:t></w:r>
            </w:hyperlink>
          </w:p>
          <w:p>
            <w:pPr><w:pStyle w:val="Heading1"/></w:pPr>
            <w:bookmarkStart w:id="0" w:name="Bagian_Hasil"/>
            <w:r><w:t>HASIL PENELITIAN</w:t></w:r>
            <w:bookmarkEnd w:id="0"/>
          </w:p>
          <w:p>
            <w:bookmarkStart w:id="1" w:name="Definisi_Utama"/>
            <w:r><w:t>Konsep Inti</w:t></w:r>
            <w:bookmarkEnd w:id="1"/>
            <w:bookmarkStart w:id="2" w:name="_GoBack"/>
            <w:bookmarkEnd w:id="2"/>
            <w:r><w:t xml:space="preserve"> dijelaskan di paragraf ini.</w:t></w:r>
          </w:p>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { importedDoc, docXml, relsXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'UjiBookmarkDanAnchor.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      importedDoc: imported.document,
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
      relsXml: (await outZip.file('word/_rels/document.xml.rels')?.async('string')) || '',
    };
  });

  const combinedHtml = importedDoc.sections.map((s) => s.contentHtml).join('');
  assert.ok(combinedHtml.includes('data-internal-anchor="Bagian_Hasil"'), `Internal anchor link must be preserved in editor DOM: ${combinedHtml}`);
  assert.ok(combinedHtml.includes('data-bookmark-name="Bagian_Hasil"') && combinedHtml.includes('data-bookmark-name="Definisi_Utama"'), 'Both user bookmarks must be preserved in editor DOM');
  assert.equal(combinedHtml.includes('_GoBack'), false, 'Ephemeral _GoBack Word bookmark must be filtered out');

  // Verify exported internal hyperlink uses w:anchor & w:history="1" WITHOUT r:id
  const internalLinkMatch = docXml.match(/<w:hyperlink\b[^>]*w:anchor="Bagian_Hasil"[^>]*>[\s\S]*?<\/w:hyperlink>/)?.[0] || '';
  assert.ok(internalLinkMatch.includes('Lihat Hasil'), `Internal hyperlink must wrap "Lihat Hasil": ${docXml}`);
  assert.ok(/w:history="1"/.test(internalLinkMatch), `Internal hyperlink must include w:history="1": ${internalLinkMatch}`);
  assert.equal(/\br:id=/.test(internalLinkMatch), false, `Internal anchor hyperlink must NOT emit r:id: ${internalLinkMatch}`);

  // Verify document.xml.rels has external URL only and ZERO bogus relationship for internal anchor
  assert.ok(relsXml.includes('https://awandocs.example.org'), 'External link relationship must exist in document.xml.rels');
  assert.equal(relsXml.includes('Bagian_Hasil'), false, 'Internal anchor must NOT create a bogus relationship in document.xml.rels');

  // Verify sequential unique bookmarkStart / bookmarkEnd IDs (independent of attribute order)
  const startTags = Array.from(docXml.matchAll(/<w:bookmarkStart\b[^>]*>/g)).map((m) => ({
    id: m[0].match(/w:id="(\d+)"/)?.[1] || '',
    name: m[0].match(/w:name="([^"]+)"/)?.[1] || '',
  }));
  const ends = Array.from(docXml.matchAll(/<w:bookmarkEnd\b[^>]*w:id="(\d+)"/g));
  assert.equal(startTags.length, 2, `Expected 2 user bookmarks, got ${startTags.length}`);
  assert.equal(ends.length, 2, `Expected 2 matching bookmarkEnd tags, got ${ends.length}`);
  assert.deepEqual(
    startTags.map((s) => s.id),
    ['1', '2'],
    'Bookmark w:id values must be unique and strictly sequential'
  );
  assert.deepEqual(
    ends.map((m) => m[1]),
    ['1', '2'],
    'BookmarkEnd w:id values must match BookmarkStart sequentially'
  );
  assert.ok(startTags.some((s) => s.name === 'Bagian_Hasil') && startTags.some((s) => s.name === 'Definisi_Utama'));
});

test('Tahap 3B: Floating Images (<wp:anchor>) round-trip 2-way with strict DrawingML schema order, wrap modes, alignments, EMU offsets, behindDoc, and unique docPr ids', async () => {
  const png1x1Base64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const pngBytes = Uint8Array.from(Buffer.from(png1x1Base64, 'base64'));
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8"?>
     <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
       <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
       <Default Extension="xml" ContentType="application/xml"/>
       <Default Extension="png" ContentType="image/png"/>
     </Types>`
  );
  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8"?>
     <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
       <Relationship Id="rIdImgSq" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/img1.png"/>
       <Relationship Id="rIdImgTb" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/img2.png"/>
       <Relationship Id="rIdImgBh" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/img3.png"/>
       <Relationship Id="rIdImgFr" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/img4.png"/>
       <Relationship Id="rIdImgIn" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/img5.png"/>
     </Relationships>`
  );
  zip.file('word/media/img1.png', pngBytes);
  zip.file('word/media/img2.png', pngBytes);
  zip.file('word/media/img3.png', pngBytes);
  zip.file('word/media/img4.png', pngBytes);
  zip.file('word/media/img5.png', pngBytes);
  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
     <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
                 xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
                 xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
                 xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
                 xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
       <w:body>
         <w:p>
           <w:r>
             <w:drawing>
               <wp:anchor distT="0" distB="0" distL="114300" distR="114300" simplePos="0" relativeHeight="251658240" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1">
                 <wp:simplePos x="0" y="0"/>
                 <wp:positionH relativeFrom="column"><wp:align>right</wp:align></wp:positionH>
                 <wp:positionV relativeFrom="paragraph"><wp:posOffset>0</wp:posOffset></wp:positionV>
                 <wp:extent cx="1828800" cy="1828800"/>
                 <wp:effectExtent l="0" t="0" r="0" b="0"/>
                 <wp:wrapSquare wrapText="bothSides"/>
                 <wp:docPr id="10" name="SquareRightImg" descr="SquareRightImg"/>
                 <wp:cNvGraphicFramePr/>
                 <a:graphic><a:graphicData><pic:pic><pic:blipFill><a:blip r:embed="rIdImgSq"/></pic:blipFill></pic:pic></a:graphicData></a:graphic>
               </wp:anchor>
             </w:drawing>
           </w:r>
           <w:r><w:t>Paragraf dengan gambar mengambang persegi di kanan.</w:t></w:r>
         </w:p>
         <w:p>
           <w:r>
             <w:drawing>
               <wp:anchor distT="57150" distB="57150" distL="0" distR="0" simplePos="0" relativeHeight="251659264" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1">
                 <wp:simplePos x="0" y="0"/>
                 <wp:positionH relativeFrom="column"><wp:align>center</wp:align></wp:positionH>
                 <wp:positionV relativeFrom="paragraph"><wp:posOffset>0</wp:posOffset></wp:positionV>
                 <wp:extent cx="2743200" cy="1371600"/>
                 <wp:effectExtent l="0" t="0" r="0" b="0"/>
                 <wp:wrapTopAndBottom/>
                 <wp:docPr id="11" name="TopBottomImg" descr="TopBottomImg"/>
                 <wp:cNvGraphicFramePr/>
                 <a:graphic><a:graphicData><pic:pic><pic:blipFill><a:blip r:embed="rIdImgTb"/></pic:blipFill></pic:pic></a:graphicData></a:graphic>
               </wp:anchor>
             </w:drawing>
           </w:r>
         </w:p>
         <w:p>
           <w:r>
             <w:drawing>
               <wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="251660288" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1">
                 <wp:simplePos x="0" y="0"/>
                 <wp:positionH relativeFrom="margin"><wp:posOffset>914400</wp:posOffset></wp:positionH>
                 <wp:positionV relativeFrom="paragraph"><wp:posOffset>457200</wp:posOffset></wp:positionV>
                 <wp:extent cx="1905000" cy="952500"/>
                 <wp:effectExtent l="0" t="0" r="0" b="0"/>
                 <wp:wrapNone/>
                 <wp:docPr id="12" name="BehindStamp" descr="BehindStamp"/>
                 <wp:cNvGraphicFramePr/>
                 <a:graphic><a:graphicData><pic:pic><pic:blipFill><a:blip r:embed="rIdImgBh"/></pic:blipFill></pic:pic></a:graphicData></a:graphic>
               </wp:anchor>
             </w:drawing>
           </w:r>
           <w:r><w:t>Teks di atas stempel.</w:t></w:r>
         </w:p>
         <w:p>
           <w:r>
             <w:drawing>
               <wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="251661312" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1">
                 <wp:simplePos x="0" y="0"/>
                 <wp:positionH relativeFrom="page"><wp:posOffset>1428750</wp:posOffset></wp:positionH>
                 <wp:positionV relativeFrom="page"><wp:posOffset>762000</wp:posOffset></wp:positionV>
                 <wp:extent cx="1428750" cy="1428750"/>
                 <wp:effectExtent l="0" t="0" r="0" b="0"/>
                 <wp:wrapNone/>
                 <wp:docPr id="13" name="FrontBadge" descr="FrontBadge"/>
                 <wp:cNvGraphicFramePr/>
                 <a:graphic><a:graphicData><pic:pic><pic:blipFill><a:blip r:embed="rIdImgFr"/></pic:blipFill></pic:pic></a:graphicData></a:graphic>
               </wp:anchor>
             </w:drawing>
           </w:r>
         </w:p>
         <w:p>
           <w:r>
             <w:drawing>
               <wp:inline>
                 <wp:extent cx="952500" cy="952500"/>
                 <wp:docPr id="14" name="InlineLogo" descr="InlineLogo"/>
                 <a:graphic><a:graphicData><pic:pic><pic:blipFill><a:blip r:embed="rIdImgIn"/></pic:blipFill></pic:pic></a:graphicData></a:graphic>
               </wp:inline>
             </w:drawing>
           </w:r>
         </w:p>
         <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
       </w:body>
     </w:document>`
  );
  const inputBuf = await zip.generateAsync({ type: 'arraybuffer' });

  const { importedDoc, docXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputBuf, 'UjiFloatingImages.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      importedDoc: imported.document,
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
    };
  });

  // 1. Importer preserves wrap metadata and visual CSS
  const html = importedDoc.sections.map((s) => s.contentHtml).join('');
  assert.ok(html.includes('data-wrap-mode="square"') && html.includes('float:right'), 'Imported Square Right must keep wrap-mode & float:right');
  assert.ok(html.includes('data-wrap-mode="top-bottom"'), 'Imported Top & Bottom must keep wrap-mode');
  assert.ok(html.includes('data-wrap-mode="behind"') && html.includes('data-behind-doc="1"'), 'Imported Behind Text must keep behind-doc=1');
  assert.ok(html.includes('data-wrap-mode="in-front"') && html.includes('data-behind-doc="0"'), 'Imported In Front must keep behind-doc=0');

  // 2. Exporter emits 4 <wp:anchor> and 1 <wp:inline>
  const anchorBlocks: string[] = docXml.match(/<wp:anchor\b[\s\S]*?<\/wp:anchor>/g) || [];
  const inlineBlocks: string[] = docXml.match(/<wp:inline\b[\s\S]*?<\/wp:inline>/g) || [];
  assert.equal(anchorBlocks.length, 4, `Expected 4 <wp:anchor> elements, got ${anchorBlocks.length}`);
  assert.equal(inlineBlocks.length, 1, `Expected 1 <wp:inline> element, got ${inlineBlocks.length}`);

  // 3. Strict DrawingML schema element order inside every <wp:anchor>
  for (const anchor of anchorBlocks) {
    const idxSimple = anchor.indexOf('<wp:simplePos');
    const idxPosH = anchor.indexOf('<wp:positionH');
    const idxPosV = anchor.indexOf('<wp:positionV');
    const idxExtent = anchor.indexOf('<wp:extent');
    const idxEffect = anchor.indexOf('<wp:effectExtent');
    const idxWrap = anchor.search(/<wp:wrap(?:Square|Tight|Through|TopAndBottom|None)\b/);
    const idxDocPr = anchor.indexOf('<wp:docPr');
    const idxCNv = anchor.indexOf('<wp:cNvGraphicFramePr');
    const idxGraphic = anchor.indexOf('<a:graphic');
    assert.ok(
      idxSimple > 0 &&
        idxSimple < idxPosH &&
        idxPosH < idxPosV &&
        idxPosV < idxExtent &&
        idxExtent < idxEffect &&
        idxEffect < idxWrap &&
        idxWrap < idxDocPr &&
        idxDocPr < idxCNv &&
        idxCNv < idxGraphic,
      `wp:anchor violated OOXML DrawingML schema element order: ${anchor}`
    );
    assert.ok(/relativeHeight="\d+"/.test(anchor), 'wp:anchor must include numeric relativeHeight');
    assert.ok(/behindDoc="(0|1)"/.test(anchor), 'wp:anchor must include valid behindDoc="0|1"');
    assert.ok(/distT="\d+"/.test(anchor) && /distB="\d+"/.test(anchor) && /distL="\d+"/.test(anchor) && /distR="\d+"/.test(anchor), 'wp:anchor must include distT/B/L/R');
  }

  // 4. Verify each wrap mode, alignment, offset EMU, and behindDoc flag
  const sqAnchor = anchorBlocks.find((a) => a.includes('SquareRightImg')) || '';
  assert.ok(sqAnchor.includes('<wp:wrapSquare') && sqAnchor.includes('<wp:align>right</wp:align>') && sqAnchor.includes('relativeFrom="column"'), `Square Right anchor mismatch: ${sqAnchor}`);
  assert.ok(sqAnchor.includes('distL="114300"') && sqAnchor.includes('distR="114300"'), `Square Right distL/distR mismatch: ${sqAnchor}`);

  const tbAnchor = anchorBlocks.find((a) => a.includes('TopBottomImg')) || '';
  assert.ok(tbAnchor.includes('<wp:wrapTopAndBottom') && tbAnchor.includes('<wp:align>center</wp:align>'), `Top & Bottom anchor mismatch: ${tbAnchor}`);

  const bhAnchor = anchorBlocks.find((a) => a.includes('BehindStamp')) || '';
  assert.ok(bhAnchor.includes('behindDoc="1"') && bhAnchor.includes('<wp:wrapNone') && bhAnchor.includes('<wp:posOffset>914400</wp:posOffset>') && bhAnchor.includes('<wp:posOffset>457200</wp:posOffset>'), `Behind Text anchor mismatch: ${bhAnchor}`);

  const frAnchor = anchorBlocks.find((a) => a.includes('FrontBadge')) || '';
  assert.ok(frAnchor.includes('behindDoc="0"') && frAnchor.includes('<wp:wrapNone') && frAnchor.includes('relativeFrom="page"') && frAnchor.includes('<wp:posOffset>1428750</wp:posOffset>'), `In Front anchor mismatch: ${frAnchor}`);

  // 5. All wp:docPr id values across the document must be strictly unique
  const docPrIds = Array.from(docXml.matchAll(/<wp:docPr\b[^>]*\bid="(\d+)"/g)).map((m) => m[1]);
  assert.equal(docPrIds.length, 5, `Expected 5 wp:docPr entries, got ${docPrIds.length}`);
  assert.equal(new Set(docPrIds).size, 5, `All wp:docPr ids must be unique, got: ${docPrIds.join(', ')}`);
});

test('Universal Gap #1: Strict symmetric w:ind <-> CSS mapping obeys ECMA-376 §17.3.1.12 mutual exclusivity and never fabricates w:hanging', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/styles.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:style w:type="paragraph" w:styleId="Normal" w:default="1">
          <w:name w:val="Normal"/>
          <w:rPr><w:rFonts w:ascii="Times New Roman"/><w:sz w:val="24"/></w:rPr>
        </w:style>
        <w:style w:type="paragraph" w:styleId="HangBase">
          <w:name w:val="HangBase"/>
          <w:basedOn w:val="Normal"/>
          <w:pPr><w:ind w:left="720" w:hanging="720"/></w:pPr>
        </w:style>
        <w:style w:type="paragraph" w:styleId="FirstLineChild">
          <w:name w:val="FirstLineChild"/>
          <w:basedOn w:val="HangBase"/>
          <w:pPr><w:ind w:firstLine="400"/></w:pPr>
        </w:style>
      </w:styles>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p>
            <w:pPr><w:pStyle w:val="HangBase"/><w:ind w:firstLine="567"/></w:pPr>
            <w:r><w:t>DirectFirstLineOverridesHangBase</w:t></w:r>
          </w:p>
          <w:p>
            <w:pPr><w:pStyle w:val="HangBase"/><w:ind w:firstLine="0"/></w:pPr>
            <w:r><w:t>DirectZeroFirstLineClearsHangBase</w:t></w:r>
          </w:p>
          <w:p>
            <w:pPr><w:pStyle w:val="FirstLineChild"/></w:pPr>
            <w:r><w:t>ChildStyleFirstLineClearsParentHanging</w:t></w:r>
          </w:p>
          <w:p>
            <w:pPr><w:ind w:left="360" w:hanging="360"/></w:pPr>
            <w:r><w:t>SmallHanging360Stays360</w:t></w:r>
          </w:p>
          <w:p>
            <w:pPr><w:ind w:left="360" w:hanging="720"/></w:pPr>
            <w:r><w:t>OverhangingFirstLineLeft360Hang720</w:t></w:r>
          </w:p>
          <w:p>
            <w:pPr><w:jc w:val="center"/></w:pPr>
            <w:r><w:b/><w:t>DAFTAR PUSTAKA</w:t></w:r>
          </w:p>
          <w:p>
            <w:pPr><w:ind w:firstLine="720"/></w:pPr>
            <w:r><w:t>ImportedBibWithExplicitFirstLine</w:t></w:r>
          </w:p>
          <w:p>
            <w:pPr><w:ind w:left="0" w:firstLine="0"/></w:pPr>
            <w:r><w:t>ImportedBibWithZeroIndent</w:t></w:r>
          </w:p>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { docXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'SymmetricIndent.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
    };
  });

  const paras = extractParagraphXmlBlocks(docXml);
  const findP = (needle: string) => paras.find((p) => getParagraphPlainText(p).includes(needle)) || '';

  const pDirectFL = findP('DirectFirstLineOverridesHangBase');
  assert.ok(/w:firstLine="567"/.test(pDirectFL), `Direct firstLine must export exact 567 twips: ${pDirectFL}`);
  assert.equal(/w:hanging="/.test(pDirectFL), false, `Direct firstLine must NOT leak inherited w:hanging: ${pDirectFL}`);

  const pZeroFL = findP('DirectZeroFirstLineClearsHangBase');
  assert.equal(/w:hanging="/.test(pZeroFL), false, `Direct firstLine=0 must clear inherited w:hanging: ${pZeroFL}`);
  assert.equal(/w:firstLine="(?!0")\d+"/.test(pZeroFL), false, `Direct firstLine=0 must not export non-zero firstLine: ${pZeroFL}`);

  const pChildFL = findP('ChildStyleFirstLineClearsParentHanging');
  assert.ok(/w:firstLine="400"/.test(pChildFL), `Child style firstLine must export exact 400 twips: ${pChildFL}`);
  assert.equal(/w:hanging="/.test(pChildFL), false, `Child style firstLine must clear parent style w:hanging: ${pChildFL}`);

  const pSmallHang = findP('SmallHanging360Stays360');
  assert.ok(/w:left="360"/.test(pSmallHang) && /w:hanging="360"/.test(pSmallHang), `Small hanging 360/360 must stay exact (not inflated to 720): ${pSmallHang}`);

  const pOverHang = findP('OverhangingFirstLineLeft360Hang720');
  assert.ok(/w:left="360"/.test(pOverHang) && /w:hanging="720"/.test(pOverHang), `Overhanging left=360 hanging=720 must preserve exact left=360: ${pOverHang}`);

  const pBibFL = findP('ImportedBibWithExplicitFirstLine');
  assert.ok(/w:firstLine="720"/.test(pBibFL), `Imported Daftar Pustaka paragraph with firstLine must keep w:firstLine="720": ${pBibFL}`);
  assert.equal(/w:hanging="/.test(pBibFL), false, `Imported Daftar Pustaka paragraph with firstLine must NOT be forced to w:hanging: ${pBibFL}`);

  const pBibZero = findP('ImportedBibWithZeroIndent');
  assert.equal(/w:hanging="/.test(pBibZero), false, `Imported Daftar Pustaka paragraph with zero indent must NOT be forced to w:hanging: ${pBibZero}`);
});

test('Universal Gap #2: Native w:hyperlink styling hierarchy (styles.xml -> pStyle -> rStyle -> rPr) is preserved without forcing blue or underline', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/styles.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:style w:type="paragraph" w:styleId="Normal" w:default="1">
          <w:name w:val="Normal"/>
          <w:rPr><w:rFonts w:ascii="Times New Roman"/><w:color w:val="000000"/><w:sz w:val="24"/></w:rPr>
        </w:style>
        <w:style w:type="character" w:styleId="Hyperlink">
          <w:name w:val="Hyperlink"/>
          <w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr>
        </w:style>
      </w:styles>`,
    'word/_rels/document.xml.rels': `<?xml version="1.0" encoding="UTF-8"?>
      <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rIdExt1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://example.org/custom" TargetMode="External"/>
        <Relationship Id="rIdExt2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://example.org/styled" TargetMode="External"/>
      </Relationships>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
        <w:body>
          <w:p>
            <w:bookmarkStart w:id="0" w:name="TargetHeading"/>
            <w:r><w:t>Target Section</w:t></w:r>
            <w:bookmarkEnd w:id="0"/>
          </w:p>
          <w:p>
            <w:hyperlink w:anchor="TargetHeading">
              <w:r><w:rPr><w:color w:val="000000"/></w:rPr><w:t>BlackNoUnderlineInternalLink</w:t></w:r>
            </w:hyperlink>
          </w:p>
          <w:p>
            <w:hyperlink r:id="rIdExt1">
              <w:r><w:rPr><w:rStyle w:val="Hyperlink"/><w:b/><w:color w:val="B91C1C"/><w:u w:val="none"/></w:rPr><w:t>RedBoldNoUnderlineExternalLink</w:t></w:r>
            </w:hyperlink>
          </w:p>
          <w:p>
            <w:hyperlink r:id="rIdExt2">
              <w:r><w:rPr><w:rStyle w:val="Hyperlink"/></w:rPr><w:t>StyledHyperlinkFromStylesXml</w:t></w:r>
            </w:hyperlink>
          </w:p>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { importedDoc, docXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'HyperlinkStyles.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      importedDoc: imported.document,
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
    };
  });

  const html = importedDoc.sections.map((s) => s.contentHtml).join('');
  assert.ok(html.includes('data-ooxml-link="1"'), 'Imported OOXML hyperlinks must carry data-ooxml-link="1"');
  assert.ok(
    html.includes('color:#000000;text-decoration:none') && html.includes('BlackNoUnderlineInternalLink'),
    `Black non-underlined internal link must keep color:#000000 and text-decoration:none in DOM: ${html}`
  );

  const linkBlocks = docXml.match(/<w:hyperlink\b[\s\S]*?<\/w:hyperlink>/g) || [];
  assert.equal(linkBlocks.length, 3, `Expected 3 exported <w:hyperlink> blocks, got ${linkBlocks.length}`);

  const blackInternal = linkBlocks.find((b) => b.includes('BlackNoUnderlineInternalLink')) || '';
  assert.ok(blackInternal.includes('w:anchor="TargetHeading"'), `Internal anchor must be preserved: ${blackInternal}`);
  assert.ok(blackInternal.includes('w:color w:val="000000"'), `Black link color must stay 000000: ${blackInternal}`);
  assert.equal(/0B57D0/i.test(blackInternal), false, `Black link must NEVER be forced to 0B57D0 blue: ${blackInternal}`);
  assert.equal(/<w:u\b/.test(blackInternal), false, `Non-underlined link must NEVER be forced to underline: ${blackInternal}`);

  const redExternal = linkBlocks.find((b) => b.includes('RedBoldNoUnderlineExternalLink')) || '';
  assert.ok(redExternal.includes('w:color w:val="B91C1C"'), `Direct red color must override Hyperlink rStyle: ${redExternal}`);
  assert.ok(/<w:b\b/.test(redExternal), `Direct bold must survive: ${redExternal}`);
  assert.equal(/<w:u\b/.test(redExternal), false, `Direct w:u="none" must suppress Hyperlink rStyle underline: ${redExternal}`);
  assert.equal(/0B57D0/i.test(redExternal), false, `Custom colored link must never get 0B57D0: ${redExternal}`);

  const styledExternal = linkBlocks.find((b) => b.includes('StyledHyperlinkFromStylesXml')) || '';
  assert.ok(styledExternal.includes('w:color w:val="0563C1"'), `rStyle="Hyperlink" color from styles.xml must survive: ${styledExternal}`);
  assert.ok(/<w:u\b/.test(styledExternal), `rStyle="Hyperlink" underline from styles.xml must survive: ${styledExternal}`);
});

test('Universal Gap #3: Generic WYSIWYG tab stop/leader width calculation & lossless <w:tab/>/<w:tabs> roundtrip', async () => {
  // 1. Unit-test pure ECMA-376 layout calculation (left, center, right, decimal, heavy/dot/hyphen/middleDot/underscore, default 0.5in fallback)
  const stops = parseOoxmlTabStopsAttr(
    '2835tw:left:none,4500tw:center:hyphen,7500tw:decimal:middleDot,9000tw:right:dot,10500tw:right:heavy'
  );
  assert.equal(stops.length, 5);
  assert.equal(stops[0].posPx, 189); // 2835 / 15 = 189px
  assert.equal(stops[1].posPx, 300); // 4500 / 15 = 300px
  assert.equal(stops[2].posPx, 500); // 7500 / 15 = 500px
  assert.equal(stops[3].posPx, 600); // 9000 / 15 = 600px
  assert.equal(stops[4].leader, 'heavy');

  const leftRes = computeTabVisualWidthPx({
    currentXFromMarginPx: 50,
    followingSegmentWidthPx: 40,
    stops,
  });
  assert.equal(leftRes.widthPx, 139); // 189 - 50
  assert.equal(leftRes.leader, 'none');

  const centerRes = computeTabVisualWidthPx({
    currentXFromMarginPx: 200,
    followingSegmentWidthPx: 80,
    stops,
  });
  assert.equal(centerRes.widthPx, 60); // 300 - 200 - 80/2
  assert.equal(centerRes.leader, 'hyphen');

  const decimalRes = computeTabVisualWidthPx({
    currentXFromMarginPx: 350,
    followingSegmentWidthPx: 70,
    followingDecimalPrefixWidthPx: 42,
    stops,
  });
  assert.equal(decimalRes.widthPx, 108); // 500 - 350 - 42
  assert.equal(decimalRes.leader, 'middleDot');

  const rightRes = computeTabVisualWidthPx({
    currentXFromMarginPx: 510,
    followingSegmentWidthPx: 24,
    stops,
  });
  assert.equal(rightRes.widthPx, 66); // 600 - 510 - 24
  assert.equal(rightRes.leader, 'dot');

  const heavyRes = computeTabVisualWidthPx({
    currentXFromMarginPx: 620,
    followingSegmentWidthPx: 30,
    stops,
  });
  assert.equal(heavyRes.widthPx, 50); // 700 - 620 - 30
  assert.equal(heavyRes.leader, 'heavy');

  // Past all explicit stops -> Word default 0.5in (48px) grid
  const fallbackRes = computeTabVisualWidthPx({
    currentXFromMarginPx: 710,
    followingSegmentWidthPx: 20,
    stops,
  });
  assert.equal(fallbackRes.targetPosPx, 720); // next multiple of 48px after 710 is 15 * 48 = 720
  assert.equal(fallbackRes.widthPx, 10);
  assert.equal(fallbackRes.leader, 'none');

  // 2. Round-trip test: visual <span data-ooxml-tab="1" style="width:..." data-tab-leader="..."> must export pure <w:tab/> + <w:tabs>
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p>
            <w:pPr>
              <w:tabs>
                <w:tab w:val="left" w:pos="2835"/>
                <w:tab w:val="right" w:pos="9026" w:leader="dot"/>
              </w:tabs>
            </w:pPr>
            <w:r><w:t>ItemLabel</w:t><w:tab/><w:t>ValueMid</w:t><w:tab/><w:t>42</w:t></w:r>
          </w:p>
          <w:p>
            <w:pPr>
              <w:tabs>
                <w:tab w:val="decimal" w:pos="7200" w:leader="heavy"/>
              </w:tabs>
            </w:pPr>
            <w:r><w:t>Total</w:t><w:tab/><w:t>1250.75</w:t></w:r>
          </w:p>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { importedHtml, docXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'TabLeadersVisual.docx');
    const htmlBeforeLayout = imported.document.sections.map((s) => s.contentHtml).join('');
    // Simulate browser visual layout engine stamping width & data-tab-leader on <span data-ooxml-tab="1">
    const simulatedDoc: AwanDocument = {
      ...imported.document,
      sections: imported.document.sections.map((sec) => ({
        ...sec,
        contentHtml: sec.contentHtml.replace(
          /<span class="ooxml-tab" data-ooxml-tab="1">/g,
          '<span class="ooxml-tab" data-ooxml-tab="1" data-tab-leader="dot" style="width:142.5px">'
        ),
      })),
    };
    const outBytes = await buildDocxUint8Array(simulatedDoc);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      importedHtml: htmlBeforeLayout,
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
    };
  });

  assert.ok(importedHtml.includes('data-ooxml-tab="1"'), 'Imported HTML must emit <span data-ooxml-tab="1"> for <w:tab/>');
  assert.ok(importedHtml.includes('2835tw:left:none,9026tw:right:dot'), `Imported HTML must keep exact tab stops: ${importedHtml}`);
  assert.ok(importedHtml.includes('7200tw:decimal:heavy'), `Imported HTML must preserve heavy leader: ${importedHtml}`);

  const paras = extractParagraphXmlBlocks(docXml);
  const pItem = paras.find((p) => getParagraphPlainText(p).includes('ItemLabel')) || '';
  assert.equal((pItem.match(/<w:tab\/>/g) || []).length, 2, `ItemLabel paragraph must export exactly 2 <w:tab/> runs: ${pItem}`);
  assert.ok(pItem.includes('w:pos="2835"') && pItem.includes('w:pos="9026"') && pItem.includes('w:leader="dot"'), `ItemLabel tab stops must round-trip cleanly: ${pItem}`);

  const pTotal = paras.find((p) => getParagraphPlainText(p).includes('1250.75')) || '';
  assert.equal((pTotal.match(/<w:tab\/>/g) || []).length, 1, `Total paragraph must export exactly 1 <w:tab/> run: ${pTotal}`);
  assert.ok(pTotal.includes('w:val="decimal"') && pTotal.includes('w:pos="7200"') && pTotal.includes('w:leader="heavy"'), `Decimal heavy-leader tab stop must round-trip cleanly: ${pTotal}`);
});

test('Universal List Indent: single padding-left on <ol>/<ul>, zero margin-left or negative text-indent on <li>, exact numbering.xml roundtrip', async () => {
  const inputDocx = await buildMinimalDocxArrayBuffer({
    'word/numbering.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:abstractNum w:abstractNumId="5">
          <w:lvl w:ilvl="0">
            <w:start w:val="1"/>
            <w:numFmt w:val="decimal"/>
            <w:lvlText w:val="%1."/>
            <w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr>
          </w:lvl>
          <w:lvl w:ilvl="1">
            <w:start w:val="1"/>
            <w:numFmt w:val="lowerLetter"/>
            <w:lvlText w:val="%2."/>
            <w:pPr><w:ind w:left="1440" w:hanging="360"/></w:pPr>
          </w:lvl>
        </w:abstractNum>
        <w:abstractNum w:abstractNumId="6">
          <w:lvl w:ilvl="0">
            <w:start w:val="1"/>
            <w:numFmt w:val="bullet"/>
            <w:lvlText w:val="•"/>
            <w:pPr><w:ind w:left="1080" w:hanging="540"/></w:pPr>
          </w:lvl>
        </w:abstractNum>
        <w:num w:numId="50"><w:abstractNumId w:val="5"/></w:num>
        <w:num w:numId="60"><w:abstractNumId w:val="6"/></w:num>
      </w:numbering>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="50"/></w:numPr></w:pPr><w:r><w:t>ItemLevelZeroOne</w:t></w:r></w:p>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="1"/><w:numId w:val="50"/></w:numPr></w:pPr><w:r><w:t>ItemLevelOneAlpha</w:t></w:r></w:p>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="60"/></w:numPr></w:pPr><w:r><w:t>BulletCustomIndent</w:t></w:r></w:p>
          <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
        </w:body>
      </w:document>`,
  });

  const { importedHtml, numberingXml } = await withDomShim(async () => {
    const imported = await importDocxArrayBuffer(inputDocx, 'ListNoOverlap.docx');
    const outBytes = await buildDocxUint8Array(imported.document);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      importedHtml: imported.document.sections.map((s) => s.contentHtml).join(''),
      numberingXml: (await outZip.file('word/numbering.xml')?.async('string')) || '',
    };
  });

  // 1. Single padding-left on <ol>/<ul> matching w:left exactly (36pt=720tw, 72pt=1440tw, 54pt=1080tw)
  assert.ok(importedHtml.includes('padding-left:36pt;margin-left:0'), `Level 0 list must set single padding-left:36pt: ${importedHtml}`);
  assert.ok(importedHtml.includes('padding-left:72pt;margin-left:0'), `Level 1 list must set single padding-left:72pt: ${importedHtml}`);
  assert.ok(importedHtml.includes('padding-left:54pt;margin-left:0'), `Bullet list must set single padding-left:54pt: ${importedHtml}`);

  // 2. ZERO margin-left and ZERO negative text-indent on <li> (prevents double-indent & marker-over-text overlap!)
  const liOpenTags = importedHtml.match(/<li\b[^>]*>/gi) || [];
  assert.equal(liOpenTags.length, 3, `Expected 3 <li> elements, got ${liOpenTags.length}`);
  for (const liTag of liOpenTags) {
    assert.equal(/margin-left\s*:/i.test(liTag), false, `<li> must NOT duplicate margin-left: ${liTag}`);
    assert.equal(/text-indent\s*:\s*-/i.test(liTag), false, `<li> must NOT apply negative text-indent (causes marker overlap): ${liTag}`);
  }

  // 3. Exported word/numbering.xml preserves exact w:left & w:hanging twips cleanly
  assert.ok(/w:left="720"[^>]*w:hanging="360"/.test(numberingXml), `numbering.xml must keep 720/360: ${numberingXml}`);
  assert.ok(/w:left="1440"[^>]*w:hanging="360"/.test(numberingXml), `numbering.xml must keep 1440/360: ${numberingXml}`);
  assert.ok(/w:left="1080"[^>]*w:hanging="540"/.test(numberingXml), `numbering.xml must keep 1080/540: ${numberingXml}`);
});

test('Footnote & Endnote annotated text spans preserve selected text on unwrap and export cleanly to OOXML', async () => {
  const sampleHtml =
    '<p>Konsep <span class="doc-footnote-annotated" data-footnote-anchor="1">transformasi digital</span><sup class="doc-footnote-ref" data-footnote-id="1">1</sup> dan <span class="doc-endnote-annotated" data-endnote-anchor="1">arsitektur modular</span><sup class="doc-endnote-ref" data-endnote-id="1">e1</sup> dibahas.</p>' +
    '<div class="academic-endnote" data-endnote-block-id="1" id="endnote-item-1"><sup class="doc-endnote-backref" data-endnote-backref="1">e1</sup> Catatan akhir ke-1.</div>';

  // 1. Deleting footnote unwraps annotation span without losing selected text
  const unwrapped = unwrapNoteAnnotationSpans(sampleHtml, 'footnote', '1');
  assert.ok(unwrapped.includes('Konsep transformasi digital<sup'), `Unwrapped HTML must preserve exact selected text: ${unwrapped}`);
  assert.equal(unwrapped.includes('data-footnote-anchor="1"'), false, 'Footnote anchor span must be cleanly unwrapped');
  assert.ok(unwrapped.includes('data-endnote-anchor="1"'), 'Other note anchors must remain untouched');

  // 2. Exporting annotated spans keeps full body text + native FootnoteReference without injecting highlight shading
  const base = createDocumentFromTemplate('kosong');
  const doc: AwanDocument = {
    ...base,
    footnotes: { '1': 'Definisi <em>transformasi digital</em> menurut literatur.' },
    sections: [
      {
        ...base.sections[0],
        contentHtml: sampleHtml,
      },
    ],
  };

  const { docXml, footnotesXml } = await withDomShim(async () => {
    const outBytes = await buildDocxUint8Array(doc);
    const outZip = await JSZip.loadAsync(outBytes);
    return {
      docXml: (await outZip.file('word/document.xml')?.async('string')) || '',
      footnotesXml: (await outZip.file('word/footnotes.xml')?.async('string')) || '',
    };
  });

  assert.ok(docXml.includes('transformasi digital'), 'Exported document.xml must preserve selected footnote text');
  assert.ok(docXml.includes('arsitektur modular'), 'Exported document.xml must preserve selected endnote text');
  assert.ok(/<w:footnoteReference\b[^>]*w:id="1"/.test(docXml), 'Exported document.xml must include native footnoteReference');
  assert.ok(footnotesXml.includes('transformasi digital') && /<w:i\b/.test(footnotesXml), 'word/footnotes.xml must include rich footnote');
});

test('Format Picture & Free Drag export valid DrawingML: wp:anchor posOffset, a:srcRect crop, a:ln outline, flip/rot, alt text, and a:outerShdw', async () => {
  // Tiny valid 1x1 PNG data URL
  const tinyPng =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const figureHtml = `<figure class="academic-figure" data-wrap="in-front" data-wrap-mode="in-front" data-behind-doc="0" data-x="120" data-y="80" data-pos-x="120" data-pos-y="80" data-z="24" data-rotation="45" data-flip-h="1" data-flip-v="0" data-border-style="solid" data-border-width="3" data-border-color="#1D4ED8" data-crop="10,5,15,5" data-shadow="1" data-shadow-blur="16" data-shadow-dist="8" data-shadow-angle="120" data-shadow-opacity="30" data-shadow-color="#0F172A" data-alt="Diagram Sistem AwanDocs" style="width:240px;height:160px;position:absolute;left:120px;top:80px;"><img src="${tinyPng}" alt="Diagram Sistem AwanDocs" style="width:240px;height:160px;" /></figure>`;

  const base = createDocumentFromTemplate('kosong');
  const doc: AwanDocument = {
    ...base,
    sections: [
      {
        ...base.sections[0],
        contentHtml: `<p>Paragraf pengantar gambar.</p>${figureHtml}`,
      },
    ],
  };

  const docXml = await withDomShim(async () => {
    const outBytes = await buildDocxUint8Array(doc);
    const outZip = await JSZip.loadAsync(outBytes);
    return (await outZip.file('word/document.xml')?.async('string')) || '';
  });

  // 1. Floating wp:anchor with dragged X/Y EMU offsets (120 * 9525 = 1143000, 80 * 9525 = 762000)
  assert.ok(/<wp:anchor\b[^>]*behindDoc="0"/.test(docXml), 'Floating in-front image must emit wp:anchor behindDoc="0"');
  assert.ok(docXml.includes('<wp:posOffset>1143000</wp:posOffset>'), `Horizontal posOffset EMU must match 120px: ${docXml}`);
  assert.ok(docXml.includes('<wp:posOffset>762000</wp:posOffset>'), `Vertical posOffset EMU must match 80px: ${docXml}`);

  // 2. Alt Text on wp:docPr
  assert.ok(/<wp:docPr\b[^>]*descr="Diagram Sistem AwanDocs"/.test(docXml), 'wp:docPr must carry alt text descr');

  // 3. Rotation + Flip on a:xfrm
  assert.ok(/<a:xfrm\b[^>]*rot="2700000"/.test(docXml), 'a:xfrm must emit 45deg rotation (2700000 60k-deg)');
  assert.ok(/<a:xfrm\b[^>]*flipH="(1|true)"/.test(docXml), 'a:xfrm must emit horizontal flipH');

  // 4. Native non-destructive DrawingML crop a:srcRect (10%, 5%, 15%, 5% -> 10000, 5000, 15000, 5000)
  assert.ok(
    /<a:srcRect\b[^>]*l="5000"[^>]*t="10000"[^>]*r="5000"[^>]*b="15000"/.test(docXml),
    `DrawingML must emit native a:srcRect crop: ${docXml}`
  );

  // 5. Border outline a:ln (3px * 9525 = 28575 EMU, color 1D4ED8)
  assert.ok(/<a:ln\b[^>]*w="28575"/.test(docXml), 'pic:spPr must emit a:ln outline width in EMU');
  assert.ok(docXml.includes('<a:srgbClr val="1D4ED8"/>'), 'a:ln must emit border hex color 1D4ED8');

  // 6. Drop shadow a:outerShdw strictly after a:ln inside pic:spPr
  const spPrMatch = docXml.match(/<pic:spPr\b[^>]*>[\s\S]*?<\/pic:spPr>/);
  assert.ok(spPrMatch, 'Exported drawing must include pic:spPr');
  const spPr = spPrMatch[0];
  const lnPos = spPr.indexOf('<a:ln');
  const effPos = spPr.indexOf('<a:effectLst>');
  assert.ok(lnPos > -1 && effPos > lnPos, 'a:effectLst must appear strictly after a:ln inside pic:spPr');
  assert.ok(
    /<a:outerShdw\b[^>]*blurRad="152400"[^>]*dist="76200"[^>]*dir="7200000"/.test(spPr),
    `a:outerShdw must encode blurRad, dist, and dir in DrawingML units: ${spPr}`
  );
  assert.ok(
    spPr.includes('<a:srgbClr val="0F172A"><a:alpha val="30000"/></a:srgbClr>'),
    'a:outerShdw must encode shadow color & alpha'
  );
});
