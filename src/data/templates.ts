import {
  AwanDocument,
  BibliographyItem,
  DocMetadata,
  DocSection,
  PageSetupConfig,
  TemplateKind,
  TemplatePresetInfo,
} from '../types/document';
import { DEFAULT_MAIL_MERGE_RECIPIENTS } from '../utils/documentLogic';

export const TEMPLATE_PRESETS: TemplatePresetInfo[] = [
  {
    id: 'skripsi',
    name: 'Skripsi / Tugas Akhir Lengkap',
    subtitle: 'Standar Akademik Universitas',
    chapterCountLabel: 'Cover + 8 Halaman Depan + 5 Bab',
    description:
      'Struktur skripsi lengkap meliputi Cover, Lembar Persetujuan, Pengesahan, Abstrak ID/EN, Kata Pengantar, Daftar Isi/Gambar/Tabel otomatis, BAB I sampai BAB V, serta Daftar Pustaka.',
  },
  {
    id: 'proposal',
    name: 'Proposal Skripsi',
    subtitle: 'Pengajuan Judul & Seminar Proposal',
    chapterCountLabel: 'Cover + Persetujuan + 3 Bab',
    description:
      'Format proposal penelitian resmi mencakup Cover, Lembar Persetujuan, Daftar Isi otomatis, BAB I Pendahuluan, BAB II Tinjauan Pustaka, BAB III Metodologi Penelitian, dan Daftar Pustaka.',
  },
  {
    id: 'makalah',
    name: 'Makalah Kuliah',
    subtitle: 'Tugas Kuliah & Seminar',
    chapterCountLabel: 'Cover + Kata Pengantar + 3 Bab',
    description:
      'Format makalah ringkas dengan margin 3-3-3-3 cm, Kata Pengantar, Daftar Isi otomatis, Pendahuluan, Pembahasan, Penutup, dan Daftar Pustaka.',
  },
  {
    id: 'laporan',
    name: 'Laporan Praktikum / Kerja Praktik',
    subtitle: 'Dokumentasi Teknis & Lapangan',
    chapterCountLabel: 'Cover + Pengesahan + 4 Bab',
    description:
      'Struktur laporan kegiatan atau praktikum dengan fokus metode pelaksanaan, hasil pengamatan, analisis data tabel, serta kesimpulan.',
  },
  {
    id: 'soal_ujian',
    name: 'Naskah Soal Ujian (2 Kolom)',
    subtitle: 'UTS / UAS / PAS / Evaluasi Kelas',
    chapterCountLabel: 'Kop 1 Kolom + Soal 2 Kolom + Kunci',
    description:
      'Format naskah ujian siap cetak kertas F4 hemat margin 2 cm dengan Kop Instansi 1 kolom penuh, tabel identitas ujian, butir Pilihan Ganda & Uraian 2 kolom kiri-kanan, serta Kunci Jawaban.',
  },
  {
    id: 'kosong',
    name: 'Dokumen Kosong (Blank Word)',
    subtitle: 'Mulai Dari Nol',
    chapterCountLabel: '1 Halaman Kerja Bebas',
    description:
      'Kanvas dokumen bersih siap ketik tanpa isi contoh, cocok untuk menulis surat, esai bebas, artikel, atau menyusun struktur bab sendiri.',
  },
];

const SAMPLE_ARCH_DIAGRAM = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="190" viewBox="0 0 520 190">
    <rect width="520" height="190" fill="#ffffff"/>
    <rect x="20" y="54" width="132" height="74" rx="8" fill="#EDF2FA" stroke="#0B57D0" stroke-width="1.5"/>
    <text x="86" y="95" text-anchor="middle" font-family="Times New Roman, serif" font-size="13" font-weight="bold" fill="#041E49">Pengumpulan Data</text>
    <line x1="152" y1="91" x2="192" y2="91" stroke="#1F1F1F" stroke-width="1.5"/>
    <polygon points="192,86 202,91 192,96" fill="#1F1F1F"/>
    <rect x="202" y="54" width="132" height="74" rx="8" fill="#D3E3FD" stroke="#0B57D0" stroke-width="1.5"/>
    <text x="268" y="95" text-anchor="middle" font-family="Times New Roman, serif" font-size="13" font-weight="bold" fill="#041E49">Pemrosesan Sistem</text>
    <line x1="334" y1="91" x2="374" y2="91" stroke="#1F1F1F" stroke-width="1.5"/>
    <polygon points="374,86 384,91 374,96" fill="#1F1F1F"/>
    <rect x="384" y="54" width="116" height="74" rx="8" fill="#EDF2FA" stroke="#0B57D0" stroke-width="1.5"/>
    <text x="442" y="95" text-anchor="middle" font-family="Times New Roman, serif" font-size="13" font-weight="bold" fill="#041E49">Evaluasi Hasil</text>
    <text x="260" y="28" text-anchor="middle" font-family="Times New Roman, serif" font-size="13" font-weight="bold" fill="#1F1F1F">Kerangka Alur Arsitektur Sistem</text>
  </svg>`
)}`;

function createBaseMetadata(overrides: Partial<DocMetadata> = {}): DocMetadata {
  return {
    projectTitle: 'Skripsi Informatika - AwanDocs',
    documentTitle:
      'PERANCANGAN DAN IMPLEMENTASI SISTEM PENYUSUNAN DOKUMEN AKADEMIK TERSTRUKTUR BERBASIS WEB',
    documentType: 'SKRIPSI',
    purposeStatement:
      'Diajukan untuk Memenuhi Salah Satu Syarat Memperoleh Gelar Sarjana Komputer pada Program Studi Teknik Informatika',
    authorName: 'Raka Pratama Putra',
    nim: '210411100142',
    studyProgram: 'Program Studi Teknik Informatika',
    faculty: 'Fakultas Ilmu Komputer',
    university: 'Universitas Nusantara Teknologi',
    city: 'Yogyakarta',
    year: '2026',
    logoDataUrl: null,
    advisor1Name: 'Dr. Hendra Wijaya, M.Kom.',
    advisor1Nip: '197804122005011002',
    advisor2Name: 'Siti Rahmawati, S.Kom., M.Cs.',
    advisor2Nip: '198609212014042001',
    headOfProgramName: 'Dr. Budi Santoso, M.T.',
    headOfProgramNip: '197502182003121001',
    examiner1Name: 'Prof. Dr. Arif Hidayat, M.Sc.',
    examiner2Name: 'Dr. Nurul Aini, M.Kom.',
    deanName: 'Prof. Dr. Ir. Bambang Susilo, M.Eng.',
    deanNip: '196911031995031001',
    approvalDate: '15 Juni 2026',
    abstractKeywordsId: 'dokumen akademik, penulisan ilmiah, tata letak otomatis, aplikasi web',
    abstractKeywordsEn: 'academic document, scientific writing, automated layout, web application',
    ...overrides,
  };
}

function createBasePageSetup(overrides: Partial<PageSetupConfig> = {}): PageSetupConfig {
  return {
    paperSize: 'A4',
    orientation: 'portrait',
    margins: { top: 4, left: 4, bottom: 3, right: 3 },
    defaultFontFamily: 'Times New Roman',
    defaultFontSizePt: 12,
    defaultLineSpacing: 1.5,
    paragraphSpacingBeforePt: 0,
    paragraphSpacingAfterPt: 6,
    paragraphIndentLeftCm: 0,
    paragraphIndentRightCm: 0,
    pageNumberingScheme: 'academic',
    watermarkText: '',
    columns: 1,
    pageColor: 'white',
    pageBorder: 'none',
    docAccentColor: 'ocean',
    showLineNumbers: false,
    ...overrides,
  };
}

function createDefaultBibliography(): BibliographyItem[] {
  return [
    {
      id: 'bib-1',
      author: 'Sugiyono',
      year: '2022',
      title: 'Metode Penelitian Kuantitatif, Kualitatif, dan R&D',
      publisher: 'Alfabeta, Bandung',
    },
    {
      id: 'bib-2',
      author: 'Pressman, R. S., & Maxim, B. R.',
      year: '2020',
      title: 'Software Engineering: A Practitioner’s Approach (9th ed.)',
      publisher: 'McGraw-Hill Education, New York',
    },
    {
      id: 'bib-3',
      author: 'Sommerville, I.',
      year: '2021',
      title: 'Engineering Software Products: An Introduction to Modern Software Engineering',
      publisher: 'Pearson Education, London',
    },
  ];
}

function createSkripsiSections(): DocSection[] {
  return [
    {
      id: 'cover',
      title: 'HALAMAN SAMPUL (COVER)',
      kind: 'cover',
      region: 'cover',
      contentHtml: '',
      guideTip: 'Lengkapi judul, identitas penulis, dan institusi pada form di atas.',
      removable: false,
    },
    {
      id: 'lembar-persetujuan',
      title: 'LEMBAR PERSETUJUAN',
      kind: 'persetujuan',
      region: 'front',
      contentHtml: '',
      guideTip: 'Diisi dengan nama dosen pembimbing I, pembimbing II, dan Ketua Program Studi.',
      removable: true,
    },
    {
      id: 'lembar-pengesahan',
      title: 'LEMBAR PENGESAHAN',
      kind: 'pengesahan',
      region: 'front',
      contentHtml: '',
      guideTip: 'Memuat susunan dewan penguji dan pengesahan Dekan Fakultas.',
      removable: true,
    },
    {
      id: 'abstrak',
      title: 'ABSTRAK',
      kind: 'abstrak',
      region: 'front',
      contentHtml:
        '<p class="no-indent">Penyusunan dokumen akademik seperti skripsi dan laporan ilmiah sering menghadapi kendala konsistensi tata letak, penomoran halaman Romawi dan angka Arab, serta sinkronisasi daftar isi dan daftar pustaka. Penelitian ini merancang dan mengimplementasikan sistem penyusunan dokumen akademik terstruktur berbasis web yang mendukung pengaturan margin standar 4-4-3-3 cm, pembaruan otomatis indeks dokumen, serta ekspor langsung ke format DOCX dan PDF siap cetak.</p>',
      guideTip: 'Ringkas latar belakang, metode, dan hasil utama dalam 150 sampai 250 kata.',
      removable: true,
    },
    {
      id: 'abstract',
      title: 'ABSTRACT',
      kind: 'abstract',
      region: 'front',
      contentHtml:
        '<p class="no-indent">Preparing academic manuscripts such as undergraduate theses often involves repetitive formatting challenges, including margin alignment, mixed Roman and Arabic page numbering, and reference synchronization. This study designs and implements a structured web-based academic document authoring system with automated index generation, responsive page preview, and direct DOCX and print-ready PDF export.</p>',
      guideTip: 'Terjemahan bahasa Inggris dari Abstrak yang dicetak miring (italic).',
      removable: true,
    },
    {
      id: 'kata-pengantar',
      title: 'KATA PENGANTAR',
      kind: 'kata_pengantar',
      region: 'front',
      contentHtml:
        '<p>Puji syukur penulis panjatkan ke hadirat Tuhan Yang Maha Esa atas segala rahmat dan karunia-Nya sehingga naskah skripsi ini dapat diselesaikan dengan baik dan tepat waktu.</p><p>Penulis menyampaikan terima kasih kepada dosen pembimbing, penguji, keluarga, serta rekan-rekan yang telah memberikan arahan, masukan konstruktif, dan dukungan selama proses penyusunan karya ilmiah ini.</p>',
      guideTip: 'Sampaikan ucapan syukur dan terima kasih secara ringkas dan sopan.',
      removable: true,
    },
    {
      id: 'daftar-isi',
      title: 'DAFTAR ISI',
      kind: 'daftar_isi',
      region: 'front',
      contentHtml: '',
      guideTip: 'Daftar Isi diperbarui otomatis mengikuti struktur bab dan nomor halaman.',
      removable: false,
    },
    {
      id: 'daftar-gambar',
      title: 'DAFTAR GAMBAR',
      kind: 'daftar_gambar',
      region: 'front',
      contentHtml: '',
      guideTip: 'Setiap gambar yang memiliki caption otomatis terdaftar di halaman ini.',
      removable: true,
    },
    {
      id: 'daftar-tabel',
      title: 'DAFTAR TABEL',
      kind: 'daftar_tabel',
      region: 'front',
      contentHtml: '',
      guideTip: 'Setiap tabel yang memiliki judul tabel otomatis terdaftar di halaman ini.',
      removable: true,
    },
    {
      id: 'bab-1',
      title: 'BAB I PENDAHULUAN',
      kind: 'bab',
      region: 'body',
      contentHtml: '',
      guideTip: 'Bab pembuka yang menguraikan urgensi penelitian, rumusan masalah, dan tujuan.',
      removable: true,
    },
    {
      id: 'bab-1-1',
      title: '1.1 Latar Belakang',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-1',
      contentHtml:
        '<p>Penulisan karya tulis ilmiah menuntut kepatuhan terhadap pedoman format yang ketat, mulai dari ukuran kertas, batas tepi halaman, gaya sitasi, hingga struktur penomoran bab dan sub-bab. Kesalahan teknis pada tata letak sering menyita waktu mahasiswa pada tahap revisi akhir menjelang sidang <span class="inline-citation">(Sugiyono, 2022)</span>.</p><p>Pemanfaatan editor dokumen berbasis web yang menggabungkan kemudahan templat terstruktur dengan kebebasan penyuntingan langsung di atas kertas dapat mempercepat proses penyusunan naskah tanpa mengorbankan presisi cetak.</p>',
      guideTip: 'Jelaskan konteks masalah, kesenjangan yang ditemukan, dan alasan topik dipilih.',
      removable: true,
    },
    {
      id: 'bab-1-2',
      title: '1.2 Rumusan Masalah',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-1',
      contentHtml:
        '<p>Berdasarkan latar belakang yang telah diuraikan, rumusan masalah dalam penelitian ini adalah sebagai berikut:</p><ol><li>Bagaimana merancang arsitektur editor dokumen akademik berbasis web yang memisahkan metadata terstruktur dan konten naskah secara konsisten?</li><li>Bagaimana menerapkan penomoran halaman otomatis, pembaruan indeks gambar dan tabel, serta ekspor dokumen ke format DOCX siap cetak?</li></ol>',
      guideTip: 'Susun pertanyaan penelitian yang spesifik, terukur, dan selaras dengan tujuan.',
      removable: true,
    },
    {
      id: 'bab-1-3',
      title: '1.3 Batasan Masalah',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-1',
      contentHtml:
        '<p>Agar penelitian tetap terarah dan sesuai ruang lingkup, pembahasan difokuskan pada penyusunan dokumen akademik berbahasa Indonesia dan Inggris dengan ukuran kertas A4, F4, dan Letter, serta dukungan format sitasi APA 7th dan IEEE.</p>',
      guideTip: 'Tentukan ruang lingkup sistem dan hal-hal yang tidak dicakup penelitian.',
      removable: true,
    },
    {
      id: 'bab-1-4',
      title: '1.4 Tujuan Penelitian',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-1',
      contentHtml:
        '<p>Tujuan penelitian ini adalah menghasilkan aplikasi penyusun dokumen akademik yang membantu mahasiswa memformat naskah secara otomatis, mengurangi kesalahan penomoran, dan menyediakan luaran dokumen Word serta PDF yang rapi.</p>',
      guideTip: 'Pastikan setiap poin tujuan menjawab rumusan masalah secara langsung.',
      removable: true,
    },
    {
      id: 'bab-1-5',
      title: '1.5 Manfaat Penelitian',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-1',
      contentHtml:
        '<p>Hasil penelitian ini diharapkan memberikan manfaat praktis bagi mahasiswa dan dosen dalam mempercepat proses penulisan, peninjauan revisi, dan standardisasi format karya ilmiah di lingkungan perguruan tinggi.</p>',
      guideTip: 'Uraikan manfaat teoritis dan manfaat praktis bagi pengguna sasaran.',
      removable: true,
    },
    {
      id: 'bab-1-6',
      title: '1.6 Metodologi Singkat',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-1',
      contentHtml:
        '<p>Pengembangan sistem dilakukan melalui tahapan analisis kebutuhan pedoman skripsi, perancangan antarmuka berbasis komponen, implementasi editor dokumen, serta pengujian fungsional dan keterbacaan hasil cetak <span class="inline-citation">(Pressman, 2020)</span>.</p>',
      guideTip: 'Ringkas pendekatan penelitian dan tahapan pengembangan secara singkat.',
      removable: true,
    },
    {
      id: 'bab-1-7',
      title: '1.7 Sistematika Penulisan',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-1',
      contentHtml:
        '<p>Naskah skripsi ini dibagi menjadi lima bab utama, yakni Pendahuluan, Tinjauan Pustaka, Metodologi Penelitian, Hasil dan Pembahasan, serta Kesimpulan dan Saran.</p>',
      guideTip: 'Jelaskan ringkasan isi masing-masing bab secara berurutan.',
      removable: true,
    },
    {
      id: 'bab-2',
      title: 'BAB II TINJAUAN PUSTAKA',
      kind: 'bab',
      region: 'body',
      contentHtml: '',
      guideTip: 'Memuat landasan teori, penelitian terdahulu, dan kerangka pemikiran.',
      removable: true,
    },
    {
      id: 'bab-2-1',
      title: '2.1 Penelitian Terdahulu',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-2',
      contentHtml:
        '<p>Berbagai studi terdahulu menunjukkan bahwa penggunaan templat dokumen berbasis komponen mengurangi kesalahan tata letak secara signifikan dibandingkan penyuntingan manual dari halaman kosong <span class="inline-citation">(Sommerville, 2021)</span>.</p>',
      guideTip: 'Bandingkan studi sebelumnya dengan pendekatan yang Anda ajukan.',
      removable: true,
    },
    {
      id: 'bab-2-2',
      title: '2.2 Landasan Teori',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-2',
      contentHtml:
        '<p>Sistem pengolahan dokumen modern memisahkan representasi struktur logis dokumen dari tampilan visual halaman cetak. Pemisahan ini memudahkan pembaruan otomatis Daftar Isi, penomoran bab, serta ekspor ke beberapa format berkas sekaligus.</p>',
      guideTip: 'Paparkan konsep dan teori utama yang mendasari penelitian.',
      removable: true,
    },
    {
      id: 'bab-2-3',
      title: '2.3 Kerangka Pemikiran',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-2',
      contentHtml:
        `<p>Alur pemrosesan dokumen dari pengisian metadata hingga menghasilkan berkas siap cetak ditunjukkan pada gambar berikut.</p><figure class="academic-figure"><img src="${SAMPLE_ARCH_DIAGRAM}" alt="Gambar 2.1 Kerangka Alur Arsitektur Sistem" style="width:85%" /><figcaption>Gambar 2.1 Kerangka Alur Arsitektur Sistem</figcaption></figure>`,
      guideTip: 'Gambarkan alur logis hubungan antara masalah, metode, dan hasil yang diharapkan.',
      removable: true,
    },
    {
      id: 'bab-3',
      title: 'BAB III METODOLOGI PENELITIAN',
      kind: 'bab',
      region: 'body',
      contentHtml: '',
      guideTip: 'Jelaskan desain penelitian, tahapan kerja, dan parameter evaluasi.',
      removable: true,
    },
    {
      id: 'bab-3-1',
      title: '3.1 Tahapan Penelitian',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-3',
      contentHtml:
        '<p>Penelitian dilaksanakan dalam empat tahap terstruktur meliputi studi literatur pedoman tata tulis, perancangan struktur data dokumen, pembangunan editor antarmuka, dan verifikasi hasil ekspor.</p><p class="table-caption">Tabel 3.1 Rencana Tahapan dan Luaran Penelitian</p><table class="academic-table"><thead><tr><th>Tahap</th><th>Aktivitas Utama</th><th>Luaran</th></tr></thead><tbody><tr><td>1</td><td>Analisis pedoman penulisan akademik</td><td>Spesifikasi format halaman</td></tr><tr><td>2</td><td>Perancangan model data dan antarmuka</td><td>Prototipe editor dokumen</td></tr><tr><td>3</td><td>Implementasi dan pengujian ekspor</td><td>Aplikasi siap pakai</td></tr></tbody></table>',
      guideTip: 'Uraikan langkah kerja secara kronologis agar mudah direplikasi.',
      removable: true,
    },
    {
      id: 'bab-4',
      title: 'BAB IV HASIL DAN PEMBAHASAN',
      kind: 'bab',
      region: 'body',
      contentHtml: '',
      guideTip: 'Sajikan hasil pengujian sistem beserta analisis pembahasannya.',
      removable: true,
    },
    {
      id: 'bab-4-1',
      title: '4.1 Hasil Pengujian Fungsional',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-4',
      contentHtml:
        '<p>Pengujian dilakukan terhadap seluruh fitur inti termasuk penomoran halaman otomatis, penyisipan tabel dan gambar, serta ekspor dokumen ke Microsoft Word dan cetak PDF.</p><p class="table-caption">Tabel 4.1 Ringkasan Evaluasi Fitur Sistem</p><table class="academic-table"><thead><tr><th>Modul Uji</th><th>Skenario Pengujian</th><th>Status</th></tr></thead><tbody><tr><td>Daftar Isi Otomatis</td><td>Tambah dan ubah urutan bab</td><td>Berhasil</td></tr><tr><td>Penomoran Halaman</td><td>Romawi depan dan angka isi</td><td>Berhasil</td></tr><tr><td>Ekspor DOCX &amp; PDF</td><td>Verifikasi margin 4-4-3-3 cm</td><td>Berhasil</td></tr></tbody></table>',
      guideTip: 'Bahas temuan utama dan hubungkan kembali dengan rumusan masalah.',
      removable: true,
    },
    {
      id: 'bab-5',
      title: 'BAB V PENUTUP',
      kind: 'bab',
      region: 'body',
      contentHtml: '',
      guideTip: 'Rangkum kesimpulan penelitian dan berikan saran pengembangan lanjutan.',
      removable: true,
    },
    {
      id: 'bab-5-1',
      title: '5.1 Kesimpulan dan Saran',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-5',
      contentHtml:
        '<p>Sistem penyusunan dokumen akademik yang dibangun berhasil menyederhanakan proses pemformatan naskah ilmiah dengan menjaga kepatuhan terhadap margin, struktur bab, dan sinkronisasi indeks otomatis. Pengembangan selanjutnya dapat memperluas dukungan kolaborasi daring secara real-time.</p>',
      guideTip: 'Jawab rumusan masalah secara padat dan berikan saran konkret.',
      removable: true,
    },
    {
      id: 'daftar-pustaka',
      title: 'DAFTAR PUSTAKA',
      kind: 'daftar_pustaka',
      region: 'body',
      contentHtml: '',
      guideTip: 'Daftar Pustaka disusun otomatis berdasarkan referensi APA 7th atau IEEE.',
      removable: true,
    },
  ];
}

function createMakalahSections(): DocSection[] {
  return [
    {
      id: 'cover',
      title: 'HALAMAN SAMPUL (COVER)',
      kind: 'cover',
      region: 'cover',
      contentHtml: '',
      guideTip: 'Isi judul makalah, nama penyusun, dan mata kuliah atau program studi.',
      removable: false,
    },
    {
      id: 'kata-pengantar',
      title: 'KATA PENGANTAR',
      kind: 'kata_pengantar',
      region: 'front',
      contentHtml:
        '<p>Puji syukur penulis panjatkan atas tersusunnya makalah ini sebagai bagian dari tugas akademik. Semoga makalah ini dapat memberikan wawasan dan manfaat bagi pembaca.</p>',
      removable: true,
    },
    {
      id: 'daftar-isi',
      title: 'DAFTAR ISI',
      kind: 'daftar_isi',
      region: 'front',
      contentHtml: '',
      removable: false,
    },
    {
      id: 'bab-1',
      title: 'BAB I PENDAHULUAN',
      kind: 'bab',
      region: 'body',
      contentHtml: '',
      removable: true,
    },
    {
      id: 'bab-1-1',
      title: '1.1 Latar Belakang',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-1',
      contentHtml:
        '<p>Perkembangan teknologi digital mendorong efisiensi dalam penyusunan dan distribusi dokumen ilmiah di lingkungan pendidikan tinggi.</p>',
      removable: true,
    },
    {
      id: 'bab-1-2',
      title: '1.2 Rumusan Masalah & Tujuan',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-1',
      contentHtml:
        '<p>Makalah ini membahas konsep utama, tantangan penerapan, serta rekomendasi praktis terkait topik yang dikaji.</p>',
      removable: true,
    },
    {
      id: 'bab-2',
      title: 'BAB II PEMBAHASAN',
      kind: 'bab',
      region: 'body',
      contentHtml: '',
      removable: true,
    },
    {
      id: 'bab-2-1',
      title: '2.1 Analisis Topik Utama',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-2',
      contentHtml:
        '<p>Pembahasan disusun secara sistematis dengan dukungan referensi akademik terbaru untuk menjawab rumusan masalah secara komprehensif.</p>',
      removable: true,
    },
    {
      id: 'bab-3',
      title: 'BAB III PENUTUP',
      kind: 'bab',
      region: 'body',
      contentHtml: '',
      removable: true,
    },
    {
      id: 'bab-3-1',
      title: '3.1 Kesimpulan',
      kind: 'subbab',
      region: 'body',
      parentId: 'bab-3',
      contentHtml:
        '<p>Berdasarkan pembahasan di atas, dapat disimpulkan bahwa penerapan prinsip penulisan terstruktur meningkatkan kejelasan penyampaian gagasan ilmiah.</p>',
      removable: true,
    },
    {
      id: 'daftar-pustaka',
      title: 'DAFTAR PUSTAKA',
      kind: 'daftar_pustaka',
      region: 'body',
      contentHtml: '',
      removable: true,
    },
  ];
}

function createLaporanSections(): DocSection[] {
  return [
    {
      id: 'cover',
      title: 'HALAMAN SAMPUL (COVER)',
      kind: 'cover',
      region: 'cover',
      contentHtml: '',
      removable: false,
    },
    {
      id: 'lembar-pengesahan',
      title: 'LEMBAR PENGESAHAN',
      kind: 'pengesahan',
      region: 'front',
      contentHtml: '',
      removable: true,
    },
    {
      id: 'daftar-isi',
      title: 'DAFTAR ISI',
      kind: 'daftar_isi',
      region: 'front',
      contentHtml: '',
      removable: false,
    },
    {
      id: 'bab-1',
      title: 'BAB I PENDAHULUAN',
      kind: 'bab',
      region: 'body',
      contentHtml:
        '<p>Laporan ini mendokumentasikan pelaksanaan kegiatan praktikum, tujuan pengujian, serta peralatan yang digunakan selama sesi berlangsung.</p>',
      removable: true,
    },
    {
      id: 'bab-2',
      title: 'BAB II DASAR TEORI',
      kind: 'bab',
      region: 'body',
      contentHtml:
        '<p>Uraikan prinsip dasar, rumus, dan spesifikasi teknis yang menjadi acuan dalam percobaan atau kegiatan lapangan.</p>',
      removable: true,
    },
    {
      id: 'bab-3',
      title: 'BAB III PELAKSANAAN DAN HASIL',
      kind: 'bab',
      region: 'body',
      contentHtml:
        '<p>Catat langkah kerja aktual, data hasil pengukuran, serta temuan penting selama pelaksanaan kegiatan.</p>',
      removable: true,
    },
    {
      id: 'bab-4',
      title: 'BAB IV KESIMPULAN',
      kind: 'bab',
      region: 'body',
      contentHtml:
        '<p>Ringkas kesesuaian hasil pengamatan terhadap tujuan kegiatan dan berikan catatan evaluasi.</p>',
      removable: true,
    },
    {
      id: 'daftar-pustaka',
      title: 'DAFTAR PUSTAKA',
      kind: 'daftar_pustaka',
      region: 'body',
      contentHtml: '',
      removable: true,
    },
  ];
}

function createProposalSections(): DocSection[] {
  const skripsi = createSkripsiSections();
  const keepIds = new Set([
    'cover',
    'lembar-persetujuan',
    'daftar-isi',
    'bab-1',
    'bab-1-1',
    'bab-1-2',
    'bab-1-3',
    'bab-1-4',
    'bab-1-5',
    'bab-2',
    'bab-2-1',
    'bab-2-2',
    'bab-2-3',
    'bab-3',
    'bab-3-1',
    'daftar-pustaka',
  ]);
  return skripsi.filter((s) => keepIds.has(s.id));
}

function createSoalUjianSections(): DocSection[] {
  return [
    {
      id: 'kop-ujian',
      title: 'KOP & PETUNJUK UJIAN',
      kind: 'bab',
      region: 'body',
      contentHtml:
        '<div class="exam-header-block"><div class="exam-kop"><p style="font-size:11pt;font-weight:700;text-transform:uppercase;">KEMENTERIAN PENDIDIKAN TINGGI, SAINS, DAN TEKNOLOGI</p><p style="font-size:13pt;font-weight:700;text-transform:uppercase;">UNIVERSITAS NUSANTARA TEKNOLOGI</p><p style="font-size:10.5pt;font-weight:700;text-transform:uppercase;">FAKULTAS ILMU KOMPUTER / PROGRAM STUDI TEKNIK INFORMATIKA</p><p style="font-size:9pt;">Jl. Pendidikan Raya No. 45, Yogyakarta 55281 | Telp. (0274) 554120 | Laman: www.unt.ac.id</p></div><p class="no-indent" style="text-align:center;font-weight:700;font-size:11.5pt;margin-bottom:6pt;text-transform:uppercase;">UJIAN AKHIR SEMESTER (UAS) GENAP TAHUN AKADEMIK 2025/2026</p><table class="academic-table borderless" style="margin:0 0 6pt 0;font-size:10pt;"><tbody><tr><td style="width:20%;padding:2pt 4pt;"><strong>Mata Kuliah / Mapel</strong></td><td style="width:32%;padding:2pt 4pt;">: Rekayasa Perangkat Lunak</td><td style="width:18%;padding:2pt 4pt;"><strong>Hari / Tanggal</strong></td><td style="width:30%;padding:2pt 4pt;">: Senin, 15 Juni 2026</td></tr><tr><td style="padding:2pt 4pt;"><strong>Kelas / Semester</strong></td><td style="padding:2pt 4pt;">: TI-4A / Genap</td><td style="padding:2pt 4pt;"><strong>Alokasi Waktu</strong></td><td style="padding:2pt 4pt;">: 90 Menit</td></tr><tr><td style="padding:2pt 4pt;"><strong>Dosen / Guru Pengampu</strong></td><td style="padding:2pt 4pt;">: Dr. Hendra Wijaya, M.Kom.</td><td style="padding:2pt 4pt;"><strong>Sifat Ujian</strong></td><td style="padding:2pt 4pt;">: Tutup Buku (Closed Book)</td></tr></tbody></table><div class="exam-instructions"><p><strong>PETUNJUK PENGERJAAN:</strong></p><ol><li>Tuliskan nama lengkap, nomor induk (NIM/NIS), dan kelas pada lembar jawaban yang tersedia.</li><li>Bacalah setiap butir soal dengan cermat sebelum memilih atau menuliskan jawaban.</li><li>Kerjakan terlebih dahulu soal yang dianggap paling mudah, kemudian periksa kembali sebelum dikumpulkan.</li><li>Dilarang bekerja sama atau menggunakan perangkat komunikasi selama ujian berlangsung.</li></ol></div></div>',
      guideTip:
        'Blok Kop & Petunjuk Ujian membentang penuh 1 kolom di bagian atas halaman, sementara soal di bawahnya terbagi otomatis menjadi 2 kolom kiri-kanan.',
      removable: false,
    },
    {
      id: 'soal-pg',
      title: 'A. SOAL PILIHAN GANDA',
      kind: 'subbab',
      region: 'body',
      parentId: 'kop-ujian',
      contentHtml:
        '<p class="no-indent" style="font-style:italic;margin-bottom:6pt;">Pilihlah satu jawaban yang paling tepat (A, B, C, atau D) pada lembar jawaban Anda!</p>' +
        '<div class="exam-question"><p><strong>1.</strong> Tahapan pertama dalam siklus hidup pengembangan perangkat lunak (SDLC) untuk menggali kebutuhan pengguna disebut...</p><ul class="exam-options"><li>A. Implementasi kode sumber</li><li>B. Analisis kebutuhan sistem</li><li>C. Pengujian penerimaan pengguna</li><li>D. Pemeliharaan pasca-rilis</li></ul></div>' +
        '<div class="exam-question"><p><strong>2.</strong> Model pengembangan perangkat lunak yang menekankan iterasi singkat, umpan balik cepat, dan kolaborasi lintas fungsi adalah...</p><ul class="exam-options"><li>A. Waterfall klasik</li><li>B. Agile Scrum</li><li>C. V-Model kaku</li><li>D. Big Bang</li></ul></div>' +
        '<div class="exam-question"><p><strong>3.</strong> Diagram UML yang paling tepat digunakan untuk menggambarkan interaksi antara aktor dengan fungsi utama sistem adalah...</p><ul class="exam-options"><li>A. Use Case Diagram</li><li>B. Deployment Diagram</li><li>C. Component Diagram</li><li>D. Package Diagram</li></ul></div>' +
        '<div class="exam-question"><p><strong>4.</strong> Jenis pengujian yang menilai perilaku fungsi aplikasi tanpa melihat struktur kode internal disebut...</p><ul class="exam-options"><li>A. White-box testing</li><li>B. Unit coverage testing</li><li>C. Black-box testing</li><li>D. Static code linting</li></ul></div>' +
        '<div class="exam-question"><p><strong>5.</strong> Prinsip pemisahan tanggung jawab pada arsitektur perangkat lunak bertujuan utama untuk meningkatkan...</p><ul class="exam-options"><li>A. Ukuran berkas kompilasi</li><li>B. Ketergantungan antar modul</li><li>C. Kemudahan pemeliharaan dan pengujian</li><li>D. Jumlah tabel basis data</li></ul></div>' +
        '<div class="exam-question"><p><strong>6.</strong> Pengelolaan versi kode sumber terdistribusi yang memungkinkan pencabangan fitur secara paralel dikenal dengan istilah...</p><ul class="exam-options"><li>A. Version Control System (Git)</li><li>B. Relational Database Engine</li><li>C. Container Orchestrator</li><li>D. Reverse Proxy Server</li></ul></div>' +
        '<div class="exam-question"><p><strong>7.</strong> Normalisasi basis data hingga bentuk normal ketiga (3NF) dilakukan untuk menghilangkan...</p><ul class="exam-options"><li>A. Kunci primer pada tabel utama</li><li>B. Redundansi data dan anomali pembaruan</li><li>C. Relasi antar entitas transaksi</li><li>D. Indeks pencarian kolom teks</li></ul></div>' +
        '<div class="exam-question"><p><strong>8.</strong> Standar rasio kontras minimum WCAG 2.1 Level AA untuk teks berukuran normal di antarmuka web adalah...</p><ul class="exam-options"><li>A. 2,0 : 1</li><li>B. 3,0 : 1</li><li>C. 4,5 : 1</li><li>D. 9,0 : 1</li></ul></div>',
      guideTip:
        'Setiap butir soal Pilihan Ganda mengalir otomatis dari kolom kiri ke kolom kanan dan dijaga agar tidak terpotong di tengah butir soal.',
      removable: true,
    },
    {
      id: 'soal-uraian',
      title: 'B. SOAL URAIAN / ESAI',
      kind: 'subbab',
      region: 'body',
      parentId: 'kop-ujian',
      contentHtml:
        '<p class="no-indent" style="font-style:italic;margin-bottom:6pt;">Jawablah pertanyaan berikut secara sistematis, jelas, dan ringkas!</p>' +
        '<div class="exam-question"><p><strong>1.</strong> Jelaskan perbedaan utama antara kebutuhan fungsional dan kebutuhan non-fungsional dalam perancangan sistem informasi, lalu berikan masing-masing dua contoh konkret. <em>(Bobot: 20 poin)</em></p></div>' +
        '<div class="exam-question"><p><strong>2.</strong> Mengapa pengujian otomatis (unit test dan integration test) penting dijalankan sebelum perilisan aplikasi ke pengguna akhir? <em>(Bobot: 20 poin)</em></p></div>' +
        '<div class="exam-question"><p><strong>3.</strong> Uraikan langkah pencegahan umum untuk menghindari kerentanan injeksi data pada aplikasi web modern. <em>(Bobot: 20 poin)</em></p></div>',
      guideTip: 'Tuliskan soal esai beserta bobot poin agar mudah dinilai saat koreksi.',
      removable: true,
    },
    {
      id: 'kunci-jawaban',
      title: 'KUNCI JAWABAN & PEDOMAN PENSKORAN',
      kind: 'bab',
      region: 'body',
      contentHtml:
        '<div class="column-span-all"><p class="no-indent" style="margin-bottom:6pt;"><strong>A. Kunci Jawaban Pilihan Ganda (Bobot: 5 poin × 8 soal = 40 poin)</strong></p><table class="academic-table"><thead><tr><th>No</th><th>Kunci</th><th>No</th><th>Kunci</th><th>No</th><th>Kunci</th><th>No</th><th>Kunci</th></tr></thead><tbody><tr><td style="text-align:center;">1</td><td style="text-align:center;"><strong>B</strong></td><td style="text-align:center;">3</td><td style="text-align:center;"><strong>A</strong></td><td style="text-align:center;">5</td><td style="text-align:center;"><strong>C</strong></td><td style="text-align:center;">7</td><td style="text-align:center;"><strong>B</strong></td></tr><tr><td style="text-align:center;">2</td><td style="text-align:center;"><strong>B</strong></td><td style="text-align:center;">4</td><td style="text-align:center;"><strong>C</strong></td><td style="text-align:center;">6</td><td style="text-align:center;"><strong>A</strong></td><td style="text-align:center;">8</td><td style="text-align:center;"><strong>C</strong></td></tr></tbody></table><p class="no-indent" style="margin-top:10pt;margin-bottom:4pt;"><strong>B. Rubrik Penilaian Soal Uraian (Total: 60 poin)</strong></p><table class="academic-table"><thead><tr><th style="width:10%;">No</th><th style="width:68%;">Kriteria Jawaban Ideal</th><th style="width:22%;">Skor Maksimal</th></tr></thead><tbody><tr><td style="text-align:center;">1</td><td>Menjelaskan perbedaan definisi secara akurat serta menyertakan 2 contoh fungsional dan 2 contoh non-fungsional yang tepat.</td><td style="text-align:center;">20</td></tr><tr><td style="text-align:center;">2</td><td>Menguraikan deteksi regresi dini, jaminan stabilitas modul, dan efisiensi biaya perbaikan sebelum rilis.</td><td style="text-align:center;">20</td></tr><tr><td style="text-align:center;">3</td><td>Menyebutkan validasi input, parameterized query/prepared statement, serta sanitasi output.</td><td style="text-align:center;">20</td></tr></tbody></table><p class="no-indent" style="margin-top:8pt;"><strong>Rumus Nilai Akhir:</strong> Nilai = Total Skor Pilihan Ganda (maks. 40) + Total Skor Uraian (maks. 60) = 100.</p></div>',
      guideTip:
        'Halaman terpisah di akhir dokumen untuk Kunci Jawaban dan Rubrik Penskoran (dapat dicetak terpisah oleh pengajar).',
      removable: true,
    },
  ];
}

function createBlankSections(): DocSection[] {
  return [
    {
      id: 'bab-1',
      title: 'DOKUMEN BARU',
      kind: 'bab',
      region: 'body',
      contentHtml: '<p>Mulai menulis dokumen Anda di sini...</p>',
      guideTip: 'Halaman dokumen kosong siap sunting langsung pada mode Beranda.',
      removable: false,
    },
  ];
}

export function createDocumentFromTemplate(kind: TemplateKind): AwanDocument {
  const now = new Date().toISOString();
  const id = `doc-${kind}-${Date.now()}`;

  if (kind === 'proposal') {
    return {
      id,
      templateKind: 'proposal',
      updatedAt: now,
      metadata: createBaseMetadata({
        projectTitle: 'Proposal Skripsi - AwanDocs',
        documentType: 'PROPOSAL SKRIPSI',
        purposeStatement:
          'Diajukan sebagai Usulan Penelitian untuk Penyusunan Skripsi pada Program Studi Teknik Informatika',
      }),
      pageSetup: createBasePageSetup(),
      citationStyle: 'APA',
      headerText: '',
      footerText: '',
      sections: createProposalSections(),
      bibliography: createDefaultBibliography(),
      comments: [],
      trackChangesEnabled: false,
      mailMergeRecipients: DEFAULT_MAIL_MERGE_RECIPIENTS.map((r) => ({ ...r })),
    };
  }

  if (kind === 'soal_ujian') {
    return {
      id,
      templateKind: 'soal_ujian',
      updatedAt: now,
      metadata: createBaseMetadata({
        projectTitle: 'Naskah Soal UAS - 2 Kolom',
        documentTitle: 'UJIAN AKHIR SEMESTER (UAS) GENAP TAHUN AKADEMIK 2025/2026',
        documentType: 'NASKAH SOAL UJIAN',
        purposeStatement: '',
      }),
      pageSetup: createBasePageSetup({
        paperSize: 'F4',
        orientation: 'portrait',
        margins: { top: 2, left: 2, bottom: 2, right: 2 },
        defaultFontFamily: 'Times New Roman',
        defaultFontSizePt: 11,
        defaultLineSpacing: 1.15,
        paragraphSpacingBeforePt: 0,
        paragraphSpacingAfterPt: 4,
        pageNumberingScheme: 'arabic',
        columns: 2,
      }),
      citationStyle: 'APA',
      headerText: '',
      footerText: 'Naskah Soal Ujian - Halaman',
      sections: createSoalUjianSections(),
      bibliography: [],
      comments: [],
      trackChangesEnabled: false,
      mailMergeRecipients: DEFAULT_MAIL_MERGE_RECIPIENTS.map((r) => ({ ...r })),
    };
  }

  if (kind === 'makalah') {
    return {
      id,
      templateKind: 'makalah',
      updatedAt: now,
      metadata: createBaseMetadata({
        projectTitle: 'Makalah Ilmiah - AwanDocs',
        documentTitle: 'TRANSFORMASI DIGITAL DALAM PENGELOLAAN DOKUMEN AKADEMIK',
        documentType: 'MAKALAH',
        purposeStatement: 'Disusun untuk Memenuhi Tugas Mata Kuliah Metodologi Penelitian',
      }),
      pageSetup: createBasePageSetup({
        margins: { top: 3, left: 3, bottom: 3, right: 3 },
      }),
      citationStyle: 'APA',
      headerText: '',
      footerText: '',
      sections: createMakalahSections(),
      bibliography: createDefaultBibliography(),
      comments: [],
      trackChangesEnabled: false,
      mailMergeRecipients: DEFAULT_MAIL_MERGE_RECIPIENTS.map((r) => ({ ...r })),
    };
  }

  if (kind === 'laporan') {
    return {
      id,
      templateKind: 'laporan',
      updatedAt: now,
      metadata: createBaseMetadata({
        projectTitle: 'Laporan Praktikum - AwanDocs',
        documentTitle: 'LAPORAN PRAKTIKUM REKAYASA PERANGKAT LUNAK BERBASIS WEB',
        documentType: 'LAPORAN PRAKTIKUM',
        purposeStatement: 'Disusun sebagai Laporan Resmi Kegiatan Praktikum Semester Genap',
      }),
      pageSetup: createBasePageSetup({
        margins: { top: 3, left: 4, bottom: 3, right: 3 },
      }),
      citationStyle: 'APA',
      headerText: '',
      footerText: '',
      sections: createLaporanSections(),
      bibliography: createDefaultBibliography().slice(0, 2),
      comments: [],
      trackChangesEnabled: false,
      mailMergeRecipients: DEFAULT_MAIL_MERGE_RECIPIENTS.map((r) => ({ ...r })),
    };
  }

  if (kind === 'kosong') {
    return {
      id,
      templateKind: 'kosong',
      updatedAt: now,
      metadata: createBaseMetadata({
        projectTitle: 'Dokumen Tanpa Judul',
        documentTitle: 'DOKUMEN BARU',
        documentType: 'DOKUMEN',
        purposeStatement: '',
      }),
      pageSetup: createBasePageSetup({
        margins: { top: 2.54, left: 2.54, bottom: 2.54, right: 2.54 },
        pageNumberingScheme: 'arabic',
      }),
      citationStyle: 'APA',
      headerText: '',
      footerText: '',
      sections: createBlankSections(),
      bibliography: [],
      comments: [],
      trackChangesEnabled: false,
      mailMergeRecipients: DEFAULT_MAIL_MERGE_RECIPIENTS.map((r) => ({ ...r })),
    };
  }

  return {
    id,
    templateKind: 'skripsi',
    updatedAt: now,
    metadata: createBaseMetadata(),
    pageSetup: createBasePageSetup(),
    citationStyle: 'APA',
    headerText: '',
    footerText: '',
    sections: createSkripsiSections(),
    bibliography: createDefaultBibliography(),
    comments: [],
    trackChangesEnabled: false,
    mailMergeRecipients: DEFAULT_MAIL_MERGE_RECIPIENTS.map((r) => ({ ...r })),
  };
}

/* ============================================================================
   BACKSTAGE FULL TEMPLATE GALLERY (19 Siap Pakai across 6 Categories)
   ============================================================================ */
export type TemplateCategory =
  | 'Semua'
  | 'Akademik'
  | 'Surat'
  | 'CV & Lamaran'
  | 'Bisnis'
  | 'Brosur & Flyer'
  | 'Kalender & Jadwal';

export type GalleryTemplateId =
  | 'kosong'
  | 'kosong_tunggal'
  | 'panduan_cepat'
  | 'makalah'
  | 'laporan'
  | 'skripsi'
  | 'proposal'
  | 'soal_ujian'
  | 'daftar_isi_pertama'
  | 'cv_modern'
  | 'cv_kreatif'
  | 'surat_lamaran'
  | 'surat_resmi'
  | 'surat_undangan'
  | 'surat_permohonan'
  | 'notulensi_rapat'
  | 'invoice_bisnis'
  | 'brosur_acara'
  | 'kalender_bulanan';

export interface GalleryTemplateInfo {
  id: GalleryTemplateId;
  name: string;
  subtitle: string;
  category: Exclude<TemplateCategory, 'Semua'>;
  accentHex: string;
  badge?: string;
  quickHome?: boolean;
  isBlankHero?: boolean;
}

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'Semua',
  'Akademik',
  'Surat',
  'CV & Lamaran',
  'Bisnis',
  'Brosur & Flyer',
  'Kalender & Jadwal',
];

export const TEMPLATE_GALLERY: GalleryTemplateInfo[] = [
  {
    id: 'kosong',
    name: 'Dokumen Kosong',
    subtitle: 'Kanvas A4 bersih siap ketik',
    category: 'Akademik',
    accentHex: '#0B57D0',
    quickHome: true,
    isBlankHero: true,
  },
  {
    id: 'kosong_tunggal',
    name: 'Spasi Tunggal (Kosong)',
    subtitle: 'Dokumen kosong rapat 1.0 tanpa jarak paragraf',
    category: 'Akademik',
    accentHex: '#334155',
    isBlankHero: true,
  },
  {
    id: 'panduan_cepat',
    name: 'Panduan Cepat AwanDocs',
    subtitle: 'Tur singkat fitur editor, Ribbon, dan ekspor .docx',
    category: 'Bisnis',
    accentHex: '#0B57D0',
    badge: 'Tur',
    quickHome: true,
  },
  {
    id: 'makalah',
    name: 'Makalah Ilmiah',
    subtitle: 'Cover + Metadata Otomatis + 3 Bab + Pustaka',
    category: 'Akademik',
    accentHex: '#0B57D0',
    badge: 'Populer',
    quickHome: true,
  },
  {
    id: 'skripsi',
    name: 'Skripsi / Tugas Akhir',
    subtitle: 'Format 4-4-3-3 cm + 8 Halaman Depan + 5 Bab',
    category: 'Akademik',
    accentHex: '#1D4ED8',
    badge: 'Lengkap',
  },
  {
    id: 'proposal',
    name: 'Proposal Penelitian / Kegiatan',
    subtitle: 'Cover, Persetujuan, Daftar Isi & 3 Bab Inti',
    category: 'Akademik',
    accentHex: '#2563EB',
  },
  {
    id: 'laporan',
    name: 'Laporan Praktikum',
    subtitle: 'Metode, Hasil Pengamatan, Tabel Analisis & Penutup',
    category: 'Akademik',
    accentHex: '#0F766E',
  },
  {
    id: 'soal_ujian',
    name: 'Naskah Soal Ujian (2 Kolom)',
    subtitle: 'Kop 1 kolom + Butir soal 2 kolom siap cetak F4',
    category: 'Akademik',
    accentHex: '#475569',
  },
  {
    id: 'daftar_isi_pertama',
    name: 'Dokumen Daftar Isi Cepat',
    subtitle: 'Struktur bab & daftar isi otomatis siap isi',
    category: 'Akademik',
    accentHex: '#0284C7',
    quickHome: true,
  },
  {
    id: 'cv_modern',
    name: 'CV Modern ATS-Friendly',
    subtitle: 'Tata letak bersih terbaca sistem rekrutmen ATS',
    category: 'CV & Lamaran',
    accentHex: '#0B57D0',
    badge: 'ATS',
    quickHome: true,
  },
  {
    id: 'cv_kreatif',
    name: 'CV Kreatif Minimalis',
    subtitle: 'Aksen warna elegan untuk portofolio & desain',
    category: 'CV & Lamaran',
    accentHex: '#6750A4',
  },
  {
    id: 'surat_lamaran',
    name: 'Surat Lamaran Kerja',
    subtitle: 'Format formal Indonesia rapi beserta daftar lampiran',
    category: 'CV & Lamaran',
    accentHex: '#146C2E',
  },
  {
    id: 'surat_resmi',
    name: 'Surat Resmi / Instansi (Kop)',
    subtitle: 'Kop surat bergaris ganda, nomor, perihal & stempel',
    category: 'Surat',
    accentHex: '#1E3A8A',
  },
  {
    id: 'surat_undangan',
    name: 'Surat Undangan / Edaran',
    subtitle: 'Undangan rapat atau acara lengkap blok waktu & tempat',
    category: 'Surat',
    accentHex: '#0F766E',
  },
  {
    id: 'surat_permohonan',
    name: 'Surat Permohonan / Izin',
    subtitle: 'Template izin penelitian, magang, atau peminjaman',
    category: 'Surat',
    accentHex: '#9C4146',
  },
  {
    id: 'notulensi_rapat',
    name: 'Notulensi Rapat (MoM)',
    subtitle: 'Agenda, daftar hadir, keputusan & tabel tindak lanjut',
    category: 'Bisnis',
    accentHex: '#0B57D0',
  },
  {
    id: 'invoice_bisnis',
    name: 'Invoice / Faktur Bisnis',
    subtitle: 'Rincian tagihan, subtotal, pajak & info transfer',
    category: 'Bisnis',
    accentHex: '#146C2E',
  },
  {
    id: 'brosur_acara',
    name: 'Brosur / Flyer Acara',
    subtitle: 'Layout 2 kolom promosi seminar, workshop, atau lomba',
    category: 'Brosur & Flyer',
    accentHex: '#EA580C',
  },
  {
    id: 'kalender_bulanan',
    name: 'Kalender Bulanan (Jadwal)',
    subtitle: 'Grid kalender 7 hari + kolom catatan target bulanan',
    category: 'Kalender & Jadwal',
    accentHex: '#7C3AED',
  },
];

function buildSinglePageCustomDoc(options: {
  title: string;
  sectionTitle: string;
  contentHtml: string;
  authorName?: string;
  pageSetupPatch?: Partial<PageSetupConfig>;
}): AwanDocument {
  const now = new Date().toISOString();
  return {
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    templateKind: 'kosong',
    updatedAt: now,
    metadata: createBaseMetadata({
      projectTitle: options.title,
      documentTitle: options.title.toUpperCase(),
      documentType: 'DOKUMEN',
      purposeStatement: '',
      ...(options.authorName ? { authorName: options.authorName } : {}),
    }),
    pageSetup: createBasePageSetup({
      margins: { top: 2.54, left: 2.54, bottom: 2.54, right: 2.54 },
      pageNumberingScheme: 'arabic',
      defaultLineSpacing: 1.15,
      defaultFontFamily: 'Calibri',
      defaultFontSizePt: 11,
      ...(options.pageSetupPatch || {}),
    }),
    citationStyle: 'APA',
    headerText: '',
    footerText: '',
    sections: [
      {
        id: 'sec-main',
        title: options.sectionTitle,
        kind: 'bab',
        region: 'body',
        contentHtml: options.contentHtml,
        removable: false,
      },
    ],
    bibliography: [],
    comments: [],
    trackChangesEnabled: false,
    mailMergeRecipients: DEFAULT_MAIL_MERGE_RECIPIENTS.map((r) => ({ ...r })),
  };
}

export function createDocumentFromGalleryTemplate(
  templateId: GalleryTemplateId,
  authorName?: string
): AwanDocument {
  const cleanAuthor = authorName?.trim() || 'Raka Pratama Putra';
  const baseKinds: TemplateKind[] = ['skripsi', 'proposal', 'makalah', 'laporan', 'soal_ujian', 'kosong'];
  if ((baseKinds as string[]).includes(templateId)) {
    const doc = createDocumentFromTemplate(templateId as TemplateKind);
    if (authorName?.trim()) {
      doc.metadata.authorName = authorName.trim();
    }
    return doc;
  }

  switch (templateId) {
    case 'kosong_tunggal':
      return buildSinglePageCustomDoc({
        title: 'Dokumen Spasi Tunggal',
        sectionTitle: 'HALAMAN UTAMA',
        authorName: cleanAuthor,
        pageSetupPatch: {
          defaultLineSpacing: 1.0,
          paragraphSpacingBeforePt: 0,
          paragraphSpacingAfterPt: 0,
          defaultFontFamily: 'Times New Roman',
          defaultFontSizePt: 12,
        },
        contentHtml: '<p class="no-indent">Mulai mengetik dengan spasi tunggal rapat di sini...</p>',
      });

    case 'panduan_cepat':
      return buildSinglePageCustomDoc({
        title: 'Panduan Cepat AwanDocs',
        sectionTitle: 'SELAMAT DATANG DI AWANDOCS',
        authorName: cleanAuthor,
        contentHtml: `<aside class="academic-textbox"><p class="no-indent"><strong>Halo, ${cleanAuthor}!</strong> Dokumen ini adalah tur singkat agar Anda bisa langsung memanfaatkan fitur AwanDocs setara Microsoft Word langsung dari browser.</p></aside>
<h2>1. Struktur Otomatis &amp; Ribbon 10 Tab</h2>
<p class="no-indent">Gunakan <strong>Panel Struktur Dokumen</strong> di sisi kiri untuk menambah Bab/Sub-bab, sementara <strong>Daftar Isi, Daftar Gambar, dan Daftar Tabel</strong> terhitung otomatis.</p>
<h2>2. Format Akademik &amp; Ekspor .DOCX</h2>
<p class="no-indent">Semua dokumen tersimpan otomatis di <strong>IndexedDB lokal browser</strong> Anda. Klik <strong>Ekspor → Microsoft Word (.docx)</strong> kapan saja untuk membuka dokumen di MS Word tanpa merusak margin 4-4-3-3 cm.</p>
<h2>3. Pintasan Keyboard Penting</h2>
<table class="academic-table"><thead><tr><th>Pintasan</th><th>Fungsi</th></tr></thead><tbody><tr><td><code>Ctrl + B / I / U</code></td><td>Tebal, Miring, Garis Bawah</td></tr><tr><td><code>Ctrl + Shift + V</code></td><td>Tempel Teks Polos (Smart Paste)</td></tr><tr><td><code>Alt + Q</code></td><td>Cari Cepat Alat atau Teks</td></tr><tr><td><code>Ctrl + Z / Y</code></td><td>Undo &amp; Redo Riwayat Suntingan</td></tr></tbody></table><p><br/></p>`,
      });

    case 'daftar_isi_pertama': {
      const now = new Date().toISOString();
      return {
        id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        templateKind: 'makalah',
        updatedAt: now,
        metadata: createBaseMetadata({
          projectTitle: 'Dokumen Daftar Isi Cepat',
          documentTitle: 'DOKUMEN TERSTRUKTUR DENGAN DAFTAR ISI OTOMATIS',
          documentType: 'DOKUMEN',
          authorName: cleanAuthor,
        }),
        pageSetup: createBasePageSetup({ margins: { top: 3, left: 3, bottom: 3, right: 3 } }),
        citationStyle: 'APA',
        headerText: '',
        footerText: '',
        sections: [
          { id: 'sec-toc', title: 'DAFTAR ISI', kind: 'daftar_isi', region: 'front', contentHtml: '' },
          { id: 'sec-b1', title: 'BAB I PENDAHULUAN', kind: 'bab', region: 'body', contentHtml: '<p>Tuliskan ringkasan latar belakang dan tujuan dokumen Anda di sini.</p>' },
          { id: 'sec-b1-1', title: '1.1 Tujuan Dokumen', kind: 'subbab', region: 'body', parentId: 'sec-b1', contentHtml: '<p>Jelaskan target utama yang ingin dicapai pada bagian ini.</p>' },
          { id: 'sec-b2', title: 'BAB II PEMBAHASAN UTAMA', kind: 'bab', region: 'body', contentHtml: '<p>Uraikan pokok bahasan utama secara terstruktur. Nomor halaman pada Daftar Isi akan otomatis diperbarui.</p>' },
          { id: 'sec-b3', title: 'BAB III KESIMPULAN', kind: 'bab', region: 'body', contentHtml: '<p>Rangkum poin penting dan rekomendasi tindak lanjut di sini.</p>' },
        ],
        bibliography: [],
        comments: [],
        trackChangesEnabled: false,
        mailMergeRecipients: DEFAULT_MAIL_MERGE_RECIPIENTS.map((r) => ({ ...r })),
      };
    }

    case 'cv_modern':
      return buildSinglePageCustomDoc({
        title: `CV ATS - ${cleanAuthor}`,
        sectionTitle: cleanAuthor.toUpperCase(),
        authorName: cleanAuthor,
        pageSetupPatch: { margins: { top: 2, left: 2, bottom: 2, right: 2 }, defaultFontFamily: 'Calibri', defaultFontSizePt: 11 },
        contentHtml: `<p class="no-indent" style="text-align:center;color:#334155;">Yogyakarta, Indonesia · email@domain.com · +62 812-3456-7890 · linkedin.com/in/username</p>
<hr/>
<h2>RINGKASAN PROFESIONAL</h2>
<p class="no-indent">Lulusan Teknik Informatika dengan pengalaman membangun aplikasi web modern menggunakan React, TypeScript, dan integrasi API. Terbiasa bekerja kolaboratif, disiplin tenggat waktu, serta berorientasi pada kualitas produk.</p>
<h2>PENGALAMAN KERJA &amp; PROYEK</h2>
<p class="no-indent"><strong>Frontend Developer Intern · PT Teknologi Nusantara</strong> (Jan 2025 - Jun 2025)</p>
<ul><li>Mengembangkan modul antarmuka dashboard analitik yang meningkatkan kecepatan muat halaman sebesar 35%.</li><li>Berkolaborasi dengan tim desain UI/UX dalam menjaga konsistensi komponen dan aksesibilitas.</li></ul>
<h2>PENDIDIKAN</h2>
<p class="no-indent"><strong>S1 Teknik Informatika · Universitas Nusantara Teknologi</strong> (2022 - 2026) · IPK 3.85/4.00</p>
<h2>KEAHLIAN UTAMA</h2>
<p class="no-indent"><strong>Teknis:</strong> TypeScript, React, Tailwind CSS, Node.js, SQL, Git · <strong>Bahasa:</strong> Indonesia (Aktif), Inggris (Menengah-Atas)</p>`,
      });

    case 'cv_kreatif':
      return buildSinglePageCustomDoc({
        title: `CV Kreatif - ${cleanAuthor}`,
        sectionTitle: cleanAuthor.toUpperCase(),
        authorName: cleanAuthor,
        pageSetupPatch: {
          margins: { top: 2, left: 2, bottom: 2, right: 2 },
          defaultFontFamily: 'Plus Jakarta Sans',
          defaultFontSizePt: 10.5,
          docAccentColor: 'violet',
        },
        contentHtml: `<aside class="academic-textbox"><p class="no-indent"><strong>UI/UX Designer &amp; Creative Technologist</strong><br/>Portofolio: portfolio.id · email@domain.com · @username · Jakarta / Remote</p></aside>
<h2>TENTANG SAYA</h2>
<p class="no-indent">Merancang produk digital yang ramah pengguna, bersih secara visual, dan siap masuk produksi. Fokus pada sistem desain, riset pengguna, serta prototipe interaktif.</p>
<h2>SOROTAN PORTOFOLIO</h2>
<table class="academic-table"><thead><tr><th>Proyek</th><th>Peran</th><th>Dampak</th></tr></thead><tbody><tr><td>Redesign Aplikasi Akademik</td><td>Lead UI Designer</td><td>Skor SUS naik dari 64 ke 86</td></tr><tr><td>Design System Korporat</td><td>System Architect</td><td>Mempercepat implementasi 2x lipat</td></tr></tbody></table>
<h2>PENGHARGAAN &amp; SERTIFIKASI</h2>
<ul><li>Juara 1 Kompetisi Desain Antarmuka Mahasiswa Nasional 2025</li><li>Google UX Design Professional Certificate</li></ul>`,
      });

    case 'surat_lamaran':
      return buildSinglePageCustomDoc({
        title: `Surat Lamaran Kerja - ${cleanAuthor}`,
        sectionTitle: 'SURAT LAMARAN KERJA',
        authorName: cleanAuthor,
        pageSetupPatch: { defaultFontFamily: 'Times New Roman', defaultFontSizePt: 12, defaultLineSpacing: 1.35 },
        contentHtml: `<p class="no-indent" style="text-align:right;">Yogyakarta, 15 Juni 2026</p>
<p class="no-indent"><strong>Perihal:</strong> Lamaran Pekerjaan Posisi Software Engineer<br/><strong>Lampiran:</strong> 1 (satu) berkas</p>
<p class="no-indent">Kepada Yth.<br/><strong>Manajer HRD PT Inovasi Digital Nusantara</strong><br/>Jl. Jenderal Sudirman Kav. 45, Jakarta</p>
<p class="no-indent">Dengan hormat,</p>
<p>Berdasarkan informasi lowongan kerja yang saya peroleh melalui laman resmi perusahaan, saya bermaksud mengajukan lamaran untuk menempati posisi <strong>Software Engineer</strong>. Saya merupakan lulusan Sarjana Teknik Informatika yang memiliki minat kuat pada pengembangan aplikasi web modern dan arsitektur perangkat lunak.</p>
<p class="no-indent">Sebagai bahan pertimbangan, bersama surat ini saya lampirkan:</p>
<ol><li>Daftar Riwayat Hidup (CV) terbaru;</li><li>Salinan Ijazah dan Transkrip Nilai;</li><li>Portofolio proyek dan sertifikat kompetensi pendukung.</li></ol>
<p>Besar harapan saya untuk dapat diberikan kesempatan mengikuti tahap wawancara agar dapat menjelaskan kompetensi saya secara langsung. Atas perhatian Bapak/Ibu, saya ucapkan terima kasih.</p>
<p class="no-indent" style="margin-top:24pt;">Hormat saya,</p>
<p class="no-indent" style="margin-top:44pt;"><strong>${cleanAuthor}</strong><br/>+62 812-3456-7890 · email@domain.com</p>`,
      });

    case 'surat_resmi':
      return buildSinglePageCustomDoc({
        title: 'Surat Resmi Instansi',
        sectionTitle: 'SURAT RESMI',
        authorName: cleanAuthor,
        pageSetupPatch: { defaultFontFamily: 'Times New Roman', defaultFontSizePt: 12, defaultLineSpacing: 1.25 },
        contentHtml: `<div class="exam-kop"><p style="font-size:13pt;font-weight:bold;">LEMBAGA PENGEMBANGAN TEKNOLOGI INFORMASI</p><p style="font-size:14pt;font-weight:bold;">UNIVERSITAS NUSANTARA TEKNOLOGI</p><p style="font-size:10pt;">Jl. Kaliurang Km. 12, Yogyakarta 55581 · Telp. (0274) 555123 · info@kampus.ac.id</p></div>
<p class="no-indent" style="text-align:right;">Yogyakarta, 15 Juni 2026</p>
<p class="no-indent">Nomor : 042/LPTI/VI/2026<br/>Lampiran : -<br/>Perihal : <strong>Pemberitahuan Pelaksanaan Kegiatan</strong></p>
<p class="no-indent">Kepada Yth.<br/><strong>Kepala Bagian Akademik &amp; Kemahasiswaan</strong><br/>di Tempat</p>
<p class="no-indent">Dengan hormat,</p>
<p>Sehubungan dengan agenda peningkatan layanan sistem informasi akademik semester mendatang, dengan ini kami menyampaikan pemberitahuan resmi mengenai jadwal koordinasi lintas unit yang akan dilaksanakan pada minggu depan.</p>
<p>Demikian surat ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.</p>
<div style="margin-top:28pt;margin-left:auto;width:220px;"><p class="no-indent">Kepala Lembaga,</p><p class="no-indent" style="margin-top:48pt;"><strong><u>Dr. Hendra Wijaya, M.Kom.</u></strong><br/>NIP. 197804122005011002</p></div>`,
      });

    case 'surat_undangan':
      return buildSinglePageCustomDoc({
        title: 'Surat Undangan Rapat',
        sectionTitle: 'SURAT UNDANGAN',
        authorName: cleanAuthor,
        pageSetupPatch: { defaultFontFamily: 'Times New Roman', defaultFontSizePt: 12, defaultLineSpacing: 1.3 },
        contentHtml: `<div class="exam-kop"><p style="font-size:13pt;font-weight:bold;">PANITIA SEMINAR NASIONAL INFORMATIKA 2026</p><p style="font-size:10pt;">Sekretariat: Gedung A Lantai 2 · panitia@kampus.ac.id</p></div>
<p class="no-indent">Nomor : 015/PAN-SEMNAS/VI/2026<br/>Perihal : <strong>Undangan Rapat Koordinasi Akhir</strong></p>
<p class="no-indent">Kepada Yth.<br/><strong>{{Nama}}</strong><br/>{{Prodi}}</p>
<p>Dengan hormat, mengharap kehadiran Saudara/i pada rapat koordinasi persiapan akhir acara yang akan diselenggarakan pada:</p>
<table class="academic-table"><tbody><tr><td><strong>Hari / Tanggal</strong></td><td>Rabu, 24 Juni 2026</td></tr><tr><td><strong>Waktu</strong></td><td>09.00 - 11.30 WIB</td></tr><tr><td><strong>Tempat</strong></td><td>Ruang Sidang Utama Gedung A</td></tr><tr><td><strong>Agenda</strong></td><td>Finalisasi susunan acara, teknis publikasi, dan gladi bersih</td></tr></tbody></table>
<p>Mengingat pentingnya agenda rapat, kehadiran Saudara/i tepat waktu sangat kami harapkan. Terima kasih.</p>
<p class="no-indent" style="margin-top:24pt;">Ketua Panitia,<br/><br/><br/><strong>${cleanAuthor}</strong></p>`,
      });

    case 'surat_permohonan':
      return buildSinglePageCustomDoc({
        title: 'Surat Permohonan Izin',
        sectionTitle: 'SURAT PERMOHONAN IZIN',
        authorName: cleanAuthor,
        pageSetupPatch: { defaultFontFamily: 'Times New Roman', defaultFontSizePt: 12, defaultLineSpacing: 1.35 },
        contentHtml: `<p class="no-indent" style="text-align:right;">Yogyakarta, 15 Juni 2026</p>
<p class="no-indent">Perihal : <strong>Permohonan Izin Penelitian &amp; Pengambilan Data</strong></p>
<p class="no-indent">Kepada Yth.<br/><strong>Pimpinan Instansi / Kepala Bagian Terkait</strong><br/>di Tempat</p>
<p class="no-indent">Dengan hormat,</p>
<p>Saya yang bertanda tangan di bawah ini:</p>
<table class="academic-table"><tbody><tr><td>Nama</td><td>${cleanAuthor}</td></tr><tr><td>NIM / Identitas</td><td>210411100142</td></tr><tr><td>Program Studi</td><td>Teknik Informatika</td></tr><tr><td>Keperluan</td><td>Pengambilan data penelitian tugas akhir</td></tr></tbody></table>
<p>Dengan ini mengajukan permohonan izin untuk melakukan observasi dan wawancara pada unit kerja yang Bapak/Ibu pimpin pada tanggal 20 - 30 Juni 2026. Seluruh data yang diperoleh hanya akan digunakan untuk kepentingan akademik dan dijaga kerahasiaannya.</p>
<p>Atas izin dan bantuan yang diberikan, saya mengucapkan terima kasih.</p>
<p class="no-indent" style="margin-top:24pt;">Pemohon,<br/><br/><br/><strong>${cleanAuthor}</strong></p>`,
      });

    case 'notulensi_rapat':
      return buildSinglePageCustomDoc({
        title: 'Notulensi Rapat (Minutes of Meeting)',
        sectionTitle: 'NOTULENSI RAPAT (MINUTES OF MEETING)',
        authorName: cleanAuthor,
        contentHtml: `<table class="academic-table"><thead><tr><th>Topik Rapat</th><th>Tanggal &amp; Waktu</th><th>Notulis</th></tr></thead><tbody><tr><td>Evaluasi Sprint &amp; Rencana Rilis Produk</td><td>15 Juni 2026 · 10.00 WIB</td><td>${cleanAuthor}</td></tr></tbody></table>
<h2>1. Daftar Peserta</h2>
<p class="no-indent">Hadir: Tim Produk, Tim Engineering (5 orang), Tim QA (2 orang).</p>
<h2>2. Ringkasan Pembahasan &amp; Keputusan</h2>
<ul><li>Seluruh fitur utama versi rilis telah melewati tahap pengujian fungsional.</li><li>Prioritas minggu depan difokuskan pada optimasi performa mobile dan dokumentasi pengguna.</li></ul>
<h2>3. Daftar Tindak Lanjut (Action Items)</h2>
<table class="academic-table"><thead><tr><th>No</th><th>Tugas</th><th>Penanggung Jawab</th><th>Tenggat</th><th>Status</th></tr></thead><tbody><tr><td>1</td><td>Finalisasi catatan rilis &amp; panduan</td><td>${cleanAuthor}</td><td>18 Jun 2026</td><td>Berjalan</td></tr><tr><td>2</td><td>Verifikasi ekspor dokumen di MS Word</td><td>Tim QA</td><td>19 Jun 2026</td><td>Menunggu</td></tr></tbody></table>`,
      });

    case 'invoice_bisnis':
      return buildSinglePageCustomDoc({
        title: 'Invoice / Faktur Bisnis #INV-2026-001',
        sectionTitle: 'INVOICE / FAKTUR TAGIHAN',
        authorName: cleanAuthor,
        pageSetupPatch: { docAccentColor: 'emerald', margins: { top: 2, left: 2.2, bottom: 2, right: 2.2 } },
        contentHtml: `<aside class="academic-textbox"><p class="no-indent"><strong>STUDIO DIGITAL NUSANTARA</strong><br/>No. Invoice: <strong>INV-2026-001</strong> · Tanggal: 15 Juni 2026 · Jatuh Tempo: 29 Juni 2026</p></aside>
<p class="no-indent"><strong>Ditagihkan Kepada:</strong><br/>PT Klien Sejahtera Bersama<br/>Jl. Merdeka No. 18, Bandung</p>
<table class="academic-table"><thead><tr><th>Deskripsi Layanan / Produk</th><th>Qty</th><th>Harga Satuan</th><th>Total</th></tr></thead><tbody><tr><td>Perancangan UI/UX Aplikasi Web</td><td>1 Paket</td><td>Rp 4.500.000</td><td>Rp 4.500.000</td></tr><tr><td>Pengembangan Frontend &amp; Integrasi</td><td>1 Paket</td><td>Rp 6.000.000</td><td>Rp 6.000.000</td></tr><tr><td><strong>Subtotal</strong></td><td></td><td></td><td><strong>Rp 10.500.000</strong></td></tr><tr><td>PPN (11%)</td><td></td><td></td><td>Rp 1.155.000</td></tr><tr><td><strong>TOTAL TAGIHAN</strong></td><td></td><td></td><td><strong>Rp 11.655.000</strong></td></tr></tbody></table>
<p class="no-indent"><strong>Informasi Pembayaran:</strong> Transfer ke Bank BCA No. Rek 123-456-7890 a.n. ${cleanAuthor}. Mohon sertakan nomor invoice pada berita transfer.</p>`,
      });

    case 'brosur_acara':
      return buildSinglePageCustomDoc({
        title: 'Brosur / Flyer Seminar Nasional',
        sectionTitle: 'SEMINAR & WORKSHOP TEKNOLOGI 2026',
        authorName: cleanAuthor,
        pageSetupPatch: {
          columns: 2,
          columnPreset: '2',
          margins: { top: 2, left: 2, bottom: 2, right: 2 },
          docAccentColor: 'maroon',
          pageBorder: 'double',
        },
        contentHtml: `<div class="column-span-all"><aside class="academic-textbox"><p class="no-indent" style="text-align:center;"><strong>MEMBANGUN PRODUK DIGITAL BERDAYA SAING GLOBAL</strong><br/>Sabtu, 27 Juni 2026 · 08.30 - 15.00 WIB · Auditorium Utama &amp; Live Zoom</p></aside></div>
<h2>MENGAPA WAJIB IKUT?</h2>
<p class="no-indent">Pelajari langsung praktik terbaik arsitektur web, desain antarmuka modern, dan studi kasus nyata dari praktisi industri teknologi.</p>
<ul><li>E-Sertifikat resmi ber-SKP;</li><li>Modul praktik &amp; kode sumber siap pakai;</li><li>Sesi konsultasi karier dan portofolio.</li></ul>
<h2>NARASUMBER &amp; JADWAL</h2>
<p class="no-indent"><strong>Sesi 1 (09.00):</strong> Tren Web Modern &amp; Performa Browser.<br/><strong>Sesi 2 (11.00):</strong> Workshop Desain Sistem Interaktif.<br/><strong>Sesi 3 (13.30):</strong> Diskusi Panel &amp; Tanya Jawab.</p>
<h2>PENDAFTARAN</h2>
<p class="no-indent">Daftar gratis melalui <strong>event.kampus.ac.id</strong> sebelum 24 Juni 2026. Narahubung: ${cleanAuthor} (+62 812-3456-7890).</p>`,
      });

    case 'kalender_bulanan':
      return buildSinglePageCustomDoc({
        title: 'Kalender Bulanan - Juni 2026',
        sectionTitle: 'KALENDER & JADWAL · JUNI 2026',
        authorName: cleanAuthor,
        pageSetupPatch: {
          orientation: 'landscape',
          margins: { top: 1.8, left: 1.8, bottom: 1.8, right: 1.8 },
          docAccentColor: 'violet',
        },
        contentHtml: `<table class="academic-table"><thead><tr><th>Senin</th><th>Selasa</th><th>Rabu</th><th>Kamis</th><th>Jumat</th><th>Sabtu</th><th>Minggu</th></tr></thead><tbody>
<tr><td><strong>1</strong><br/>Mulai bulan baru</td><td><strong>2</strong><br/>Rapat tim</td><td><strong>3</strong></td><td><strong>4</strong></td><td><strong>5</strong><br/>Review mingguan</td><td><strong>6</strong></td><td><strong>7</strong></td></tr>
<tr><td><strong>8</strong></td><td><strong>9</strong></td><td><strong>10</strong><br/>Bimbingan</td><td><strong>11</strong></td><td><strong>12</strong></td><td><strong>13</strong></td><td><strong>14</strong></td></tr>
<tr><td><strong>15</strong><br/>Target Bab III</td><td><strong>16</strong></td><td><strong>17</strong></td><td><strong>18</strong></td><td><strong>19</strong><br/>Pengumpulan draf</td><td><strong>20</strong></td><td><strong>21</strong></td></tr>
<tr><td><strong>22</strong></td><td><strong>23</strong></td><td><strong>24</strong><br/>Koordinasi</td><td><strong>25</strong></td><td><strong>26</strong></td><td><strong>27</strong><br/>Seminar</td><td><strong>28</strong></td></tr>
<tr><td><strong>29</strong></td><td><strong>30</strong><br/>Evaluasi bulanan</td><td></td><td></td><td></td><td></td><td></td></tr>
</tbody></table>
<p class="no-indent"><strong>Catatan Prioritas Bulan Ini:</strong> Selesaikan revisi dokumen utama, cadangkan berkas .docx, dan perbarui jadwal agenda minggu depan.</p>`,
      });
  }
}
