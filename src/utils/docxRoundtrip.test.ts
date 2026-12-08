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

  constructor(tag: string) {
    this.tagName = tag.toUpperCase();
    const colon = tag.indexOf(':');
    this.localName = colon >= 0 ? tag.slice(colon + 1) : tag.toLowerCase();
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
    const localTag = colon >= 0 ? rawTag.slice(colon + 1) : rawTag.toLowerCase();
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

    const el = new MiniElement(rawTag);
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

  const pageBreakCount = (docXml.match(/<w:br\s+w:type="page"/g) || []).length;
  assert.equal(pageBreakCount, 1, `Expected exactly 1 explicit page break (from pageBreakBefore), got ${pageBreakCount}`);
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
