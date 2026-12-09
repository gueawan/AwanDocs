import test from 'node:test';
import assert from 'node:assert/strict';
import { createDocumentFromTemplate } from '../data/templates';
import {
  addSectionToTree,
  calculateSectionProgress,
  computePageNumbers,
  extractCaptions,
  formatBibliographyEntryText,
  formatCitationInline,
  generateTocEntries,
  getNextCaptionPrefix,
  getNextEquationNumber,
  getPaperDimensionsMm,
  loadDocumentFromStorage,
  removeSectionFromTree,
  reorderSectionInTree,
  saveDocumentToStorage,
  sortBibliography,
  STORAGE_KEY,
  stripLeadingIndentArtifactsFromHtml,
  stripLeadingParagraphWhitespaceAndTabs,
  toLowerRoman,
} from './documentLogic';

test('toLowerRoman converts positive integers accurately', () => {
  assert.equal(toLowerRoman(1), 'i');
  assert.equal(toLowerRoman(2), 'ii');
  assert.equal(toLowerRoman(4), 'iv');
  assert.equal(toLowerRoman(9), 'ix');
  assert.equal(toLowerRoman(14), 'xiv');
  assert.equal(toLowerRoman(0), '');
});

test('computePageNumbers hides cover number, uses lowercase Roman for front matter, and restarts Arabic at BAB I', () => {
  const doc = createDocumentFromTemplate('skripsi');
  const pageMap = computePageNumbers(doc.sections);

  assert.equal(pageMap['cover'].displayLabel, '');
  assert.equal(pageMap['cover'].pageNumber, 1);
  assert.equal(pageMap['lembar-persetujuan'].displayLabel, 'ii');
  assert.equal(pageMap['daftar-tabel'].displayLabel, 'ix');
  assert.equal(pageMap['bab-1'].displayLabel, '1');
  assert.equal(pageMap['bab-1'].region, 'body');
  assert.ok(pageMap['bab-2'].pageNumber > pageMap['bab-1'].pageNumber);
});

test('generateTocEntries excludes COVER and reflects hierarchy levels with page numbers', () => {
  const doc = createDocumentFromTemplate('skripsi');
  const pageMap = computePageNumbers(doc.sections);
  const toc = generateTocEntries(doc.sections, pageMap);

  assert.equal(toc.some((entry) => entry.sectionId === 'cover'), false);
  const bab1 = toc.find((entry) => entry.sectionId === 'bab-1');
  const sub1 = toc.find((entry) => entry.sectionId === 'bab-1-1');

  assert.ok(bab1);
  assert.equal(bab1.level, 0);
  assert.equal(bab1.pageLabel, '1');
  assert.ok(sub1);
  assert.equal(sub1.level, 1);
});

test('extractCaptions and equation numbering increment accurately per chapter', () => {
  const doc = createDocumentFromTemplate('skripsi');
  const pageMap = computePageNumbers(doc.sections);
  const { figures, tables } = extractCaptions(doc.sections, pageMap);

  assert.equal(figures.length, 1);
  assert.match(figures[0].label, /Gambar 2\.1/);
  assert.equal(tables.length, 2);
  assert.equal(getNextCaptionPrefix(doc.sections, 'bab-2-3', 'gambar'), 'Gambar 2.2');
  assert.equal(getNextCaptionPrefix(doc.sections, 'bab-1-1', 'tabel'), 'Tabel 1.1');

  // Equation numbering starts at (1.1) and increments
  assert.equal(getNextEquationNumber(doc.sections, 'bab-1-1'), '(1.1)');
  doc.sections.find((s) => s.id === 'bab-1-1')!.contentHtml +=
    '<div class="academic-equation"><span class="eq-formula">E = mc^2</span><span class="eq-number">(1.1)</span></div>';
  assert.equal(getNextEquationNumber(doc.sections, 'bab-1-2'), '(1.2)');
  assert.equal(getNextEquationNumber(doc.sections, 'bab-2-1'), '(2.1)');
});

test('calculateSectionProgress tracks filled vs empty sections accurately', () => {
  const doc = createDocumentFromTemplate('skripsi');
  const initialProgress = calculateSectionProgress(doc);
  assert.equal(initialProgress.total, doc.sections.length);
  assert.equal(initialProgress.filled, doc.sections.length);
  assert.equal(initialProgress.percent, 100);

  // Add an empty sub-bab -> progress should show 1 unfilled section
  const { sections, newSection } = addSectionToTree(doc.sections, {
    title: '1.8 Bagian Kosong',
    kind: 'subbab',
    parentId: 'bab-1',
  });
  const updatedProgress = calculateSectionProgress({ ...doc, sections });
  assert.equal(updatedProgress.filledMap[newSection.id], false);
  assert.equal(updatedProgress.filled, updatedProgress.total - 1);
});

test('paper dimensions and APA / IEEE citation formatters work accurately', () => {
  assert.deepEqual(getPaperDimensionsMm('A4'), { label: 'A4 (21 × 29,7 cm)', widthMm: 210, heightMm: 297 });
  assert.equal(getPaperDimensionsMm('F4').heightMm, 330);
  assert.equal(getPaperDimensionsMm('Letter').widthMm, 215.9);

  const sampleBib = {
    id: 'b1',
    author: 'Sugiyono',
    year: '2022',
    title: 'Metode Penelitian Kuantitatif',
    publisher: 'Alfabeta',
  };
  assert.equal(formatCitationInline(sampleBib, 'APA', 1), '(Sugiyono, 2022)');
  assert.equal(formatCitationInline(sampleBib, 'IEEE', 2), '[2]');
  assert.match(formatBibliographyEntryText(sampleBib, 'APA', 0), /^Sugiyono \(2022\)\./);
  assert.match(formatBibliographyEntryText(sampleBib, 'IEEE', 0), /^\[1\] Sugiyono,/);
});

test('tree operations add, reorder, and delete chapters and sub-chapters cleanly', () => {
  const doc = createDocumentFromTemplate('skripsi');
  const initialCount = doc.sections.length;

  const { sections: withSub, newSection: sub } = addSectionToTree(doc.sections, {
    title: '1.8 Hipotesis Penelitian',
    kind: 'subbab',
    parentId: 'bab-1',
  });
  assert.equal(withSub.length, initialCount + 1);
  const idx17 = withSub.findIndex((s) => s.id === 'bab-1-7');
  const reorderedSub = reorderSectionInTree(withSub, sub.id, 'up');
  assert.equal(reorderedSub.findIndex((s) => s.id === sub.id), idx17);

  const { sections: withBab, newSection: bab } = addSectionToTree(reorderedSub, {
    title: 'BAB VI LAMPIRAN TEKNIS',
    kind: 'bab',
  });
  const afterDelete = removeSectionFromTree(withBab, bab.id);
  assert.equal(afterDelete.some((s) => s.id === bab.id), false);
});

test('localStorage serialization migrates legacy v1 documents cleanly', () => {
  const doc = createDocumentFromTemplate('makalah');
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  assert.equal(saveDocumentToStorage(mockStorage, doc), true);
  const loaded = loadDocumentFromStorage(mockStorage);
  assert.ok(loaded);
  assert.equal(loaded.pageSetup.paperSize, 'A4');
  assert.equal(loaded.citationStyle, 'APA');

  // Simulate legacy saved doc without pageSetup / citationStyle / headerText
  const legacyPayload = {
    id: doc.id,
    templateKind: doc.templateKind,
    updatedAt: doc.updatedAt,
    metadata: doc.metadata,
    sections: doc.sections,
    bibliography: doc.bibliography,
  };
  store.set(STORAGE_KEY, JSON.stringify(legacyPayload));
  const migrated = loadDocumentFromStorage(mockStorage);
  assert.ok(migrated);
  assert.equal(migrated.pageSetup.paperSize, 'A4');
  assert.equal(migrated.pageSetup.margins.left, 4);
  assert.equal(migrated.citationStyle, 'APA');

  const sorted = sortBibliography([
    { id: '1', author: 'Zainuddin, M.', year: '2024', title: 'B', publisher: 'P' },
    { id: '2', author: 'Anwar, A.', year: '2023', title: 'A', publisher: 'P' },
  ]);
  assert.equal(sorted[0].author, 'Anwar, A.');
});

test('orientation swaps dimensions, pageNumberingScheme switches Roman/Arabic, and Markdown/PlainText export cleanly', async () => {
  const mod = await import('./documentLogic');
  const doc = createDocumentFromTemplate('skripsi');

  // Landscape orientation swaps width and height
  const a4Land = mod.getPaperDimensionsMm('A4', 'landscape');
  assert.equal(a4Land.widthMm, 297);
  assert.equal(a4Land.heightMm, 210);

  // Page numbering schemes
  const arabicMap = mod.computePageNumbers(doc.sections, 'arabic');
  assert.equal(arabicMap['lembar-persetujuan'].displayLabel, '2');
  const romanMap = mod.computePageNumbers(doc.sections, 'roman');
  assert.equal(romanMap['bab-1'].displayLabel, 'x');

  // 12 Material 3 3-tone palettes configured
  assert.equal(mod.THEME_PALETTES.length, 12);
  assert.ok(
    mod.THEME_PALETTES.every((p) => Array.isArray(p.swatches) && p.swatches.length === 3),
    'Every UI theme palette must define 3 harmonious pill swatch strips'
  );
  assert.ok(
    ['sage', 'graphite', 'lime', 'ocean', 'emerald', 'mint', 'cyan', 'violet', 'rose', 'crimson', 'apricot', 'amber'].every(
      (id) => mod.THEME_PALETTES.some((p) => p.id === id)
    ),
    'All 12 required UI theme palettes must be registered'
  );

  // Footnote numbering increments
  assert.equal(mod.getNextFootnoteNumber('<p>Halo</p>'), 1);
  assert.equal(
    mod.getNextFootnoteNumber('<p>Halo</p><div class="academic-footnote">1. Catatan</div>'),
    2
  );

  // Markdown & PlainText export
  const md = mod.documentToMarkdown(doc);
  assert.match(md, /^# PERANCANGAN DAN IMPLEMENTASI/);
  assert.match(md, /## BAB I PENDAHULUAN/);
  const plain = mod.documentToPlainText(doc);
  assert.match(plain, /BAB I PENDAHULUAN/);
});

test('computeDocumentStats calculates words, chars, paragraphs, reading time and migrates watermarkText', async () => {
  const mod = await import('./documentLogic');
  const doc = createDocumentFromTemplate('skripsi');
  const stats = mod.computeDocumentStats(doc);

  assert.equal(stats.words, mod.countDocumentWords(doc));
  assert.ok(stats.charsWithSpaces > stats.charsWithoutSpaces);
  assert.ok(stats.paragraphs >= 10);
  assert.ok(stats.readingTimeMinutes >= 1);

  // Exact calculation check on deterministic small doc
  const miniDoc = {
    ...doc,
    sections: [
      {
        id: 's1',
        title: 'Test',
        kind: 'subbab' as const,
        region: 'body' as const,
        contentHtml: '<p>Halo dunia akademik</p><p>Dua paragraf rapi</p>',
      },
    ],
  };
  const miniStats = mod.computeDocumentStats(miniDoc);
  assert.equal(miniStats.words, 6);
  assert.equal(miniStats.paragraphs, 2);
  assert.equal(miniStats.charsWithoutSpaces, 'HaloduniaakademikDuaparagrafrapi'.length);
  assert.equal(miniStats.readingTimeMinutes, 1);

  // Watermark persists cleanly through storage
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
  mod.saveDocumentToStorage(mockStorage, {
    ...doc,
    pageSetup: { ...doc.pageSetup, watermarkText: 'DRAFT' },
  });
  const loaded = mod.loadDocumentFromStorage(mockStorage);
  assert.equal(loaded?.pageSetup.watermarkText, 'DRAFT');
});

test('documentImporter & docxExporter strip leading tabs/spaces on indented paragraphs without touching internal tabs', () => {
  // Importer: single leading tab, multiple tabs in separate spans, leading space/nbsp before tab
  const c1 = stripLeadingIndentArtifactsFromHtml('&emsp;Berdasarkan hasil kajian Bab III.');
  assert.equal(c1.hadLeadingTab, true);
  assert.equal(c1.html, 'Berdasarkan hasil kajian Bab III.');

  const c2 = stripLeadingIndentArtifactsFromHtml(
    '<span style="font-size:12pt">&emsp;</span><span style="font-size:12pt">&emsp;</span>Paragraf Bab III.'
  );
  assert.equal(c2.hadLeadingTab, true);
  assert.equal(c2.html, 'Paragraf Bab III.');

  const c3 = stripLeadingIndentArtifactsFromHtml(' &nbsp;&emsp;  <strong>\tKata Pertama</strong> lanjutan.');
  assert.equal(c3.hadLeadingTab, true);
  assert.equal(c3.html, '<strong>Kata Pertama</strong> lanjutan.');

  // Importer: internal tabs (e.g. Cover colon alignment or TOC) MUST stay untouched
  const c4 = stripLeadingIndentArtifactsFromHtml('Nama&emsp;&emsp;:&emsp;Budi Santoso');
  assert.equal(c4.hadLeadingTab, false);
  assert.equal(c4.html, 'Nama&emsp;&emsp;:&emsp;Budi Santoso');

  const c5 = stripLeadingIndentArtifactsFromHtml('\t\tNama\t:\tBudi');
  assert.equal(c5.hadLeadingTab, true);
  assert.equal(c5.html, 'Nama\t:\tBudi');

  // Exporter: strip leading tabs, em-spaces, nbsp, and regular spaces while keeping internal tabs intact
  assert.equal(
    stripLeadingParagraphWhitespaceAndTabs('\t\t  \u2003\u00A0Paragraf isi Bab III.'),
    'Paragraf isi Bab III.'
  );
  assert.equal(
    stripLeadingParagraphWhitespaceAndTabs('Nama\t: Budi\u2003NIM\t: 210411'),
    'Nama\t: Budi\u2003NIM\t: 210411'
  );
});

