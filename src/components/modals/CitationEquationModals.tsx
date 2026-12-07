import React, { useEffect, useState } from 'react';
import { BookOpenCheck, Plus, Sigma, X } from 'lucide-react';
import { BibliographyItem, CitationStyle } from '../../types/document';
import { formatCitationInline, sortBibliography } from '../../utils/documentLogic';

/* 1. Equation Builder Modal */
interface InsertEquationModalProps {
  open: boolean;
  equationNumber: string;
  onClose: () => void;
  onInsert: (html: string) => void;
}

const MATH_SYMBOLS = [
  '∑', '∫', '√', '±', '×', '÷', '≤', '≥', '≠', '≈',
  'α', 'β', 'γ', 'θ', 'λ', 'μ', 'σ', 'π', 'Δ', '∞', '²', '³',
];

const EQUATION_PRESETS = [
  { name: 'Regresi Linier', formula: 'Y = β₀ + β₁X₁ + β₂X₂ + ε' },
  { name: 'Akurasi Klasifikasi', formula: 'Akurasi = (TP + TN) / (TP + TN + FP + FN) × 100%' },
  { name: 'Standar Deviasi', formula: 'σ = √[ (1 / N) · ∑ (xᵢ − μ)² ]' },
  { name: 'Jarak Euclidean', formula: 'd(p, q) = √[ ∑ (qᵢ − pᵢ)² ]' },
];

export const InsertEquationModal: React.FC<InsertEquationModalProps> = ({
  open,
  equationNumber,
  onClose,
  onInsert,
}) => {
  const [formula, setFormula] = useState('Y = β₀ + β₁X₁ + ε');

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = formula.trim();
    if (!clean) return;
    const escaped = clean.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const html = `<div class="academic-equation" contenteditable="false"><span class="eq-formula">${escaped}</span><span class="eq-number">${equationNumber}</span></div><p><br/></p>`;
    onInsert(html);
    onClose();
  };

  return (
    <div
      className="no-print m3-backdrop-animate fixed inset-0 z-50 p-3 sm:p-4 flex items-center justify-center bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label="Sisipkan Rumus Matematika"
    >
      <div className="m3-modal-animate w-full max-w-lg max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl text-[var(--m3-on-surface)]">
        {/* Fixed Header */}
        <div className="shrink-0 px-5 py-4 bg-[var(--m3-surface-container)] flex items-start justify-between gap-4 border-b border-[var(--m3-outline-variant)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-2xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center shrink-0">
              <Sigma className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-[var(--m3-on-surface)]">
                Sisipkan Rumus / Persamaan Ilmiah
              </h3>
              <p className="text-xs text-[var(--m3-on-surface-variant)]">
                Nomor persamaan otomatis rata kanan: <strong>{equationNumber}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Rumus Matematika"
            className="m3-tactile h-9 w-9 sm:h-8 sm:w-8 shrink-0 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body + Sticky Footer */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4">
            <div>
              <span className="block text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mb-1.5">
                Templat Rumus Populer
              </span>
              <div className="flex flex-wrap gap-1.5">
                {EQUATION_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => setFormula(p.formula)}
                    className="m3-tactile h-8 sm:h-7 px-3 rounded-full bg-[var(--m3-surface-container)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] text-[11px] font-semibold text-[var(--m3-on-surface)] cursor-pointer"
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mb-1.5">
                Palet Simbol Ilmiah
              </span>
              <div className="flex flex-wrap gap-1">
                {MATH_SYMBOLS.map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => setFormula((f) => `${f}${sym}`)}
                    className="m3-tactile h-9 w-9 sm:h-8 sm:w-8 rounded-xl bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] border border-[var(--m3-outline-variant)] text-sm font-serif text-[var(--m3-on-surface)] cursor-pointer"
                  >
                    {sym}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="eq-input" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
                Ekspresi Persamaan
              </label>
              <input
                id="eq-input"
                type="text"
                value={formula}
                onChange={(e) => setFormula(e.target.value)}
                className="h-10 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3.5 text-sm font-serif text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
              />
            </div>

            <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-white px-5 py-3.5 text-black font-serif flex items-center justify-between gap-4">
              <span className="flex-1 text-center italic text-base">{formula || '...'}</span>
              <span className="text-sm tabular-nums">{equationNumber}</span>
            </div>
          </div>

          <div className="shrink-0 px-5 py-3.5 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Sigma className="w-4 h-4" />
              Sisipkan Persamaan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* 2. Citation & Auto-Bibliography Modal (APA 7th / IEEE) */
interface InsertCitationModalProps {
  open: boolean;
  bibliography: BibliographyItem[];
  citationStyle: CitationStyle;
  onChangeStyle: (style: CitationStyle) => void;
  onClose: () => void;
  onInsertExisting: (item: BibliographyItem, inlineText: string) => void;
  onCreateAndInsert: (item: Omit<BibliographyItem, 'id'>, style: CitationStyle) => void;
}

export const InsertCitationModal: React.FC<InsertCitationModalProps> = ({
  open,
  bibliography,
  citationStyle,
  onChangeStyle,
  onClose,
  onInsertExisting,
  onCreateAndInsert,
}) => {
  const [tab, setTab] = useState<'new' | 'existing'>('new');
  const [author, setAuthor] = useState('');
  const [year, setYear] = useState('2024');
  const [title, setTitle] = useState('');
  const [publisher, setPublisher] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const sortedBib = sortBibliography(bibliography);

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!author.trim() || !title.trim()) {
      setError('Nama penulis dan judul referensi wajib diisi.');
      return;
    }
    onCreateAndInsert(
      {
        author: author.trim(),
        year: year.trim() || String(new Date().getFullYear()),
        title: title.trim(),
        publisher: publisher.trim() || 'Penerbit Akademik',
      },
      citationStyle
    );
    setAuthor('');
    setTitle('');
    setPublisher('');
    setError('');
    onClose();
  };

  return (
    <div
      className="no-print m3-backdrop-animate fixed inset-0 z-50 p-3 sm:p-4 flex items-center justify-center bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label="Sisipkan Sitasi Akademik"
    >
      <div className="m3-modal-animate w-full max-w-xl max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl text-[var(--m3-on-surface)]">
        {/* Fixed Header */}
        <div className="shrink-0 px-5 py-4 bg-[var(--m3-surface-container)] flex items-start justify-between gap-4 border-b border-[var(--m3-outline-variant)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-2xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center shrink-0">
              <BookOpenCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-[var(--m3-on-surface)]">
                Sisipkan Sitasi &amp; Daftar Pustaka Otomatis
              </h3>
              <p className="text-xs text-[var(--m3-on-surface-variant)]">
                Kutipan langsung masuk ke teks dan tersusun alfabetis di halaman DAFTAR PUSTAKA.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Sitasi Akademik"
            className="m3-tactile h-9 w-9 sm:h-8 sm:w-8 shrink-0 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-full border border-[var(--m3-outline-variant)] overflow-hidden h-9">
              <button
                type="button"
                onClick={() => setTab('new')}
                className={`px-3.5 text-xs font-semibold cursor-pointer ${
                  tab === 'new'
                    ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                    : 'bg-[var(--m3-surface)] text-[var(--m3-on-surface-variant)]'
                }`}
              >
                Referensi Baru
              </button>
              <button
                type="button"
                onClick={() => setTab('existing')}
                className={`px-3.5 text-xs font-semibold cursor-pointer ${
                  tab === 'existing'
                    ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                    : 'bg-[var(--m3-surface)] text-[var(--m3-on-surface-variant)]'
                }`}
              >
                Dari Daftar Pustaka ({sortedBib.length})
              </button>
            </div>

            <div className="inline-flex rounded-full border border-[var(--m3-outline-variant)] overflow-hidden h-9">
              {(['APA', 'IEEE'] as CitationStyle[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onChangeStyle(s)}
                  className={`px-3 text-xs font-semibold cursor-pointer ${
                    citationStyle === s
                      ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                      : 'bg-[var(--m3-surface)] text-[var(--m3-on-surface-variant)]'
                  }`}
                >
                  {s === 'APA' ? 'APA 7th' : 'IEEE'}
                </button>
              ))}
            </div>
          </div>

          {tab === 'new' ? (
            <form id="new-citation-form" onSubmit={handleSubmitNew} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 flex flex-col gap-1">
                  <label htmlFor="cit-author" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
                    Penulis (contoh: Sugiyono)
                  </label>
                  <input
                    id="cit-author"
                    type="text"
                    value={author}
                    onChange={(e) => {
                      setAuthor(e.target.value);
                      setError('');
                    }}
                    placeholder="Sugiyono"
                    className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-sm text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="cit-year" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
                    Tahun
                  </label>
                  <input
                    id="cit-year"
                    type="text"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="2022"
                    className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-sm text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="cit-title" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
                  Judul Buku / Artikel Jurnal
                </label>
                <input
                  id="cit-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setError('');
                  }}
                  placeholder="Metode Penelitian Kuantitatif, Kualitatif, dan R&D"
                  className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-sm text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="cit-pub" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
                  Penerbit / Nama Jurnal
                </label>
                <input
                  id="cit-pub"
                  type="text"
                  value={publisher}
                  onChange={(e) => setPublisher(e.target.value)}
                  placeholder="Alfabeta, Bandung"
                  className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-sm text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
                />
              </div>

              {author.trim() && (
                <div className="rounded-xl bg-[var(--m3-surface-container-low)] px-3.5 py-2 text-xs text-[var(--m3-on-surface-variant)]">
                  Pratinjau kutipan teks:{' '}
                  <strong className="text-[var(--m3-primary)]">
                    {formatCitationInline(
                      { author: author.trim(), year: year.trim() || '2025' },
                      citationStyle,
                      sortedBib.length + 1
                    )}
                  </strong>
                </div>
              )}

              {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
            </form>
          ) : (
            <div className="space-y-2">
              {sortedBib.length === 0 ? (
                <p className="text-xs text-center text-[var(--m3-on-surface-variant)] py-8">
                  Belum ada referensi tersimpan. Tambahkan melalui tab Referensi Baru.
                </p>
              ) : (
                sortedBib.map((item, idx) => {
                  const inline = formatCitationInline(item, citationStyle, idx + 1);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)]"
                    >
                      <div className="min-w-0 text-xs text-[var(--m3-on-surface)]">
                        <div className="font-semibold">
                          {item.author} ({item.year}) ·{' '}
                          <span className="text-[var(--m3-primary)]">{inline}</span>
                        </div>
                        <div className="italic text-[var(--m3-on-surface-variant)] truncate">
                          {item.title}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onInsertExisting(item, inline);
                          onClose();
                        }}
                        className="m3-tactile h-8 px-3.5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        Sisipkan
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="shrink-0 px-5 py-3.5 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            {tab === 'new' ? 'Batal' : 'Tutup'}
          </button>
          {tab === 'new' && (
            <button
              type="submit"
              form="new-citation-form"
              className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Simpan &amp; Sisipkan Sitasi
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
