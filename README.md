<div align="center">
  <img src="./public/logo.svg" alt="AwanDocs Logo" width="88" height="88" />

  <h1>AwanDocs</h1>
<img width="1279" height="640" alt="Screenshot 2026-12-06 211241" src="https://github.com/user-attachments/assets/ff9b7a64-51e8-4947-9931-16967e2db745" />
<img width="1279" height="640" alt="Screenshot 2026-12-06 211241" src="https://github.com/user-attachments/assets/1a348401-0434-47af-8be9-60b10bbd2a33" />

  <p>Pengolah kata berbasis web buat nulis makalah, laporan, dan skripsi tanpa ribet ngatur format dari nol.</p>

  <p>
    <img src="https://img.shields.io/badge/Version-1.0.5-0B57D0?style=flat-square" alt="Version 1.0.5" />
    <img src="https://img.shields.io/badge/Platform-Web%20App-146C2E?style=flat-square" alt="Web App" />
    <img src="https://img.shields.io/badge/License-Free%20Non--Commercial-9C4146?style=flat-square" alt="Free Non-Commercial" />
  </p>

  <p>
    <a href="#bahasa-indonesia">🇮🇩 Bahasa Indonesia</a> • <a href="#english">🇬🇧 English</a>
  </p>
</div>

---

<a id="bahasa-indonesia"></a>

## 🇮🇩 Bahasa Indonesia

### Kenapa AwanDocs Dibuat?

AwanDocs adalah aplikasi pengolah kata berbasis web, mirip seperti Microsoft Word, Google Docs, atau WPS Office.

Alasan utamanya simpel: aplikasi pengolah kata yang ada sekarang memang enak buat ngetik bebas, tapi masih lumayan ribet kalau dipakai bikin laporan formal atau tugas kuliah dari nol. Kalaupun ada template bawaan, biasanya bentuknya kaku dan jarang kepakai, jadi ujung-ujungnya tetap harus ngatur cover, margin, bab, sampai daftar isi secara manual.

Di AwanDocs, alurnya dibikin lebih santai. Kamu cukup fokus nulis isi materinya dulu. Setelah itu tinggal buka tab **Desain → Metadata**, isi judul, nama penyusun, NIM/NIP, dosen, dan kampus/instansi. Nanti **Halaman Sampul (Cover)**, struktur **Bab & Sub-bab**, header/footer, sampai **Daftar Isi** langsung kebentuk dan tertata otomatis.

### Fitur Saat Ini (v1.0.5)

- **Tampilan Ribbon & Dark Mode:** Ribbon 9 tab (bisa diubah ke mode 1 baris ringkas), menu klik kanan kontekstual, plus Light/Dark Mode.
- **Impor & Ekspor `.docx`:** Bisa buka dan ekspor file Word (`.docx`) serta cetak PDF. Presisi format `.docx`-nya juga masih terus dirapihin biar makin mirip pas dibuka di Word desktop.
- **Edit Gambar di Kertas:** Gambar dan objek bisa langsung digeser (drag), diatur ukurannya lewat 8 titik resize, diputar, di-crop, dan diatur mode *Wrap Text*-nya.
- **Ilustrasi & Diagram:** Tersedia galeri Shapes lengkap (termasuk simbol Flowchart Informatika & *New Drawing Canvas*), SmartArt (27 layout), Chart dengan mini spreadsheet, rumus Equation, sampai TTD Digital (eSignature).
- **Bantuan Akademik:** Sitasi & Daftar Pustaka otomatis (APA 7th, IEEE, Chicago, Harvard, MLA), Footnote/Endnote, Cross-reference, dan cek typo.
- **Alat Bantu Nulis:** Unified Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), penggaris (*Ruler*) cm, Split View, dan Focus Mode.

### Beda Teknologi sama Microsoft Word

Kalau Microsoft Word desktop itu dibangun pakai C/C++ sebagai aplikasi native yang ukurannya besar dan harus di-install dulu di perangkat, AwanDocs murni dibangun pakai teknologi web (**React, TypeScript, dan Vite**) supaya bisa langsung jalan di browser tanpa install apa-apa.

Jujur aja, karena basisnya web (bukan C/C++), tentu ada keterbatasan teknis dibanding Word asli, terutama buat dokumen yang super berat atau layout yang kompleks banget. Tapi kelebihannya, AwanDocs jauh lebih ringan dan praktis kalau kamu cuma butuh langsung buka browser dan ngetik laporan atau skripsi saat itu juga, tapi saya usahkan untuk fiturnya 11/12 bisa saling melengkapi.

### Catatan Jujur Soal AI

Biar transparan dari awal: proyek ini memang dibuat dengan bantuan AI, sekali lagi bantuan dan **bukan full AI**. Untuk semua ide, alur fitur, revisi tampilan, sampai ngecek dan ngebenerin bug tetap harus saya sendiri yang mengecek manual, ya walaupun gitu sama modal sendiri langganan **Google AI Pro/Antigravity** sendiri, hehe.

### Struktur Proyek

Biar gampang kalau mau ngulik kodenya, kurang lebih susunan folder dan file utamanya kayak gini:

```text
AwanDocs/
├── public/
│   └── logo.svg                      # Ikon & logo aplikasi AwanDocs
├── src/
│   ├── components/                   # Komponen UI utama editor
│   │   ├── ribbon/                   # Tab Ribbon bergaya MS Word (Beranda s.d. Bantuan)
│   │   │   ├── HomeTab.tsx           # Clipboard, Font, Paragraf, Styles, Sunting, Akademik
│   │   │   ├── InsertTab.tsx         # Tabel, Gambar, Shapes, SmartArt, Chart, TTD, Persamaan
│   │   │   ├── DesignTab.tsx         # Tema dokumen, warna aksen, watermark, batas halaman
│   │   │   ├── LayoutTab.tsx         # Margin, orientasi, ukuran kertas, kolom, indentasi
│   │   │   ├── ReferencesTab.tsx     # Daftar Isi, catatan kaki, sitasi, caption, daftar otoritas
│   │   │   ├── MailingsTab.tsx       # Surat massal (Mail Merge), amplop, label, pratinjau penerima
│   │   │   ├── ReviewTab.tsx         # Cek ejaan PUEBI, Baca Lantang, Komentar, Lacak Perubahan
│   │   │   ├── ViewTab.tsx           # Mode tampilan, penggaris, zoom, split view, makro
│   │   │   ├── HelpTab.tsx           # Pintasan keyboard, tur panduan, catatan rilis, lapor bug
│   │   │   ├── RibbonControls.tsx    # Tombol, grup, preset tema/warna, dan tipe props Ribbon
│   │   │   └── RibbonPopovers.tsx    # Dropdown & popover melayang untuk menu Ribbon
│   │   ├── modals/                   # Semua dialog & layar penuh (di-lazy-load biar ringan)
│   │   │   ├── FileBackstageView.tsx # Halaman File penuh (Beranda, Baru 19 template, Buka, Simpan)
│   │   │   ├── AwanDocsOptionsModal.tsx # Pengaturan Opsi AwanDocs 10 kategori (tersimpan lokal)
│   │   │   ├── HelpCenterModals.tsx  # Pencarian pintasan, tur interaktif, rilis, lapor bug, Go To
│   │   │   ├── PageSetupModal.tsx    # Dialog pengaturan kertas, margin, kolom & sitasi
│   │   │   ├── RibbonToolsModals.tsx # Batas halaman, impor BibTeX, aksesibilitas, bandingkan & kunci
│   │   │   ├── WordShapesCatalog.tsx # Galeri Shapes SVG, Drawing Canvas & Freeform Scribble
│   │   │   ├── WordSmartArtModal.tsx # Editor diagram SmartArt (27 layout)
│   │   │   ├── WordChartModal.tsx    # Editor grafik SVG dengan mini spreadsheet
│   │   │   ├── WordInsertBuilders.tsx # Builder ikon vektor, video, rujuk silang & TTD digital
│   │   │   ├── CitationEquationModals.tsx # Modal sitasi APA/IEEE & editor rumus matematika
│   │   │   ├── WordDesktopModals.tsx # Font/paragraf detail, gambar, tesaurus, makro, alat akademik
│   │   │   ├── WordFeatureModals.tsx # Bookmark, caption, Mail Merge & pemeriksa ejaan PUEBI
│   │   │   └── Modals.tsx            # Modal tambah bab, pilih template, tabel, gambar & hyperlink
│   │   ├── A4PaperRenderer.tsx       # Kanvas kertas A4 interaktif, edit judul 2 arah & Header/Footer
│   │   ├── AppModalsHost.tsx         # Wadah <Suspense> untuk seluruh modal lazy-loaded
│   │   ├── WordRibbon.tsx            # Kerangka Ribbon 2-3 baris klasik & mode ringkas 1 baris
│   │   ├── TopAppBar.tsx             # Bilah judul atas, Undo/Redo, cari cepat (Alt+Q) & ekspor
│   │   ├── StructureDrawer.tsx       # Sidebar kiri navigasi Bab, Sub-bab & progres dokumen
│   │   ├── HorizontalRuler.tsx       # Penggaris horizontal interaktif (margin, indent, tab stops)
│   │   ├── VerticalRuler.tsx         # Penggaris vertikal interaktif (margin atas & bawah)
│   │   ├── MiniSelectionToolbar.tsx  # Mini toolbar melayang otomatis saat teks diblok di kertas
│   │   ├── EditorContextMenu.tsx     # Menu klik kanan kontekstual teks & media
│   │   ├── InteractiveMediaOverlay.tsx # Overlay drag, resize 8 titik, putar & crop gambar/objek
│   │   ├── TableToolbar.tsx          # Toolbar melayang saat menyunting tabel di kertas
│   │   ├── TemplateFormCard.tsx      # Form Metadata Otomatis untuk cover & halaman depan
│   │   ├── FindReplaceBar.tsx        # Bilah Cari & Ganti teks (Ctrl+F / Ctrl+H)
│   │   ├── ReviewCommentsPanel.tsx   # Panel kanan untuk catatan komentar revisi
│   │   └── StatusBar.tsx             # Status bar bawah (Go To Ctrl+G, statistik kata, bahasa & zoom)
│   ├── hooks/                        # Custom React hooks untuk state & aksi editor
│   │   ├── useDocumentState.ts       # State dokumen aktif, autosave IndexedDB & struktur halaman
│   │   ├── useEditorActions.ts       # Handler formatting, Format Painter, Mail Merge & ekspor/impor
│   │   ├── useModalManager.ts        # State buka/tutup seluruh modal & panel secara terpusat
│   │   ├── useKeyboardShortcuts.ts   # Pintasan keyboard penuh bergaya MS Word Desktop
│   │   ├── useQuickCommands.ts       # Daftar perintah untuk pencarian cepat & menu klik kanan
│   │   └── useUndoRedo.ts            # Riwayat Undo/Redo dokumen
│   ├── utils/                        # Logika inti, konverter dokumen & unit test
│   │   ├── docxExporter.ts           # Generator file Microsoft Word (.docx) & Markdown
│   │   ├── documentImporter.ts       # Impor file .docx, .md, .txt & proyek .json
│   │   ├── documentLogic.ts          # Penomoran halaman Romawi/Arab, Daftar Isi, sitasi & PUEBI
│   │   ├── documentStorage.ts        # Penyimpanan multi-dokumen lokal berbasis IndexedDB
│   │   ├── appOptions.ts             # Penyimpanan & baca preferensi Opsi AwanDocs (localStorage)
│   │   ├── pasteSanitizer.ts         # Pembersih format tempelan dari PDF/web (Smart Paste)
│   │   ├── documentLogic.test.ts     # Unit test logika penomoran, TOC, sitasi & struktur
│   │   └── docxRoundtrip.test.ts     # Unit test integrasi ekspor & impor ulang .docx
│   ├── data/
│   │   ├── templates.ts              # 19 template siap pakai (Skripsi, Makalah, CV, Invoice, dll.)
│   │   └── wordArtPresets.ts         # Preset WordArt & Quick Parts akademik
│   ├── types/
│   │   └── document.ts               # Definisi tipe TypeScript untuk dokumen & pengaturan halaman
│   ├── App.tsx                       # Orkestrator layout utama editor AwanDocs
│   ├── index.css                     # Styling Tailwind v4, tema warna, kertas A4 & transisi UI
│   └── main.tsx                      # Entry point aplikasi React
├── index.html                        # Template HTML utama Vite
├── package.json                      # Daftar dependensi & skrip npm
├── tsconfig.json                     # Konfigurasi TypeScript
├── vite.config.ts                    # Konfigurasi bundler & code-splitting Vite
└── LICENSE                           # Ketentuan lisensi pemakaian non-komersial
```

### Cara Jalanin di Lokal

Pastikan sudah terpasang [Node.js](https://nodejs.org/), lalu jalankan:

```bash
git clone https://github.com/gueawan/AwanDocs.git
cd AwanDocs
npm install
npm run dev
```

Kalau mau build versi produksinya:

```bash
npm run build
```

### Status & Aturan Pakai

Proyek ini bakal terus jalan pelan-pelan: bug yang ketemu bakal dibenerin bertahap sambil nambah fitur baru kalau ada ide lagi.

Soal aturan pakai (cek detail di [`LICENSE`](./LICENSE)):
- **Gratis buat siapa aja** untuk keperluan pribadi, belajar, tugas, atau akademik.
- **Dilarang keras buat keperluan komersial** (dijual ulang, dijadiin layanan berbayar, dll.).
- **Wajib cantumin credit atau IB (Inspired By)** ke **Awan (`@gueawan`)** kalau kode atau idenya dipakai ulang.

---

<a id="english"></a>

## 🇬🇧 English

### Why AwanDocs?

AwanDocs is a web-based word processor along the lines of Microsoft Word, Google Docs, and WPS Office.

The reason I built it is simple: existing word processors are great for general typing, yet putting together a formal or academic report from scratch is still tedious. Even when built-in templates exist, they tend to feel stiff and rarely fit real school or university formats, so you end up fixing covers, margins, chapters, and tables of contents by hand anyway.

With AwanDocs, you just focus on writing the actual content. Open **Design → Metadata**, fill in your title, author details, ID number, advisors, and institution, and the **Cover Page**, **Chapters & Sub-chapters**, headers/footers, and **Table of Contents** fall into place automatically.

### Current Features (v1.0.5)

- **Ribbon UI & Dark Mode:** 9-tab Ribbon (with a compact 1-row toggle), contextual right-click menu, and Light/Dark Mode.
- **`.docx` Import & Export:** Open and export Word `.docx` files or print to PDF. Word layout parity is something I am still refining piece by piece.
- **On-Page Image Editing:** Drag images freely, resize with 8 handles, rotate, crop, and switch *Wrap Text* modes directly on the page.
- **Illustrations & Diagrams:** Full Shapes gallery (including Computer Science Flowchart shapes and *New Drawing Canvas*), SmartArt (27 layouts), interactive Charts with a mini spreadsheet, Math Equations, and Digital Signatures (eSignature).
- **Academic Helpers:** Auto Citations & Bibliography (APA 7th, IEEE, Chicago, Harvard, MLA), Footnotes/Endnotes, Cross-references, and typo checks.
- **Writing Comfort:** Unified Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), centimeter Rulers, Split View, and Focus Mode.

### How It Differs from Microsoft Word

While desktop Microsoft Word is built with C/C++ as a heavy native app you have to download and install first, AwanDocs is built purely with web tech (**React, TypeScript, and Vite**) so it runs straight in your browser with zero installation.

To be honest, since it runs on the web instead of native C/C++, there are naturally some technical limits compared to the full desktop Word, especially for huge files or very complex layouts. On the flip side, it is much lighter and way more practical when you just want to open a browser and start typing a report right away.

### A Quick Note on AI

To be completely upfront: this project was built with AI assistance. That said, all the concepts, feature decisions, UI tweaks, and bug fixes were directed by hand (and funded out of pocket with my own **Google AI Pro** subscription).

### Project Structure

If you want to poke around the codebase, here is how the folders and main files are laid out:

```text
AwanDocs/
├── public/
│   └── logo.svg                      # App icon and AwanDocs logo
├── src/
│   ├── components/                   # Core editor UI components
│   │   ├── ribbon/                   # MS Word-style Ribbon tabs (Home through Help)
│   │   │   ├── HomeTab.tsx           # Clipboard, Font, Paragraph, Styles, Editing, Academic
│   │   │   ├── InsertTab.tsx         # Tables, Images, Shapes, SmartArt, Charts, eSignature, Math
│   │   │   ├── DesignTab.tsx         # Document themes, accent colors, watermarks, page borders
│   │   │   ├── LayoutTab.tsx         # Margins, orientation, paper size, columns, indentation
│   │   │   ├── ReferencesTab.tsx     # Table of Contents, footnotes, citations, captions, TOA
│   │   │   ├── MailingsTab.tsx       # Mail Merge, envelopes, labels, recipient preview
│   │   │   ├── ReviewTab.tsx         # Spell/PUEBI check, Read Aloud, Comments, Track Changes
│   │   │   ├── ViewTab.tsx           # View modes, rulers, zoom, split view, macros
│   │   │   ├── HelpTab.tsx           # Keyboard shortcuts, interactive tour, release notes, bug report
│   │   │   ├── RibbonControls.tsx    # Shared Ribbon buttons, groups, color/theme presets & types
│   │   │   └── RibbonPopovers.tsx    # Floating portal popovers for Ribbon menus
│   │   ├── modals/                   # All dialogs & full-screen overlays (lazy-loaded on demand)
│   │   │   ├── FileBackstageView.tsx # Full-screen File view (Home, 19 templates, Open, Save/Save As)
│   │   │   ├── AwanDocsOptionsModal.tsx # 10-category persistent AwanDocs Options dialog
│   │   │   ├── HelpCenterModals.tsx  # Searchable shortcuts, 4-step tour, changelog, bug report, Go To
│   │   │   ├── PageSetupModal.tsx    # Paper size, margins, columns & citation style modal
│   │   │   ├── RibbonToolsModals.tsx # Page borders, BibTeX import, accessibility, compare & protect
│   │   │   ├── WordShapesCatalog.tsx # SVG Shapes gallery, Drawing Canvas & Freeform Scribble
│   │   │   ├── WordSmartArtModal.tsx # SmartArt diagram builder (27 layouts)
│   │   │   ├── WordChartModal.tsx    # SVG Chart builder with a mini spreadsheet
│   │   │   ├── WordInsertBuilders.tsx # Vector icons, online video, cross-reference & eSignature
│   │   │   ├── CitationEquationModals.tsx # APA/IEEE citation manager & equation editor
│   │   │   ├── WordDesktopModals.tsx # Detailed font/paragraph, picture tools, thesaurus & macros
│   │   │   ├── WordFeatureModals.tsx # Bookmarks, captions, Mail Merge & spelling checker
│   │   │   └── Modals.tsx            # Add chapter, template picker, table, image & hyperlink modals
│   │   ├── A4PaperRenderer.tsx       # Interactive A4 sheet, two-way inline headings & Header/Footer
│   │   ├── AppModalsHost.tsx         # Centralized <Suspense> host for lazy-loaded modals
│   │   ├── WordRibbon.tsx            # Classic 2-3 row Ribbon shell & compact 1-row toggle
│   │   ├── TopAppBar.tsx             # Title bar, Undo/Redo, quick search (Alt+Q) & export menu
│   │   ├── StructureDrawer.tsx       # Left sidebar for chapters, sub-chapters & progress
│   │   ├── HorizontalRuler.tsx       # Interactive horizontal ruler (margins, indents, tab stops)
│   │   ├── VerticalRuler.tsx         # Interactive vertical ruler (top & bottom margins)
│   │   ├── MiniSelectionToolbar.tsx  # Floating selection toolbar above highlighted text
│   │   ├── EditorContextMenu.tsx     # Right-click contextual menu for text & media
│   │   ├── InteractiveMediaOverlay.tsx # Drag, 8-handle resize, rotate & crop media overlay
│   │   ├── TableToolbar.tsx          # Floating toolbar when editing tables on paper
│   │   ├── TemplateFormCard.tsx      # Auto Metadata form for covers & front-matter pages
│   │   ├── FindReplaceBar.tsx        # Find & Replace bar (Ctrl+F / Ctrl+H)
│   │   ├── ReviewCommentsPanel.tsx   # Right docked panel for review comments
│   │   └── StatusBar.tsx             # Interactive bottom bar (Go To Ctrl+G, word stats, language, zoom)
│   ├── hooks/                        # Custom React hooks for editor state & behavior
│   │   ├── useDocumentState.ts       # Active document state, IndexedDB autosave & page layout
│   │   ├── useEditorActions.ts       # Formatting, Format Painter, Mail Merge & import/export actions
│   │   ├── useModalManager.ts        # Centralized open/close state for all modals & panels
│   │   ├── useKeyboardShortcuts.ts   # Full desktop MS Word keyboard shortcut engine
│   │   ├── useQuickCommands.ts       # Command list for quick search & right-click menu
│   │   └── useUndoRedo.ts            # Document Undo/Redo history stack
│   ├── utils/                        # Core logic, document converters & unit tests
│   │   ├── docxExporter.ts           # Microsoft Word (.docx) & Markdown exporter
│   │   ├── documentImporter.ts       # Importer for .docx, .md, .txt & .json project files
│   │   ├── documentLogic.ts          # Roman/Arabic page numbering, TOC, citations & spelling scan
│   │   ├── documentStorage.ts        # Local multi-document IndexedDB persistence
│   │   ├── appOptions.ts             # Persistent AwanDocs Options helpers (localStorage)
│   │   ├── pasteSanitizer.ts         # Smart Paste cleaner for PDF/web clipboard content
│   │   ├── documentLogic.test.ts     # Unit tests for pagination, TOC, citations & structure
│   │   └── docxRoundtrip.test.ts     # Integration tests for .docx export & roundtrip import
│   ├── data/
│   │   ├── templates.ts              # 19 ready-to-use templates (Thesis, Papers, CV, Invoice, etc.)
│   │   └── wordArtPresets.ts         # WordArt & academic Quick Parts presets
│   ├── types/
│   │   └── document.ts               # TypeScript interfaces for documents & page setup
│   ├── App.tsx                       # Main workspace layout orchestrator
│   ├── index.css                     # Tailwind v4 styles, color themes, A4 paper & UI motion
│   └── main.tsx                      # React application entry point
├── index.html                        # Vite root HTML template
├── package.json                      # Dependencies & npm scripts
├── tsconfig.json                     # TypeScript configuration
├── vite.config.ts                    # Vite bundler & chunk-splitting config
└── LICENSE                           # Non-commercial license terms
```

### Run Locally

Make sure [Node.js](https://nodejs.org/) is installed, then run:

```bash
git clone https://github.com/gueawan/AwanDocs.git
cd AwanDocs
npm install
npm run dev
```

To build for production:

```bash
npm run build
```

### Status & License

Development moves at a steady pace: bugs get fixed bit by bit while new features are added over time.

Usage terms (see [`LICENSE`](./LICENSE) for full details):
- **Free for everyone** for personal, learning, or academic use.
- **Strictly non-commercial** (no resale, paid hosting, or commercial monetization).
- **Credit / IB (Inspired By) is required:** please credit **Awan (`@gueawan`)** if you reuse or adapt this project.
