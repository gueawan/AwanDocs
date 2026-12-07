import React, { useState } from 'react';
import {
  BookMarked,
  BookOpenCheck,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Plus,
  RefreshCw,
  Sigma,
  Table2,
  Trash2,
  Upload,
} from 'lucide-react';
import { BibliographyItem, CitationStyle, DocMetadata, DocSection } from '../types/document';

interface TemplateFormCardProps {
  section: DocSection;
  metadata: DocMetadata;
  bibliography: BibliographyItem[];
  citationStyle: CitationStyle;
  onChangeCitationStyle: (style: CitationStyle) => void;
  tocCount: number;
  figureCount: number;
  tableCount: number;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  onUpdateMetadata: (patch: Partial<DocMetadata>) => void;
  onUpdateSection: (sectionId: string, patch: Partial<DocSection>) => void;
  onResetManualOverride?: (sectionId: string) => void;
  onEnableManualBibliography?: (sectionId: string) => void;
  onAddBibliography: (item: Omit<BibliographyItem, 'id'>) => void;
  onRemoveBibliography: (id: string) => void;
  onOpenInsertTable: () => void;
  onOpenInsertImage: () => void;
  onOpenInsertEquation: () => void;
  onOpenInsertCitation: () => void;
  onSwitchToManual: () => void;
}

interface M3FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
}

const M3Field: React.FC<M3FieldProps> = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  multiline,
  rows = 2,
}) => (
  <div className="flex flex-col gap-0.5">
    <label htmlFor={id} className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)] px-1">
      {label}
    </label>
    {multiline ? (
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 py-2 text-[12.5px] text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:bg-[var(--m3-surface)] focus:ring-2 focus:ring-[var(--m3-primary)]/35 transition-colors resize-y"
      />
    ) : (
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-[12.5px] text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:bg-[var(--m3-surface)] focus:ring-2 focus:ring-[var(--m3-primary)]/35 transition-colors"
      />
    )}
  </div>
);

function htmlToEditablePlainParagraphs(html: string): string {
  if (!html) return '';
  return html
    .replace(/<\/p>\s*<p[^>]*>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function plainParagraphsToHtml(text: string): string {
  const blocks = text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks
    .map((block) => {
      const lines = block
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const isBulletBlock =
        lines.length > 0 && lines.every((l) => l.startsWith('• ') || l.startsWith('- '));
      if (isBulletBlock) {
        const items = lines
          .map((l) => `<li>${escapeHtml(l.replace(/^[•\-]\s*/, ''))}</li>`)
          .join('');
        return `<ul>${items}</ul>`;
      }
      return `<p>${escapeHtml(block).replace(/\n/g, '<br />')}</p>`;
    })
    .join('');
}

function escapeHtml(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export const TemplateFormCard: React.FC<TemplateFormCardProps> = ({
  section,
  metadata,
  bibliography,
  citationStyle,
  onChangeCitationStyle,
  tocCount,
  figureCount,
  tableCount,
  collapsed: collapsedProp,
  onToggleCollapsed,
  onUpdateMetadata,
  onUpdateSection,
  onResetManualOverride,
  onEnableManualBibliography,
  onAddBibliography,
  onRemoveBibliography,
  onOpenInsertTable,
  onOpenInsertImage,
  onOpenInsertEquation,
  onOpenInsertCitation,
  onSwitchToManual,
}) => {
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const [bibAuthor, setBibAuthor] = useState('');
  const [bibYear, setBibYear] = useState('2025');
  const [bibTitle, setBibTitle] = useState('');
  const [bibPublisher, setBibPublisher] = useState('');

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateMetadata({ logoDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddBibSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bibAuthor.trim() || !bibTitle.trim()) return;
    onAddBibliography({
      author: bibAuthor.trim(),
      year: bibYear.trim() || new Date().getFullYear().toString(),
      title: bibTitle.trim(),
      publisher: bibPublisher.trim() || 'Penerbit Akademik',
    });
    setBibAuthor('');
    setBibTitle('');
    setBibPublisher('');
  };

  const hasRichEmbeds = /<(table|figure)\b|academic-equation/i.test(section.contentHtml);

  const isCollapsed = collapsedProp !== undefined ? collapsedProp : internalCollapsed;
  const handleToggleCollapse = () => {
    if (onToggleCollapsed) {
      onToggleCollapsed();
    } else {
      setInternalCollapsed((c) => !c);
    }
  };

  return (
    <section
      aria-label={`Panel Pengisian Template ${section.title}`}
      className="no-print m3-slide-down w-full max-w-[210mm] mx-auto mb-4 bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] rounded-2xl overflow-hidden shadow-xs"
    >
      {/* Card Header */}
      <div className="px-4 py-2.5 bg-[var(--m3-surface-container)] flex items-center justify-between gap-3 border-b border-[var(--m3-outline-variant)]/70">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-[var(--m3-on-surface-variant)]">
            <span className="font-bold text-[var(--m3-primary)]">Form Metadata Otomatis</span>
            <span aria-hidden="true">·</span>
            <span className="truncate font-semibold text-[var(--m3-on-surface)]">
              {section.title}
            </span>
          </div>
          {section.guideTip && (
            <p className="text-[11px] text-[var(--m3-on-surface-variant)] mt-0.5 leading-snug">
              {section.guideTip}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {section.manualOverride &&
            ['cover', 'persetujuan', 'pengesahan', 'daftar_pustaka'].includes(section.kind) &&
            onResetManualOverride && (
              <button
                type="button"
                onClick={() => onResetManualOverride(section.id)}
                title="Reset hasil sunting manual dan sinkronkan ulang dari isian form metadata"
                className="m3-tactile h-9 sm:h-7 px-3 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] border border-[var(--m3-primary)]/40 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Sinkronkan Ulang dari Metadata</span>
              </button>
            )}
          <button
            type="button"
            onClick={handleToggleCollapse}
            aria-label={isCollapsed ? 'Perluas Panel Template' : 'Ciutkan Panel Template'}
            aria-expanded={!isCollapsed}
            className="m3-tactile h-9 sm:h-7 px-3 rounded-full bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] text-[var(--m3-on-surface)] text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
          >
            {isCollapsed ? (
              <>
                <span>Buka Form</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <span>Ciutkan</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <div className="p-4">
          {/* COVER FORM */}
          {section.kind === 'cover' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2">
                  <M3Field
                    id="meta-doc-title"
                    label="Judul Makalah / Laporan / Skripsi"
                    value={metadata.documentTitle}
                    onChange={(v) => onUpdateMetadata({ documentTitle: v })}
                  />
                </div>

                <div className="flex flex-col gap-0.5">
                  <label
                    htmlFor="meta-doc-type"
                    className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)] px-1"
                  >
                    Jenis Dokumen
                  </label>
                  <select
                    id="meta-doc-type"
                    value={metadata.documentType}
                    onChange={(e) => onUpdateMetadata({ documentType: e.target.value })}
                    className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-[12.5px] text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
                  >
                    <option value="SKRIPSI">SKRIPSI</option>
                    <option value="PROPOSAL SKRIPSI">PROPOSAL SKRIPSI</option>
                    <option value="MAKALAH">MAKALAH</option>
                    <option value="LAPORAN PRAKTIKUM">LAPORAN PRAKTIKUM</option>
                    <option value="LAPORAN KERJA PRAKTIK">LAPORAN KERJA PRAKTIK</option>
                  </select>
                </div>

                <M3Field
                  id="meta-author"
                  label="Nama Penulis"
                  value={metadata.authorName}
                  onChange={(v) => onUpdateMetadata({ authorName: v })}
                />
                <M3Field
                  id="meta-nim"
                  label="NIM / NPM"
                  value={metadata.nim}
                  onChange={(v) => onUpdateMetadata({ nim: v })}
                />
                <M3Field
                  id="meta-prodi"
                  label="Program Studi"
                  value={metadata.studyProgram}
                  onChange={(v) => onUpdateMetadata({ studyProgram: v })}
                />
                <M3Field
                  id="meta-fakultas"
                  label="Fakultas"
                  value={metadata.faculty}
                  onChange={(v) => onUpdateMetadata({ faculty: v })}
                />
                <M3Field
                  id="meta-univ"
                  label="Universitas / Institusi"
                  value={metadata.university}
                  onChange={(v) => onUpdateMetadata({ university: v })}
                />
                <div className="grid grid-cols-2 gap-2">
                  <M3Field
                    id="meta-city"
                    label="Kota"
                    value={metadata.city}
                    onChange={(v) => onUpdateMetadata({ city: v })}
                  />
                  <M3Field
                    id="meta-year"
                    label="Tahun"
                    value={metadata.year}
                    onChange={(v) => onUpdateMetadata({ year: v })}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--m3-outline-variant)]/60">
                <div className="flex items-center gap-3">
                  <label className="m3-tactile inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[var(--m3-surface-container)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] text-[var(--m3-on-surface)] text-xs font-semibold cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                    Unggah Logo Universitas
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="sr-only"
                    />
                  </label>
                  {metadata.logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => onUpdateMetadata({ logoDataUrl: null })}
                      className="text-xs text-red-600 dark:text-red-400 hover:underline font-medium cursor-pointer"
                    >
                      Gunakan Lambang Default
                    </button>
                  )}
                </div>
                <span className="text-[11.5px] text-[var(--m3-on-surface-variant)]">
                  Perubahan langsung tampil pada kertas di bawah
                </span>
              </div>
            </div>
          )}

          {/* LEMBAR PERSETUJUAN */}
          {section.kind === 'persetujuan' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <M3Field
                id="adv1-name"
                label="Nama Dosen Pembimbing I"
                value={metadata.advisor1Name}
                onChange={(v) => onUpdateMetadata({ advisor1Name: v })}
              />
              <M3Field
                id="adv1-nip"
                label="NIP / NIDN Pembimbing I"
                value={metadata.advisor1Nip}
                onChange={(v) => onUpdateMetadata({ advisor1Nip: v })}
              />
              <M3Field
                id="adv2-name"
                label="Nama Dosen Pembimbing II"
                value={metadata.advisor2Name}
                onChange={(v) => onUpdateMetadata({ advisor2Name: v })}
              />
              <M3Field
                id="adv2-nip"
                label="NIP / NIDN Pembimbing II"
                value={metadata.advisor2Nip}
                onChange={(v) => onUpdateMetadata({ advisor2Nip: v })}
              />
              <M3Field
                id="kaprodi-name"
                label="Ketua Program Studi"
                value={metadata.headOfProgramName}
                onChange={(v) => onUpdateMetadata({ headOfProgramName: v })}
              />
              <M3Field
                id="approval-date"
                label="Tanggal Persetujuan"
                value={metadata.approvalDate}
                onChange={(v) => onUpdateMetadata({ approvalDate: v })}
              />
            </div>
          )}

          {/* LEMBAR PENGESAHAN */}
          {section.kind === 'pengesahan' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <M3Field
                id="ex1-name"
                label="Penguji I"
                value={metadata.examiner1Name}
                onChange={(v) => onUpdateMetadata({ examiner1Name: v })}
              />
              <M3Field
                id="ex2-name"
                label="Penguji II"
                value={metadata.examiner2Name}
                onChange={(v) => onUpdateMetadata({ examiner2Name: v })}
              />
              <M3Field
                id="dean-name"
                label="Dekan Fakultas"
                value={metadata.deanName}
                onChange={(v) => onUpdateMetadata({ deanName: v })}
              />
              <M3Field
                id="dean-nip"
                label="NIP Dekan"
                value={metadata.deanNip}
                onChange={(v) => onUpdateMetadata({ deanNip: v })}
              />
            </div>
          )}

          {/* AUTO-GENERATED INDEX PAGES */}
          {(section.kind === 'daftar_isi' ||
            section.kind === 'daftar_gambar' ||
            section.kind === 'daftar_tabel') && (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="text-[13px] text-[var(--m3-on-surface)]">
                <p className="font-semibold text-[var(--m3-primary)]">
                  Sinkronisasi Otomatis Aktif
                </p>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5 tabular-nums">
                  {tocCount} entri Daftar Isi · {figureCount} Gambar terdeteksi · {tableCount} Tabel terdeteksi
                </p>
              </div>
              <p className="text-xs text-[var(--m3-on-surface-variant)]">
                Klik baris mana saja pada daftar di kertas untuk melompat ke halaman tersebut.
              </p>
            </div>
          )}

          {/* DAFTAR PUSTAKA BUILDER */}
          {section.kind === 'daftar_pustaka' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--m3-outline-variant)]/60">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--m3-on-surface)]">
                    Mode &amp; Format:
                  </span>
                  <div className="inline-flex rounded-full border border-[var(--m3-outline-variant)] overflow-hidden h-8">
                    <button
                      type="button"
                      onClick={() => onResetManualOverride?.(section.id)}
                      className={`px-3 text-xs font-semibold cursor-pointer ${
                        !section.manualOverride
                          ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                          : 'bg-[var(--m3-surface)] text-[var(--m3-on-surface-variant)]'
                      }`}
                    >
                      Otomatis
                    </button>
                    <button
                      type="button"
                      onClick={() => onEnableManualBibliography?.(section.id)}
                      className={`px-3 text-xs font-semibold cursor-pointer border-l border-[var(--m3-outline-variant)] ${
                        section.manualOverride
                          ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                          : 'bg-[var(--m3-surface)] text-[var(--m3-on-surface-variant)]'
                      }`}
                    >
                      Sunting Manual
                    </button>
                  </div>
                </div>
                <div className="inline-flex rounded-full border border-[var(--m3-outline-variant)] overflow-hidden h-8">
                  {(['APA', 'IEEE'] as CitationStyle[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => onChangeCitationStyle(s)}
                      className={`px-3.5 text-xs font-semibold cursor-pointer ${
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

              <form onSubmit={handleAddBibSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <M3Field
                  id="bib-author"
                  label="Nama Penulis (Format: Belakang, Depan)"
                  value={bibAuthor}
                  onChange={setBibAuthor}
                  placeholder="Contoh: Sugiyono"
                />
                <M3Field
                  id="bib-year"
                  label="Tahun Terbit"
                  value={bibYear}
                  onChange={setBibYear}
                  placeholder="2025"
                />
                <M3Field
                  id="bib-title"
                  label="Judul Buku / Artikel Jurnal"
                  value={bibTitle}
                  onChange={setBibTitle}
                  placeholder="Metode Penelitian Kuantitatif, Kualitatif, dan R&D"
                />
                <M3Field
                  id="bib-publisher"
                  label="Penerbit / Nama Jurnal & Volume"
                  value={bibPublisher}
                  onChange={setBibPublisher}
                  placeholder="Alfabeta, Bandung"
                />
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Referensi
                  </button>
                </div>
              </form>

              {bibliography.length > 0 && (
                <div className="border-t border-[var(--m3-outline-variant)]/60 pt-3 space-y-2 max-h-40 overflow-y-auto">
                  {bibliography.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 text-xs bg-[var(--m3-surface-container-low)] rounded-2xl px-3.5 py-2"
                    >
                      <div className="min-w-0 text-[var(--m3-on-surface)]">
                        <span className="font-semibold">{item.author}</span> ({item.year}).{' '}
                        <em className="italic">{item.title}</em>. {item.publisher}.
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveBibliography(item.id)}
                        aria-label={`Hapus referensi ${item.author}`}
                        className="text-[var(--m3-on-surface-variant)] hover:text-red-600 dark:hover:text-red-400 p-1 rounded-full shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TEXT SECTIONS */}
          {(section.kind === 'abstrak' ||
            section.kind === 'abstract' ||
            section.kind === 'kata_pengantar' ||
            section.kind === 'bab' ||
            section.kind === 'subbab') && (
            <div className="space-y-3">
              {(section.kind === 'bab' || section.kind === 'subbab') && (
                <M3Field
                  id="sec-title-input"
                  label={section.kind === 'bab' ? 'Judul Bab' : 'Judul Sub-bab'}
                  value={section.title}
                  onChange={(v) => onUpdateSection(section.id, { title: v })}
                />
              )}

              {section.kind === 'abstrak' && (
                <M3Field
                  id="meta-kw-id"
                  label="Kata Kunci (pisahkan dengan koma)"
                  value={metadata.abstractKeywordsId}
                  onChange={(v) => onUpdateMetadata({ abstractKeywordsId: v })}
                />
              )}

              {section.kind === 'abstract' && (
                <M3Field
                  id="meta-kw-en"
                  label="Keywords (comma separated)"
                  value={metadata.abstractKeywordsEn}
                  onChange={(v) => onUpdateMetadata({ abstractKeywordsEn: v })}
                />
              )}

              {hasRichEmbeds ? (
                <div className="rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[var(--m3-on-surface-variant)]">
                    Bagian ini memuat <strong>Tabel, Gambar, atau Persamaan Ilmiah</strong>. Gunakan{' '}
                    <strong>Mode Manual</strong> untuk menyunting langsung di atas kertas.
                  </div>
                  <button
                    type="button"
                    onClick={onSwitchToManual}
                    className="m3-tactile h-9 px-4 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Buka di Mode Manual
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="sec-body-textarea"
                    className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)] px-1"
                  >
                    Isi Paragraf (pisahkan paragraf baru dengan tombol Enter dua kali)
                  </label>
                  <textarea
                    id="sec-body-textarea"
                    rows={4}
                    value={htmlToEditablePlainParagraphs(section.contentHtml)}
                    onChange={(e) =>
                      onUpdateSection(section.id, {
                        contentHtml: plainParagraphsToHtml(e.target.value),
                      })
                    }
                    placeholder="Mulai mengetik paragraf akademik Anda di sini..."
                    className="w-full rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3.5 py-2.5 text-[13px] leading-relaxed text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:bg-[var(--m3-surface)] focus:ring-2 focus:ring-[var(--m3-primary)]/35 transition-colors resize-y"
                  />
                </div>
              )}

              {(section.kind === 'bab' || section.kind === 'subbab') && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onOpenInsertTable}
                      className="m3-tactile h-8 px-3 rounded-full bg-[var(--m3-surface-container)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] text-[var(--m3-on-surface)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Table2 className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                      Tabel
                    </button>
                    <button
                      type="button"
                      onClick={onOpenInsertImage}
                      className="m3-tactile h-8 px-3 rounded-full bg-[var(--m3-surface-container)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] text-[var(--m3-on-surface)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                      Gambar
                    </button>
                    <button
                      type="button"
                      onClick={onOpenInsertEquation}
                      className="m3-tactile h-8 px-3 rounded-full bg-[var(--m3-surface-container)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] text-[var(--m3-on-surface)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sigma className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                      Rumus
                    </button>
                    <button
                      type="button"
                      onClick={onOpenInsertCitation}
                      className="m3-tactile h-8 px-3 rounded-full bg-[var(--m3-surface-container)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] text-[var(--m3-on-surface)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <BookOpenCheck className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                      Sitasi
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={onSwitchToManual}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--m3-primary)] hover:underline cursor-pointer"
                  >
                    <BookMarked className="w-3.5 h-3.5" />
                    Buka Editor Word (Mode Manual)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
