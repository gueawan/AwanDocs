# Changelog

Seluruh perubahan penting pada **AwanDocs** dicatat di dokumen ini.

---

## [3.0.0] - 2026-12-09

### Fitur Baru (What's New)
- **Lokalisasi Antarmuka Penuh (ID ↔ EN) + Mode `Auto`:** Pengalih bahasa instan tanpa reload di seluruh antarmuka (Ribbon, modal, Backstage, sidebar, status bar, tooltip, toast, dan layar info Ponsel) dengan opsi default **`Auto (Browser)`** yang mendeteksi bahasa browser secara otomatis dan tersimpan di `localStorage`.
- **6 Visual Preview Gallery Tab Beranda (ala MS Word):**
  - *Bullet Library* (split-button + *Recently Used* + simbol kustom *Define New Bullet...*).
  - *Numbering Library* (8 kartu preview + *Set Numbering Value...*).
  - *Multilevel List Library* (6 kartu bertingkat + indentasi `Tab`/`Shift+Tab`).
  - *Line & Paragraph Spacing* (`1.0`–`3.0` + tambah/hapus spasi sebelum & sesudah paragraf).
  - *Borders Dropdown* (ikon SVG mini 16×16 untuk paragraf & sel tabel, *Horizontal Line*, dan *View Gridlines*).
  - *Styles Gallery* (16 kartu *live-preview* + *Clear Formatting*).
- **Galeri Visual Tab Desain Lengkap:**
  - **12 Document Themes** (kartu miniatur `Aa` + 6 *color swatches* terisolasi di kertas A4).
  - **10 Style Sets** (strip Ribbon yang dapat diperluas + reset bawaan).
  - **18 Palet Warna Dokumen** (6 *color swatches* per palet) + modal **Kustomisasi Warna** (*Primary Accent, Secondary Accent, Heading, Link*).
  - **15 Preset Efek Dokumen** (grid visual 4 kolom dengan preview lingkaran & panah yang menerapkan efek nyata *shadow, border, bevel, glow, glass, gloss,* dan *reflection* ke bentuk, gambar berbingkai, kotak teks, dan tabel).
- **12 Tema Warna UI 3-Tone & `<ColorPickerPopover />` Terpadu:** 12 palet warna antarmuka Light/Dark Mode (*Sage Olive, Graphite Mono, Lime, Ocean Blue, Emerald Green, Mint Teal, Sky Cyan, Royal Violet, Rose Pink, Crimson, Apricot Peach, Amber Gold*) serta pemilih warna seragam ala MS Word (*Theme Colors 10×6*, *Standard Colors*, *Recent Colors*, *No Color/Automatic*, dan *More Colors* HEX/RGB/Opacity).
- **OOXML Fidelity Tahap 3 (2 Arah Import ↔ Edit ↔ Export `.docx`):**
  - **Rich Footnotes (`word/footnotes.xml`):** Pemformatan kaya (B/I/U/Strike/Sup/Sub/Font/Ukuran/Warna/Link/multi-paragraf), penyisipan tanpa menimpa teks yang diblok, serta navigasi klik 2 arah dengan sorotan (*highlight pulse*).
  - **Internal Bookmarks & Anchor Links:** Kelola bookmark di kursor, sisip tautan internal ke Bookmark/Heading, scroll mulus di editor, dan ekspor `<w:hyperlink w:anchor>` bersih tanpa relasi palsu.
  - **Floating Images (`<wp:anchor>`):** Impor/ekspor DrawingML `<wp:anchor>` sesuai urutan skema ECMA-376, lengkap dengan *Layout Options* (*In Line, Square Left/Right, Tight, Top & Bottom, Behind Text, In Front of Text*).
- **Format Gambar 4 Tab & Context Menu Gambar Fungsional:**
  - Sidebar kanan *collapsible* **Format Gambar / Format Picture** 4 tab (**Garis & Isian**, **Efek** *Shadow/Reflection/Glow/Soft Edges/Rotasi/Flip/3D Tilt*, **Ukuran & Posisi** dengan *Lock Aspect Ratio*, dan **Koreksi Gambar** + **Crop** interaktif).
  - Context menu klik kanan gambar lengkap (*Cut, Copy, Duplicate, Delete, Change Picture, Bring to Front/Send to Back, Insert/Edit/Remove Link, Save as Picture, Insert Caption, Wrap Text, Alt Text, Size & Position, Format Picture*).
  - Ekspor DrawingML lengkap (`wp:anchor` `posOffset` EMU, `a:srcRect`, `a:ln`, `flipH`/`flipV`, `rot`, `wp:docPr descr`, dan `a:outerShdw`).
- **2 Toggle Tampilan Kertas Editor:** *Garis Fokus Area Ketik* (default `OFF`) dan *Garis Pemisah Kolom* (tersinkron 2 arah ke OOXML `<w:cols w:sep>`).
- **Splash Screen & Popup Beta Terhubung ke GitHub Releases:** Halaman sampul *Architectural Drafting Paper* ringan (murni CSS *micro dot-grid*), popup Beta + Catatan Rilis dinamis dari GitHub Releases API (`sessionStorage` cache + fallback otomatis dari `package.json`), serta sinkronisasi nomor versi global termasuk di **File → Akun**.

### Perbaikan & Peningkatan (Improvements & Fixes)
- **Universal OOXML Round-Trip & Isolasi Styling:** Standarisasi satuan ECMA-376 terpusat (`ooxmlUnits.ts`), isolasi style dokumen impor (`docDefaults → pStyle → rStyle → inline rPr`), preservasi breaks & `sectPr`, mapping indentasi simetris `w:firstLine` vs `w:hanging` (§17.3.1.12), serta preservasi warna & garis bawah asli `w:hyperlink`.
- **Rendering WYSIWYG Tab Stops & Leaders:** Perhitungan posisi/lebar visual `<span data-ooxml-tab>` dan tampilan garis pengisi (`dot`, `middleDot`, `hyphen`, `underscore`, `heavy`) di kanvas tanpa merusak XML ekspor.
- **Kotak Seleksi Gambar *Zoom-Aware* & Geser Bebas 1:1:** Memperbaiki pergeseran bounding box saat zoom ≠ 100%, mencegah *ghost-drag* browser, dan memportal popover tata letak gambar.
- **Perbaikan Layering `z-index`, Portal Global & Penghapusan Scrollbar Ganda:** Hierarki `z-index` seragam (`z-0` s.d. `z-[95]`), semua dropdown/popover/modal dirender via `createPortal` ke `document.body`, serta eliminasi seluruh scrollbar ganda (*nested scroll*) dan scrollbar tembus sudut `rounded-*`.
- **Perbaikan Indentasi List Menumpuk Teks:** Menghapus `padding-left`/`margin-left` ganda dan `text-indent` negatif pada `<li>` agar angka/bullet tidak lagi menabrak teks.
- **Penyeragaman Istilah UI:** Mengganti istilah "HP" menjadi "Ponsel" di seluruh antarmuka dan dokumentasi Bahasa Indonesia.

### Keterbatasan yang Masih Ada (Known Issues)
- Inti mesin editor masih menggunakan `contentEditable` / `execCommand` native browser (sebelum rencana migrasi ke TipTap/ProseMirror).
- Round-trip `.docx` yang sangat kompleks (tab stop bertumpuk & auto-numbering bertingkat `w:numPr`) belum 100% identik antara tampilan web dan Microsoft Word desktop.
- Mode *text wrapping* non-kotak (*Tight*) masih menggunakan pendekatan CSS.
- Akses perangkat **Ponsel (`< 768px`)** masih dibatasi khusus layar Tablet dan Komputer.

---

## [2.0.5] - 2026-12-08

- Menambahkan 6 Visual Preview Gallery Tab Beranda, 12 Document Themes & 10 Style Sets Tab Desain, toggle Garis Fokus Area Ketik & Garis Pemisah Kolom, serta perbaikan layering `z-index` penggaris dan lokalisasi antarmuka ID ↔ EN.

---

## [2.0.0] - 2026-12-06

- Menghapus dialog peringatan keamanan MS Word (`updateFields` & raw field codes), menambahkan native OOXML footnotes, presisi gambar EMU & rasio asli, multi-section layout (`pageSetupOverride`), serta konverter `.doc` legacy (`cfb`) dan `.pdf` (`pdfjs-dist`) *client-side*.
