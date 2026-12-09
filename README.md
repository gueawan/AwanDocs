<div align="center">
  <img src="./public/logo.svg" alt="AwanDocs Logo" width="88" height="88" />

  <h1>AwanDocs</h1>
  <img width="1279" height="640" alt="AwanDocs Editor Light Mode" src="https://github.com/user-attachments/assets/ff9b7a64-51e8-4947-9931-16967e2db745" />
  <img width="1279" height="640" alt="AwanDocs Editor Dark Mode" src="https://github.com/user-attachments/assets/1a348401-0434-47af-8be9-60b10bbd2a33" />

  <p>Editor dokumen akademik berbasis web (100% client-side, tanpa server) untuk menulis makalah, laporan, dan skripsi dari template maupun mengimpor/mengonversi <code>.docx</code>, <code>.doc</code>, dan <code>.pdf</code>.</p>

  <p>
    <img src="https://img.shields.io/badge/Version-3.0.0-0B57D0?style=flat-square" alt="Version 3.0.0" />
    <img src="https://img.shields.io/badge/Platform-100%25%20Client--Side%20Web-146C2E?style=flat-square" alt="100% Client-Side Web" />
    <img src="https://img.shields.io/badge/Device-Tablet%20%26%20Desktop%20(%E2%89%A5768px)-475569?style=flat-square" alt="Tablet and Desktop >= 768px" />
    <img src="https://img.shields.io/badge/License-Free%20Non--Commercial-9C4146?style=flat-square" alt="Free Non-Commercial" />
  </p>

  <p>
    <a href="#bahasa-indonesia">🇮🇩 Bahasa Indonesia</a> • <a href="#english">🇬🇧 English</a>
  </p>
</div>

---

<a id="bahasa-indonesia"></a>

## 🇮🇩 Bahasa Indonesia

### Tentang AwanDocs (v3.0.0)

**AwanDocs** adalah editor dokumen akademik berbasis web yang berjalan **100% lokal di browser (client-side, tanpa server)**. Seluruh dokumen disimpan di IndexedDB perangkat Anda, mendukung pembuatan dokumen formal langsung dari template (makalah, laporan, proposal, skripsi, CV, invoice, soal ujian) maupun impor dan konversi file **`.docx`**, **`.doc` (Word 97–2003 / RTF / HTML-as-DOC)**, dan **`.pdf`**.

> **Catatan Dukungan Perangkat:** Untuk sementara, AwanDocs dirancang khusus untuk layar **Tablet dan Komputer/Laptop (lebar layar >= 768px)** agar pengalaman mengetik, penggaris A4, dan tata letak dokumen tetap presisi. Perangkat dengan layar `< 768px` (Ponsel) akan menampilkan layar informasi khusus; dukungan antarmuka responsif untuk Ponsel dijadwalkan pada pembaruan mendatang.

### Kenapa dibikin ?
ya gue bikin karna ngerasa aplikasi kayak Microsfot Word, Google Docs, WPS office masih ada yang kurang, yaitu **template**, iya template kayak makalah, skripsi, laporan praktikum, dll. Ada sih template bawaan mereka tapi kebanyakan orang jarang memakainya, nah disini lah alasan gue bikin Awandocs buat mengatasi hal itu, kan enak ya kalau ada template kita tinggal tulis terus hasil jadinya udah tertata rapi, atau pun bisa diedit manual kalau kurang.

### Kompatibilitas 2 Arah dengan Microsoft Word

- **Dokumen Native AwanDocs (Buat Baru / Template Bawaan):** Menggunakan struktur internal ("bahasa ibu") AwanDocs yang bersih sejak awal sehingga hasil ekspor `.docx` terbuka rapi di Microsoft Word tanpa dialog peringatan keamanan, dan kembali mulus saat diimpor ulang.
- **Dokumen Eksternal (`.docx`, `.doc`, `.pdf`):**
  - **`.docx`:** Menggunakan parser OOXML generik (`word/document.xml`, `word/styles.xml`, `word/numbering.xml`, `word/footnotes.xml`) untuk menjaga struktur, margin, kolom, indentasi, tab stops, tabel, gambar, dan catatan kaki.
  - **`.doc` (Legacy):** Mendukung deteksi otomatis berbasis *magic bytes* untuk file `.docx` yang di-rename, RTF, HTML/MHTML, serta `.doc` biner Word 97–2003 (FIB + Piece Table) menggunakan `cfb` (*lazy-load*).
  - **`.pdf`:** Mengonversi dokumen PDF berbasis lapisan teks menjadi dokumen siap edit & ekspor ke `.docx` menggunakan `pdfjs-dist` (*lazy-load* + worker lokal Vite tanpa error CORS).

### Apa yang Baru & Perbaikan di v3.0.0 (Changelog)

#### Fitur Baru
- **Dukungan Bahasa Penuh (ID ↔ EN + Mode `Auto`):** Pengalih bahasa instan tanpa reload di seluruh antarmuka dengan opsi default **`Auto`** yang otomatis mengikuti bahasa browser (`navigator.language`) dan tersimpan di `localStorage`.
- **Visual Preview Galleries ala MS Word (Tab Beranda & Tab Desain):**
  - **Tab Beranda:** *Bullet Library*, *Numbering Library*, *Multilevel List Library*, *Line & Paragraph Spacing*, *Borders Dropdown*, dan *Styles Gallery* (16 gaya *live-preview*).
  - **Tab Desain:** 12 *Document Themes*, 10 *Style Sets*, **18 Palet Warna Dokumen** + modal **Kustomisasi Warna...**, serta **15 Preset Efek Dokumen** (galeri visual 4 kolom yang menerapkan *shadow, border, bevel, glow, glass, gloss,* dan *reflection* nyata pada bentuk, gambar berbingkai, kotak teks, dan tabel).
- **12 Tema Warna UI 3-Tone & `<ColorPickerPopover />` Lengkap:** Pemilih palet warna UI 3-warna harmonis (Light & Dark Mode) serta komponen Color Picker seragam ala MS Word (*Theme Colors* 10×6, *Standard Colors*, *Recent Colors*, *No Color/Automatic*, dan *More Colors...* HEX/RGB).
- **OOXML Fidelity Tahap 3 (2 Arah `.docx`):** *Rich Footnotes* (dengan seleksi blok teks tanpa menimpa teks & navigasi klik 2 arah + *highlight pulse*), *Internal Bookmark & Anchor Links* (`w:bookmarkStart`/`End` & `w:hyperlink w:anchor`), serta *Floating Images* (`wp:anchor`).
- **Sidebar Format Picture 4 Tab & Context Menu Gambar (*Zoom-Aware*):** Geser bebas (*free drag*) 1:1 berbasis Pointer Events, kotak seleksi akurat di semua level zoom, menu klik kanan gambar 100% fungsional, serta panel samping **Format Gambar** 4 tab (*Garis & Isian, Efek, Ukuran & Posisi, Koreksi Gambar + Crop*) yang tersinkron ke ekspor DrawingML `.docx`.
- **Opsi Tampilan Kertas:** Toggle **Garis Fokus Area Ketik** (default `OFF`) dan **Garis Pemisah Kolom** (tersinkron ke `<w:cols w:sep>`).
- **Splash Screen & Popup Pemberitahuan Beta:** Sampul pembuka bergaya *Architectural Drafting Paper* (murni CSS) dan modal Beta & Catatan Rilis yang tersinkronisasi otomatis ke GitHub Releases API (dengan fallback ke `package.json`, termasuk di halaman **File → Akun**).

#### Perbaikan & Peningkatan
- **OOXML Round-Trip Universal & WYSIWYG Tab Stops:** Preservasi `w:tabs`/`w:leader`, isolasi styling dokumen impor, standarisasi satuan ECMA-376 (`EMU`/`twips`/`pt`), preservasi breaks/sections, mapping simetris `w:firstLine` vs `w:hanging`, warna asli hyperlink, serta rendering visual tab stops & dot leaders di kanvas.
- **Perbaikan Daftar Menumpuk:** Memperbaiki bug angka list bertumpuk teks & indentasi ganda pada `w:numPr` + `w:ind`.
- **Layering `z-index`, Portal Global & Hapus Scrollbar Ganda:** Seluruh Popover, Dropdown, Context Menu, dan Modal dirender via React `createPortal` agar penggaris dan overlay gambar tidak tembus ke atas menu, serta eliminasi scrollbar ganda (*nested scroll*) di seluruh panel.
- **Penyeragaman Istilah:** Mengganti istilah "HP" menjadi "Ponsel" di seluruh UI dan dokumentasi.

### Apa yang Baru & Perbaikan Bug di v2.0.5 (Changelog)

#### Fitur Baru
- **6 Visual Preview Gallery Tab Beranda ala Microsoft Word:**
  - **Bullet Library (Split-Button):** Seksi *Baru Digunakan* (`localStorage`) + grid kartu preview *Pustaka Poin* (`None`, `●`, `○`, `■`, `❖`, `➢`, `✓`), aksi *Ubah Level Daftar*, serta input simbol kustom *Tentukan Poin Baru...* yang tersinkron ke OOXML `word/numbering.xml`.
  - **Numbering Library (Split-Button):** 8 kartu preview penomoran (`None`, `1. 2. 3.`, `1) 2) 3)`, `I. II. III.`, `A. B. C.`, `a) b) c)`, `a. b. c.`, `i. ii. iii.`), *Ubah Level Daftar*, dan *Atur Nilai Penomoran...* (`start` tersinkron ke OOXML).
  - **Multilevel List Library (Split-Button):** 6 kartu preview daftar bertingkat (`None`, `1) / a) / i)`, `1. / 1.1. / 1.1.1.`, simbol `❖ / ➢ / ▪`, `Bab I / Pasal 1.01`, dan `1 Heading 1 / 1.1`) dengan dukungan indentasi `Tab` / `Shift+Tab`.
  - **Line & Paragraph Spacing:** Opsi cepat `1.0`, `1.15`, `1.5`, `2.0`, `2.5`, `3.0` lengkap dengan tombol *Tambah/Hapus Spasi Sebelum & Setelah Paragraf* serta pintasan *Opsi Spasi Baris...*.
  - **Borders Dropdown (Ikon SVG Mini 16×16):** Pilihan sisi lengkap (*Bottom, Top, Left, Right, No Border, All, Outside, Inside, Inside Horizontal, Inside Vertical*) untuk paragraf maupun sel tabel, sisip *Garis Horizontal* (`<hr>` yang diekspor ke border OOXML), dan toggle *Tampilkan Garis Kisi* tabel.
  - **Styles Gallery (16 Gaya Live-Preview):** Grid 4 kolom untuk 16 gaya MS Word (*Normal, Tanpa Spasi, Heading 1, Heading 2, Judul, Subjudul, Penekanan Halus/Standar/Kuat, Tebal Kuat, Kutipan, Kutipan Tegas, Referensi Halus/Tegas, Judul Buku, Paragraf Daftar*) + tombol *Hapus Pemformatan*.
- **Galeri Visual Tab Desain (12 Document Themes & 10 Style Sets):**
  - **Themes (Tema Dokumen):** Grid 4 kolom kartu miniatur `Aa` + 6 *color swatches* (*Office, Facet, Gallery, Integral, Ion, Organic, Retrospect, Slice, Wisp, Banded, Basis, Berlin*) yang mengubah tipografi dan warna aksen kertas A4 secara terisolasi tanpa mengubah tema UI aplikasi.
  - **Document Formatting / Style Sets:** Strip horizontal + popover grid 10 preset (*Akademik/Default, Basic Elegant/Simple/Stylish, Black & White Classic, Casual, Centered, Lines Distinctive, Minimalist, Shaded*) dengan aksi reset ke bawaan.
- **OOXML Fidelity Tahap 3 (2 Arah Import ↔ Edit ↔ Export `.docx`):**
  - **Rich Footnotes (`word/footnotes.xml`):** Mendukung pemformatan kaya di dalam catatan kaki (*Bold, Italic, Underline, Strikethrough, Superscript/Subscript, Font, Ukuran, Warna, Link*, serta multi-paragraf) lengkap dengan modal editor + mini-toolbar (`RichFootnoteModal`) dan `FootnoteReference` valid.
  - **Internal Bookmarks & Anchor Links (`w:bookmarkStart`/`End` & `w:hyperlink w:anchor`):** Kelola Bookmark di kursor, sisip Link Internal ke daftar Bookmark/Heading, navigasi scroll mulus saat diklik di editor, serta ekspor `<w:hyperlink w:anchor>` bersih tanpa entri relasi palsu di `document.xml.rels`.
  - **Floating Images (`<wp:anchor>`):** Impor, popover *Opsi Tata Letak* di sudut gambar (*In Line, Square Left/Right, Top & Bottom, Behind Text, In Front of Text* + drag & offset X/Y), dan ekspor DrawingML `<wp:anchor>` sesuai urutan skema ketat ECMA-376 dengan `docPr id` unik.
- **Rendering WYSIWYG Generik untuk Tab Stops & Leaders (`w:tabs`, `w:tab`, `w:leader`):**
  - Engine layout tampilan murni (`ooxmlTabLayout.ts`) yang menghitung posisi & lebar visual `<span data-ooxml-tab>` berdasarkan `w:pos` (twips → px), alignment (`left`, `center`, `right`, `decimal`), serta menampilkan garis pengisi visual (`dot`, `middleDot`, `hyphen`, `underscore`, `heavy`) di kanvas A4 tanpa merusak struktur `<w:tab/>` saat ekspor `.docx`.
- **2 Opsi Toggle Tampilan Kertas Editor (On/Off + i18n ID ↔ EN):**
  - **Garis Fokus Area Ketik (*Editor Focus Outline*):** Default `OFF` agar kanvas tetap bersih seperti MS Word / Google Docs; tersimpan permanen di `localStorage` dan dapat diaktifkan dari **Opsi → Tampilan** maupun **Tab Tampilan → Show**.
  - **Garis Pemisah Kolom (*Line Between Columns*):** Menghidupkan/mematikan garis vertikal pemisah pada dokumen 2 atau 3 kolom dari **Tab Tata Letak → Kolom**, **Page Setup**, **Tab Tampilan → Show**, atau **Opsi → Tampilan**, serta tersinkron 2 arah ke atribut OOXML `<w:cols w:sep>` saat ekspor/impor `.docx`.

#### Perbaikan Bug
- **Universal OOXML Round-Trip & Isolasi Styling:** Standarisasi konversi satuan terpusat (`ooxmlUnits.ts`), isolasi style dokumen impor (`docDefaults → pStyle → rStyle → inline rPr`) agar CSS/Theme/Style Set editor tidak menimpa dokumen impor, preservasi breaks & `sectPr` (`pgNumType` Romawi/Desimal, kolom, ukuran kertas), serta preservasi native list (`w:numPr`) & tabel kompleks (`tblGrid`, `tcW`, `vMerge`/`gridSpan`, `tblCellMar`, `tblBorders`).
- **Mapping Indentasi Simetris (`w:ind` <-> CSS):** Menegakkan mutual-exclusivity `w:firstLine` vs `w:hanging` sesuai ECMA-376 §17.3.1.12, memakai satuan `pt` bebas rounding-drift, serta mencegah paragraf `firstLine` atau indentasi normal berubah menjadi `w:hanging` secara tidak sengaja saat diekspor balik.
- **Preservasi Styling Asli `w:hyperlink`:** Menghormati hierarki warna & garis bawah asli (`styles.xml → pStyle → rStyle → inline rPr`) pada tautan internal maupun eksternal, tanpa lagi memaksa warna biru `#0B57D0` atau `underline` di kanvas maupun saat ekspor `.docx`.
- **Perbaikan Layering (`z-index`) Penggaris Tembus Dropdown:** Menyeragamkan hierarki `z-index` global (`z-0`–`z-[80]`), mengisolasi stacking context `<main>`, menurunkan handle segitiga penggaris ke `z-20`, serta memportal seluruh dropdown `TopAppBar` (Tema, Ekspor, Pencarian Cepat) dan `StatusBar` (Statistik, Bahasa) melalui `PortalDropdown` (`createPortal` ke `document.body` pada `z-50`) dengan *viewport clamping* serta tutup otomatis saat klik di luar / `Esc`.
- **Audit UI, Dark Mode, i18n, & Stabilitas:** Memperbaiki mutual exclusion popover StatusBar, kontras border swatch warna di Dark Mode (termasuk *Graphite Mono*), pembersihan event listener drag & `requestAnimationFrame` penggaris saat unmount, serta melokalisasi sisa teks hardcoded pada tooltip penggaris dan toast *Page Break*.

### Perbaikan Bug & Peningkatan di v2.0.0 (Changelog)

- **Bebas Peringatan Keamanan MS Word:** Menghapus `updateFields: true` dari `word/settings.xml` dan tidak menyisipkan raw field code `TOC`/`PAGEREF`/`HYPERLINK` (Daftar Isi memakai right tab stop + dot leader dengan native `<w:tab/>`, tautan memakai `ExternalHyperlink` standar).
- **Native OOXML Footnotes:** Catatan kaki dari `word/footnotes.xml` dipisahkan ke area catatan kaki di bagian bawah halaman dan diekspor ulang sebagai native OOXML `FootnoteReferenceRun` + `footnotes` (tidak lagi bocor ke tengah badan paragraf atau menambah kurung siku `[1]`).
- **Presisi Gambar, Spasi, & Tipografi:** Membaca dimensi asli EMU (`wp:extent`) dan rasio natural biner PNG/JPEG/WebP (menghapus tebakan rasio `0.62`), mempertahankan paragraf kosong (`<w:p/>`), memparsing `<w:tabs>` penuh di paragraf/list/sel tabel, serta mewarisi spasi (`w:after=0`, `w:line` dominan, `w:lineRule="exact"`) dan ukuran font (`w:sz`) dari `word/styles.xml`.
- **Multi-Section Layout (`pageSetupOverride`) & Auto-Numbering Kustom:** Mendukung campuran 1 kolom & multi-kolom dalam satu halaman melalui *continuous section break* (`<w:type w:val="continuous"/>`), campuran halaman Portrait & Landscape beserta margin masing-masing, serta preservasi format penomoran kustom (`I.`, `A.`, `[1]`, multi-level list, dan pembersihan bullet ganda).
- **Sinkronisasi Tabel, Heading, & Struktur Impor:** Menangkap tabel di dalam `<w:txbxContent>` (textbox) maupun floating table (`<w:tblpPr>`), mendukung `<w:tblInd>` negatif + lebar `tblGrid`, `vertical-align: top`, `<w:cantSplit/>` eksplisit, mempertahankan `<br>` pada heading 2 baris, menjaga item `1.` terpisah, merapikan leading tab ganda, serta tidak menimpa urutan section maupun Daftar Isi asli milik dokumen impor.
- **Impor Format Baru `.doc` & `.pdf`:** Penambahan konverter client-side *lazy-loaded* untuk `.doc` (`cfb`) dan `.pdf` (`pdfjs-dist`), termasuk pembaruan *file picker*, *Drag & Drop*, layar *Backstage*, dan indikator loading.
- **Lokalisasi Antarmuka Penuh (ID ↔ EN) & Tampilan Kertas Bersih:** Perbaikan penuh pengalih bahasa antarmuka (**Bahasa Indonesia ↔ English**) yang bekerja instan tanpa reload di seluruh Ribbon, modal, Backstage, sidebar, status bar, tooltip, notifikasi toast, serta layar info Ponsel (tersimpan di `localStorage` tanpa menyentuh isi dokumen), ditambah penghapusan *focus ring* pada area ketik kertas A4 agar tampil bersih seperti MS Word / Google Docs.

### Fitur Utama

- **Tampilan Ribbon & Dark Mode:** Ribbon bergaya MS Word (mode klasik & ringkas 1 baris), menu klik kanan kontekstual, 5 palet warna, plus Light/Dark Mode.
- **Edit Gambar & Media di Kertas:** Drag bebas, 8 titik resize, putar, crop, dan mode *Wrap Text* langsung di kanvas A4.
- **Ilustrasi & Diagram:** Galeri Shapes SVG (termasuk Flowchart & *Drawing Canvas*), SmartArt (27 layout), Chart dengan mini spreadsheet, rumus Equation, hingga TTD Digital (eSignature).
- **Alat Akademik & Produktivitas:** Metadata otomatis (Cover, Bab, Sub-bab, Daftar Isi), Sitasi & Daftar Pustaka (APA 7th, IEEE, Chicago, Harvard, MLA), Footnote/Endnote, Mail Merge, Track Changes, Komentar, PUEBI check, Penggaris cm interaktif, Split View, dan Focus Mode.

### Keterbatasan Saat Ini (Known Issues) & Roadmap

#### Keterbatasan Saat Ini
- **Inti Editor Native:** Inti editor teks masih menggunakan `contentEditable` / `execCommand` bawaan browser.
- **Round-Trip `.docx` Super Kompleks:** Dokumen dengan kombinasi tab stop bertumpuk dan auto-numbering bertingkat (`w:numPr`) yang kompleks belum 100% identik antara tampilan web dan Microsoft Word desktop.
- **Mode *Text Wrapping* Non-Kotak:** Mode *Wrap Text* *Tight* pada gambar di kanvas web masih berupa pendekatan berbasis CSS.
- **Pembatasan Perangkat Ponsel (`< 768px`):** Akses pada layar ponsel masih dibatasi khusus untuk tablet & komputer.
- **Batasan Alami Browser:** Perbedaan *font metrics* / substitusi font antar-sistem operasi dapat menyebabkan pergeseran *line wrap* ±2%–5% dibanding Microsoft Word desktop, dan editor web belum memiliki mesin auto-paginasi real-time ala MS Word (*widow/orphan control* atau pemecahan baris tabel otomatis lintas halaman saat mengetik).
- **Elemen OOXML Kompleks:** DrawingML floating shape kompleks, WordArt 3D, SmartArt native, dan persamaan OMML (`<m:oMath>`) belum 1:1.
- **Batasan `.doc` & `.pdf`:** Impor `.doc` biner lawas berfokus pada ekstraksi teks dan struktur dasar (paragraf, heading, tabel sederhana); `.pdf` hasil scan/gambar tanpa lapisan teks belum didukung karena belum tersedia OCR.
- **Bug itu aslinya gak beberapa aja, pasti banyak:** web ini tuh baru rilis pasti bugnya gak sedkit, maka dari itu pelan-pelan gue perbaiki bug dan keterbatasannya, ditambah web ini tuh gak bakal jadi 100 persen sempurna dan perfect, karna produk yang udah kita kenal aja kayak Microsoft Word, WPS office, Google Docs masih sering update untuk mencoba menyempurnakan, begitupun web ini.

#### Roadmap
- Migrasi inti editor dari `contentEditable`/`execCommand` ke arsitektur AST berbasis **TipTap / ProseMirror**.
- Peningkatan dukungan persamaan matematika native OMML (`<m:oMath>`) dan paginasi otomatis real-time.
- Dukungan antarmuka responsif untuk perangkat **Ponsel (`< 768px`)**.

### Catatan Jujur Soal AI

Biar transparan dari awal: proyek ini dibuat dengan bantuan AI, sekali lagi bantuan dan **bukan full AI**. Seluruh konsep, alur fitur, arah desain, uji coba dokumen nyata, serta audit dan verifikasi bug dilakukan secara manual. gini gini ya gue modal sendiri langganan **Google AI Pro** buat Antigravity.

### Arsitektur & Tech Stack

- **Arsitektur Hybrid (React + Native Editor):** Antarmuka dan kerangka aplikasi AwanDocs dibangun menggunakan **React, TypeScript, Vite, dan Tailwind CSS**, namun inti mesin editor teks di kertas A4 saat ini masih dibangun secara **vanilla/native** memanfaatkan API bawaan browser (`contentEditable` + `execCommand`) tanpa framework editor eksternal (sebelum rencana migrasi ke TipTap/ProseMirror di pembaruan mendatang).
- **Core Framework:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4
- **Dokumen & Konversi:** `docx` v9, `jszip`, `mammoth`, `cfb` (*lazy-load* `.doc`), `pdfjs-dist` (*lazy-load* `.pdf`), `file-saver`
- **UI & Penyimpanan:** `lucide-react`, IndexedDB (penyimpanan dokumen lokal), `localStorage` (preferensi)
- **Pengujian:** Node.js Test Runner + `tsx` (57 unit test otomatis)

### Struktur Proyek

```text
AwanDocs/
├── public/
│   └── logo.svg                         # Ikon & logo aplikasi AwanDocs
├── src/
│   ├── components/                      # Komponen UI utama editor
│   │   ├── ribbon/                      # Tab Ribbon bergaya MS Word (Beranda s.d. Bantuan)
│   │   │   ├── DesignGalleryPopovers.tsx # Galeri Visual Tab Desain (12 Document Themes & 10 Style Sets)
│   │   │   ├── HomeGalleryPopovers.tsx  # 6 Visual Preview Gallery Tab Beranda (Bullet, Numbering, Multilevel, Spacing, Borders, 16 Styles)
│   │   │   ├── HomeTab.tsx              # Clipboard, Font, Paragraf (split-button), Styles, Sunting, Akademik
│   │   │   ├── InsertTab.tsx            # Tabel, Gambar, Shapes, SmartArt, Chart, TTD, Persamaan
│   │   │   ├── DesignTab.tsx            # Tema dokumen, warna aksen, watermark, batas halaman
│   │   │   ├── LayoutTab.tsx            # Margin, orientasi, ukuran kertas, kolom, indentasi
│   │   │   ├── ReferencesTab.tsx        # Daftar Isi, catatan kaki, sitasi, caption, daftar otoritas
│   │   │   ├── MailingsTab.tsx          # Mail Merge, amplop, label, pratinjau penerima
│   │   │   ├── ReviewTab.tsx            # Cek ejaan PUEBI, Baca Lantang, Komentar, Lacak Perubahan
│   │   │   ├── ViewTab.tsx              # Mode tampilan, penggaris, zoom, split view, makro
│   │   │   ├── HelpTab.tsx              # Pintasan keyboard, tur panduan, catatan rilis, lapor bug
│   │   │   ├── RibbonControls.tsx       # Tombol, grup, preset tema/warna & tipe props Ribbon
│   │   │   └── RibbonPopovers.tsx       # Dropdown & popover melayang untuk menu Ribbon
│   │   ├── modals/                      # Dialog & layar penuh (lazy-loaded)
│   │   │   ├── BetaReleaseModal.tsx     # Popup pemberitahuan Beta & catatan rilis dari GitHub Releases API
│   │   │   ├── FormatPictureSidebar.tsx # Sidebar 4 tab Format Gambar (Garis, Efek, Ukuran/Posisi, Koreksi/Crop)
│   │   │   ├── FileBackstageView.tsx    # Halaman File (Beranda, 19 template, Buka .docx/.doc/.pdf, Simpan)
│   │   │   ├── AwanDocsOptionsModal.tsx # Pengaturan Opsi AwanDocs 10 kategori (tersimpan lokal)
│   │   │   ├── HelpCenterModals.tsx     # Pencarian pintasan, tur interaktif, rilis, lapor bug, Go To
│   │   │   ├── PageSetupModal.tsx       # Dialog pengaturan kertas, margin, kolom & sitasi
│   │   │   ├── RichFootnoteModal.tsx    # Editor catatan kaki kaya format (B/I/U/warna/font/link)
│   │   │   ├── RibbonToolsModals.tsx    # Batas halaman, impor BibTeX, aksesibilitas, bandingkan & kunci
│   │   │   ├── WordShapesCatalog.tsx    # Galeri Shapes SVG, Drawing Canvas & Freeform Scribble
│   │   │   ├── WordSmartArtModal.tsx    # Editor diagram SmartArt (27 layout)
│   │   │   ├── WordChartModal.tsx       # Editor grafik SVG dengan mini spreadsheet
│   │   │   ├── WordInsertBuilders.tsx   # Builder ikon vektor, video, rujuk silang & TTD digital
│   │   │   ├── CitationEquationModals.tsx # Modal sitasi APA/IEEE & editor rumus matematika
│   │   │   ├── WordDesktopModals.tsx    # Font/paragraf detail, gambar, tesaurus, makro, alat akademik
│   │   │   ├── WordFeatureModals.tsx    # Bookmark, caption, Mail Merge & pemeriksa ejaan PUEBI
│   │   │   └── Modals.tsx               # Modal tambah bab, pilih template, tabel, gambar & hyperlink
│   │   ├── A4PaperRenderer.tsx          # Kanvas A4 multi-section (kolom, continuous break, landscape, footnotes)
│   │   ├── AppModalsHost.tsx            # Wadah <Suspense> untuk seluruh modal lazy-loaded
│   │   ├── ColorPickerPopover.tsx       # Pemilih warna lengkap ala MS Word (Theme 10×6, Standard, Recent, HEX/RGB)
│   │   ├── EditorContextMenu.tsx        # Menu klik kanan kontekstual teks & media
│   │   ├── FindReplaceBar.tsx           # Bilah Cari & Ganti teks (Ctrl+F / Ctrl+H)
│   │   ├── HorizontalRuler.tsx          # Penggaris horizontal interaktif (margin, indent, tab stops)
│   │   ├── InteractiveMediaOverlay.tsx  # Overlay drag, resize 8 titik, putar & crop gambar/objek
│   │   ├── MiniSelectionToolbar.tsx     # Mini toolbar melayang saat teks diblok di kertas
│   │   ├── MobileUnsupportedScreen.tsx  # Layar pembatasan sementara untuk perangkat Ponsel (< 768px)
│   │   ├── PortalDropdown.tsx           # Dropdown portal universal (createPortal, z-50, clamp viewport, Esc/outside)
│   │   ├── ReviewCommentsPanel.tsx      # Panel kanan untuk catatan komentar revisi
│   │   ├── SplashScreen.tsx             # Halaman sampul pembuka Architectural Drafting Paper (murni CSS)
│   │   ├── StatusBar.tsx                # Status bar bawah (Go To Ctrl+G, statistik kata, bahasa & zoom)
│   │   ├── StructureDrawer.tsx          # Sidebar kiri navigasi Bab, Sub-bab & progres dokumen
│   │   ├── TableToolbar.tsx             # Toolbar melayang saat menyunting tabel di kertas
│   │   ├── TemplateFormCard.tsx         # Form Metadata Otomatis untuk cover & halaman depan
│   │   ├── TopAppBar.tsx                # Bilah judul atas, Undo/Redo, cari cepat (Alt+Q) & ekspor
│   │   ├── VerticalRuler.tsx            # Penggaris vertikal interaktif (margin atas & bawah)
│   │   └── WordRibbon.tsx               # Kerangka Ribbon 2–3 baris klasik & mode ringkas 1 baris
│   ├── data/
│   │   ├── designPalettes.ts            # 18 palet warna dokumen & 15 preset efek visual Tab Desain
│   │   ├── templates.ts                 # 19 template siap pakai (Skripsi, Makalah, CV, Invoice, dll.)
│   │   └── wordArtPresets.ts            # Preset WordArt & Quick Parts akademik
│   ├── hooks/                           # Custom React hooks untuk state & aksi editor
│   │   ├── useDocumentState.ts          # State dokumen aktif, autosave IndexedDB & struktur halaman
│   │   ├── useEditorActions.ts          # Handler formatting, Format Painter, Mail Merge & ekspor/impor
│   │   ├── useKeyboardShortcuts.ts      # Pintasan keyboard penuh bergaya MS Word Desktop
│   │   ├── useModalManager.ts           # State buka/tutup seluruh modal & panel secara terpusat
│   │   ├── useQuickCommands.ts          # Daftar perintah untuk pencarian cepat & menu klik kanan
│   │   └── useUndoRedo.ts               # Riwayat Undo/Redo dokumen
│   ├── i18n/                            # Sistem lokalisasi antarmuka instan (ID ↔ EN)
│   │   ├── dictionaries/                # Kamus translasi modular (core, ribbon, modals, builders, actions)
│   │   ├── index.tsx                    # I18nProvider, hook useI18n & persistensi localStorage
│   │   ├── translations.ts              # Penggabung kamus dengan validasi paritas key TypeScript
│   │   └── types.ts                     # Tipe bahasa UI & parameter interpolasi
│   ├── types/
│   │   └── document.ts                  # Definisi tipe TypeScript (dokumen, pageSetupOverride, dll.)
│   ├── utils/                           # Mesin impor/ekspor, logika inti & unit test
│   │   ├── appOptions.ts                # Penyimpanan preferensi Opsi AwanDocs (localStorage)
│   │   ├── docLegacyImporter.ts         # Importer .doc legacy lazy-load (DOCX/RTF/HTML/OLE2 via cfb)
│   │   ├── documentImporter.ts          # Parser OOXML .docx generik & router impor .doc/.pdf/.md/.txt/.json
│   │   ├── documentLogic.ts             # Penomoran halaman Romawi/Arab, Daftar Isi, sitasi & PUEBI
│   │   ├── documentStorage.ts           # Penyimpanan multi-dokumen lokal berbasis IndexedDB
│   │   ├── docxExporter.ts              # Generator .docx multi-section, rich footnotes, bookmarks & wp:anchor
│   │   ├── ooxmlTabLayout.ts            # Engine layout WYSIWYG untuk tab stops & leaders (dot/hyphen/underscore/heavy)
│   │   ├── ooxmlUnits.ts                # Konversi satuan terpusat ECMA-376 (EMU, twips, pt, px, cm)
│   │   ├── pasteSanitizer.ts            # Pembersih format tempelan dari PDF/web (Smart Paste)
│   │   ├── pdfImporter.ts               # Konverter .pdf client-side lazy-load (pdfjs-dist + worker Vite)
│   │   ├── releaseService.ts            # Sinkronisasi versi & catatan rilis GitHub Releases API (useGitHubRelease)
│   │   ├── richFootnoteAndBookmark.ts   # Helper sanitasi rich footnotes & ekstraksi target bookmark/heading
│   │   ├── documentLogic.test.ts        # Unit test penomoran, TOC, sitasi & struktur dokumen
│   │   ├── docxRoundtrip.test.ts        # Unit test audit XML roundtrip .docx (57 total test bersama suite lain)
│   │   └── legacyAndPdfImport.test.ts   # Unit test deteksi magic bytes .doc, RTF/HTML/binary & parser PDF
│   ├── App.tsx                          # Orkestrator layout utama editor & viewport guard (>= 768px)
│   ├── index.css                        # Styling Tailwind v4, tema warna, kertas A4 & transisi UI
│   └── main.tsx                         # Entry point aplikasi React
├── CHANGELOG.md                         # Riwayat perubahan lengkap tiap rilis AwanDocs
├── index.html                           # Template HTML utama Vite
├── package.json                         # Daftar dependensi & skrip npm (v3.0.0)
├── tsconfig.json                        # Konfigurasi TypeScript
├── vite.config.ts                       # Konfigurasi bundler & code-splitting Vite
└── LICENSE                              # Ketentuan lisensi pemakaian non-komersial
```

### Cara Menjalankan di Lokal

Pastikan sudah terpasang [Node.js](https://nodejs.org/) (v20+), lalu jalankan:

```bash
git clone https://github.com/gueawan/AwanDocs.git
cd AwanDocs
npm install
npm run dev
```

Menjalankan unit test:

```bash
# Unit test logika inti
npm test

# Seluruh rangkaian 57 unit test (logika inti, roundtrip OOXML .docx, .doc legacy, & .pdf)
npx tsx --test src/utils/documentLogic.test.ts src/utils/docxRoundtrip.test.ts src/utils/legacyAndPdfImport.test.ts
```

Build versi produksi:

```bash
npm run build
```

### Aturan Pakai & Lisensi

Cek detail lengkap di [`LICENSE`](./LICENSE):
- **Gratis untuk siapa saja** untuk keperluan pribadi, belajar, tugas, atau akademik.
- **Dilarang keras untuk keperluan komersial** (dijual ulang, dijadikan layanan berbayar, dll.).
- **Wajib mencantumkan kredit / IB (Inspired By)** ke **Awan (`@gueawan`)** apabila kode atau idenya digunakan ulang.

---

<a id="english"></a>

## 🇬🇧 English

### About AwanDocs (v3.0.0)

**AwanDocs** is a web-based academic document editor that runs **100% client-side in the browser with no backend server**. Documents stay locally in your browser's IndexedDB, supporting structured authoring from ready-to-use templates (theses, papers, reports, CVs, invoices, exams) as well as importing and converting **`.docx`**, **`.doc` (Word 97–2003 / RTF / HTML-as-DOC)**, and **`.pdf`** files.

> **Device Support Note:** AwanDocs is currently designed for **Tablets and Computers/Laptops (screen width >= 768px)** to keep A4 rulers, margins, and document layout accurate. Smaller mobile viewports (`< 768px`) display a dedicated notice screen with a quick copy-link action; responsive mobile phone support is planned for a future update.

### Why I made it ? 
Honestly, I built this because I felt like apps like Microsoft Word, Google Docs, and WPS Office are still missing something—templates. Specifically, stuff like papers, theses, lab reports, and so on. Sure, they have built-in templates, but hardly anyone actually uses them. That’s basically why I created Awandocs, to fix that.


### Two-Way Microsoft Word Compatibility

- **Native AwanDocs Documents (Create New / Built-In Templates):** Built on AwanDocs's clean native structure from the start so exported `.docx` files open cleanly in Microsoft Word without security prompts and roundtrip back smoothly.
- **External Documents (`.docx`, `.doc`, `.pdf`):**
  - **`.docx`:** Powered by a generic OOXML parser (`word/document.xml`, `word/styles.xml`, `word/numbering.xml`, `word/footnotes.xml`) to preserve structure, margins, columns, indentation, tab stops, tables, images, and footnotes.
  - **`.doc` (Legacy):** Automatic magic-byte detection handles renamed `.docx`, RTF, HTML/MHTML, and genuine binary Word 97–2003 `.doc` files (FIB + Piece Table) via lazy-loaded `cfb`.
  - **`.pdf`:** Converts text-layered PDF files into editable documents ready to export to `.docx` using lazy-loaded `pdfjs-dist` with a local Vite-bundled worker (zero CORS errors).

### What's New & Fixed in v3.0.0 (Changelog)

#### What's New
- **Full Instant UI Localization (ID ↔ EN) + `Auto` Browser Mode:** Reload-free language switching across the entire UI, with **`Auto`** as the default mode that automatically follows `navigator.language` and saves preferences to `localStorage`.
- **MS Word-Style Visual Preview Galleries (Home & Design Tabs):**
  - **Home Tab:** *Bullet Library*, *Numbering Library*, *Multilevel List Library*, *Line & Paragraph Spacing*, *Borders Dropdown*, and *Styles Gallery* (16 live-preview cards).
  - **Design Tab:** 12 *Document Themes*, 10 *Style Sets*, **18 Document Color Palettes** + **Customize Colors...** modal, and **15 Document Effects** (4-column visual gallery applying real shadow, border, bevel, glow, glass, gloss, and reflection styles to shapes, framed images, text boxes, and tables).
- **12 3-Tone UI Theme Palettes & Unified `<ColorPickerPopover />`:** 12 harmonious 3-tone UI palettes (Light & Dark Mode) and a full MS Word-style Color Picker (*10×6 Theme Colors*, *Standard Colors*, *Recent Colors*, *No Color/Automatic*, and *More Colors...* HEX/RGB).
- **OOXML Fidelity Phase 3 (2-Way `.docx`):** *Rich Footnotes* (selection-preserving insertion & 2-way click navigation with highlight pulse), *Internal Bookmarks & Anchor Links* (`w:bookmarkStart`/`End` & `w:hyperlink w:anchor`), and *Floating Images* (`wp:anchor`).
- **4-Tab Format Picture Sidebar & Functional Image Context Menu (*Zoom-Aware*):** 1:1 Pointer-Events free drag, zoom-exact selection box, 100% functional image right-click context menu, and collapsible 4-tab **Format Picture** panel (*Border & Line, Effects, Size & Position, Picture Corrections + Crop*) synced to DrawingML `.docx` export.
- **Editor Paper Display Toggles:** *Editor Focus Outline* (default `OFF`) and *Line Between Columns* (synced with `<w:cols w:sep>`).
- **Splash Screen & GitHub-Synced Beta Notice:** Lightweight CSS *Architectural Drafting Paper* splash screen and Beta Notice & Release Notes modal dynamically synced to the GitHub Releases API (with `package.json` fallback, including in **File → Account**).

#### Improvements & Fixes
- **Universal OOXML Round-Trip & WYSIWYG Tab Stops:** Preservation of `w:tabs`/`w:leader`, imported document style isolation, centralized ECMA-376 unit conversions (`EMU`/`twips`/`pt`), breaks & `sectPr` preservation, symmetric `w:firstLine` vs `w:hanging` mapping, native hyperlink colors, and on-canvas visual tab stops & dot leaders.
- **Universal List Indentation Fix:** Fixed overlapping list numbers and duplicate indentation on `w:numPr` + `w:ind`.
- **Global `z-index` Layering, Portals & Zero Nested Scrollbars:** Rendered all Popovers, Dropdowns, Context Menus, and Modals via React `createPortal` so rulers and image handles never bleed over menus, and eliminated nested scrollbars across all panels.
- **Terminology Consistency:** Standardized Indonesian "HP" terminology to "Ponsel" across UI and documentation.

### What's New & Fixed in v2.0.5 (Changelog)

#### New Features
- **6 MS Word-Style Visual Preview Galleries on the Home Tab:**
  - **Bullet Library (Split-Button):** *Recently Used* section (`localStorage`) + visual preview *Bullet Library* grid (`None`, `●`, `○`, `■`, `❖`, `➢`, `✓`), *Change List Level* actions, and *Define New Bullet...* custom symbol picker synced to OOXML `word/numbering.xml`.
  - **Numbering Library (Split-Button):** 8 visual numbering cards (`None`, `1. 2. 3.`, `1) 2) 3)`, `I. II. III.`, `A. B. C.`, `a) b) c)`, `a. b. c.`, `i. ii. iii.`), *Change List Level*, and *Set Numbering Value...* (`start` synced to OOXML).
  - **Multilevel List Library (Split-Button):** 6 tiered preview cards (`None`, `1) / a) / i)`, `1. / 1.1. / 1.1.1.`, symbols `❖ / ➢ / ▪`, `Article I / Section 1.01`, and `1 Heading 1 / 1.1`) with `Tab` / `Shift+Tab` nested indentation support.
  - **Line & Paragraph Spacing:** Quick presets (`1.0`, `1.15`, `1.5`, `2.0`, `2.5`, `3.0`) with active checkmark, *Add/Remove Space Before & After Paragraph* toggles, and *Line Spacing Options...* shortcut.
  - **Borders Dropdown (16×16 Mini SVG Icons):** Complete side/box/grid menu (*Bottom, Top, Left, Right, No Border, All, Outside, Inside, Inside Horizontal, Inside Vertical*) for both paragraphs and table cells, *Horizontal Line* insertion (`<hr>` exported to OOXML bottom border), and *View Gridlines* toggle.
  - **Styles Gallery (16 Live-Preview Cards):** 4-column gallery of 16 MS Word styles (*Normal, No Spacing, Heading 1, Heading 2, Title, Subtitle, Subtle/Standard/Intense Emphasis, Strong, Quote, Intense Quote, Subtle/Intense Reference, Book Title, List Paragraph*) + *Clear Formatting* footer action.
- **Design Tab Visual Galleries (12 Document Themes & 10 Style Sets):**
  - **Document Themes:** 4-column miniature `Aa` + 6-swatch color palette gallery (*Office, Facet, Gallery, Integral, Ion, Organic, Retrospect, Slice, Wisp, Banded, Basis, Berlin*) that updates A4 paper typography and accent variables without changing the editor UI theme.
  - **Document Formatting / Style Sets:** Expandable Ribbon strip + popover grid of 10 presets (*Academic/Default, Basic Elegant/Simple/Stylish, Black & White Classic, Casual, Centered, Lines Distinctive, Minimalist, Shaded*) with one-click reset.
- **OOXML Fidelity Phase 3 (2-Way Import ↔ Edit ↔ Export `.docx`):**
  - **Rich Footnotes (`word/footnotes.xml`):** Supports rich formatting inside footnotes (*Bold, Italic, Underline, Strikethrough, Superscript/Subscript, Font, Size, Color, Links*, and multi-paragraph content) with a dedicated formatting modal (`RichFootnoteModal`) and valid `FootnoteReference` export.
  - **Internal Bookmarks & Anchor Links (`w:bookmarkStart`/`End` & `w:hyperlink w:anchor`):** Manage bookmarks at cursor, insert internal links to document bookmarks or headings, smooth-scroll navigation in the editor, and clean `<w:hyperlink w:anchor>` export with zero bogus entries in `document.xml.rels`.
  - **Floating Images (`<wp:anchor>`):** Imports and exports DrawingML `<wp:anchor>` with strict ECMA-376 element ordering and unique `docPr` IDs, paired with an on-canvas *Layout Options* popover (*In Line, Square Left/Right, Top & Bottom, Behind Text, In Front of Text* + drag & X/Y offset controls).
- **Generic WYSIWYG Tab Stops & Leaders (`w:tabs`, `w:tab`, `w:leader`):**
  - Pure view-layer layout engine (`ooxmlTabLayout.ts`) computing visual `<span data-ooxml-tab>` widths from `w:pos` (twips → px) and alignment (`left`, `center`, `right`, `decimal`), rendering crisp visual leaders (`dot`, `middleDot`, `hyphen`, `underscore`, `heavy`) on the A4 canvas without mutating exported `<w:tab/>` or `<w:tabs>` XML.
- **2 Editor Paper Display Toggles (On/Off + Full ID ↔ EN i18n):**
  - **Editor Focus Outline:** Defaults to `OFF` for a clean MS Word / Google Docs canvas; persisted in `localStorage` and toggleable from **Options → Display** and **View Tab → Show**.
  - **Line Between Columns:** Toggle the vertical divider line on 2- or 3-column layouts from **Layout → Columns**, **Page Setup**, **View Tab → Show**, or **Options → Display**, fully synced two-way with OOXML `<w:cols w:sep>` on `.docx` export/import.

#### Bug Fixes
- **Universal OOXML Round-Trip & Style Isolation:** Centralized ECMA-376 unit conversions (`ooxmlUnits.ts`), isolated imported document styles (`docDefaults → pStyle → rStyle → inline rPr`) so editor defaults/themes never overwrite imported documents, and preserved breaks, `sectPr` (`pgNumType` Roman/Decimal, columns, paper size), native lists (`w:numPr`), and complex tables (`tblGrid`, `tcW`, `vMerge`/`gridSpan`, `tblCellMar`, `tblBorders`).
- **Symmetric Indentation Mapping (`w:ind` <-> CSS):** Enforced ECMA-376 §17.3.1.12 mutual exclusivity between `w:firstLine` and `w:hanging`, switched imported indent CSS to lossless `pt` units, and prevented `firstLine` or normal paragraphs from accidentally turning into `w:hanging` on export.
- **Native `w:hyperlink` Styling Preservation:** Respected the full native color & underline cascade (`styles.xml → pStyle → rStyle → inline rPr`) for both internal and external hyperlinks without forcing blue `#0B57D0` or `underline` in the editor or exporter.
- **Fixed Ruler Layering (`z-index`) Bleeding Over Dropdowns:** Standardized the app-wide `z-index` hierarchy (`z-0`–`z-[80]`), isolated `<main>` stacking context, lowered horizontal ruler indent handles to `z-20`, and portalized all `TopAppBar` (Theme, Export, Quick Search) and `StatusBar` (Stats, Language) popovers via `PortalDropdown` (`createPortal` to `document.body` at `z-50`) with viewport clamping and automatic close on click outside / `Esc`.
- **Workspace UI, Dark Mode, i18n, & Listener Stability Audit:** Enforced mutual exclusion on StatusBar popovers, improved Dark Mode color swatch border contrast (including *Graphite Mono*), added unmount cleanup for ruler drag listeners and `requestAnimationFrame`, and localized remaining hardcoded ruler tooltips and Page Break toast strings.

### What's New & Fixed in v2.0.0 (Changelog)

- **Zero MS Word Security Warnings:** Removed `updateFields: true` from `word/settings.xml` and avoided raw `TOC`/`PAGEREF`/`HYPERLINK` field codes (TOC uses clean right tab stops + dot leaders with native `<w:tab/>`, links use standard `ExternalHyperlink` relationships).
- **Native OOXML Footnotes:** Parses `word/footnotes.xml` into a dedicated bottom-of-page footnote area and exports native OOXML `FootnoteReferenceRun` + `footnotes` (never leaking footnote text mid-paragraph or injecting `[1]` brackets).
- **Image, Spacing, & Typography Fidelity:** Reads exact EMU image dimensions (`wp:extent`) and binary natural PNG/JPEG/WebP aspect ratios (removing the hardcoded `0.62` ratio guess), preserves blank spacer paragraphs (`<w:p/>`), roundtrips `<w:tabs>` across paragraphs/lists/table cells, and inherits spacing (`w:after=0`, dominant auto `w:line`, `w:lineRule="exact"`) and font sizes (`w:sz`) from `word/styles.xml`.
- **Multi-Section Layout (`pageSetupOverride`) & Custom Auto-Numbering:** Supports mixed 1-column and multi-column sections on the same page via continuous section breaks (`<w:type w:val="continuous"/>`), mixed Portrait & Landscape sections with independent margins, and custom numbering formats (`I.`, `A.`, `[1]`, multi-level lists, and deduplicated bullets).
- **Imported Table, Heading, & Structure Integrity:** Captures tables inside `<w:txbxContent>` textboxes and floating `<w:tblpPr>` frames, supports negative `<w:tblInd>` + `tblGrid` widths, `vertical-align: top`, explicit `<w:cantSplit/>`, preserves `<br>` inside 2-line headings, keeps isolated `"1."` paragraphs intact, normalizes stacked leading tabs, and preserves original section ordering and Tables of Contents without overwriting them.
- **New `.doc` & `.pdf` Import Support:** Added lazy-loaded client-side `.doc` (`cfb`) and `.pdf` (`pdfjs-dist`) converters integrated across file pickers, Drag & Drop, Backstage view, and loading indicators.
- **Full Instant UI Localization (ID ↔ EN) & Clean A4 Focus:** Fixed the UI language switcher end-to-end with instant, reload-free **Indonesian ↔ English** switching across all Ribbon tabs, modals, Backstage, sidebar, status bar, tooltips, toasts, and mobile notice screen (persisted in `localStorage` without altering user document content), plus removed the focus ring around the A4 typing area for a clean MS Word / Google Docs canvas.

### Key Features

- **Word-Style Ribbon & Dark Mode:** Multi-tab Ribbon (with a compact 1-row toggle), contextual right-click menu, 5 tonal palettes, and Light/Dark Mode.
- **On-Page Image & Media Editing:** Direct drag, 8-handle resize, rotation, cropping, and *Wrap Text* controls on the A4 canvas.
- **Illustrations & Diagrams:** SVG Shapes gallery (including Flowcharts & *Drawing Canvas*), SmartArt (27 layouts), SVG Charts with a mini spreadsheet, Math Equations, and Digital Signatures (eSignature).
- **Academic & Productivity Tools:** Auto Metadata (Covers, Chapters, Sub-chapters, TOC), Citations & Bibliography (APA 7th, IEEE, Chicago, Harvard, MLA), Footnotes/Endnotes, Mail Merge, Track Changes, Review Comments, spelling check, interactive cm Rulers, Split View, and Focus Mode.

### Known Limitations & Roadmap

#### Known Limitations
- **Native Browser Editing Core:** The text editor core still relies on native `contentEditable` / `execCommand`.
- **Complex `.docx` Round-Trip:** Highly complex `.docx` documents with stacked tab stops and multi-level `w:numPr` auto-numbering are not yet 100% identical between browser and desktop Microsoft Word.
- **Non-Rectangular Text Wrapping:** *Tight* image text wrapping on the web canvas remains a CSS approximation.
- **Phone Viewport Restriction (`< 768px`):** Access on mobile phone screens remains restricted in favor of tablets and desktops.
- **Natural Browser Boundaries:** Cross-OS font metric differences and font substitution can cause ~2%–5% line-wrap drift compared to desktop Microsoft Word, and the web editor does not yet have a real-time MS Word auto-pagination engine (*widow/orphan control* or live multi-page table splitting while typing).
- **Complex OOXML Elements:** Complex DrawingML floating shapes, 3D WordArt, native SmartArt, and OMML math equations (`<m:oMath>`) are not yet 1:1.
- **`.doc` & `.pdf` Boundaries:** Legacy binary `.doc` import focuses on clean text and core structure (paragraphs, headings, simple tables); scanned/image-only `.pdf` files without a text layer are not yet supported (no built-in OCR).
- **There aren't just a few bugs—there are definitely a ton:** Because the site just went live, running into bugs is inevitable, so I'm working through the fixes and limitations bit by bit. Also, it's never going to be 100% flawless. Even household names like Microsoft Word, WPS Office, and Google Docs are constantly updating to refine things—and this project is no different

#### Roadmap
- Migrate the editing core from `contentEditable`/`execCommand` to an AST-based editor using **TipTap / ProseMirror**.
- Expand native OMML math equation (`<m:oMath>`) support and real-time auto-pagination.
- Introduce responsive mobile phone support (`< 768px`).

### A Quick Note on AI

To be upfront: this project was built with AI assistance — **assisted, not blindly generated**. All concepts, UX flows, real-world document stress tests, architecture audits, and bug verifications were directed manually (self-funded with a personal **Google AI Pro / Antigravity** subscription).

### Architecture & Tech Stack

- **Hybrid Architecture (React + Native Editor):** While the AwanDocs UI and application framework are built with **React, TypeScript, Vite, and Tailwind CSS**, the core A4 text editor engine currently runs on **vanilla/native browser APIs** (`contentEditable` + `execCommand`) without an external rich-text editor framework (prior to the planned TipTap/ProseMirror AST migration in a future release).
- **Core Framework:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4
- **Document & Conversion:** `docx` v9, `jszip`, `mammoth`, `cfb` (lazy-loaded `.doc`), `pdfjs-dist` (lazy-loaded `.pdf`), `file-saver`
- **UI & Storage:** `lucide-react`, IndexedDB (local document storage), `localStorage` (options)
- **Testing:** Node.js Test Runner + `tsx` (57 automated unit tests)

### Project Structure

```text
AwanDocs/
├── public/
│   └── logo.svg                         # App icon and AwanDocs logo
├── src/
│   ├── components/                      # Core editor UI components
│   │   ├── ribbon/                      # MS Word-style Ribbon tabs (Home through Help)
│   │   │   ├── DesignGalleryPopovers.tsx # Design Tab Visual Galleries (12 Document Themes & 10 Style Sets)
│   │   │   ├── HomeGalleryPopovers.tsx  # 6 Home Tab Visual Preview Galleries (Bullets, Numbering, Multilevel, Spacing, Borders, 16 Styles)
│   │   │   ├── HomeTab.tsx              # Clipboard, Font, Paragraph (split-buttons), Styles, Editing, Academic
│   │   │   ├── InsertTab.tsx            # Tables, Images, Shapes, SmartArt, Charts, eSignature, Math
│   │   │   ├── DesignTab.tsx            # Document themes, accent colors, watermarks, page borders
│   │   │   ├── LayoutTab.tsx            # Margins, orientation, paper size, columns, indentation
│   │   │   ├── ReferencesTab.tsx        # Table of Contents, footnotes, citations, captions, TOA
│   │   │   ├── MailingsTab.tsx          # Mail Merge, envelopes, labels, recipient preview
│   │   │   ├── ReviewTab.tsx            # Spell/PUEBI check, Read Aloud, Comments, Track Changes
│   │   │   ├── ViewTab.tsx              # View modes, rulers, zoom, split view, macros
│   │   │   ├── HelpTab.tsx              # Keyboard shortcuts, interactive tour, release notes, bug report
│   │   │   ├── RibbonControls.tsx       # Shared Ribbon buttons, groups, color/theme presets & types
│   │   │   └── RibbonPopovers.tsx       # Floating portal popovers for Ribbon menus
│   │   ├── modals/                      # Dialogs & full-screen overlays (lazy-loaded)
│   │   │   ├── BetaReleaseModal.tsx     # Beta notice & live GitHub Releases notes modal
│   │   │   ├── FormatPictureSidebar.tsx # 4-tab Format Picture sidebar (Border, Effects, Size/Position, Corrections/Crop)
│   │   │   ├── FileBackstageView.tsx    # Full-screen File view (Home, 19 templates, Open .docx/.doc/.pdf, Save)
│   │   │   ├── AwanDocsOptionsModal.tsx # 10-category persistent AwanDocs Options dialog
│   │   │   ├── HelpCenterModals.tsx     # Searchable shortcuts, 4-step tour, changelog, bug report, Go To
│   │   │   ├── PageSetupModal.tsx       # Paper size, margins, columns & citation style modal
│   │   │   ├── RichFootnoteModal.tsx    # Rich footnote editor modal (B/I/U/color/font/links)
│   │   │   ├── RibbonToolsModals.tsx    # Page borders, BibTeX import, accessibility, compare & protect
│   │   │   ├── WordShapesCatalog.tsx    # SVG Shapes gallery, Drawing Canvas & Freeform Scribble
│   │   │   ├── WordSmartArtModal.tsx    # SmartArt diagram builder (27 layouts)
│   │   │   ├── WordChartModal.tsx       # SVG Chart builder with a mini spreadsheet
│   │   │   ├── WordInsertBuilders.tsx   # Vector icons, online video, cross-reference & eSignature
│   │   │   ├── CitationEquationModals.tsx # APA/IEEE citation manager & equation editor
│   │   │   ├── WordDesktopModals.tsx    # Detailed font/paragraph, picture tools, thesaurus & macros
│   │   │   ├── WordFeatureModals.tsx    # Bookmarks, captions, Mail Merge & spelling checker
│   │   │   └── Modals.tsx               # Add chapter, template picker, table, image & hyperlink modals
│   │   ├── A4PaperRenderer.tsx          # Multi-section A4 sheet (columns, continuous breaks, landscape, footnotes)
│   │   ├── AppModalsHost.tsx            # Centralized <Suspense> host for lazy-loaded modals
│   │   ├── ColorPickerPopover.tsx       # Unified MS Word color picker (10×6 Theme, Standard, Recent, Custom HEX/RGB)
│   │   ├── EditorContextMenu.tsx        # Right-click contextual menu for text & media
│   │   ├── FindReplaceBar.tsx           # Find & Replace bar (Ctrl+F / Ctrl+H)
│   │   ├── HorizontalRuler.tsx          # Interactive horizontal ruler (margins, indents, tab stops)
│   │   ├── InteractiveMediaOverlay.tsx  # Drag, 8-handle resize, rotate & crop media overlay
│   │   ├── MiniSelectionToolbar.tsx     # Floating selection toolbar above highlighted text
│   │   ├── MobileUnsupportedScreen.tsx  # Temporary notice screen for phone viewports (< 768px)
│   │   ├── PortalDropdown.tsx           # Shared portal dropdown (createPortal, z-50, viewport clamp, Esc/outside)
│   │   ├── ReviewCommentsPanel.tsx      # Right docked panel for review comments
│   │   ├── SplashScreen.tsx             # Pure CSS Architectural Drafting Paper opening splash screen
│   │   ├── StatusBar.tsx                # Interactive bottom bar (Go To Ctrl+G, word stats, language, zoom)
│   │   ├── StructureDrawer.tsx          # Left sidebar for chapters, sub-chapters & progress
│   │   ├── TableToolbar.tsx             # Floating toolbar when editing tables on paper
│   │   ├── TemplateFormCard.tsx         # Auto Metadata form for covers & front-matter pages
│   │   ├── TopAppBar.tsx                # Title bar, Undo/Redo, quick search (Alt+Q) & export menu
│   │   ├── VerticalRuler.tsx            # Interactive vertical ruler (top & bottom margins)
│   │   └── WordRibbon.tsx               # Classic 2–3 row Ribbon shell & compact 1-row toggle
│   ├── data/
│   │   ├── designPalettes.ts            # 18 MS Word document color palettes & 15 Design Tab effect presets
│   │   ├── templates.ts                 # 19 ready-to-use templates (Thesis, Papers, CV, Invoice, etc.)
│   │   └── wordArtPresets.ts            # WordArt & academic Quick Parts presets
│   ├── hooks/                           # Custom React hooks for editor state & behavior
│   │   ├── useDocumentState.ts          # Active document state, IndexedDB autosave & page layout
│   │   ├── useEditorActions.ts          # Formatting, Format Painter, Mail Merge & import/export actions
│   │   ├── useKeyboardShortcuts.ts      # Full desktop MS Word keyboard shortcut engine
│   │   ├── useModalManager.ts           # Centralized open/close state for all modals & panels
│   │   ├── useQuickCommands.ts          # Command list for quick search & right-click menu
│   │   └── useUndoRedo.ts               # Document Undo/Redo history stack
│   ├── i18n/                            # Instant bilingual UI localization engine (ID ↔ EN)
│   │   ├── dictionaries/                # Modular translation dictionaries (core, ribbon, modals, builders, actions)
│   │   ├── index.tsx                    # I18nProvider, useI18n hook & localStorage persistence
│   │   ├── translations.ts              # Merged dictionary with compile-time TypeScript key parity
│   │   └── types.ts                     # UI language & interpolation parameter types
│   ├── types/
│   │   └── document.ts                  # TypeScript interfaces (documents, pageSetupOverride, etc.)
│   ├── utils/                           # Import/export engines, core logic & unit tests
│   │   ├── appOptions.ts                # Persistent AwanDocs Options helpers (localStorage)
│   │   ├── docLegacyImporter.ts         # Lazy-loaded legacy .doc importer (DOCX/RTF/HTML/OLE2 via cfb)
│   │   ├── documentImporter.ts          # Generic OOXML .docx parser & router for .doc/.pdf/.md/.txt/.json
│   │   ├── documentLogic.ts             # Roman/Arabic page numbering, TOC, citations & spelling scan
│   │   ├── documentStorage.ts           # Local multi-document IndexedDB persistence
│   │   ├── docxExporter.ts              # Multi-section .docx exporter, rich footnotes, bookmarks & wp:anchor
│   │   ├── ooxmlTabLayout.ts            # Generic WYSIWYG layout engine for tab stops & leaders (dot/hyphen/underscore/heavy)
│   │   ├── ooxmlUnits.ts                # Centralized ECMA-376 unit conversions (EMU, twips, pt, px, cm)
│   │   ├── pasteSanitizer.ts            # Smart Paste cleaner for PDF/web clipboard content
│   │   ├── pdfImporter.ts               # Lazy-loaded client-side .pdf converter (pdfjs-dist + Vite worker)
│   │   ├── releaseService.ts            # Centralized GitHub Releases API sync & version hook (useGitHubRelease)
│   │   ├── richFootnoteAndBookmark.ts   # Rich footnote HTML sanitizer & bookmark/heading target extraction
│   │   ├── documentLogic.test.ts        # Unit tests for pagination, TOC, citations & structure
│   │   ├── docxRoundtrip.test.ts        # XML roundtrip integration tests for .docx fidelity (57 total tests across suites)
│   │   └── legacyAndPdfImport.test.ts   # Unit tests for .doc magic bytes, RTF/HTML/binary & PDF layout
│   ├── App.tsx                          # Main workspace layout orchestrator & viewport guard (>= 768px)
│   ├── index.css                        # Tailwind v4 styles, color themes, A4 paper & UI motion
│   └── main.tsx                         # React application entry point
├── CHANGELOG.md                         # Full release history for AwanDocs
├── index.html                           # Vite root HTML template
├── package.json                         # Dependencies & npm scripts (v3.0.0)
├── tsconfig.json                        # TypeScript configuration
├── vite.config.ts                       # Vite bundler & chunk-splitting config
└── LICENSE                              # Non-commercial license terms
```

### Run Locally

Make sure [Node.js](https://nodejs.org/) (v20+) is installed, then run:

```bash
git clone https://github.com/gueawan/AwanDocs.git
cd AwanDocs
npm install
npm run dev
```

Run unit tests:

```bash
# Core logic tests
npm test

# Full 57-test suite (core logic, OOXML .docx roundtrip, legacy .doc, & .pdf)
npx tsx --test src/utils/documentLogic.test.ts src/utils/docxRoundtrip.test.ts src/utils/legacyAndPdfImport.test.ts
```

Build for production:

```bash
npm run build
```

### License & Usage Terms

See [`LICENSE`](./LICENSE) for full details:
- **Free for everyone** for personal, learning, or academic use.
- **Strictly non-commercial** (no resale, paid hosting, or commercial monetization).
- **Credit / IB (Inspired By) is required:** please credit **Awan (`@gueawan`)** if you reuse or adapt this project.
