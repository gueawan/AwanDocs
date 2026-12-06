import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Eraser,
  Link2,
  PenTool,
  Search,
  Sparkles,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { CaptionEntry, DocMetadata, DocSection } from '../types/document';
export {
  buildDrawingCanvasHtml,
  buildDrawingCanvasSvgDataUrl,
  buildInteractiveShapeHtml,
  DrawingCanvasModal,
  FreeformScribbleModal,
  SHAPE_CATALOG,
  SHAPE_CATEGORIES,
  ShapesGalleryPopoverContent,
} from './WordShapesCatalog';
export type {
  CanvasShapeNode,
  DrawingCanvasConfig,
  ExtendedShapeKind,
  ShapeCatalogDef,
  ShapeCategoryId,
  ShapeDashStyle,
} from './WordShapesCatalog';
export {
  buildSmartArtHtml,
  buildSmartArtSvgDataUrl,
  SMARTART_CATEGORIES,
  SMARTART_LAYOUTS,
  SMARTART_PALETTES,
  SmartArtModal,
} from './WordSmartArtModal';
export type {
  SmartArtCategoryId,
  SmartArtConfig,
  SmartArtKind,
  SmartArtLayoutId,
} from './WordSmartArtModal';

export type QuickPartKind = 'keaslian' | 'pengesahan' | 'abstrak_box' | 'kop_surat';
export type WordArtStyleId = 'ocean-grad' | 'classic-shadow' | 'clean-outline' | 'emerald-accent' | 'maroon-banner' | 'amber-editorial';

export const WORDART_STYLES: Array<{
  id: WordArtStyleId;
  label: string;
  previewStyle: React.CSSProperties;
  inlineCss: string;
}> = [
  {
    id: 'ocean-grad',
    label: 'Gradien Samudra',
    previewStyle: {
      background: 'linear-gradient(90deg, #0B57D0 0%, #0EA5E9 100%)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      fontWeight: 800,
    },
    inlineCss:
      'font-size:24pt;font-weight:800;letter-spacing:0.02em;text-align:center;color:#0B57D0;background:linear-gradient(90deg,#0B57D0 0%,#0EA5E9 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;',
  },
  {
    id: 'classic-shadow',
    label: 'Bayangan Klasik',
    previewStyle: {
      color: '#111827',
      fontWeight: 800,
      textShadow: '2px 2px 0px #CBD5E1',
    },
    inlineCss:
      'font-size:24pt;font-weight:800;letter-spacing:0.03em;text-align:center;color:#111827;text-shadow:2px 2px 0px #CBD5E1;',
  },
  {
    id: 'clean-outline',
    label: 'Garis Tepi (Outline)',
    previewStyle: {
      color: '#FFFFFF',
      WebkitTextStroke: '1.5px #0B57D0',
      fontWeight: 900,
    },
    inlineCss:
      'font-size:24pt;font-weight:900;letter-spacing:0.04em;text-align:center;color:#0B57D0;-webkit-text-stroke:1.2px #0B57D0;text-shadow:1px 1px 0px #E2E8F0;',
  },
  {
    id: 'emerald-accent',
    label: 'Aksen Zamrud',
    previewStyle: {
      color: '#146C2E',
      fontWeight: 800,
      borderBottom: '3px solid #146C2E',
    },
    inlineCss:
      'font-size:22pt;font-weight:800;text-align:center;color:#146C2E;border-bottom:3px solid #146C2E;padding-bottom:4pt;display:inline-block;',
  },
  {
    id: 'maroon-banner',
    label: 'Pita Marun Resmi',
    previewStyle: {
      backgroundColor: '#7F1D1D',
      color: '#FFFFFF',
      fontWeight: 700,
      padding: '2px 8px',
      borderRadius: '4px',
    },
    inlineCss:
      'font-size:20pt;font-weight:700;text-align:center;color:#FFFFFF;background-color:#7F1D1D;padding:6pt 16pt;border-radius:6px;display:inline-block;',
  },
  {
    id: 'amber-editorial',
    label: 'Editorial Emas',
    previewStyle: {
      color: '#92400E',
      fontWeight: 800,
      fontStyle: 'italic',
      textShadow: '1px 1px 0px #FDE68A',
    },
    inlineCss:
      'font-size:24pt;font-weight:800;font-style:italic;text-align:center;color:#92400E;text-shadow:1px 1px 0px #FDE68A;',
  },
];

function escXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildQuickPartHtml(kind: QuickPartKind, meta: DocMetadata): string {
  const dateStr = meta.approvalDate || new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const city = meta.city || 'Yogyakarta';

  if (kind === 'keaslian') {
    return (
      `<aside class="academic-textbox"><p class="no-indent" style="text-align:center;"><strong>PERNYATAAN KEASLIAN KARYA ILMIAH</strong></p>` +
      `<p>Yang bertanda tangan di bawah ini, saya <strong>${escXml(meta.authorName || '[Nama Penulis]')}</strong> (NIM. ${escXml(meta.nim || '[NIM]')}), menyatakan dengan sebenarnya bahwa karya tulis berjudul <em>"${escXml(meta.documentTitle || '[Judul Karya]')}"</em> adalah hasil karya asli saya sendiri dan bukan merupakan plagiarisme dari karya pihak lain. Semua sumber rujukan telah dicantumkan sesuai kaidah ilmiah yang berlaku.</p>` +
      `<p class="no-indent" style="text-align:right;margin-top:12pt;">${escXml(city)}, ${escXml(dateStr)}<br/>Yang menyatakan,<br/><br/><br/><strong><u>${escXml(meta.authorName || '[Nama Penulis]')}</u></strong><br/>NIM. ${escXml(meta.nim || '[NIM]')}</p></aside><p><br/></p>`
    );
  }

  if (kind === 'pengesahan') {
    return (
      `<p class="no-indent" style="text-align:center;font-weight:700;">LEMBAR PENGESAHAN PEMBIMBING &amp; PENGUJI</p>` +
      `<table class="academic-table borderless"><tbody>` +
      `<tr><td style="width:50%;text-align:center;">Pembimbing I<br/><br/><br/><strong><u>${escXml(meta.advisor1Name || '[Nama Pembimbing I]')}</u></strong><br/>NIP. ${escXml(meta.advisor1Nip || '[NIP]')}</td>` +
      `<td style="width:50%;text-align:center;">Pembimbing II<br/><br/><br/><strong><u>${escXml(meta.advisor2Name || '[Nama Pembimbing II]')}</u></strong><br/>NIP. ${escXml(meta.advisor2Nip || '[NIP]')}</td></tr>` +
      `<tr><td style="width:50%;text-align:center;padding-top:12pt;">Penguji I<br/><br/><br/><strong><u>${escXml(meta.examiner1Name || '[Nama Penguji I]')}</u></strong></td>` +
      `<td style="width:50%;text-align:center;padding-top:12pt;">Penguji II<br/><br/><br/><strong><u>${escXml(meta.examiner2Name || '[Nama Penguji II]')}</u></strong></td></tr>` +
      `</tbody></table><p><br/></p>`
    );
  }

  if (kind === 'abstrak_box') {
    return (
      `<aside class="academic-textbox"><p class="no-indent" style="text-align:center;"><strong>ABSTRAK</strong></p>` +
      `<p class="no-indent">Tuliskan ringkasan tujuan penelitian, metode yang digunakan, hasil utama, serta simpulan dalam 150 sampai 250 kata secara padat dan jelas.</p>` +
      `<p class="no-indent" style="margin-top:6pt;"><strong>Kata Kunci:</strong> ${escXml(meta.abstractKeywordsId || 'kata kunci 1, kata kunci 2, kata kunci 3')}</p></aside><p><br/></p>`
    );
  }

  return (
    `<div class="exam-kop"><p style="font-size:11pt;font-weight:700;">KEMENTERIAN PENDIDIKAN TINGGI, SAINS, DAN TEKNOLOGI</p>` +
    `<p style="font-size:13pt;font-weight:700;">${escXml((meta.university || 'UNIVERSITAS NUSANTARA TEKNOLOGI').toUpperCase())}</p>` +
    `<p style="font-size:10.5pt;font-weight:700;">${escXml((meta.faculty || 'FAKULTAS ILMU KOMPUTER').toUpperCase())} / ${escXml((meta.studyProgram || 'PROGRAM STUDI TEKNIK INFORMATIKA').toUpperCase())}</p>` +
    `<p style="font-size:9pt;">Alamat Instansi, ${escXml(city)} | Telp. (0274) 554120 | Surel: info@instansi.ac.id</p></div><p><br/></p>`
  );
}

export function buildWordArtHtml(styleId: WordArtStyleId, sampleText = 'JUDUL KARYA DEKORATIF'): string {
  const style = WORDART_STYLES.find((s) => s.id === styleId) || WORDART_STYLES[0];
  return `<div class="academic-wordart" data-wordart="${styleId}" style="text-align:center;margin:10pt 0;"><p class="no-indent" style="${style.inlineCss}">${escXml(sampleText)}</p></div><p><br/></p>`;
}

/* Shared Modal Frame (Solid Material 3, Zero Blur, Viewport-Safe) */
interface BuilderModalFrameProps {
  open: boolean;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  maxWidthClass?: string;
  onClose: () => void;
  onSubmit?: (e: React.FormEvent) => void;
  footer: React.ReactNode;
  children: React.ReactNode;
}

const BuilderModalFrame: React.FC<BuilderModalFrameProps> = ({
  open,
  title,
  subtitle,
  icon,
  maxWidthClass = 'max-w-xl',
  onClose,
  onSubmit,
  footer,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  if (!open) return null;

  const content = (
    <>
      <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">{children}</div>
      <div className="shrink-0 px-5 py-3.5 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-end gap-2">
        {footer}
      </div>
    </>
  );

  return (
    <div
      className="no-print fixed inset-0 z-50 p-3 sm:p-4 flex items-center justify-center bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`m3-modal-animate w-full ${maxWidthClass} max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl text-[var(--m3-on-surface)]`}
      >
        <div className="shrink-0 px-5 py-4 bg-[var(--m3-surface-container)] flex items-start justify-between gap-4 border-b border-[var(--m3-outline-variant)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-2xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center shrink-0">
              {icon}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-[var(--m3-on-surface)]">{title}</h3>
              <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Tutup ${title}`}
            className="m3-tactile h-10 w-10 sm:h-8 sm:w-8 shrink-0 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {onSubmit ? (
          <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            {content}
          </form>
        ) : (
          <div className="flex flex-col flex-1 min-h-0 overflow-hidden">{content}</div>
        )}
      </div>
    </div>
  );
};

/* 2. Vector Icons Gallery Modal */
interface VectorIconDef {
  id: string;
  label: string;
  category: 'Akademik' | 'Teknologi' | 'Sains' | 'Panah';
  paths: string;
}

const VECTOR_ICONS: VectorIconDef[] = [
  { id: 'book', label: 'Buku', category: 'Akademik', paths: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>' },
  { id: 'grad', label: 'Toga Wisuda', category: 'Akademik', paths: '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>' },
  { id: 'award', label: 'Penghargaan', category: 'Akademik', paths: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>' },
  { id: 'check-doc', label: 'Terverifikasi', category: 'Akademik', paths: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/>' },
  { id: 'cpu', label: 'Prosesor CPU', category: 'Teknologi', paths: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/>' },
  { id: 'db', label: 'Basis Data', category: 'Teknologi', paths: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>' },
  { id: 'cloud', label: 'Komputasi Awan', category: 'Teknologi', paths: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>' },
  { id: 'shield', label: 'Keamanan', category: 'Teknologi', paths: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>' },
  { id: 'code', label: 'Kode Program', category: 'Teknologi', paths: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>' },
  { id: 'flask', label: 'Lab Kimia', category: 'Sains', paths: '<path d="M10 2v7.31L5.2 19.3A2 2 0 0 0 7 22h10a2 2 0 0 0 1.8-2.7L14 9.31V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>' },
  { id: 'atom', label: 'Atom / Fisika', category: 'Sains', paths: '<circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(45 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-45 12 12)"/>' },
  { id: 'dna', label: 'Biologi / Gen', category: 'Sains', paths: '<path d="M2 15c6.667-6 13.333 0 20-6"/><path d="M9 22c1.798-1.998 2.518-3.995 2.807-5.993"/><path d="M15 2c-1.798 1.998-2.518 3.995-2.807 5.993"/><path d="M2 9c6.667 6 13.333 0 20 6"/>' },
  { id: 'globe', label: 'Bumi / Global', category: 'Sains', paths: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>' },
  { id: 'arrow-r', label: 'Panah Kanan', category: 'Panah', paths: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>' },
  { id: 'arrow-d', label: 'Panah Bawah', category: 'Panah', paths: '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>' },
  { id: 'arrow-cycle', label: 'Panah Siklus', category: 'Panah', paths: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>' },
  { id: 'arrow-up-r', label: 'Tren Naik', category: 'Panah', paths: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>' },
];

interface VectorIconModalProps {
  open: boolean;
  accentHex: string;
  onClose: () => void;
  onInsert: (html: string) => void;
}

export const VectorIconModal: React.FC<VectorIconModalProps> = ({
  open,
  accentHex,
  onClose,
  onInsert,
}) => {
  const [category, setCategory] = useState<'Semua' | VectorIconDef['category']>('Semua');
  const [selectedId, setSelectedId] = useState<string>('book');
  const [color, setColor] = useState<string>(accentHex || '#0B57D0');
  const [sizePx, setSizePx] = useState<number>(40);

  useEffect(() => {
    if (open && accentHex) setColor(accentHex);
  }, [open, accentHex]);

  const filtered = useMemo(
    () => (category === 'Semua' ? VECTOR_ICONS : VECTOR_ICONS.filter((ic) => ic.category === category)),
    [category]
  );

  const activeIcon = VECTOR_ICONS.find((i) => i.id === selectedId) || VECTOR_ICONS[0];

  const handleInsert = () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${activeIcon.paths}</svg>`;
    const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    const html = `<span class="academic-vector-icon" style="display:inline-block;vertical-align:middle;margin:0 4pt;"><img src="${dataUri}" alt="Ikon ${escXml(activeIcon.label)}" width="${sizePx}" height="${sizePx}" style="width:${sizePx}px;height:${sizePx}px;display:inline-block;" /></span> `;
    onInsert(html);
    onClose();
  };

  return (
    <BuilderModalFrame
      open={open}
      title="Galeri Ikon Vektor (SVG)"
      subtitle="Pilih ikon akademik, teknologi, sains, atau panah dengan ukuran dan warna kustom."
      icon={<Sparkles className="w-5 h-5" />}
      maxWidthClass="max-w-xl"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-10 sm:h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleInsert}
            className="m3-tactile h-10 sm:h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
          >
            Sisipkan Ikon "{activeIcon.label}"
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {(['Semua', 'Akademik', 'Teknologi', 'Sains', 'Panah'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`m3-tactile h-9 sm:h-7 px-3 rounded-full text-xs font-semibold border cursor-pointer ${
                category === cat
                  ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                  : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {filtered.map((ic) => {
            const selected = ic.id === selectedId;
            return (
              <button
                key={ic.id}
                type="button"
                onClick={() => setSelectedId(ic.id)}
                className={`m3-tactile p-2.5 rounded-2xl border flex flex-col items-center gap-1.5 cursor-pointer ${
                  selected
                    ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                    : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] hover:border-[var(--m3-primary)]'
                }`}
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={selected ? color : 'currentColor'}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  dangerouslySetInnerHTML={{ __html: ic.paths }}
                />
                <span className="text-[11px] font-semibold truncate w-full text-center">{ic.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--m3-outline-variant)]">
          <div className="flex items-center gap-2">
            <label htmlFor="icon-color-picker" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
              Warna:
            </label>
            <input
              id="icon-color-picker"
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-8 w-10 rounded-lg border border-[var(--m3-outline-variant)] cursor-pointer bg-transparent"
            />
            {['#0B57D0', '#146C2E', '#9C2B2E', '#111827'].map((swatch) => (
              <button
                key={swatch}
                type="button"
                aria-label={`Warna ${swatch}`}
                onClick={() => setColor(swatch)}
                className="h-6 w-6 rounded-full border border-black/20 cursor-pointer"
                style={{ backgroundColor: swatch }}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">Ukuran:</span>
            {[24, 32, 40, 56].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setSizePx(sz)}
                className={`m3-tactile h-8 sm:h-7 px-2.5 rounded-lg text-[11px] font-mono font-semibold border cursor-pointer ${
                  sizePx === sz
                    ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                    : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]'
                }`}
              >
                {sz}px
              </button>
            ))}
          </div>
        </div>
      </div>
    </BuilderModalFrame>
  );
};

/* 3. Online Video Embed Card Modal */
interface OnlineVideoModalProps {
  open: boolean;
  onClose: () => void;
  onInsert: (html: string) => void;
}

function extractYouTubeId(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl.trim());
    if (u.hostname.includes('youtu.be')) {
      return u.pathname.replace(/^\//, '').split('/')[0] || null;
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return v;
      const parts = u.pathname.split('/').filter(Boolean);
      if (parts[0] === 'embed' || parts[0] === 'shorts') return parts[1] || null;
    }
  } catch {
    return null;
  }
  return null;
}

function buildVideoThumbFallbackSvg(title: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180"><rect width="320" height="180" rx="10" fill="#1E293B"/><circle cx="160" cy="82" r="28" fill="#0B57D0"/><polygon points="152,69 177,82 152,95" fill="#FFFFFF"/><text x="160" y="142" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#E2E8F0">${escXml(title.slice(0, 34))}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const OnlineVideoModal: React.FC<OnlineVideoModalProps> = ({ open, onClose, onInsert }) => {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [error, setError] = useState('');

  const ytId = useMemo(() => extractYouTubeId(url), [url]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = url.trim();
    if (!/^https?:\/\/\S+/i.test(cleanUrl)) {
      setError('Masukkan URL video yang valid (diawali https://).');
      return;
    }
    const cleanTitle = title.trim() || 'Materi Video Pembelajaran';
    const cleanDesc = desc.trim() || 'Klik tautan untuk memutar video materi rujukan.';
    const thumbSrc = ytId
      ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`
      : buildVideoThumbFallbackSvg(cleanTitle);
    const fallbackSrc = buildVideoThumbFallbackSvg(cleanTitle);

    const html =
      `<div class="academic-video-card" data-video-url="${escXml(cleanUrl)}" style="border:1px solid #CBD5E1;border-radius:8px;padding:8pt 10pt;margin:8pt 0;background:#F8FAFC;display:flex;gap:10pt;align-items:center;">` +
      `<img src="${thumbSrc}" onerror="this.src='${fallbackSrc}'" alt="Pratinjau ${escXml(cleanTitle)}" width="144" height="81" style="width:144px;height:81px;object-fit:cover;border-radius:6px;flex-shrink:0;" />` +
      `<div style="min-width:0;flex:1;">` +
      `<p class="no-indent" style="margin:0 0 2pt 0;font-weight:700;font-size:11pt;color:#0F172A;">${escXml(cleanTitle)}</p>` +
      `<p class="no-indent" style="margin:0 0 4pt 0;font-size:9.5pt;color:#475569;">${escXml(cleanDesc)}</p>` +
      `<p class="no-indent" style="margin:0;font-size:9.5pt;"><a href="${escXml(cleanUrl)}" target="_blank" rel="noopener noreferrer">${escXml(cleanUrl)}</a></p>` +
      `</div></div><p><br/></p>`;

    onInsert(html);
    setUrl('');
    setTitle('');
    setDesc('');
    setError('');
    onClose();
  };

  return (
    <BuilderModalFrame
      open={open}
      title="Sisipkan Kartu Video Online"
      subtitle="Menyisipkan kartu pratinjau video YouTube atau tautan materi yang tetap rapi saat diekspor ke DOCX dan PDF."
      icon={<Video className="w-5 h-5" />}
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-10 sm:h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="m3-tactile h-10 sm:h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Video className="w-4 h-4" />
            Sisipkan Kartu Video
          </button>
        </>
      }
    >
      <div className="space-y-3.5">
        <div className="flex flex-col gap-1">
          <label htmlFor="vid-url" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
            URL Video (YouTube / Tautan Materi)
          </label>
          <input
            id="vid-url"
            type="url"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setError('');
            }}
            placeholder="https://www.youtube.com/watch?v=..."
            className="h-10 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-sm text-[var(--m3-on-surface)]"
          />
          {error && <span className="text-xs text-red-600 dark:text-red-400">{error}</span>}
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="vid-title" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
            Judul Video
          </label>
          <input
            id="vid-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Kuliah Pengantar Struktur Data"
            className="h-10 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-sm text-[var(--m3-on-surface)]"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="vid-desc" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
            Keterangan Singkat / Durasi (Opsional)
          </label>
          <input
            id="vid-desc"
            type="text"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Contoh: Durasi 18:40 • Sumber: Kanal Akademik"
            className="h-10 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-sm text-[var(--m3-on-surface)]"
          />
        </div>
        {ytId && (
          <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] p-2.5 flex items-center gap-3">
            <img
              src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
              alt="Thumbnail YouTube"
              width={112}
              height={63}
              className="w-28 h-16 rounded-lg object-cover shrink-0"
            />
            <div className="text-xs text-[var(--m3-on-surface-variant)]">
              <div className="font-semibold text-[var(--m3-on-surface)]">Thumbnail YouTube terdeteksi</div>
              <div className="font-mono text-[11px] mt-0.5">ID: {ytId}</div>
            </div>
          </div>
        )}
      </div>
    </BuilderModalFrame>
  );
};

/* 4. Official Signature Line Modal */
interface SignatureLineModalProps {
  open: boolean;
  defaultCity: string;
  onClose: () => void;
  onInsert: (html: string) => void;
}

export const SignatureLineModal: React.FC<SignatureLineModalProps> = ({
  open,
  defaultCity,
  onClose,
  onInsert,
}) => {
  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    []
  );
  const [signerName, setSignerName] = useState('');
  const [role, setRole] = useState('Dosen Pembimbing I');
  const [idNumber, setIdNumber] = useState('');
  const [cityDate, setCityDate] = useState(`${defaultCity || 'Yogyakarta'}, ${todayFormatted}`);
  const [align, setAlign] = useState<'right' | 'center' | 'left'>('right');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setCityDate(`${defaultCity || 'Yogyakarta'}, ${todayFormatted}`);
      setError('');
    }
  }, [open, defaultCity, todayFormatted]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!signerName.trim()) {
      setError('Nama penandatangan wajib diisi.');
      return;
    }
    const marginStyle =
      align === 'right' ? 'margin-left:auto;' : align === 'center' ? 'margin:0 auto;' : 'margin-right:auto;';
    const idLine = idNumber.trim()
      ? `<p class="no-indent" style="margin:2pt 0 0 0;text-align:center;font-size:10.5pt;">${escXml(idNumber.trim())}</p>`
      : '';
    const dateLine = cityDate.trim()
      ? `<p class="no-indent" style="margin:0 0 2pt 0;text-align:center;">${escXml(cityDate.trim())}</p>`
      : '';

    const html =
      `<div class="academic-signature-block" style="width:240px;${marginStyle}margin-top:14pt;margin-bottom:10pt;text-align:center;">` +
      dateLine +
      `<p class="no-indent" style="margin:0 0 42pt 0;text-align:center;">${escXml(role.trim() || 'Penandatangan')},</p>` +
      `<p class="no-indent" style="margin:0;text-align:center;border-bottom:1px solid #000000;padding-bottom:2pt;"><strong>${escXml(signerName.trim())}</strong></p>` +
      idLine +
      `</div><p><br/></p>`;

    onInsert(html);
    onClose();
  };

  return (
    <BuilderModalFrame
      open={open}
      title="Garis Tanda Tangan Resmi"
      subtitle="Sisipkan blok tanda tangan formal dengan ruang paraf, nama penandatangan, jabatan, dan NIP/NIM."
      icon={<UserCheck className="w-5 h-5" />}
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-10 sm:h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="m3-tactile h-10 sm:h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <UserCheck className="w-4 h-4" />
            Sisipkan Blok TTD
          </button>
        </>
      }
    >
      <div className="space-y-3.5">
        <div className="flex flex-wrap gap-1.5">
          {['Dosen Pembimbing I', 'Dosen Penguji', 'Ketua Panitia', 'Dekan Fakultas', 'Penulis'].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setRole(preset)}
              className={`m3-tactile h-8 sm:h-7 px-2.5 rounded-full border text-[11px] font-semibold cursor-pointer ${
                role === preset
                  ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                  : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="sig-name" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
              Nama Penandatangan
            </label>
            <input
              id="sig-name"
              type="text"
              value={signerName}
              onChange={(e) => {
                setSignerName(e.target.value);
                setError('');
              }}
              placeholder="Contoh: Dr. Hendra Wijaya, M.Kom."
              className="h-10 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-sm text-[var(--m3-on-surface)]"
            />
            {error && <span className="text-xs text-red-600 dark:text-red-400">{error}</span>}
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="sig-role" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
              Jabatan / Peran
            </label>
            <input
              id="sig-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="h-10 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-sm text-[var(--m3-on-surface)]"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="sig-id" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
              NIP / NIM (Opsional)
            </label>
            <input
              id="sig-id"
              type="text"
              value={idNumber}
              onChange={(e) => setIdNumber(e.target.value)}
              placeholder="Contoh: NIP. 19820415 201012 1 002"
              className="h-10 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-sm text-[var(--m3-on-surface)]"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="sig-date" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
              Kota &amp; Tanggal
            </label>
            <input
              id="sig-date"
              type="text"
              value={cityDate}
              onChange={(e) => setCityDate(e.target.value)}
              className="h-10 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-sm text-[var(--m3-on-surface)]"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">Posisi Blok:</span>
          {(
            [
              ['left', 'Kiri'],
              ['center', 'Tengah'],
              ['right', 'Kanan'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setAlign(val)}
              className={`m3-tactile h-8 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                align === val
                  ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                  : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </BuilderModalFrame>
  );
};

/* 5. eSignature Drawing Canvas Modal (Mouse, Stylus & Touch) */
interface ESignatureModalProps {
  open: boolean;
  onClose: () => void;
  onInsert: (html: string) => void;
}

export const ESignatureModal: React.FC<ESignatureModalProps> = ({ open, onClose, onInsert }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [inkColor, setInkColor] = useState<'#111827' | '#1D4ED8'>('#111827');
  const [lineWidth, setLineWidth] = useState<number>(2.6);
  const [hasStroke, setHasStroke] = useState(false);
  const [signerCaption, setSignerCaption] = useState('');

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = 520;
    const cssH = 190;
    canvas.width = cssW * dpr;
    canvas.height = cssH * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.clearRect(0, 0, cssW, cssH);
    }
    setHasStroke(false);
  }, [open]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = 520 / rect.width;
    const scaleY = 190 / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + 0.2, pt.y + 0.2);
    ctx.stroke();
    setHasStroke(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = lineWidth;
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, 520, 190);
    setHasStroke(false);
  };

  const handleInsert = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasStroke) return;
    const pngDataUrl = canvas.toDataURL('image/png');
    const nameHtml = signerCaption.trim()
      ? `<p class="no-indent" style="margin:2pt 0 0 0;text-align:center;font-weight:700;">${escXml(signerCaption.trim())}</p>`
      : '';
    const html =
      `<figure class="academic-figure academic-esignature" style="text-align:center;margin:8pt 0;">` +
      `<img src="${pngDataUrl}" alt="Tanda Tangan Digital${signerCaption ? ` ${escXml(signerCaption)}` : ''}" width="210" height="77" style="width:210px;max-width:48%;height:auto;display:inline-block;" />` +
      nameHtml +
      `</figure><p><br/></p>`;
    onInsert(html);
    setSignerCaption('');
    onClose();
  };

  return (
    <BuilderModalFrame
      open={open}
      title="TTD Digital (eSignature)"
      subtitle="Goreskan tanda tangan menggunakan mouse, stylus, atau jari lalu sisipkan sebagai PNG transparan."
      icon={<PenTool className="w-5 h-5" />}
      maxWidthClass="max-w-xl"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={handleClear}
            className="m3-tactile mr-auto h-10 sm:h-9 px-4 rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-xs font-semibold text-[var(--m3-on-surface)] flex items-center gap-1.5 cursor-pointer"
          >
            <Eraser className="w-3.5 h-3.5" />
            Hapus
          </button>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-10 sm:h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={!hasStroke}
            onClick={handleInsert}
            className="m3-tactile h-10 sm:h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <PenTool className="w-4 h-4" />
            Sisipkan ke Dokumen
          </button>
        </>
      }
    >
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">Tinta:</span>
            <button
              type="button"
              onClick={() => setInkColor('#111827')}
              className={`m3-tactile h-8 px-3 rounded-full border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                inkColor === '#111827'
                  ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                  : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]'
              }`}
            >
              <span className="h-3 w-3 rounded-full bg-[#111827]" /> Hitam
            </button>
            <button
              type="button"
              onClick={() => setInkColor('#1D4ED8')}
              className={`m3-tactile h-8 px-3 rounded-full border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                inkColor === '#1D4ED8'
                  ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                  : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]'
              }`}
            >
              <span className="h-3 w-3 rounded-full bg-[#1D4ED8]" /> Biru
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">Pena:</span>
            {[
              [1.8, 'Halus'],
              [2.6, 'Sedang'],
              [4.0, 'Tebal'],
            ].map(([w, lbl]) => (
              <button
                key={String(lbl)}
                type="button"
                onClick={() => setLineWidth(Number(w))}
                className={`m3-tactile h-8 px-2.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  lineWidth === w
                    ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                    : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border-2 border-dashed border-[var(--m3-outline-variant)] bg-white overflow-hidden relative">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ touchAction: 'none' }}
            className="w-full h-[190px] block cursor-crosshair"
            aria-label="Kanvas Tanda Tangan Digital"
          />
          {!hasStroke && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
              Tulis tanda tangan Anda di area ini
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="esig-name" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
            Nama di Bawah Tanda Tangan (Opsional)
          </label>
          <input
            id="esig-name"
            type="text"
            value={signerCaption}
            onChange={(e) => setSignerCaption(e.target.value)}
            placeholder="Kosongkan jika hanya menyisipkan gambar tanda tangan"
            className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-xs text-[var(--m3-on-surface)]"
          />
        </div>
      </div>
    </BuilderModalFrame>
  );
};

/* 6. Cross-Reference (Rujuk Silang) Modal */
interface CrossReferenceModalProps {
  open: boolean;
  sections: DocSection[];
  figures: CaptionEntry[];
  tables: CaptionEntry[];
  onClose: () => void;
  onInsertReference: (label: string, targetSectionId: string) => void;
}

export const CrossReferenceModal: React.FC<CrossReferenceModalProps> = ({
  open,
  sections,
  figures,
  tables,
  onClose,
  onInsertReference,
}) => {
  const [filter, setFilter] = useState<'all' | 'bab' | 'subbab' | 'gambar' | 'tabel'>('all');
  const [query, setQuery] = useState('');
  const [shortOnly, setShortOnly] = useState(true);

  const items = useMemo(() => {
    const list: Array<{
      id: string;
      type: 'bab' | 'subbab' | 'gambar' | 'tabel';
      sectionId: string;
      fullLabel: string;
      shortLabel: string;
      pageLabel?: string;
    }> = [];

    sections.forEach((sec) => {
      if (sec.kind === 'bab') {
        const babMatch = sec.title.match(/^(BAB\s+[IVXLCDM0-9]+)/i);
        list.push({
          id: `sec-${sec.id}`,
          type: 'bab',
          sectionId: sec.id,
          fullLabel: sec.title,
          shortLabel: babMatch ? babMatch[1].toUpperCase() : sec.title,
        });
      } else if (sec.kind === 'subbab') {
        const numMatch = sec.title.match(/^(\d+\.\d+(?:\.\d+)?)/);
        list.push({
          id: `sec-${sec.id}`,
          type: 'subbab',
          sectionId: sec.id,
          fullLabel: sec.title,
          shortLabel: numMatch ? `Sub-bab ${numMatch[1]}` : sec.title,
        });
      }
    });

    figures.forEach((f) => {
      const m = f.label.match(/^(Gambar\s+\d+(?:\.\d+)?)/i);
      list.push({
        id: f.id,
        type: 'gambar',
        sectionId: f.sectionId,
        fullLabel: f.label,
        shortLabel: m ? m[1] : f.label,
        pageLabel: f.pageLabel,
      });
    });

    tables.forEach((t) => {
      const m = t.label.match(/^(Tabel\s+\d+(?:\.\d+)?)/i);
      list.push({
        id: t.id,
        type: 'tabel',
        sectionId: t.sectionId,
        fullLabel: t.label,
        shortLabel: m ? m[1] : t.label,
        pageLabel: t.pageLabel,
      });
    });

    return list.filter((it) => {
      if (filter !== 'all' && it.type !== filter) return false;
      if (query.trim()) {
        return it.fullLabel.toLowerCase().includes(query.trim().toLowerCase());
      }
      return true;
    });
  }, [sections, figures, tables, filter, query]);

  return (
    <BuilderModalFrame
      open={open}
      title="Rujuk Silang (Cross-Reference)"
      subtitle="Sisipkan tautan referensi ke Bab, Sub-bab, Gambar, atau Tabel yang ada di dokumen ini."
      icon={<Link2 className="w-5 h-5" />}
      maxWidthClass="max-w-xl"
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="m3-tactile h-10 sm:h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
        >
          Tutup
        </button>
      }
    >
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', 'Semua'],
              ['bab', 'Bab'],
              ['subbab', 'Sub-bab'],
              ['gambar', 'Gambar'],
              ['tabel', 'Tabel'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`m3-tactile h-8 sm:h-7 px-3 rounded-full border text-xs font-semibold cursor-pointer ${
                filter === id
                  ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                  : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--m3-on-surface-variant)]" />
            <input
              type="text"
              aria-label="Cari target rujuk silang"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari Bab, Gambar, atau Tabel..."
              className="w-full h-9 pl-8 pr-3 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-xs text-[var(--m3-on-surface)]"
            />
          </div>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-[var(--m3-on-surface-variant)] cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={shortOnly}
              onChange={(e) => setShortOnly(e.target.checked)}
              className="rounded border-[var(--m3-outline-variant)]"
            />
            Label ringkas saja
          </label>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] p-5 text-center text-xs text-[var(--m3-on-surface-variant)]">
            Belum ada target rujuk silang yang cocok. Tambahkan Bab, Caption Gambar, atau Tabel terlebih dahulu.
          </div>
        ) : (
          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
            {items.map((item) => {
              const display = shortOnly ? item.shortLabel : item.fullLabel;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--m3-on-surface)] truncate">
                      {item.fullLabel}
                    </div>
                    <div className="text-[11px] text-[var(--m3-on-surface-variant)] flex items-center gap-1.5 mt-0.5">
                      <span className="uppercase font-mono text-[10px]">{item.type}</span>
                      <span>&middot;</span>
                      <span>Akan disisipkan: &ldquo;{display}&rdquo;</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onInsertReference(display, item.sectionId);
                      onClose();
                    }}
                    className="m3-tactile h-8 px-3 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-[11px] font-semibold shrink-0 flex items-center gap-1 cursor-pointer"
                  >
                    Sisipkan <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </BuilderModalFrame>
  );
};
