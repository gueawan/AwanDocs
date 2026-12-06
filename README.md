<div align="center">
  <img src="./public/logo.svg" alt="AwanDocs Logo" width="90" height="90" />

  <h1>AwanDocs</h1>

  <p>
    <strong>Pengolah Kata Web Modern dengan Otomatisasi Dokumen Akademik &amp; Laporan Formal (.DOCX)</strong><br />
    <em>Modern Web Word Processor with Automated Academic &amp; Formal Report Structuring (.DOCX)</em>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Version-1.0.5-0B57D0?style=flat-square" alt="Version 1.0.5" />
    <img src="https://img.shields.io/badge/Platform-Web%20App-146C2E?style=flat-square" alt="Web App" />
    <img src="https://img.shields.io/badge/Format-.DOCX%20OpenXML-2B579A?style=flat-square" alt=".DOCX OpenXML" />
    <img src="https://img.shields.io/badge/Tech-React%20%2B%20TypeScript%20%2B%20Vite-3178C6?style=flat-square" alt="Tech: React + TypeScript + Vite" />
    <img src="https://img.shields.io/badge/License-Free%20Non--Commercial%20(Credit%20Required)-9C4146?style=flat-square" alt="License: Free Non-Commercial (Credit Required)" />
  </p>

  <p>
    <a href="#bahasa-indonesia">🇮🇩 Bahasa Indonesia</a> • <a href="#english">🇬🇧 English</a>
  </p>
</div>

---

<a id="bahasa-indonesia"></a>

## 🇮🇩 Bahasa Indonesia

### 1. Tentang & Latar Belakang AwanDocs

**AwanDocs** adalah aplikasi pengolah kata berbasis web layaknya Microsoft Word, Google Dokumen, dan WPS Office yang dapat dijalankan langsung di browser tanpa instalasi.

Latar belakang dibuatnya AwanDocs berangkat dari masalah yang sering ditemui mahasiswa, pelajar, dan penyusun dokumen resmi sehari-hari. Layanan pengolah kata populer memang sangat lengkap untuk mengetik bebas, tetapi belum menyediakan alur template praktis untuk menyusun laporan formal atau karya tulis akademik secara otomatis. Kalaupun tersedia template bawaan, bentuknya sering kali kaku, sulit disesuaikan dengan standar kampus atau instansi, dan akhirnya jarang dipakai sehingga pengguna tetap harus mengatur halaman sampul, margin, bab, serta daftar isi satu per satu dari nol.

AwanDocs hadir dengan pendekatan yang berbeda. Pengguna cukup fokus menulis isi bacaan yang diinginkan. Melalui tab **Desain → Metadata**, pengguna tinggal mengisi identitas dokumen (judul, penyusun, NIM/NIP, pembimbing, dan instansi), lalu seluruh tata letak laporan mulai dari **Halaman Sampul (Cover)**, struktur **Bab**, **Sub-bab**, header/footer, hingga **Daftar Isi** langsung terisi dan tertata rapi secara otomatis.

---

### 2. Alur Kerja Cepat

1. **Pilih Struktur Dokumen:** Buka tab **Desain** dan pilih preset yang dibutuhkan, seperti Makalah, Skripsi (margin 4-4-3-3 cm), Laporan Praktikum, Proposal, Dokumen Kosong, atau Naskah Soal 2 Kolom.
2. **Isi Metadata Dokumen:** Klik tombol **Metadata**, lalu masukkan judul, nama penyusun, NIM/NIP, dosen pembimbing, dan instansi. Halaman Sampul (Cover), lembar persetujuan/pengesahan, serta header otomatis langsung terbentuk.
3. **Tulis Materi & Atur Struktur:** Ketik langsung di atas kertas kerja A4/F4 dan tambahkan Bab atau Sub-bab baru kapan saja. Daftar Isi dan penomoran halaman (Romawi untuk bagian awal, Angka untuk isi) menyesuaikan secara otomatis.
4. **Ekspor ke Word atau PDF:** Unduh hasil akhir sebagai file `.DOCX` yang kompatibel untuk dibuka kembali di Microsoft Word Desktop, atau cetak langsung ke PDF dengan margin presisi.

---

### 3. Bedah Fitur Utama

#### Antarmuka Classic Ribbon 9 Tab (Material Design 3)
- Dilengkapi **9 tab Ribbon utama** (*File, Beranda, Sisipkan, Desain, Tata Letak, Referensi, Surat, Tinjauan, Tampilan*) plus tab *Bantuan* dengan desain Material Design 3 solid yang bersih dan responsif di Laptop, Tablet, maupun HP.
- Mendukung toggle **Classic Ribbon (2-3 baris bertumpuk)** seperti MS Word Desktop dan **Simplified Ribbon (1 baris ringkas)** untuk layar kecil.
- Dilengkapi **Menu Klik Kanan Kontekstual** dan Mini-Toolbar mengambang untuk pemformatan cepat teks maupun manipulasi gambar/objek.
- Pemilih **Warna Huruf** penuh (Warna Tema 10×6, Warna Standar, dan input HEX kustom), **Highlight 15 warna**, serta **Galeri Efek Teks & Tipografi** dengan 15 pratinjau visual langsung.

#### Mesin Impor & Ekspor `.DOCX` Dua Arah (OpenXML)
- Parsing dan generasi XML terbuka menggunakan `JSZip` dan `docx` yang mempertahankan format asli dokumen tanpa menyisipkan halaman dummy.
- Menjaga ukuran kertas (`A4`, `F4`, `Letter`, `Legal`), orientasi (`Portrait`/`Landscape`), margin khusus, tata letak multi-kolom (1, 2, dan 3 kolom), section break, penomoran halaman Romawi & Angka (`w:pgNumType`), penomoran multi-level (`1.1`, `2.1`, `3.1`), tabel akademik, warna teks asli, serta *hanging indent* Daftar Pustaka.

#### Manipulasi Objek & Ilustrasi Interaktif
- **Galeri Shapes (125 Bentuk, 8 Kategori):** Bentuk dasar, garis & konektor, panah blok, callout, simbol persamaan, **20 simbol Flowchart Informatika**, bintang & pita, *Recently Used Shapes*, mode gambar bebas (*Freeform/Scribble*), serta **New Drawing Canvas** untuk menyatukan beberapa bentuk dalam satu bingkai diagram.
- **SmartArt 3 Panel (27 Layout SVG):** Daftar, Proses, Siklus, Hierarki, Relasi/Venn, Matriks 2×2, Piramida, Linimasa, dan Kartu Ringkasan dengan editor teks node dan 5 palet warna.
- **Generator Grafik Interaktif (13 Kategori, 29 Varian):** Column, Line, Pie/Doughnut, Bar, Area, Scatter/Bubble, Radar, Treemap, Histogram/Pareto, Waterfall, Funnel, dan Combo dengan Mini Spreadsheet Editor yang dapat diklik ganda di kertas untuk diedit ulang.
- **Equation & TTD Digital (eSignature):** Penyisipan rumus matematika, simbol ilmiah, garis tanda tangan, dan kanvas tanda tangan digital.
- **Kontrol Objek di Kertas (`InteractiveMediaOverlay`):** Seluruh gambar, shape, diagram, grafik, dan TTD mendukung drag bebas, 8 titik *resize*, rotasi dengan tooltip dimensi `cm`, *crop*, serta mode **Wrap Text** (*In Line, Square, Tight, Top & Bottom, Behind Text, In Front of Text*) yang semuanya ikut terekspor ke `.DOCX`.

#### Otomatisasi Akademik
- **Sitasi & Daftar Pustaka Otomatis:** Mendukung gaya **APA 7th, IEEE, Chicago, Harvard, dan MLA** lengkap dengan pengelolaan sumber pustaka.
- **Navigasi & Referensi:** Daftar Isi, Daftar Gambar, Daftar Tabel otomatis, *Footnote* & *Endnote*, *Bookmark*, serta *Cross-reference*.
- **Pemeriksaan Naskah:** Pemeriksa ejaan & typo (*Spelling / PUEBI Check*), Tesaurus, terjemahan cepat, *Track Changes* (lacak revisi), komentar kolaborasi, dan *Mail Merge* (Surat massal).

#### Produktivitas & Kenyamanan Menulis
- **Unified Undo/Redo (`Ctrl+Z` / `Ctrl+Y`):** Riwayat perubahan terpadu hingga 80 langkah yang mencakup pengetikan teks (*debounced*), pemformatan, tata letak, struktur bab, dan manipulasi objek.
- **Penggaris Interaktif (cm):** Penggaris horizontal dan vertikal berskala sentimeter untuk menggeser margin serta indentasi paragraf secara langsung.
- **Mode Tampilan Lengkap:** *Print Layout*, *Web Layout*, *Outline*, *Draft*, *Split View* (layar terbelah), *Focus Mode*, *Immersive Reader*, *Read Aloud*, dan mode terang/gelap (*Light/Dark Mode*).

---

### 4. Arsitektur & Struktur Proyek

**Tech Stack:**
- **Frontend:** React 19, TypeScript, Vite
- **Styling:** Tailwind CSS v4 dengan sistem token Material Design 3
- **Dokumen & OpenXML:** `docx`, `JSZip`, `mammoth`, `file-saver`
- **Ikon:** Lucide React (`lucide-react`)

**Struktur Direktori:**

```text
awandocs/
├── public/
│   └── logo.svg                      # Logo vektor resmi AwanDocs & favicon
├── src/
│   ├── components/
│   │   ├── A4PaperRenderer.tsx       # Kanvas kertas A4/F4 & editor kaya teks
│   │   ├── TopAppBar.tsx             # Header aplikasi, Undo/Redo, & pencarian cepat
│   │   ├── WordRibbon.tsx            # Classic Ribbon 9 tab & mode ringkas
│   │   ├── WordShapesCatalog.tsx     # Galeri 125 Shapes, Scribble, & Drawing Canvas
│   │   ├── WordChartModal.tsx        # Dialog Insert Chart 13 kategori & Mini Spreadsheet
│   │   ├── WordSmartArtModal.tsx     # Dialog SmartArt 3 panel (27 layout SVG)
│   │   ├── WordInsertBuilders.tsx    # Builder Quick Parts, WordArt, Ikon, & TTD Digital
│   │   ├── WordDesktopModals.tsx     # Dialog Font, Paragraf, Gambar, & Selection Pane
│   │   ├── WordFeatureModals.tsx     # Dialog PUEBI, Mail Merge, Bookmark, & Caption
│   │   ├── InteractiveMediaOverlay.tsx # Drag, 8-handle resize, rotate, crop, & Wrap Text
│   │   ├── EditorContextMenu.tsx     # Menu klik kanan kontekstual & Mini-Toolbar
│   │   ├── StructureDrawer.tsx       # Panel navigasi struktur Bab & Sub-bab
│   │   ├── TemplateFormCard.tsx      # Form Metadata otomatis (Cover & Identitas)
│   │   ├── HorizontalRuler.tsx       # Penggaris horizontal interaktif (cm)
│   │   ├── VerticalRuler.tsx         # Penggaris vertikal interaktif (cm)
│   │   ├── PageSetupModal.tsx        # Pengaturan kertas, margin, & kolom
│   │   ├── CitationEquationModals.tsx # Dialog sitasi akademik & rumus matematika
│   │   ├── ReviewCommentsPanel.tsx   # Panel komentar tinjauan dokumen
│   │   ├── FindReplaceBar.tsx        # Bilah Cari & Ganti (Ctrl+F / Ctrl+H)
│   │   ├── Modals.tsx                # Modal tambahan (Tabel, Gambar, Hyperlink, Preset)
│   │   └── StatusBar.tsx             # Bilah status halaman, kata, & kontrol zoom
│   ├── data/
│   │   └── templates.ts              # Preset dokumen (Skripsi, Makalah, Laporan, Soal)
│   ├── types/
│   │   └── document.ts               # Definisi tipe TypeScript dokumen & page setup
│   ├── utils/
│   │   ├── documentImporter.ts       # Mesin parser impor .DOCX OpenXML, .MD, .TXT, .JSON
│   │   ├── docxExporter.ts           # Mesin generator ekspor .DOCX OpenXML & SVG-ke-PNG
│   │   ├── documentLogic.ts          # Logika penomoran halaman, TOC, sitasi, & PUEBI
│   │   └── documentLogic.test.ts     # Pengujian unit logika dokumen
│   ├── App.tsx                       # State utama, Unified Undo/Redo, & orkestrasi UI
│   ├── index.css                     # Token tema M3, gaya kertas A4/F4, & cetak PDF
│   └── main.tsx                      # Entry point React
├── index.html                        # HTML utama & metadata aplikasi
├── package.json                      # Daftar dependensi & skrip npm
├── tsconfig.json                     # Konfigurasi TypeScript
├── vite.config.ts                    # Konfigurasi bundler Vite
├── LICENSE                           # Lisensi CC BY-NC 4.0 (Non-Komersial + Wajib Credit)
└── README.md                         # Dokumentasi proyek (ID & EN)
```

---

### 5. Cara Menjalankan di Lokal

**Prasyarat:**
- [Node.js](https://nodejs.org/) versi 18 atau lebih baru
- `npm` (sudah termasuk bersama Node.js)

**Langkah Instalasi & Menjalankan:**

```bash
# 1. Clone repositori
git clone https://github.com/gueawan/AwanDocs.git
cd AwanDocs

# 2. Pasang seluruh dependensi
npm install

# 3. Jalankan server pengembangan lokal
npm run dev

# 4. Bangun versi produksi (cek TypeScript + Vite build)
npm run build
```

Setelah `npm run dev` berjalan, buka alamat localhost yang tampil di terminal (umumnya `http://localhost:5173` atau `http://localhost:5174`) melalui browser.

---

### 6. Status Pengembangan & Roadmap

AwanDocs adalah proyek yang terus dikembangkan secara bertahap. Perbaikan *bug* (termasuk peningkatan presisi impor dan ekspor format `.docx` agar makin identik dengan Microsoft Word Desktop), optimasi performa, serta penambahan fitur baru dikerjakan pelan-pelan secara berkala.

---

### 7. Lisensi & Aturan Penggunaan

AwanDocs dilisensikan di bawah **Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)** (lihat file [`LICENSE`](./LICENSE)).

- **100% Gratis:** Boleh digunakan, dipelajari, dan dimodifikasi oleh siapa pun untuk kebutuhan pribadi, pendidikan, maupun akademik.
- **Dilarang untuk Komersial:** Tidak diperbolehkan untuk dijual kembali, dijadikan layanan berbayar, atau digunakan untuk tujuan komersial dalam bentuk apa pun tanpa izin tertulis.
- **Wajib Mencantumkan Credit / IB:** Setiap penggunaan ulang, modifikasi, atau adaptasi **wajib mencantumkan credit atau IB (Inspired By)** kepada pembuatnya: **Awan (`@gueawan`)**.

---

<a id="english"></a>

## 🇬🇧 English

### 1. About & Why AwanDocs Was Created

**AwanDocs** is a web-based word processor similar to Microsoft Word, Google Docs, and WPS Office that runs directly in the browser without desktop installation.

Existing word processors cover free-form typing thoroughly, yet they rarely offer a practical automated workflow for structuring formal or academic reports. Even when built-in templates exist, they are often rigid, hard to adapt to institutional standards, and rarely used in practice, forcing writers to configure cover pages, margins, chapters, and tables of contents manually every time.

AwanDocs approaches this from the writer's perspective. You focus on writing your content, then open **Design → Metadata** to enter your document details (title, author, student/staff ID, advisors, and institution). From that single panel, the **Cover Page**, **Chapters**, **Sub-chapters**, headers/footers, and **Table of Contents** populate and format automatically.

---

### 2. Quick Workflow

1. **Pick a Document Structure:** Open the **Design** tab and choose a preset (Paper/Makalah, Thesis with 4-4-3-3 cm margins, Lab Report, Proposal, Blank Document, or 2-Column Exam Sheet).
2. **Fill in Metadata:** Click **Metadata** and enter the title, author, ID number, advisors, and institution. Your Cover Page, approval sheets, and headers update automatically.
3. **Write Content & Add Chapters:** Type directly on the live A4/F4 paper canvas and add new Chapters or Sub-chapters anytime. The Table of Contents and page numbering (Roman numerals for front matter, Arabic numerals for body) recalculate automatically.
4. **Export to `.DOCX` or PDF:** Download a Microsoft Word Desktop compatible `.DOCX` file or print cleanly to PDF.

---

### 3. Comprehensive Feature Breakdown

#### 9-Tab Classic Ribbon Interface (Material Design 3)
- Nine main Ribbon tabs (*File, Home, Insert, Design, Layout, References, Mailings, Review, View*) plus *Help*, built with solid Material Design 3 surfaces and responsive layouts across Laptop, Tablet, and Mobile.
- Supports toggling between **Classic Ribbon (2-3 stacked rows)** and **Simplified Ribbon (1 compact row)**, alongside a contextual **Right-Click Menu** and floating Mini-Toolbar.
- Full MS Word-style **Font Color Picker** (10×6 Theme Colors, Standard Colors, and custom HEX input), **15-color Highlight Palette**, and a **15-card visual Text Effects & Typography Gallery**.

#### Two-Way `.DOCX` OpenXML Import & Export Engine
- Built on `JSZip` and `docx` for transparent XML parsing and generation without injecting dummy pages during import.
- Preserves paper sizes (`A4`, `F4`, `Letter`, `Legal`), orientation, custom margins, multi-column sections (1, 2, and 3 columns), section breaks, Roman/Arabic page numbering (`w:pgNumType`), multi-level headings (`1.1`, `2.1`, `3.1`), academic tables, original text colors, and hanging indents for bibliographies.

#### Interactive Objects & Illustrations
- **Shapes Gallery (125 Shapes, 8 Categories):** Basic shapes, lines & connectors, block arrows, callouts, equation symbols, **20 Computer Science Flowchart shapes**, stars & banners, *Recently Used Shapes*, pointer-driven **Freeform/Scribble**, and **New Drawing Canvas** to keep multi-shape diagrams unified inside one frame.
- **3-Panel SmartArt Gallery (27 SVG Layouts):** List, Process, Cycle, Hierarchy, Relationship/Venn, 2×2 Matrix, Pyramid, Timeline, and Text Cards with live node editing and 5 color palettes.
- **Interactive Insert Chart Dialog (13 Categories, 29 Subtypes):** Column, Line, Pie/Doughnut, Bar, Area, X Y (Scatter/Bubble), Radar, Treemap, Histogram/Pareto, Waterfall, Funnel, and Combo with an inline Mini Spreadsheet Editor and double-click re-editing directly from the page.
- **Equations & Digital Signatures:** Math equations, scientific/Arabic transliteration symbols, signature lines, and an interactive eSignature drawing pad.
- **Canvas Media Manipulation (`InteractiveMediaOverlay`):** Free drag-and-drop, 8-point resize handles, rotation with live `cm` dimension tooltips, cropping, and **Wrap Text** modes (*In Line, Square, Tight, Top & Bottom, Behind Text, In Front of Text*), all synced to `.DOCX` export at `2x` DPR PNG resolution.

#### Academic Automation
- **Citations & Bibliography:** Automatic formatting for **APA 7th, IEEE, Chicago, Harvard, and MLA** styles with source management.
- **Automatic Indexes & References:** Auto Table of Contents, List of Figures, List of Tables, Footnotes/Endnotes, Bookmarks, and Cross-references.
- **Proofing & Collaboration:** Spelling/PUEBI typo checker, Thesaurus, quick translation, Track Changes, review comments, and Mail Merge.

#### Productivity & Reading Comfort
- **Unified Undo/Redo (`Ctrl+Z` / `Ctrl+Y`):** Up to 80 unified history steps covering debounced typing, formatting, page layout, chapter structure, and object manipulation.
- **Interactive Centimeter Rulers:** Horizontal and vertical rulers for visual margin and paragraph indent adjustments.
- **Flexible Viewing Modes:** Print Layout, Web Layout, Outline, Draft, Split View, Focus Mode, Immersive Reader, Read Aloud, and Light/Dark themes.

---

### 4. Tech Stack & Project Structure

**Tech Stack:**
- **Frontend:** React 19, TypeScript, Vite
- **Styling:** Tailwind CSS v4 with Material Design 3 tokens
- **Document & OpenXML:** `docx`, `JSZip`, `mammoth`, `file-saver`
- **Icons:** Lucide React (`lucide-react`)

**Directory Tree:**

```text
awandocs/
├── public/
│   └── logo.svg                      # Official AwanDocs vector logo & favicon
├── src/
│   ├── components/
│   │   ├── A4PaperRenderer.tsx       # Live A4/F4 paper canvas & rich text editor
│   │   ├── TopAppBar.tsx             # App header, Undo/Redo, & quick search
│   │   ├── WordRibbon.tsx            # 9-tab Classic Ribbon & Simplified toggle
│   │   ├── WordShapesCatalog.tsx     # 125-shape gallery, Scribble, & Drawing Canvas
│   │   ├── WordChartModal.tsx        # 13-category Insert Chart dialog & spreadsheet
│   │   ├── WordSmartArtModal.tsx     # 3-panel SmartArt gallery (27 SVG layouts)
│   │   ├── WordInsertBuilders.tsx    # Quick Parts, WordArt, Vector Icons, & eSignature
│   │   ├── WordDesktopModals.tsx     # Font, Paragraph, Picture, & Selection Pane modals
│   │   ├── WordFeatureModals.tsx     # Spell check, Mail Merge, Bookmark, & Caption modals
│   │   ├── InteractiveMediaOverlay.tsx # Drag, 8-handle resize, rotate, crop, & Wrap Text
│   │   ├── EditorContextMenu.tsx     # Contextual right-click menu & Mini-Toolbar
│   │   ├── StructureDrawer.tsx       # Chapter & Sub-chapter outline navigation drawer
│   │   ├── TemplateFormCard.tsx      # Automated Metadata form (Cover & document identity)
│   │   ├── HorizontalRuler.tsx       # Interactive horizontal cm ruler
│   │   ├── VerticalRuler.tsx         # Interactive vertical cm ruler
│   │   ├── PageSetupModal.tsx        # Paper size, margins, & column setup
│   │   ├── CitationEquationModals.tsx # Academic citation & equation builders
│   │   ├── ReviewCommentsPanel.tsx   # Document review comments sidebar
│   │   ├── FindReplaceBar.tsx        # Find & Replace bar (Ctrl+F / Ctrl+H)
│   │   ├── Modals.tsx                # Table, Image, Hyperlink, & Template gallery modals
│   │   └── StatusBar.tsx             # Page count, word stats, & zoom controls
│   ├── data/
│   │   └── templates.ts              # Built-in academic & formal document presets
│   ├── types/
│   │   └── document.ts               # Core TypeScript document & page setup types
│   ├── utils/
│   │   ├── documentImporter.ts       # OpenXML .DOCX, .MD, .TXT, & .JSON importer
│   │   ├── docxExporter.ts           # OpenXML .DOCX exporter & 2x SVG-to-PNG rasterizer
│   │   ├── documentLogic.ts          # Page numbering, TOC, citations, & proofing logic
│   │   └── documentLogic.test.ts     # Unit tests for document logic
│   ├── App.tsx                       # Root state, Unified Undo/Redo, & workspace layout
│   ├── index.css                     # M3 theme tokens, A4/F4 paper CSS, & print rules
│   └── main.tsx                      # React entry point
├── index.html                        # Main HTML entry & metadata
├── package.json                      # Dependencies & npm scripts
├── tsconfig.json                     # TypeScript configuration
├── vite.config.ts                    # Vite build configuration
├── LICENSE                           # CC BY-NC 4.0 License (Non-Commercial + Credit)
└── README.md                         # Project documentation (ID & EN)
```

---

### 5. Local Development Setup

**Prerequisites:**
- [Node.js](https://nodejs.org/) v18 or higher
- `npm` (bundled with Node.js)

**Install & Run:**

```bash
# 1. Clone the repository
git clone https://github.com/gueawan/AwanDocs.git
cd AwanDocs

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev

# 4. Build for production (TypeScript type-check + Vite build)
npm run build
```

Open the local URL printed in your terminal (typically `http://localhost:5173` or `http://localhost:5174`) in your browser.

---

### 6. Development Status & Roadmap

AwanDocs is an actively evolving project. Ongoing work focuses on steady, incremental improvements: refining `.docx` import/export layout parity with Microsoft Word Desktop, fixing edge-case bugs, and gradually expanding authoring tools.

---

### 7. License & Attribution

AwanDocs is licensed under **Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)** (see [`LICENSE`](./LICENSE)).

- **100% Free:** Anyone is welcome to use, study, and adapt AwanDocs for personal, learning, or academic purposes.
- **Strictly Non-Commercial:** Commercial use, resale, paid hosting, or monetization of any kind is prohibited without written permission.
- **Mandatory Credit / IB:** Any reuse, modification, or derivative work **must include clear credit or an IB (Inspired By)** attribution to the creator: **Awan (`@gueawan`)**.
