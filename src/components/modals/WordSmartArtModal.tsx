import React, { useEffect, useMemo, useState } from 'react';
import {
  Edit3,
  Network,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n';

export type SmartArtCategoryId =
  | 'all'
  | 'list'
  | 'process'
  | 'cycle'
  | 'hierarchy'
  | 'relationship'
  | 'matrix'
  | 'pyramid'
  | 'timeline'
  | 'textcard';

export type SmartArtLayoutId =
  // List (4)
  | 'list-block'
  | 'list-hexagon'
  | 'list-vertical-box'
  | 'list-stepped'
  // Process (4)
  | 'proc-basic'
  | 'proc-chevron'
  | 'proc-step-up'
  | 'proc-vertical'
  // Cycle (3)
  | 'cyc-basic'
  | 'cyc-radial'
  | 'cyc-block'
  // Hierarchy (3)
  | 'hier-org'
  | 'hier-list'
  | 'hier-horizontal'
  // Relationship (3)
  | 'rel-venn'
  | 'rel-converging'
  | 'rel-balance'
  // Matrix (2)
  | 'mat-basic'
  | 'mat-titled'
  // Pyramid (3)
  | 'pyr-basic'
  | 'pyr-inverted'
  | 'pyr-segmented'
  // Timeline (3)
  | 'time-basic'
  | 'time-chevron'
  | 'time-vertical'
  // Text Card (2)
  | 'card-accent'
  | 'card-compare';

/** Keeps compatibility with both legacy SmartArtKind and the new 27 SmartArtLayoutId values */
export type SmartArtKind = SmartArtLayoutId | 'process' | 'hierarchy' | 'cycle' | 'list' | 'pyramid';

export interface SmartArtConfig {
  kind: SmartArtKind;
  palette: string;
  nodes: string[];
}

export interface SmartArtPaletteDef {
  id: string;
  label: string;
  colors: string[];
  soft: string;
  stroke: string;
  primary: string;
}

export const SMARTART_PALETTES: SmartArtPaletteDef[] = [
  {
    id: 'ocean',
    label: 'Biru Akademik',
    primary: '#0B57D0',
    stroke: '#0B57D0',
    soft: '#E8F0FE',
    colors: ['#0B57D0', '#1D4ED8', '#2563EB', '#3B82F6', '#0284C7', '#0891B2'],
  },
  {
    id: 'colorful',
    label: 'Warna-Warni',
    primary: '#0B57D0',
    stroke: '#334155',
    soft: '#F8FAFC',
    colors: ['#0B57D0', '#EA580C', '#16A34A', '#9333EA', '#CA8A04', '#DC2626'],
  },
  {
    id: 'emerald',
    label: 'Hijau Alam',
    primary: '#146C2E',
    stroke: '#146C2E',
    soft: '#E6F4EA',
    colors: ['#146C2E', '#15803D', '#0D9488', '#16A34A', '#047857', '#65A30D'],
  },
  {
    id: 'graphite',
    label: 'Monokrom Elegan',
    primary: '#1E293B',
    stroke: '#334155',
    soft: '#F1F5F9',
    colors: ['#0F172A', '#1E293B', '#334155', '#475569', '#64748B', '#1E293B'],
  },
  {
    id: 'amber',
    label: 'Oranye-Emas',
    primary: '#C2410C',
    stroke: '#C2410C',
    soft: '#FFF7ED',
    colors: ['#C2410C', '#EA580C', '#D97706', '#F59E0B', '#B45309', '#9A3412'],
  },
];

interface SmartArtLayoutDef {
  id: SmartArtLayoutId;
  category: Exclude<SmartArtCategoryId, 'all'>;
  name: string;
  description: string;
  defaultNodes: string[];
}

export const SMARTART_CATEGORIES: Array<{ id: SmartArtCategoryId; label: string }> = [
  { id: 'all', label: 'All (Semua)' },
  { id: 'list', label: 'List (Daftar)' },
  { id: 'process', label: 'Process (Proses)' },
  { id: 'cycle', label: 'Cycle (Siklus)' },
  { id: 'hierarchy', label: 'Hierarchy (Hierarki)' },
  { id: 'relationship', label: 'Relationship (Relasi)' },
  { id: 'matrix', label: 'Matrix (Matriks 2×2)' },
  { id: 'pyramid', label: 'Pyramid (Piramida)' },
  { id: 'timeline', label: 'Timeline (Linimasa)' },
  { id: 'textcard', label: 'Text Card (Kartu)' },
];

export const SMARTART_LAYOUTS: SmartArtLayoutDef[] = [
  // LIST (4)
  {
    id: 'list-block',
    category: 'list',
    name: 'Basic Block List',
    description: 'Menampilkan kelompok informasi non-sekuensial dalam blok warna yang rapi dan sejajar.',
    defaultNodes: ['Analisis Kebutuhan', 'Desain Arsitektur', 'Pengembangan Modul', 'Pengujian Sistem'],
  },
  {
    id: 'list-hexagon',
    category: 'list',
    name: 'Hexagon Cluster',
    description: 'Menyajikan poin gagasan saling terkait dalam pola sarang lebah heksagonal modern.',
    defaultNodes: ['Kinerja', 'Keamanan', 'Skalabilitas', 'Kemudahan', 'Keandalan'],
  },
  {
    id: 'list-vertical-box',
    category: 'list',
    name: 'Vertical Box List',
    description: 'Menampilkan daftar poin vertikal dengan bar aksen kiri yang cocok untuk teks lebih panjang.',
    defaultNodes: ['Identifikasi Permasalahan Utama', 'Pengumpulan Data Lapangan', 'Analisis Kuantitatif & Kualitatif', 'Penarikan Simpulan'],
  },
  {
    id: 'list-stepped',
    category: 'list',
    name: 'Stepped Numbered List',
    description: 'Daftar bernomor berjenjang untuk menunjukkan progres atau prioritas bertingkat.',
    defaultNodes: ['Prioritas Pertama', 'Prioritas Kedua', 'Prioritas Ketiga', 'Prioritas Keempat'],
  },

  // PROCESS (4)
  {
    id: 'proc-basic',
    category: 'process',
    name: 'Basic Process',
    description: 'Menunjukkan tahapan proses secara berurutan dari kiri ke kanan dengan panah penghubung.',
    defaultNodes: ['Identifikasi', 'Perancangan', 'Implementasi', 'Evaluasi'],
  },
  {
    id: 'proc-chevron',
    category: 'process',
    name: 'Basic Chevron Process',
    description: 'Menampilkan alur kerja progresif memakai bentuk panah chevron yang dinamis dan padat.',
    defaultNodes: ['Inisiasi', 'Perencanaan', 'Eksekusi', 'Pelaporan'],
  },
  {
    id: 'proc-step-up',
    category: 'process',
    name: 'Step Up Process',
    description: 'Menggambarkan perkembangan tahapan yang meningkat secara bertahap dari bawah ke atas.',
    defaultNodes: ['Tahap Dasar', 'Pengembangan', 'Optimalisasi', 'Pencapaian'],
  },
  {
    id: 'proc-vertical',
    category: 'process',
    name: 'Vertical Process Flow',
    description: 'Menyajikan alur kerja dari atas ke bawah dengan ruang teks lebar untuk rincian langkah.',
    defaultNodes: ['Persiapan Instrumen', 'Validasi Ahli', 'Uji Coba Lapangan', 'Finalisasi Hasil'],
  },

  // CYCLE (3)
  {
    id: 'cyc-basic',
    category: 'cycle',
    name: 'Basic Cycle',
    description: 'Menampilkan urutan tahapan, tugas, atau peristiwa yang berulang secara terus-menerus.',
    defaultNodes: ['Plan (Rencana)', 'Do (Laksana)', 'Check (Periksa)', 'Act (Tindak)'],
  },
  {
    id: 'cyc-radial',
    category: 'cycle',
    name: 'Radial Cycle',
    description: 'Menunjukkan hubungan beberapa unsur pendukung terhadap satu gagasan pusat di tengah.',
    defaultNodes: ['Inti Sistem', 'Pengguna', 'Basis Data', 'Antarmuka', 'Keamanan'],
  },
  {
    id: 'cyc-block',
    category: 'cycle',
    name: 'Block Cycle',
    description: 'Menampilkan siklus berkelanjutan memakai blok melengkung yang saling terhubung.',
    defaultNodes: ['Input Data', 'Pemrosesan', 'Umpan Balik', 'Perbaikan'],
  },

  // HIERARCHY (3)
  {
    id: 'hier-org',
    category: 'hierarchy',
    name: 'Organization Chart',
    description: 'Menampilkan struktur organisasi, garis komando, atau klasifikasi hierarki atas ke bawah.',
    defaultNodes: ['Pimpinan Utama', 'Divisi Riset', 'Divisi Produk', 'Divisi Operasi'],
  },
  {
    id: 'hier-list',
    category: 'hierarchy',
    name: 'Hierarchy List',
    description: 'Mengelompokkan kategori induk beserta daftar sub-komponen di bawahnya secara sejajar.',
    defaultNodes: ['Metodologi', 'Kualitatif', 'Kuantitatif', 'Campuran'],
  },
  {
    id: 'hier-horizontal',
    category: 'hierarchy',
    name: 'Horizontal Hierarchy',
    description: 'Menunjukkan struktur pohon dari kiri ke kanan untuk menghemat ruang vertikal halaman.',
    defaultNodes: ['Sistem Utama', 'Modul A', 'Modul B', 'Modul C'],
  },

  // RELATIONSHIP (3)
  {
    id: 'rel-venn',
    category: 'relationship',
    name: 'Basic Venn',
    description: 'Menunjukkan irisan dan keterkaitan antara dua atau tiga himpunan konsep yang tumpang tindih.',
    defaultNodes: ['Teknologi', 'Bisnis', 'Pengguna'],
  },
  {
    id: 'rel-converging',
    category: 'relationship',
    name: 'Converging Arrows',
    description: 'Menunjukkan beberapa faktor masukan yang mengarah pada satu hasil atau tujuan utama.',
    defaultNodes: ['Faktor SDM', 'Faktor Teknologi', 'Faktor Proses', 'Tujuan Akhir'],
  },
  {
    id: 'rel-balance',
    category: 'relationship',
    name: 'Balance Scale',
    description: 'Membandingkan dua sisi gagasan, kelebihan-kekurangan, atau keseimbangan dua variabel.',
    defaultNodes: ['Keseimbangan', 'Keunggulan', 'Tantangan'],
  },

  // MATRIX (2)
  {
    id: 'mat-basic',
    category: 'matrix',
    name: 'Basic Matrix (2×2)',
    description: 'Menampilkan empat kuadran hubungan (seperti Analisis SWOT atau Matriks Prioritas).',
    defaultNodes: ['Strengths (Kekuatan)', 'Weaknesses (Kelemahan)', 'Opportunities (Peluang)', 'Threats (Ancaman)'],
  },
  {
    id: 'mat-titled',
    category: 'matrix',
    name: 'Titled Matrix + Hub',
    description: 'Matriks 2×2 dengan inti topik di pusat untuk menekankan keterkaitan keempat kuadran.',
    defaultNodes: ['Strategi', 'Kuadran I', 'Kuadran II', 'Kuadran III', 'Kuadran IV'],
  },

  // PYRAMID (3)
  {
    id: 'pyr-basic',
    category: 'pyramid',
    name: 'Basic Pyramid',
    description: 'Menunjukkan hubungan proporsional, fondasi dasar ke puncak, atau hierarki kebutuhan.',
    defaultNodes: ['Visi Puncak', 'Strategi Utama', 'Taktik Pelaksanaan', 'Fondasi Operasional'],
  },
  {
    id: 'pyr-inverted',
    category: 'pyramid',
    name: 'Inverted Pyramid',
    description: 'Menunjukkan penyaringan informasi dari cakupan luas di atas menuju inti spesifik di bawah.',
    defaultNodes: ['Populasi Target', 'Sampel Penelitian', 'Data Valid', 'Simpulan Inti'],
  },
  {
    id: 'pyr-segmented',
    category: 'pyramid',
    name: 'Segmented Pyramid',
    description: 'Menampilkan elemen saling terkait yang membentuk struktur piramida bersegmen.',
    defaultNodes: ['Puncak Kualitas', 'Pilar Proses', 'Pilar Teknologi', 'Pilar Manusia'],
  },

  // TIMELINE (3)
  {
    id: 'time-basic',
    category: 'timeline',
    name: 'Basic Timeline',
    description: 'Menampilkan urutan tonggak waktu (milestone) kronologis sepanjang garis waktu horizontal.',
    defaultNodes: ['Bulan 1: Proposal', 'Bulan 2: Riset', 'Bulan 3: Uji Coba', 'Bulan 4: Sidang'],
  },
  {
    id: 'time-chevron',
    category: 'timeline',
    name: 'Chevron Timeline',
    description: 'Menampilkan jadwal fase proyek secara kronologis dengan penanda blok panah berurutan.',
    defaultNodes: ['Q1: Analisis', 'Q2: Desain', 'Q3: Implementasi', 'Q4: Rilis'],
  },
  {
    id: 'time-vertical',
    category: 'timeline',
    name: 'Vertical Milestone Timeline',
    description: 'Linimasa vertikal bergantian kiri-kanan untuk daftar kronologi yang jelas dibaca.',
    defaultNodes: ['2023: Studi Awal', '2024: Prototipe', '2025: Validasi', '2026: Publikasi'],
  },

  // TEXT CARD (2)
  {
    id: 'card-accent',
    category: 'textcard',
    name: 'Accent Summary Cards',
    description: 'Menyajikan kartu ringkasan berdampingan dengan tajuk aksen warna untuk perbandingan cepat.',
    defaultNodes: ['Ringkasan A', 'Ringkasan B', 'Ringkasan C'],
  },
  {
    id: 'card-compare',
    category: 'textcard',
    name: 'Comparison Columns',
    description: 'Membandingkan dua hingga empat opsi atau metode dalam kolom kartu yang terstruktur.',
    defaultNodes: ['Metode Eksisting', 'Metode Usulan'],
  },
];

const LEGACY_SMARTART_MAP: Record<string, SmartArtLayoutId> = {
  process: 'proc-basic',
  hierarchy: 'hier-org',
  cycle: 'cyc-basic',
  list: 'list-stepped',
  pyramid: 'pyr-basic',
};

export function resolveSmartArtLayout(kind: SmartArtKind): SmartArtLayoutDef {
  const mapped = LEGACY_SMARTART_MAP[kind] || kind;
  return SMARTART_LAYOUTS.find((l) => l.id === mapped) || SMARTART_LAYOUTS[0];
}

function escXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function trunc(raw: string, max: number): string {
  const clean = raw.trim() || 'Item';
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

export function buildSmartArtSvgDataUrl(cfg: SmartArtConfig, compactThumb = false): string {
  const layout = resolveSmartArtLayout(cfg.kind);
  const pal = SMARTART_PALETTES.find((p) => p.id === cfg.palette) || SMARTART_PALETTES[0];
  const colorAt = (i: number) => pal.colors[i % pal.colors.length];
  const nodes = (cfg.nodes.length > 0 ? cfg.nodes : layout.defaultNodes).slice(0, 8);
  const count = Math.max(1, nodes.length);
  const W = 600;
  const H = 260;

  let body = '';

  switch (layout.id) {
    case 'list-block': {
      const cols = Math.min(3, Math.max(2, Math.ceil(count / 2)));
      const rows = Math.ceil(count / cols);
      const gap = 14;
      const pad = 20;
      const bw = (W - pad * 2 - gap * (cols - 1)) / cols;
      const bh = Math.min(96, (H - pad * 2 - gap * (rows - 1)) / rows);
      const startY = (H - (rows * bh + (rows - 1) * gap)) / 2;
      body = nodes
        .map((n, i) => {
          const r = Math.floor(i / cols);
          const c = i % cols;
          const x = pad + c * (bw + gap);
          const y = startY + r * (bh + gap);
          return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="10" fill="${colorAt(i)}"/><text x="${(x + bw / 2).toFixed(1)}" y="${(y + bh / 2 + 5).toFixed(1)}" text-anchor="middle" font-family="Times New Roman, serif" font-size="${compactThumb ? 15 : 13.5}" font-weight="bold" fill="#FFFFFF">${escXml(trunc(n, 22))}</text>`;
        })
        .join('');
      break;
    }

    case 'list-hexagon': {
      const hexPts = (cx: number, cy: number, r: number) =>
        Array.from({ length: 6 }, (_, k) => {
          const a = ((k * 60 - 30) * Math.PI) / 180;
          return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
        }).join(' ');
      const shown = nodes.slice(0, 6);
      const coords = [
        [155, 86],
        [300, 86],
        [445, 86],
        [227, 178],
        [372, 178],
        [517, 178],
      ];
      body = shown
        .map((n, i) => {
          const [cx, cy] = coords[i];
          return `<polygon points="${hexPts(cx, cy, 56)}" fill="${colorAt(i)}" stroke="#FFFFFF" stroke-width="3"/><text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="Times New Roman, serif" font-size="${compactThumb ? 14 : 12.5}" font-weight="bold" fill="#FFFFFF">${escXml(trunc(n, 14))}</text>`;
        })
        .join('');
      break;
    }

    case 'list-vertical-box': {
      const shown = nodes.slice(0, 5);
      const gap = 10;
      const bh = Math.min(46, (H - 32 - gap * (shown.length - 1)) / shown.length);
      const startY = (H - (shown.length * bh + (shown.length - 1) * gap)) / 2;
      body = shown
        .map((n, i) => {
          const y = startY + i * (bh + gap);
          return `<rect x="28" y="${y.toFixed(1)}" width="12" height="${bh.toFixed(1)}" rx="4" fill="${colorAt(i)}"/><rect x="46" y="${y.toFixed(1)}" width="${W - 74}" height="${bh.toFixed(1)}" rx="8" fill="${pal.soft}" stroke="${colorAt(i)}" stroke-width="1.8"/><text x="64" y="${(y + bh / 2 + 5).toFixed(1)}" font-family="Times New Roman, serif" font-size="13.5" font-weight="bold" fill="#0F172A">${escXml(trunc(n, 46))}</text>`;
        })
        .join('');
      break;
    }

    case 'list-stepped': {
      const shown = nodes.slice(0, 5);
      const gap = 10;
      const bh = Math.min(44, (H - 30 - gap * (shown.length - 1)) / shown.length);
      const startY = (H - (shown.length * bh + (shown.length - 1) * gap)) / 2;
      body = shown
        .map((n, i) => {
          const y = startY + i * (bh + gap);
          const ind = i * 16;
          return `<rect x="${22 + ind}" y="${y.toFixed(1)}" width="38" height="${bh.toFixed(1)}" rx="8" fill="${colorAt(i)}"/><text x="${41 + ind}" y="${(y + bh / 2 + 5).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#FFFFFF">${i + 1}</text><rect x="${66 + ind}" y="${y.toFixed(1)}" width="${W - 88 - ind}" height="${bh.toFixed(1)}" rx="8" fill="${pal.soft}" stroke="${colorAt(i)}" stroke-width="1.8"/><text x="${82 + ind}" y="${(y + bh / 2 + 5).toFixed(1)}" font-family="Times New Roman, serif" font-size="13" font-weight="bold" fill="#0F172A">${escXml(trunc(n, 40))}</text>`;
        })
        .join('');
      break;
    }

    case 'proc-basic': {
      const shown = nodes.slice(0, 5);
      const gap = 26;
      const pad = 18;
      const bw = (W - pad * 2 - gap * (shown.length - 1)) / shown.length;
      body = shown
        .map((n, i) => {
          const x = pad + i * (bw + gap);
          const arrow =
            i < shown.length - 1
              ? `<line x1="${(x + bw + 3).toFixed(1)}" y1="130" x2="${(x + bw + gap - 9).toFixed(1)}" y2="130" stroke="${colorAt(i)}" stroke-width="2.6"/><polygon points="${(x + bw + gap - 10).toFixed(1)},123 ${(x + bw + gap - 1).toFixed(1)},130 ${(x + bw + gap - 10).toFixed(1)},137" fill="${colorAt(i)}"/>`
              : '';
          return `<rect x="${x.toFixed(1)}" y="78" width="${bw.toFixed(1)}" height="104" rx="12" fill="${pal.soft}" stroke="${colorAt(i)}" stroke-width="2.2"/><circle cx="${(x + 20).toFixed(1)}" cy="98" r="11" fill="${colorAt(i)}"/><text x="${(x + 20).toFixed(1)}" y="102" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" font-weight="bold" fill="#FFFFFF">${i + 1}</text><text x="${(x + bw / 2).toFixed(1)}" y="142" text-anchor="middle" font-family="Times New Roman, serif" font-size="13" font-weight="bold" fill="#0F172A">${escXml(trunc(n, 16))}</text>${arrow}`;
        })
        .join('');
      break;
    }

    case 'proc-chevron': {
      const shown = nodes.slice(0, 5);
      const pad = 16;
      const overlap = 12;
      const bw = (W - pad * 2 + overlap * (shown.length - 1)) / shown.length;
      body = shown
        .map((n, i) => {
          const x = pad + i * (bw - overlap);
          const tip = 20;
          const pts =
            i === 0
              ? `${x},78 ${x + bw - tip},78 ${x + bw},130 ${x + bw - tip},182 ${x},182`
              : `${x},78 ${x + bw - tip},78 ${x + bw},130 ${x + bw - tip},182 ${x},182 ${x + tip},130`;
          return `<polygon points="${pts}" fill="${colorAt(i)}" stroke="#FFFFFF" stroke-width="2.5"/><text x="${(x + bw / 2 + (i === 0 ? -4 : 4)).toFixed(1)}" y="135" text-anchor="middle" font-family="Times New Roman, serif" font-size="13" font-weight="bold" fill="#FFFFFF">${escXml(trunc(n, 14))}</text>`;
        })
        .join('');
      break;
    }

    case 'proc-step-up': {
      const shown = nodes.slice(0, 5);
      const pad = 22;
      const gap = 12;
      const bw = (W - pad * 2 - gap * (shown.length - 1)) / shown.length;
      body =
        `<line x1="30" y1="226" x2="565" y2="42" stroke="${pal.primary}" stroke-width="2.5" stroke-dasharray="5 4"/><polygon points="572,38 556,37 564,51" fill="${pal.primary}"/>` +
        shown
          .map((n, i) => {
            const x = pad + i * (bw + gap);
            const y = 178 - i * (130 / Math.max(1, shown.length - 1));
            return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="54" rx="10" fill="${colorAt(i)}"/><text x="${(x + bw / 2).toFixed(1)}" y="${(y + 32).toFixed(1)}" text-anchor="middle" font-family="Times New Roman, serif" font-size="12.5" font-weight="bold" fill="#FFFFFF">${escXml(trunc(n, 15))}</text>`;
          })
          .join('');
      break;
    }

    case 'proc-vertical': {
      const shown = nodes.slice(0, 4);
      const gap = 18;
      const bh = (H - 36 - gap * (shown.length - 1)) / shown.length;
      body = shown
        .map((n, i) => {
          const y = 18 + i * (bh + gap);
          const arrow =
            i < shown.length - 1
              ? `<line x1="${W / 2}" y1="${(y + bh + 1).toFixed(1)}" x2="${W / 2}" y2="${(y + bh + gap - 6).toFixed(1)}" stroke="${colorAt(i)}" stroke-width="2.4"/><polygon points="${W / 2 - 6},${(y + bh + gap - 7).toFixed(1)} ${W / 2 + 6},${(y + bh + gap - 7).toFixed(1)} ${W / 2},${(y + bh + gap - 1).toFixed(1)}" fill="${colorAt(i)}"/>`
              : '';
          return `<rect x="70" y="${y.toFixed(1)}" width="${W - 140}" height="${bh.toFixed(1)}" rx="10" fill="${colorAt(i)}"/><text x="${W / 2}" y="${(y + bh / 2 + 5).toFixed(1)}" text-anchor="middle" font-family="Times New Roman, serif" font-size="13.5" font-weight="bold" fill="#FFFFFF">${escXml(trunc(n, 38))}</text>${arrow}`;
        })
        .join('');
      break;
    }

    case 'cyc-basic':
    case 'cyc-block': {
      const shown = nodes.slice(0, 6);
      const cx = W / 2;
      const cy = H / 2;
      const rx = 188;
      const ry = 84;
      const ring = `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${pal.stroke}" stroke-width="${layout.id === 'cyc-block' ? 6 : 2.5}" ${layout.id === 'cyc-basic' ? 'stroke-dasharray="7 5"' : 'opacity="0.35"'}/>`;
      const items = shown
        .map((n, i) => {
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / shown.length;
          const x = cx + Math.cos(a) * rx;
          const y = cy + Math.sin(a) * ry;
          return `<rect x="${(x - 68).toFixed(1)}" y="${(y - 24).toFixed(1)}" width="136" height="48" rx="${layout.id === 'cyc-block' ? 10 : 24}" fill="${colorAt(i)}" stroke="#FFFFFF" stroke-width="2.5"/><text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle" font-family="Times New Roman, serif" font-size="12.5" font-weight="bold" fill="#FFFFFF">${escXml(trunc(n, 16))}</text>`;
        })
        .join('');
      body = ring + items;
      break;
    }

    case 'cyc-radial': {
      const cx = W / 2;
      const cy = H / 2;
      const center = nodes[0] || 'Inti';
      const satellites = nodes.slice(1, 7);
      const rx = 195;
      const ry = 88;
      const spokes = satellites
        .map((n, i) => {
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(1, satellites.length);
          const x = cx + Math.cos(a) * rx;
          const y = cy + Math.sin(a) * ry;
          return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${pal.stroke}" stroke-width="2"/><rect x="${(x - 60).toFixed(1)}" y="${(y - 22).toFixed(1)}" width="120" height="44" rx="22" fill="${pal.soft}" stroke="${colorAt(i + 1)}" stroke-width="2.2"/><text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle" font-family="Times New Roman, serif" font-size="12" font-weight="bold" fill="#0F172A">${escXml(trunc(n, 14))}</text>`;
        })
        .join('');
      body = `${spokes}<circle cx="${cx}" cy="${cy}" r="50" fill="${colorAt(0)}" stroke="#FFFFFF" stroke-width="3"/><text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="Times New Roman, serif" font-size="13" font-weight="bold" fill="#FFFFFF">${escXml(trunc(center, 14))}</text>`;
      break;
    }

    case 'hier-org': {
      const root = nodes[0] || 'Pimpinan';
      const kids = nodes.slice(1, 6);
      const kc = Math.max(1, kids.length);
      const gap = 14;
      const pad = 22;
      const cw = (W - pad * 2 - gap * (kc - 1)) / kc;
      const firstCx = pad + cw / 2;
      const lastCx = pad + (kc - 1) * (cw + gap) + cw / 2;
      const conn =
        kids.length > 0
          ? `<line x1="${W / 2}" y1="88" x2="${W / 2}" y2="124" stroke="${pal.stroke}" stroke-width="2.2"/><line x1="${firstCx.toFixed(1)}" y1="124" x2="${lastCx.toFixed(1)}" y2="124" stroke="${pal.stroke}" stroke-width="2.2"/>`
          : '';
      const kidSvg = kids
        .map((n, i) => {
          const x = pad + i * (cw + gap);
          const cx = x + cw / 2;
          return `<line x1="${cx.toFixed(1)}" y1="124" x2="${cx.toFixed(1)}" y2="156" stroke="${pal.stroke}" stroke-width="2.2"/><rect x="${x.toFixed(1)}" y="156" width="${cw.toFixed(1)}" height="66" rx="10" fill="${pal.soft}" stroke="${colorAt(i + 1)}" stroke-width="2.2"/><text x="${cx.toFixed(1)}" y="194" text-anchor="middle" font-family="Times New Roman, serif" font-size="12.5" font-weight="bold" fill="#0F172A">${escXml(trunc(n, 16))}</text>`;
        })
        .join('');
      body = `<rect x="${W / 2 - 110}" y="28" width="220" height="60" rx="12" fill="${colorAt(0)}"/><text x="${W / 2}" y="63" text-anchor="middle" font-family="Times New Roman, serif" font-size="14" font-weight="bold" fill="#FFFFFF">${escXml(trunc(root, 24))}</text>${conn}${kidSvg}`;
      break;
    }

    case 'hier-list': {
      const root = nodes[0] || 'Kategori';
      const kids = nodes.slice(1, 5);
      const kc = Math.max(1, kids.length);
      const gap = 14;
      const pad = 22;
      const cw = (W - pad * 2 - gap * (kc - 1)) / kc;
      const cols = kids
        .map((n, i) => {
          const x = pad + i * (cw + gap);
          return `<rect x="${x.toFixed(1)}" y="86" width="${cw.toFixed(1)}" height="42" rx="8" fill="${colorAt(i + 1)}"/><text x="${(x + cw / 2).toFixed(1)}" y="112" text-anchor="middle" font-family="Times New Roman, serif" font-size="12.5" font-weight="bold" fill="#FFFFFF">${escXml(trunc(n, 16))}</text><rect x="${x.toFixed(1)}" y="132" width="${cw.toFixed(1)}" height="96" rx="8" fill="${pal.soft}" stroke="${colorAt(i + 1)}" stroke-width="1.6"/><line x1="${(x + 14).toFixed(1)}" y1="158" x2="${(x + cw - 14).toFixed(1)}" y2="158" stroke="#CBD5E1" stroke-width="2"/><line x1="${(x + 14).toFixed(1)}" y1="180" x2="${(x + cw - 24).toFixed(1)}" y2="180" stroke="#CBD5E1" stroke-width="2"/><line x1="${(x + 14).toFixed(1)}" y1="202" x2="${(x + cw - 18).toFixed(1)}" y2="202" stroke="#CBD5E1" stroke-width="2"/>`;
        })
        .join('');
      body = `<rect x="22" y="24" width="${W - 44}" height="46" rx="10" fill="${colorAt(0)}"/><text x="${W / 2}" y="52" text-anchor="middle" font-family="Times New Roman, serif" font-size="14" font-weight="bold" fill="#FFFFFF">${escXml(trunc(root, 32))}</text>${cols}`;
      break;
    }

    case 'hier-horizontal': {
      const root = nodes[0] || 'Induk';
      const kids = nodes.slice(1, 5);
      const kc = Math.max(1, kids.length);
      const gap = 14;
      const bh = Math.min(54, (H - 40 - gap * (kc - 1)) / kc);
      const startY = (H - (kc * bh + (kc - 1) * gap)) / 2;
      const firstCy = startY + bh / 2;
      const lastCy = startY + (kc - 1) * (bh + gap) + bh / 2;
      const conn =
        kids.length > 0
          ? `<line x1="204" y1="130" x2="254" y2="130" stroke="${pal.stroke}" stroke-width="2.2"/><line x1="254" y1="${firstCy.toFixed(1)}" x2="254" y2="${lastCy.toFixed(1)}" stroke="${pal.stroke}" stroke-width="2.2"/>`
          : '';
      const kidSvg = kids
        .map((n, i) => {
          const y = startY + i * (bh + gap);
          const cy = y + bh / 2;
          return `<line x1="254" y1="${cy.toFixed(1)}" x2="294" y2="${cy.toFixed(1)}" stroke="${pal.stroke}" stroke-width="2.2"/><rect x="294" y="${y.toFixed(1)}" width="276" height="${bh.toFixed(1)}" rx="10" fill="${pal.soft}" stroke="${colorAt(i + 1)}" stroke-width="2"/><text x="432" y="${(cy + 5).toFixed(1)}" text-anchor="middle" font-family="Times New Roman, serif" font-size="13" font-weight="bold" fill="#0F172A">${escXml(trunc(n, 26))}</text>`;
        })
        .join('');
      body = `<rect x="24" y="96" width="180" height="68" rx="12" fill="${colorAt(0)}"/><text x="114" y="135" text-anchor="middle" font-family="Times New Roman, serif" font-size="13.5" font-weight="bold" fill="#FFFFFF">${escXml(trunc(root, 18))}</text>${conn}${kidSvg}`;
      break;
    }

    case 'rel-venn': {
      const shown = nodes.slice(0, 3);
      const centers =
        shown.length <= 2
          ? [
              [238, 130],
              [362, 130],
            ]
          : [
              [300, 92],
              [235, 168],
              [365, 168],
            ];
      body = shown
        .map((n, i) => {
          const [cx, cy] = centers[i];
          return `<circle cx="${cx}" cy="${cy}" r="76" fill="${colorAt(i)}" fill-opacity="0.58" stroke="#FFFFFF" stroke-width="2.5"/><text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="Times New Roman, serif" font-size="13.5" font-weight="bold" fill="#FFFFFF">${escXml(trunc(n, 16))}</text>`;
        })
        .join('');
      break;
    }

    case 'rel-converging': {
      const target = nodes[nodes.length - 1] || 'Hasil';
      const inputs = nodes.slice(0, Math.max(1, nodes.length - 1)).slice(0, 4);
      const gap = 14;
      const bh = Math.min(50, (H - 40 - gap * (inputs.length - 1)) / inputs.length);
      const startY = (H - (inputs.length * bh + (inputs.length - 1) * gap)) / 2;
      const leftSvg = inputs
        .map((n, i) => {
          const y = startY + i * (bh + gap);
          const cy = y + bh / 2;
          return `<rect x="24" y="${y.toFixed(1)}" width="210" height="${bh.toFixed(1)}" rx="10" fill="${pal.soft}" stroke="${colorAt(i)}" stroke-width="2"/><text x="129" y="${(cy + 5).toFixed(1)}" text-anchor="middle" font-family="Times New Roman, serif" font-size="12.5" font-weight="bold" fill="#0F172A">${escXml(trunc(n, 22))}</text><line x1="238" y1="${cy.toFixed(1)}" x2="352" y2="130" stroke="${colorAt(i)}" stroke-width="2.4"/>`;
        })
        .join('');
      body = `${leftSvg}<polygon points="362,130 346,121 346,139" fill="${pal.primary}"/><rect x="366" y="88" width="206" height="84" rx="14" fill="${colorAt(0)}"/><text x="469" y="135" text-anchor="middle" font-family="Times New Roman, serif" font-size="14" font-weight="bold" fill="#FFFFFF">${escXml(trunc(target, 20))}</text>`;
      break;
    }

    case 'rel-balance': {
      const center = nodes[0] || 'Keseimbangan';
      const left = nodes[1] || 'Sisi A';
      const right = nodes[2] || 'Sisi B';
      body =
        `<polygon points="300,150 250,236 350,236" fill="${colorAt(0)}"/><text x="300" y="216" text-anchor="middle" font-family="Times New Roman, serif" font-size="12" font-weight="bold" fill="#FFFFFF">${escXml(trunc(center, 14))}</text>` +
        `<line x1="90" y1="142" x2="510" y2="142" stroke="${pal.stroke}" stroke-width="6" stroke-linecap="round"/>` +
        `<rect x="52" y="54" width="188" height="72" rx="12" fill="${colorAt(1)}"/><text x="146" y="95" text-anchor="middle" font-family="Times New Roman, serif" font-size="13.5" font-weight="bold" fill="#FFFFFF">${escXml(trunc(left, 20))}</text>` +
        `<rect x="360" y="54" width="188" height="72" rx="12" fill="${colorAt(2)}"/><text x="454" y="95" text-anchor="middle" font-family="Times New Roman, serif" font-size="13.5" font-weight="bold" fill="#FFFFFF">${escXml(trunc(right, 20))}</text>`;
      break;
    }

    case 'mat-basic':
    case 'mat-titled': {
      const hasHub = layout.id === 'mat-titled';
      const hubText = hasHub ? nodes[0] || 'Pusat' : '';
      const quads = (hasHub ? nodes.slice(1) : nodes).slice(0, 4);
      while (quads.length < 4) quads.push(`Kuadran ${quads.length + 1}`);
      const positions = [
        [36, 22],
        [308, 22],
        [36, 134],
        [308, 134],
      ];
      const qSvg = quads
        .map((n, i) => {
          const [x, y] = positions[i];
          return `<rect x="${x}" y="${y}" width="256" height="104" rx="12" fill="${colorAt(i)}"/><text x="${x + 128}" y="${y + 57}" text-anchor="middle" font-family="Times New Roman, serif" font-size="13.5" font-weight="bold" fill="#FFFFFF">${escXml(trunc(n, 24))}</text>`;
        })
        .join('');
      const hubSvg = hasHub
        ? `<circle cx="300" cy="130" r="44" fill="#FFFFFF" stroke="${pal.primary}" stroke-width="3.5"/><text x="300" y="135" text-anchor="middle" font-family="Times New Roman, serif" font-size="12.5" font-weight="bold" fill="#0F172A">${escXml(trunc(hubText, 12))}</text>`
        : '';
      body = qSvg + hubSvg;
      break;
    }

    case 'pyr-basic':
    case 'pyr-inverted':
    case 'pyr-segmented': {
      const shown = nodes.slice(0, 5);
      const topY = 18;
      const botY = 242;
      const tierH = (botY - topY) / shown.length;
      const cx = W / 2;
      const maxHW = 235;
      const inv = layout.id === 'pyr-inverted';
      body = shown
        .map((n, i) => {
          const y1 = topY + i * tierH;
          const y2 = y1 + tierH - 4;
          const hw1 = inv ? ((shown.length - i) / shown.length) * maxHW : (i / shown.length) * maxHW;
          const hw2 = inv ? ((shown.length - i - 1) / shown.length) * maxHW : ((i + 1) / shown.length) * maxHW;
          return `<polygon points="${(cx - hw1).toFixed(1)},${y1.toFixed(1)} ${(cx + hw1).toFixed(1)},${y1.toFixed(1)} ${(cx + hw2).toFixed(1)},${y2.toFixed(1)} ${(cx - hw2).toFixed(1)},${y2.toFixed(1)}" fill="${colorAt(i)}" stroke="#FFFFFF" stroke-width="2"/><text x="${cx}" y="${((y1 + y2) / 2 + 5).toFixed(1)}" text-anchor="middle" font-family="Times New Roman, serif" font-size="13" font-weight="bold" fill="#FFFFFF">${escXml(trunc(n, 26))}</text>`;
        })
        .join('');
      break;
    }

    case 'time-basic':
    case 'time-chevron': {
      const shown = nodes.slice(0, 5);
      const pad = 42;
      const span = W - pad * 2;
      const bar =
        layout.id === 'time-chevron'
          ? `<polygon points="18,120 554,120 582,130 554,140 18,140" fill="${pal.primary}"/>`
          : `<line x1="24" y1="130" x2="564" y2="130" stroke="${pal.primary}" stroke-width="4"/><polygon points="578,130 558,120 558,140" fill="${pal.primary}"/>`;
      const pts = shown
        .map((n, i) => {
          const x = shown.length === 1 ? W / 2 : pad + (i / (shown.length - 1)) * span;
          const above = i % 2 === 0;
          const boxY = above ? 32 : 168;
          return `<line x1="${x.toFixed(1)}" y1="130" x2="${x.toFixed(1)}" y2="${above ? 86 : 168}" stroke="${colorAt(i)}" stroke-width="2"/><circle cx="${x.toFixed(1)}" cy="130" r="8" fill="#FFFFFF" stroke="${colorAt(i)}" stroke-width="3.5"/><rect x="${(x - 62).toFixed(1)}" y="${boxY}" width="124" height="52" rx="10" fill="${pal.soft}" stroke="${colorAt(i)}" stroke-width="1.8"/><text x="${x.toFixed(1)}" y="${boxY + 31}" text-anchor="middle" font-family="Times New Roman, serif" font-size="11.5" font-weight="bold" fill="#0F172A">${escXml(trunc(n, 17))}</text>`;
        })
        .join('');
      body = bar + pts;
      break;
    }

    case 'time-vertical': {
      const shown = nodes.slice(0, 4);
      const gap = 14;
      const bh = (H - 36 - gap * (shown.length - 1)) / shown.length;
      body =
        `<line x1="${W / 2}" y1="20" x2="${W / 2}" y2="${H - 20}" stroke="${pal.primary}" stroke-width="3"/>` +
        shown
          .map((n, i) => {
            const y = 18 + i * (bh + gap);
            const cy = y + bh / 2;
            const left = i % 2 === 0;
            const bx = left ? 24 : W / 2 + 26;
            return `<circle cx="${W / 2}" cy="${cy.toFixed(1)}" r="7" fill="${colorAt(i)}" stroke="#FFFFFF" stroke-width="2.5"/><rect x="${bx}" y="${y.toFixed(1)}" width="${W / 2 - 50}" height="${bh.toFixed(1)}" rx="10" fill="${pal.soft}" stroke="${colorAt(i)}" stroke-width="1.8"/><text x="${bx + (W / 2 - 50) / 2}" y="${(cy + 5).toFixed(1)}" text-anchor="middle" font-family="Times New Roman, serif" font-size="12.5" font-weight="bold" fill="#0F172A">${escXml(trunc(n, 24))}</text>`;
          })
          .join('');
      break;
    }

    case 'card-accent':
    case 'card-compare': {
      const shown = nodes.slice(0, 4);
      const gap = 14;
      const pad = 20;
      const cw = (W - pad * 2 - gap * (shown.length - 1)) / shown.length;
      body = shown
        .map((n, i) => {
          const x = pad + i * (cw + gap);
          return `<rect x="${x.toFixed(1)}" y="26" width="${cw.toFixed(1)}" height="208" rx="12" fill="${pal.soft}" stroke="${colorAt(i)}" stroke-width="2"/><rect x="${x.toFixed(1)}" y="26" width="${cw.toFixed(1)}" height="48" rx="12" fill="${colorAt(i)}"/><rect x="${x.toFixed(1)}" y="58" width="${cw.toFixed(1)}" height="16" fill="${colorAt(i)}"/><text x="${(x + cw / 2).toFixed(1)}" y="56" text-anchor="middle" font-family="Times New Roman, serif" font-size="13.5" font-weight="bold" fill="#FFFFFF">${escXml(trunc(n, 18))}</text><line x1="${(x + 16).toFixed(1)}" y1="108" x2="${(x + cw - 16).toFixed(1)}" y2="108" stroke="#94A3B8" stroke-width="2.5" stroke-linecap="round"/><line x1="${(x + 16).toFixed(1)}" y1="134" x2="${(x + cw - 28).toFixed(1)}" y2="134" stroke="#CBD5E1" stroke-width="2.5" stroke-linecap="round"/><line x1="${(x + 16).toFixed(1)}" y1="160" x2="${(x + cw - 20).toFixed(1)}" y2="160" stroke="#CBD5E1" stroke-width="2.5" stroke-linecap="round"/><line x1="${(x + 16).toFixed(1)}" y1="186" x2="${(x + cw - 36).toFixed(1)}" y2="186" stroke="#CBD5E1" stroke-width="2.5" stroke-linecap="round"/>`;
        })
        .join('');
      break;
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#FFFFFF"/>${body}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function buildSmartArtHtml(cfg: SmartArtConfig, caption?: string): string {
  const layout = resolveSmartArtLayout(cfg.kind);
  const normalized: SmartArtConfig = { ...cfg, kind: layout.id };
  const dataUrl = buildSmartArtSvgDataUrl(normalized);
  const serialized = escXml(JSON.stringify(normalized));
  const alt = caption ? escXml(caption) : `SmartArt ${layout.name}`;
  const figCap = caption ? `<figcaption>${escXml(caption)}</figcaption>` : '';
  return `<figure class="academic-figure academic-smartart" data-smartart="${serialized}" title="Klik ganda untuk mengedit ulang diagram SmartArt"><img src="${dataUrl}" alt="${alt}" style="width:92%;height:auto;" />${figCap}</figure><p><br/></p>`;
}

/* ================= 3-PANEL MS WORD "CHOOSE A SMARTART GRAPHIC" MODAL ================= */
interface SmartArtModalProps {
  open: boolean;
  initialConfig?: SmartArtConfig | null;
  suggestedPrefix: string;
  onClose: () => void;
  onInsert: (html: string, isEdit: boolean) => void;
}

export const SmartArtModal: React.FC<SmartArtModalProps> = ({
  open,
  initialConfig,
  suggestedPrefix,
  onClose,
  onInsert,
}) => {
  const { t, pick } = useI18n();
  const [category, setCategory] = useState<SmartArtCategoryId>('all');
  const [selectedLayoutId, setSelectedLayoutId] = useState<SmartArtLayoutId>('proc-basic');
  const [palette, setPalette] = useState<string>('ocean');
  const [nodes, setNodes] = useState<string[]>(SMARTART_LAYOUTS[4].defaultNodes);
  const [editNodesOpen, setEditNodesOpen] = useState<boolean>(false);
  const [caption, setCaption] = useState<string>('');

  useEffect(() => {
    if (!open) return;
    if (initialConfig) {
      const resolved = resolveSmartArtLayout(initialConfig.kind);
      setCategory(resolved.category);
      setSelectedLayoutId(resolved.id);
      setPalette(initialConfig.palette || 'ocean');
      setNodes(initialConfig.nodes.length > 0 ? [...initialConfig.nodes] : [...resolved.defaultNodes]);
      setEditNodesOpen(true);
      setCaption('');
    } else {
      setCategory('all');
      setSelectedLayoutId('proc-basic');
      setPalette('ocean');
      setNodes([...resolveSmartArtLayout('proc-basic').defaultNodes]);
      setEditNodesOpen(false);
      setCaption('');
    }
  }, [open, initialConfig]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  const filteredLayouts = useMemo(
    () =>
      category === 'all'
        ? SMARTART_LAYOUTS
        : SMARTART_LAYOUTS.filter((l) => l.category === category),
    [category]
  );

  const selectedLayout = useMemo(
    () => SMARTART_LAYOUTS.find((l) => l.id === selectedLayoutId) || SMARTART_LAYOUTS[0],
    [selectedLayoutId]
  );

  const previewUrl = useMemo(
    () => buildSmartArtSvgDataUrl({ kind: selectedLayout.id, palette, nodes }),
    [selectedLayout.id, palette, nodes]
  );

  if (!open) return null;

  const handleChooseLayout = (layout: SmartArtLayoutDef) => {
    setSelectedLayoutId(layout.id);
    if (!initialConfig) {
      setNodes([...layout.defaultNodes]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fullCaption = caption.trim() ? `${suggestedPrefix} ${caption.trim()}` : undefined;
    const html = buildSmartArtHtml({ kind: selectedLayout.id, palette, nodes }, fullCaption);
    onInsert(html, Boolean(initialConfig));
    onClose();
  };

  const smartArtCatEn: Record<SmartArtCategoryId, string> = {
    all: 'All',
    list: 'List',
    process: 'Process',
    cycle: 'Cycle',
    hierarchy: 'Hierarchy',
    relationship: 'Relationship',
    matrix: 'Matrix',
    pyramid: 'Pyramid',
    timeline: 'Timeline',
    textcard: 'Text Cards',
  };

  return (
    <div
      className="no-print fixed inset-0 z-[60] p-3 sm:p-4 flex items-center justify-center bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label={t('smartart.aria')}
    >
      <form
        onSubmit={handleSubmit}
        className="m3-modal-animate w-full max-w-[860px] max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl text-[var(--m3-on-surface)]"
      >
        {/* Fixed Header */}
        <div className="shrink-0 px-5 py-3.5 bg-[var(--m3-surface-container)] border-b border-[var(--m3-outline-variant)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-2xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center shrink-0">
              <Network className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold">
                {initialConfig ? t('smartart.titleEdit') : t('smartart.titleNew')}
              </h3>
              <p className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                {t('smartart.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('smartart.closeAria')}
            className="m3-tactile h-9 w-9 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3-Panel Body */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* Panel 1 (Left): Categories */}
          <nav
            aria-label={t('smartart.categoriesAria')}
            className="md:w-[172px] shrink-0 border-b md:border-b-0 md:border-r border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] p-2 flex md:flex-col gap-1 overflow-x-auto md:overflow-y-auto no-scrollbar"
          >
            {SMARTART_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategory(cat.id);
                    if (cat.id !== 'all') {
                      const first = SMARTART_LAYOUTS.find((l) => l.category === cat.id);
                      if (first) handleChooseLayout(first);
                    }
                  }}
                  className={`m3-tactile h-8 px-2.5 rounded-xl text-left text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                      : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] hover:text-[var(--m3-on-surface)]'
                  }`}
                >
                  {pick(cat.label, smartArtCatEn[cat.id] || cat.label)}
                </button>
              );
            })}
          </nav>

          {/* Panel 2 (Middle): Visual Thumbnail Grid */}
          <div className="md:w-[340px] lg:w-[368px] shrink-0 border-b md:border-b-0 md:border-r border-[var(--m3-outline-variant)] p-3 overflow-y-auto overscroll-contain max-h-[210px] md:max-h-none">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-0.5 mb-2">
              {t('smartart.chooseDesign', { count: filteredLayouts.length })}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {filteredLayouts.map((layout) => {
                const selected = selectedLayout.id === layout.id;
                const thumbUrl = buildSmartArtSvgDataUrl(
                  { kind: layout.id, palette, nodes: layout.defaultNodes },
                  true
                );
                return (
                  <button
                    key={layout.id}
                    type="button"
                    title={layout.name}
                    onClick={() => handleChooseLayout(layout)}
                    className={`m3-tactile p-1.5 rounded-xl border bg-white flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                      selected
                        ? 'border-[var(--m3-primary)] ring-2 ring-[var(--m3-primary)]/30'
                        : 'border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)]/60'
                    }`}
                  >
                    <img
                      src={thumbUrl}
                      alt={layout.name}
                      className="w-full h-14 object-contain pointer-events-none"
                    />
                    <span className="text-[10px] font-semibold text-slate-800 leading-tight text-center line-clamp-2">
                      {layout.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Panel 3 (Right): Full-Color Large Preview + Description + Palettes + Quick Node Edit */}
          <div className="flex-1 min-w-0 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-3 bg-[var(--m3-surface)]">
            <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-white p-2.5 text-center">
              <img
                src={previewUrl}
                alt={t('smartart.previewAlt', { name: selectedLayout.name })}
                className="w-full max-h-[168px] mx-auto object-contain"
              />
            </div>

            <div>
              <h4 className="text-sm font-bold text-[var(--m3-on-surface)]">{selectedLayout.name}</h4>
              <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5 leading-relaxed">
                {selectedLayout.description}
              </p>
            </div>

            {/* SmartArt Color Palette Picker */}
            <div>
              <div className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mb-1.5">
                {t('smartart.paletteHeading')}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SMARTART_PALETTES.map((p) => {
                  const active = palette === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPalette(p.id)}
                      className={`m3-tactile h-7 px-2.5 rounded-full border text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer ${
                        active
                          ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                          : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]'
                      }`}
                    >
                      <span className="flex items-center -space-x-1">
                        {p.colors.slice(0, 3).map((hex, i) => (
                          <span key={i} className="w-2.5 h-2.5 rounded-full border border-white" style={{ backgroundColor: hex }} />
                        ))}
                      </span>
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Edit Teks Node Toggle + Inline Editor */}
            <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setEditNodesOpen((o) => !o)}
                  className="m3-tactile text-xs font-bold text-[var(--m3-primary)] flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{editNodesOpen ? t('smartart.hideNodeEditor') : t('smartart.editNodes', { count: nodes.length })}</span>
                </button>
                {editNodesOpen && (
                  <button
                    type="button"
                    disabled={nodes.length >= 8}
                    onClick={() => setNodes((prev) => [...prev, t('smartart.nodePlaceholder', { index: prev.length + 1 })])}
                    className="m3-tactile h-7 px-2.5 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-[11px] font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> {t('common.add')}
                  </button>
                )}
              </div>

              {editNodesOpen && (
                <div className="space-y-1.5 pt-1">
                  {nodes.map((nodeText, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <span className="text-[11px] font-mono text-[var(--m3-on-surface-variant)] w-4 shrink-0">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        aria-label={t('smartart.nodeAria', { index: idx + 1 })}
                        value={nodeText}
                        onChange={(e) =>
                          setNodes((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                        }
                        className="flex-1 min-w-0 h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-2.5 text-xs"
                      />
                      <button
                        type="button"
                        disabled={nodes.length <= 2}
                        onClick={() => setNodes((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={t('smartart.deleteNodeAria', { index: idx + 1 })}
                        className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:text-red-600 dark:hover:text-red-400 disabled:opacity-30 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <div className="pt-1.5">
                    <label htmlFor="smartart-cap-new" className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)] block mb-1">
                      {t('smartart.captionLabel', { prefix: suggestedPrefix })}
                    </label>
                    <input
                      id="smartart-cap-new"
                      type="text"
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder={t('smartart.captionPlaceholder')}
                      className="w-full h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-2.5 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="shrink-0 px-5 py-3 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-between gap-2">
          <span className="text-[11px] text-[var(--m3-on-surface-variant)] hidden sm:inline">
            {t('smartart.footerHint')}
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Network className="w-4 h-4" />
              {initialConfig ? t('smartart.updateBtn') : t('smartart.insertBtn')}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
