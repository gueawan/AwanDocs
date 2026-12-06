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

Biar transparan dari awal: proyek ini memang dibuat dengan bantuan AI, sekali lagi bantuan dan **bukan full AI**. Untuk semua ide, alur fitur, revisi tampilan, sampai ngecek dan ngebenerin bug tetap harus saya sendiri yang mengecek manual, ya walaupun gitu sama modal sendiri langganan **Google AI Pro** sendiri, hehe.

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
